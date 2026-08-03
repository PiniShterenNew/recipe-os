'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Recipe } from '@/lib/recipes';
import { scaleAmountText } from '@/lib/recipe-amount';
import {
  startRepeatingAlarm,
  stopRepeatingAlarm,
} from '@/lib/timer-audio';
import * as sfx from '@/lib/sounds';
import RecipeImage from './RecipeImage';
import {
  getKeepScreenAwake,
  getCookingSession,
  getTimerAlertPreference,
  saveCookingSession,
  setKeepScreenAwake,
  type StoredCookingTimer,
} from '@/lib/storage';
import { vibrate, stopVibration } from '@/lib/vibration';
import { cancelTimerAlarm } from '@/lib/notifications';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconChevronDown,
  IconLightning,
  IconMic,
  IconPause,
  IconPlay,
  IconPlus,
  IconTimer,
  IconX,
} from './Icons';

type SpeechResultEvent = Event & {
  results: {
    [index: number]: {
      [index: number]: { transcript: string };
    };
  };
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: Event & { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type BrowserWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

type StepDirection = 'next' | 'back';

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const remaining = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remaining}`;
}

export default function CookingMode({
  recipe,
  selectedServings,
  checkedIngredientIds,
  onExit,
  onFinish,
}: {
  recipe: Recipe;
  selectedServings: number;
  checkedIngredientIds: string[];
  onExit: () => void;
  onFinish: () => void;
}) {
  const steps = recipe.steps;
  const servingRatio = selectedServings / recipe.servings;
  const [ready, setReady] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [stepDirection, setStepDirection] = useState<StepDirection>('next');
  const [ingredientsOpen, setIngredientsOpen] = useState(true);
  const [awake, setAwake] = useState(true);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [wakeLockSupported, setWakeLockSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState('הבא, חזור, טיימר');
  const [timer, setTimer] = useState<StoredCookingTimer | null>(null);
  const [timerMessage, setTimerMessage] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [confirmAdvance, setConfirmAdvance] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const completingTimerRef = useRef(false);
  const finishConfirmRef = useRef<HTMLButtonElement | null>(null);
  const playedMilestonesRef = useRef<Set<string>>(new Set());

  const step = steps[stepIndex];
  const previous = steps[stepIndex - 1];
  const next = steps[stepIndex + 1];

  useEffect(() => {
    const session = getCookingSession();
    setAwake(getKeepScreenAwake());
    setWakeLockSupported('wakeLock' in navigator);
    if (session?.recipeId === recipe.id) {
      setStepIndex(
        Math.max(0, Math.min(session.stepIndex, Math.max(steps.length - 1, 0))),
      );
      if (session.timer?.recipeId === recipe.id) {
        setTimer(session.timer);
      }
    }
    setNow(Date.now());
    setReady(true);
  }, [recipe.id, steps.length]);

  useEffect(() => {
    if (!ready) return;
    saveCookingSession({
      recipeId: recipe.id,
      phase: 'cooking',
      selectedServings,
      checkedIngredientIds,
      stepIndex,
      timer,
    });
  }, [
    checkedIngredientIds,
    ready,
    recipe.id,
    selectedServings,
    stepIndex,
    timer,
  ]);

  const requestWakeLock = useCallback(async () => {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') {
      setWakeLockActive(false);
      setWakeLockSupported('wakeLock' in navigator);
      return;
    }
    if (wakeLockRef.current && !wakeLockRef.current.released) {
      setWakeLockActive(true);
      return;
    }
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      wakeLockRef.current = sentinel;
      setWakeLockActive(true);
      sentinel.addEventListener('release', () => {
        if (wakeLockRef.current === sentinel) {
          wakeLockRef.current = null;
          setWakeLockActive(false);
        }
      });
    } catch {
      setWakeLockActive(false);
    }
  }, []);

  const releaseWakeLock = useCallback(async () => {
    if (!wakeLockRef.current) return;
    try {
      await wakeLockRef.current.release();
    } catch {}
    wakeLockRef.current = null;
    setWakeLockActive(false);
  }, []);

  const toggleWakeLock = useCallback(() => {
    setAwake((current) => {
      const next = !current;
      setKeepScreenAwake(next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (awake) requestWakeLock();
    else releaseWakeLock();

    const handleVisibility = () => {
      setNow(Date.now());
      if (awake && document.visibilityState === 'visible') requestWakeLock();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
      releaseWakeLock();
    };
  }, [awake, releaseWakeLock, requestWakeLock]);

  useEffect(() => {
    if (timer?.status !== 'running') return;
    const refresh = () => setNow(Date.now());
    refresh();
    const interval = window.setInterval(refresh, 500);
    return () => window.clearInterval(interval);
  }, [timer?.status, timer?.dueAt]);

  const timerSeconds = timer
    ? timer.status === 'running'
      ? Math.max(0, Math.ceil((timer.dueAt - now) / 1000))
      : timer.remainingSeconds
    : step?.timerSeconds ?? 0;

  useEffect(() => {
    if (timer?.status !== 'running' || completingTimerRef.current) return;
    const remaining = Math.max(0, Math.ceil((timer.dueAt - Date.now()) / 1000));
    if (remaining <= 0) return;
    const milestones = playedMilestonesRef.current;
    const timerId = `${timer.startedAt}`;

    if (remaining === 60 && !milestones.has(`${timerId}-60`)) {
      milestones.add(`${timerId}-60`);
      sfx.playSound('timerOneMinute');
    } else if (remaining === 30 && !milestones.has(`${timerId}-30`)) {
      milestones.add(`${timerId}-30`);
      sfx.playSound('timerThirtySeconds');
    } else if (remaining >= 1 && remaining <= 10 && !milestones.has(`${timerId}-tick-${remaining}`)) {
      milestones.add(`${timerId}-tick-${remaining}`);
      sfx.playSound('timerTick');
    }
  }, [now, timer]);

  useEffect(() => {
    if (
      timer?.status !== 'running' ||
      timer.dueAt > now ||
      completingTimerRef.current
    ) {
      return;
    }
    completingTimerRef.current = true;
    cancelTimerAlarm();
    setTimer(null);
    setTimerMessage('הטיימר הסתיים');
    const alertPreference = getTimerAlertPreference();
    if (alertPreference !== 'vibration') {
      startRepeatingAlarm();
    } else {
      vibrate([400, 200, 400, 200, 400, 250, 600]);
    }
  }, [now, timer]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopRepeatingAlarm();
    };
  }, []);

  useEffect(() => {
    if (confirmFinish) finishConfirmRef.current?.focus();
  }, [confirmFinish]);

  const dismissTimerAlert = useCallback(() => {
    stopRepeatingAlarm();
    stopVibration();
    sfx.playDismiss();
    setTimerMessage('');
  }, []);

  const startOrToggleTimer = useCallback(() => {
    const timestamp = Date.now();
    completingTimerRef.current = false;
    stopRepeatingAlarm();
    setTimerMessage('');

    if (!timer) {
      const durationSeconds = step?.timerSeconds ?? 0;
      if (!durationSeconds) {
        setTimerMessage('אין טיימר בשלב הזה');
        return;
      }
      playedMilestonesRef.current.clear();
      sfx.playTimerStart();
      setTimer({
        recipeId: recipe.id,
        stepIndex,
        durationSeconds,
        remainingSeconds: durationSeconds,
        startedAt: timestamp,
        dueAt: timestamp + durationSeconds * 1000,
        status: 'running',
      });
      setNow(timestamp);
      return;
    }

    if (timer.status === 'running') {
      sfx.playTimerPause();
      const remainingSeconds = Math.max(
        0,
        Math.ceil((timer.dueAt - timestamp) / 1000),
      );
      setTimer({
        ...timer,
        remainingSeconds,
        status: 'paused',
      });
      setNow(timestamp);
      return;
    }

    sfx.playTimerResume();
    setTimer({
      ...timer,
      dueAt: timestamp + timer.remainingSeconds * 1000,
      status: 'running',
    });
    setNow(timestamp);
  }, [recipe.id, step?.timerSeconds, stepIndex, timer]);

  const addMinute = useCallback(() => {
    if (!timer) return;
    sfx.playAddMinute();
    setTimer((current) => {
      if (!current) return null;
      return {
        ...current,
        durationSeconds: current.durationSeconds + 60,
        remainingSeconds: current.remainingSeconds + 60,
        dueAt: current.dueAt + 60_000,
      };
    });
    setTimerMessage('נוספה דקה');
    setNow(Date.now());
  }, [timer]);

  const cancelTimer = useCallback(() => {
    stopRepeatingAlarm();
    cancelTimerAlarm();
    sfx.playTimerCancel();
    setTimer(null);
    setTimerMessage('הטיימר בוטל');
    setConfirmAdvance(false);
  }, []);

  const goNext = useCallback(() => {
    if (!steps[stepIndex + 1]) {
      sfx.playTap();
      setConfirmFinish(true);
      return;
    }
    if (timer) {
      sfx.playTap();
      setConfirmAdvance(true);
      return;
    }
    sfx.playStepNext();
    setStepDirection('next');
    setStepIndex((index) => Math.min(index + 1, steps.length - 1));
    setTimerMessage('');
    setConfirmFinish(false);
  }, [stepIndex, steps, timer]);

  const keepTimerAndAdvance = useCallback(() => {
    sfx.playStepNext();
    setConfirmAdvance(false);
    setStepDirection('next');
    setStepIndex((index) => Math.min(index + 1, steps.length - 1));
    setTimerMessage('');
  }, [steps.length]);

  const cancelTimerAndAdvance = useCallback(() => {
    sfx.playStepNext();
    setTimer(null);
    setConfirmAdvance(false);
    setStepDirection('next');
    setStepIndex((index) => Math.min(index + 1, steps.length - 1));
    setTimerMessage('');
  }, [steps.length]);

  const goBack = useCallback(() => {
    sfx.playStepBack();
    setConfirmAdvance(false);
    setConfirmFinish(false);
    setStepDirection('back');
    setStepIndex((index) => Math.max(index - 1, 0));
    setTimerMessage('');
  }, []);

  const finishCooking = useCallback(() => {
    stopRepeatingAlarm();
    sfx.playFinish();
    setTimer(null);
    setConfirmFinish(false);
    recognitionRef.current?.abort();
    onFinish();
  }, [onFinish]);

  const handleVoiceCommand = useCallback(
    (transcript: string) => {
      const command = transcript.trim().replace(/[.,!?]/g, '');
      sfx.playVoiceRecognized();
      setVoiceMessage(`זוהה: ${command}`);
      if (command.includes('הבא')) {
        goNext();
      } else if (command.includes('חזור')) {
        goBack();
      } else if (command.includes('טיימר')) {
        startOrToggleTimer();
      } else {
        setVoiceMessage(`לא זוהתה פקודה: ${command}`);
      }
    },
    [goBack, goNext, startOrToggleTimer],
  );

  const startListening = useCallback(() => {
    if (listening) {
      sfx.playVoiceStop();
      recognitionRef.current?.stop();
      return;
    }

    const browserWindow = window as BrowserWindow;
    const Recognition =
      browserWindow.SpeechRecognition ??
      browserWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setVoiceMessage('הדפדפן הזה אינו תומך בזיהוי קולי');
      return;
    }

    const recognition = new Recognition();
    recognition.lang = 'he-IL';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      if (transcript) handleVoiceCommand(transcript);
    };
    recognition.onerror = (event) => {
      setVoiceMessage(
        event.error === 'not-allowed'
          ? 'לא ניתנה גישה למיקרופון'
          : 'לא הצלחתי לזהות פקודה',
      );
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    setListening(true);
    setVoiceMessage('מקשיב...');
    sfx.playVoiceStart();
    try {
      recognition.start();
    } catch {
      setListening(false);
      recognitionRef.current = null;
      setVoiceMessage('לא ניתן להפעיל זיהוי קולי');
    }
  }, [handleVoiceCommand, listening]);

  if (!ready || !step) return null;

  const timerIsRunning = timer?.status === 'running';
  const isLastStep = !next;
  const linkedStepIngredients = (step.ingredientIds ?? [])
    .map((ingredientId) =>
      recipe.ingredients.find(
        (ingredient) => String(ingredient.id) === String(ingredientId),
      ),
    )
    .filter(
      (
        ingredient,
      ): ingredient is Recipe['ingredients'][number] => Boolean(ingredient),
    )
    .map((ingredient) => ({
      id: ingredient.id,
      amount: [ingredient.amount, ingredient.unit].filter(Boolean).join(' '),
      name: ingredient.name,
      image: ingredient.image,
    }));
  const stepIngredients =
    linkedStepIngredients.length > 0
      ? linkedStepIngredients
      : step.ingredients;

  return (
    <div className='cooking-page fade-in'>
      <RecipeImage
        src={recipe.image}
        alt=''
        fill
        className='cooking-bg'
        priority
      />
      <div className='cooking-bg-shade' />

      <header className='cooking-header'>
        <button
          className='cooking-exit'
          onClick={onExit}
          aria-label='יציאה ממצב בישול'
        >
          <IconX size={22} />
        </button>
        <div className='cooking-header-text'>
          <h1 className='cooking-recipe-title'>{recipe.title}</h1>
          <p className='cooking-step-count'>
            שלב {stepIndex + 1} מתוך {steps.length}
          </p>
        </div>
        <button
          className={`cooking-awake ${wakeLockActive ? 'on' : ''}`}
          onClick={toggleWakeLock}
          aria-pressed={awake}
          title={
            wakeLockSupported
              ? 'שמירת המסך דלוק בזמן הבישול'
              : 'המכשיר אינו תומך בנעילת מסך מהדפדפן'
          }
        >
          <IconLightning size={14} />
          <span>
            {!wakeLockSupported
              ? 'לא נתמך'
              : wakeLockActive
                ? 'פעיל'
                : awake
                  ? 'ממתין'
                  : 'כבוי'}
          </span>
          <span className='cooking-awake-dot' />
        </button>
      </header>

      <div className='cooking-body'>
        <div
          className={`step-display step-transition-${stepDirection}`}
          key={step.id}
        >
          {previous && (
            <div className='step-prev-label'>
              <strong>הושלם</strong>
              <span>{previous.title}</span>
            </div>
          )}

          <p className='step-current-label'>מה עושים עכשיו</p>

          <h2 className='step-main-title'>
            {step.titleLines
              ? step.titleLines.map((line) => <span key={line}>{line}</span>)
              : step.title}
          </h2>
          {step.note && (
            <div className='step-main-note'>
              <strong>כדאי לדעת</strong>
              <p>{step.note}</p>
            </div>
          )}

          <div className={`step-next-preview ${isLastStep ? 'last' : ''}`}>
            <strong>{next ? 'אחר כך' : 'זה השלב האחרון'}</strong>
            <span>
              {next
                ? next.title
                : 'כשהמנה מוכנה, לחצו על סיום כדי לסגור את מצב הבישול.'}
            </span>
          </div>
        </div>
      </div>

      <div className='cooking-ingredients'>
        <button
          className='ingredients-toggle'
          onClick={() => {
            setIngredientsOpen((value) => {
              sfx.playToggle(!value);
              return !value;
            });
          }}
          aria-expanded={ingredientsOpen}
        >
          <span>מה על השיש עכשיו</span>
          <IconChevronDown className={ingredientsOpen ? 'is-open' : ''} />
        </button>
        <div
          className={`cooking-ingredient-shell ${ingredientsOpen ? 'is-open' : ''}`}
          aria-hidden={!ingredientsOpen}
          inert={ingredientsOpen ? undefined : true}
        >
          <div className='cooking-ingredient-list' key={step.id}>
            {stepIngredients.length > 0 ? (
              stepIngredients.map((ingredient) => (
                <div
                  className='cooking-ingredient-row'
                  key={
                    'id' in ingredient
                      ? String(ingredient.id)
                      : `${ingredient.name}-${ingredient.amount}`
                  }
                >
                  {ingredient.image ? (
                    <RecipeImage
                      src={ingredient.image}
                      alt=''
                      width={48}
                      height={48}
                      className='cooking-ingredient-img'
                    />
                  ) : (
                    <div
                      className='cooking-ingredient-img'
                      style={{ background: 'var(--bg-card)' }}
                    />
                  )}
                  <div>
                    <div className='cooking-ingredient-amount'>
                      {scaleAmountText(ingredient.amount, servingRatio)}
                    </div>
                    <div className='cooking-ingredient-name'>
                      {ingredient.name}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className='cooking-empty-ingredients'>
                לא סומנו מרכיבים נפרדים לשלב הזה. פעלו לפי הוראת ההכנה
                שמופיעה למעלה.
              </p>
            )}
          </div>
        </div>
      </div>

      {(timer || step.timerSeconds || timerMessage) && (
        <section className='cooking-timer-panel' aria-label='טיימר'>
          {(timer || step.timerSeconds) && (
            <button
              className={`cooking-timer ${timerIsRunning ? 'running' : ''}`}
              onClick={startOrToggleTimer}
              aria-label={
                timerIsRunning
                  ? 'השהיית הטיימר'
                  : timer
                    ? 'המשך הטיימר'
                    : 'הפעלת הטיימר'
              }
            >
              <IconTimer size={24} className='timer-icon' />
              <span className='timer-value'>{formatTime(timerSeconds)}</span>
              <span className='timer-label'>
                {timer?.status === 'paused'
                  ? 'מושהה'
                  : timer && timer.stepIndex !== stepIndex
                    ? `טיימר משלב ${timer.stepIndex + 1}`
                    : 'טיימר'}
              </span>
              {timerIsRunning ? (
                <IconPause size={20} className='timer-play' />
              ) : (
                <IconPlay size={20} className='timer-play' />
              )}
            </button>
          )}
          {timer && (
            <div className='timer-secondary-actions'>
              <button onClick={addMinute}>
                <IconPlus size={15} />
                דקה
              </button>
              <button onClick={cancelTimer}>ביטול</button>
            </div>
          )}
          {timerMessage && (
            <div
              className={`timer-message ${timerMessage === 'הטיימר הסתיים' ? 'complete' : ''}`}
              role='status'
              aria-live='assertive'
            >
              <p>{timerMessage}</p>
              {timerMessage === 'הטיימר הסתיים' && (
                <button
                  className='timer-dismiss-btn'
                  onClick={dismissTimerAlert}
                >
                  הבנתי
                </button>
              )}
            </div>
          )}
          {confirmAdvance && (
            <div className='timer-step-confirm' role='alert'>
              <p>יש טיימר פעיל. מה לעשות איתו?</p>
              <button onClick={keepTimerAndAdvance}>להשאיר ולהמשיך</button>
              <button onClick={cancelTimerAndAdvance}>לבטל ולהמשיך</button>
            </div>
          )}
        </section>
      )}

      {confirmFinish && (
        <section
          className='cooking-finish-confirm'
          role='alert'
          onKeyDown={(event) => {
            if (event.key === 'Escape') setConfirmFinish(false);
          }}
        >
          <div>
            <h3>סיימתם לבשל?</h3>
            <p>
              {timer
                ? 'הטיימר הפעיל יבוטל והתקדמות הבישול תיסגר.'
                : 'התקדמות הבישול תיסגר ותוכלו לחזור למתכון.'}
            </p>
          </div>
          <div className='cooking-finish-actions'>
            <button
              ref={finishConfirmRef}
              className='finish-confirm-primary'
              onClick={finishCooking}
            >
              כן, סיימנו
            </button>
            <button
              className='finish-confirm-secondary'
              onClick={() => setConfirmFinish(false)}
            >
              עוד לא
            </button>
          </div>
        </section>
      )}

      <nav className='cooking-actions' aria-label='ניווט שלבים'>
        <button
          className={`cook-action cook-action-next ${isLastStep ? 'finish' : ''}`}
          onClick={goNext}
        >
          {isLastStep ? <IconCheck size={28} /> : <IconArrowLeft size={30} />}
          <span className='cook-action-label'>
            {isLastStep ? 'סיום' : 'הבא'}
          </span>
        </button>
        <button
          className={`cook-action cook-action-voice ${listening ? 'listening' : ''}`}
          onClick={startListening}
          aria-pressed={listening}
        >
          {listening ? <IconX size={26} /> : <IconMic size={28} />}
          <span className='cook-action-label'>
            {listening ? 'מקשיב...' : 'קולי'}
          </span>
          <span className='cook-action-hint' role='status' aria-live='polite'>
            {voiceMessage}
          </span>
        </button>
        <button
          className='cook-action cook-action-back'
          onClick={goBack}
          disabled={!previous}
        >
          <IconArrowRight size={26} />
          <span className='cook-action-label'>חזור</span>
        </button>
      </nav>
    </div>
  );
}
