'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { recipeRepository } from '@/lib/recipe-repository';
import {
  primeTimerAudio,
  startRepeatingAlarm,
  stopRepeatingAlarm,
} from '@/lib/timer-audio';
import { prime as primeSounds } from '@/lib/sounds';
import {
  getCookingSession,
  getKeepScreenAwake,
  getTimerAlertPreference,
  saveCookingSession,
  subscribeCookingSession,
  subscribeKeepScreenAwake,
  type CookingSession,
} from '@/lib/storage';
import {
  showTimerCompleteNotification,
  showCookingActiveNotification,
  clearTimerNotifications,
  scheduleTimerAlarm,
  cancelTimerAlarm,
} from '@/lib/notifications';
import { vibrate, stopVibration } from '@/lib/vibration';
import { IconArrowLeft, IconCheck, IconTimer, IconX } from './Icons';

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const remaining = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remaining}`;
}

export default function ActiveCookingTimer() {
  const [session, setSession] = useState<CookingSession | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [completedRecipeId, setCompletedRecipeId] = useState<string | null>(
    null,
  );
  const [keepScreenAwake, setKeepScreenAwakeState] = useState(true);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const completingRef = useRef(false);

  const refreshSession = useCallback(() => {
    setSession(getCookingSession());
    setNow(Date.now());
  }, []);

  useEffect(() => {
    refreshSession();
    return subscribeCookingSession(refreshSession);
  }, [refreshSession]);

  useEffect(() => {
    const prime = () => {
      primeTimerAudio();
      primeSounds();
    };
    window.addEventListener('pointerdown', prime, true);
    window.addEventListener('keydown', prime, true);
    return () => {
      window.removeEventListener('pointerdown', prime, true);
      window.removeEventListener('keydown', prime, true);
    };
  }, []);

  useEffect(() => {
    const refreshPreference = () =>
      setKeepScreenAwakeState(getKeepScreenAwake());
    refreshPreference();
    return subscribeKeepScreenAwake(refreshPreference);
  }, []);

  useEffect(() => {
    if (session?.timer?.status !== 'running') return;
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [session?.timer?.dueAt, session?.timer?.status]);

  useEffect(() => {
    const timer = session?.timer;
    if (
      !session ||
      timer?.status !== 'running' ||
      timer.dueAt > now ||
      completingRef.current
    ) {
      return;
    }

    completingRef.current = true;
    cancelTimerAlarm();
    const preference = getTimerAlertPreference();
    if (preference !== 'vibration') {
      startRepeatingAlarm();
    } else {
      vibrate([400, 200, 400, 200, 400, 250, 600]);
    }
    const completedRecipe = recipeRepository.getById(session.recipeId);
    showTimerCompleteNotification(
      completedRecipe?.title ?? 'מתכון',
      session.stepIndex + 1,
    );
    saveCookingSession({
      recipeId: session.recipeId,
      phase: session.phase,
      selectedServings: session.selectedServings,
      checkedIngredientIds: session.checkedIngredientIds,
      stepIndex: session.stepIndex,
      timer: null,
    });
    setCompletedRecipeId(session.recipeId);
  }, [now, session]);

  useEffect(() => {
    const timerRunning = session?.timer?.status === 'running';
    if (!timerRunning || !keepScreenAwake) return;

    let cancelled = false;
    const requestLock = async () => {
      if (
        cancelled ||
        !('wakeLock' in navigator) ||
        document.visibilityState !== 'visible'
      ) {
        return;
      }
      if (wakeLockRef.current && !wakeLockRef.current.released) return;
      try {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      } catch {}
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') requestLock();
    };

    requestLock();
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
      wakeLockRef.current?.release().catch(() => undefined);
      wakeLockRef.current = null;
    };
  }, [keepScreenAwake, session?.timer?.status]);

  const dismissCompleted = useCallback(() => {
    stopRepeatingAlarm();
    stopVibration();
    clearTimerNotifications();
    setCompletedRecipeId(null);
    completingRef.current = false;
  }, []);

  useEffect(() => {
    if (session?.timer?.status !== 'running') return;

    const recipe = recipeRepository.getById(session.recipeId);
    const title = recipe?.title ?? 'בישול פעיל';
    const step = session.stepIndex + 1;

    scheduleTimerAlarm(session.timer.dueAt, title, step);

    const handleVisibility = () => {
      if (document.visibilityState !== 'hidden') return;
      const t = session.timer;
      if (!t || t.status !== 'running') return;
      const remaining = Math.max(0, Math.ceil((t.dueAt - Date.now()) / 1000));
      if (remaining <= 0) return;
      showCookingActiveNotification(title, step, remaining);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [session?.timer?.status, session?.timer?.dueAt, session?.recipeId, session?.stepIndex]);

  useEffect(() => {
    return () => { stopRepeatingAlarm(); };
  }, []);

  const timer = session?.timer;
  const recipeId = timer?.recipeId ?? completedRecipeId;
  if (!recipeId) return null;

  const recipe = recipeRepository.getById(recipeId);
  if (completedRecipeId) {
    return (
      <div
        className='active-timer-banner is-complete'
        role='alert'
      >
        <span className='active-timer-icon' aria-hidden='true'>
          <IconCheck size={20} />
        </span>
        <Link
          href={`/recipe/${recipeId}#continue`}
          className='active-timer-copy'
          onClick={dismissCompleted}
        >
          <strong>הטיימר הסתיים</strong>
          <small>{recipe?.title ?? 'חזרה לבישול'}</small>
        </Link>
        <button
          className='active-timer-dismiss'
          onClick={dismissCompleted}
          aria-label='סגירת התראת טיימר'
        >
          <IconX size={18} />
        </button>
      </div>
    );
  }

  if (!session || !timer) return null;
  const remainingSeconds =
    timer.status === 'running'
      ? Math.max(0, Math.ceil((timer.dueAt - now) / 1000))
      : timer.remainingSeconds;

  return (
    <Link
      href={`/recipe/${session.recipeId}#continue`}
      className='active-timer-banner'
      aria-label={`חזרה לבישול, טיימר ${formatTime(remainingSeconds)}`}
    >
      <span className='active-timer-icon' aria-hidden='true'>
        <IconTimer size={20} />
      </span>
      <span className='active-timer-copy'>
        <strong>{recipe?.title ?? 'בישול פעיל'}</strong>
        <small>
          שלב {session.stepIndex + 1} ·{' '}
          {timer.status === 'running' ? 'הטיימר רץ' : 'הטיימר מושהה'}
        </small>
      </span>
      <span className='active-timer-value' dir='ltr'>
        {formatTime(remainingSeconds)}
      </span>
      <IconArrowLeft size={18} />
    </Link>
  );
}
