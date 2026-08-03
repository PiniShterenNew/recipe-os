'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import BottomNav from '@/components/BottomNav';
import {
  IconChef,
  IconInfo,
  IconMonitor,
  IconMoon,
  IconPlay,
  IconSun,
  IconTimer,
  IconUser,
} from '@/components/Icons';
import { recipeRepository } from '@/lib/recipe-repository';
import { playTimerAlertSound } from '@/lib/timer-audio';
import {
  isNotificationSupported,
  getNotificationPermission,
  requestNotificationPermission,
} from '@/lib/notifications';
import { isVibrationSupported, vibrate } from '@/lib/vibration';
import {
  getSoundsEnabled,
  setSoundsEnabled,
  playSound,
} from '@/lib/sounds';
import {
  clearCookingSession,
  getCookingSession,
  getFavorites,
  getRecentlyCooked,
  getTimerAlertPreference,
  getThemePreference,
  getUserName,
  setTimerAlertPreference,
  setThemePreference,
  setUserName,
  type CookingSession,
  type TimerAlertPreference,
  type ThemePreference,
} from '@/lib/storage';

type ProfileStats = {
  added: number;
  liked: number;
  cooked: number;
};

const themeOptions: Array<{
  value: ThemePreference;
  label: string;
  description: string;
  icon: typeof IconSun;
}> = [
  {
    value: 'dark',
    label: 'כהה',
    description: 'נוח במטבח',
    icon: IconMoon,
  },
  {
    value: 'light',
    label: 'בהיר',
    description: 'נקי ומואר',
    icon: IconSun,
  },
  {
    value: 'system',
    label: 'מערכת',
    description: 'לפי המכשיר',
    icon: IconMonitor,
  },
];

const timerAlertOptions: Array<{
  value: TimerAlertPreference;
  label: string;
  description: string;
}> = [
  {
    value: 'sound-vibration',
    label: 'צליל ורטט',
    description: 'ההתראה הבולטת ביותר',
  },
  {
    value: 'sound',
    label: 'צליל בלבד',
    description: 'מתאים למכשיר על השיש',
  },
  {
    value: 'vibration',
    label: 'רטט בלבד',
    description: 'ללא צליל',
  },
];

export default function SettingsPage() {
  const [name, setName] = useState('');
  const [savedName, setSavedName] = useState('');
  const [theme, setTheme] = useState<ThemePreference>('dark');
  const [timerAlert, setTimerAlert] =
    useState<TimerAlertPreference>('sound-vibration');
  const [session, setSession] = useState<CookingSession | null>(null);
  const [stats, setStats] = useState<ProfileStats>({
    added: 0,
    liked: 0,
    cooked: 0,
  });
  const [message, setMessage] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [soundsOn, setSoundsOn] = useState(true);
  const [notifSupported, setNotifSupported] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | null>(null);
  const [vibrationSupported, setVibrationSupported] = useState(true);
  const resetConfirmRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const storedName = getUserName();
    setName(storedName);
    setSavedName(storedName);
    setTheme(getThemePreference());
    setTimerAlert(getTimerAlertPreference());
    setSession(getCookingSession());
    setStats({
      added: recipeRepository.getMine().length,
      liked: getFavorites().length,
      cooked: getRecentlyCooked().length,
    });
    setSoundsOn(getSoundsEnabled());
    setNotifSupported(isNotificationSupported());
    setNotifPermission(getNotificationPermission());
    setVibrationSupported(isVibrationSupported());
  }, []);

  useEffect(() => {
    if (confirmReset) resetConfirmRef.current?.focus();
  }, [confirmReset]);

  const saveProfile = (event: FormEvent) => {
    event.preventDefault();
    const normalizedName = name.trim();
    setUserName(normalizedName);
    setName(normalizedName);
    setSavedName(normalizedName);
    setMessage('הפרופיל נשמר');
  };

  const chooseTheme = (preference: ThemePreference) => {
    setTheme(preference);
    setThemePreference(preference);
    setMessage(
      preference === 'light'
        ? 'המראה הבהיר הופעל'
        : preference === 'dark'
          ? 'המראה הכהה הופעל'
          : 'המראה יתאים את עצמו למכשיר',
    );
  };

  const chooseTimerAlert = (preference: TimerAlertPreference) => {
    setTimerAlert(preference);
    setTimerAlertPreference(preference);
    setMessage(
      preference === 'sound-vibration'
        ? 'התראת הטיימר תשתמש בצליל וברטט'
        : preference === 'sound'
          ? 'התראת הטיימר תשתמש בצליל'
          : 'התראת הטיימר תשתמש ברטט',
    );
  };

  const toggleSounds = () => {
    const next = !soundsOn;
    setSoundsOn(next);
    setSoundsEnabled(next);
    if (next) playSound('success');
    setMessage(next ? 'צלילים הופעלו' : 'צלילים כבויים');
  };

  const previewTimerAlert = async () => {
    let soundPlayed = true;

    if (timerAlert !== 'vibration') {
      soundPlayed = await playTimerAlertSound();
    }

    if (timerAlert !== 'sound') {
      const didVibrate = vibrate([180, 90, 180]);
      if (!didVibrate && timerAlert === 'vibration') {
        setMessage('המכשיר הזה אינו תומך ברטט מהדפדפן. מומלץ לבחור צליל.');
        return;
      }
    }

    setMessage(
      soundPlayed
        ? 'זו ההתראה שתושמע בסיום הטיימר'
        : 'הדפדפן חסם את הצליל. נסו ללחוץ שוב על בדיקת ההתראה',
    );
  };

  const resetCookingProgress = () => {
    if (!session) return;
    clearCookingSession();
    setSession(null);
    setConfirmReset(false);
    setMessage('התקדמות הבישול אופסה');
  };

  const enableNotifications = async () => {
    const granted = await requestNotificationPermission();
    setNotifPermission(granted ? 'granted' : 'denied');
    setMessage(
      granted
        ? 'התראות הופעלו — תקבלו עדכון כשהטיימר מסתיים'
        : 'ההתראות נחסמו. אפשר לאפשר אותן בהגדרות הדפדפן.',
    );
  };

  const displayName = savedName || 'שף ביתי';
  const avatarLetter = savedName.trim().charAt(0);

  return (
    <div className='app-shell library-page settings-page'>
      <header className='app-header profile-header'>
        <div>
          <span className='profile-header-kicker'>Recipe OS</span>
          <h1 className='header-title'>הפרופיל שלי</h1>
        </div>
      </header>

      <main className='settings-content profile-content'>
        <section className='profile-identity' aria-labelledby='profile-name'>
          <span className='profile-avatar' aria-hidden='true'>
            {avatarLetter || <IconUser size={32} />}
          </span>
          <div className='profile-identity-copy'>
            <span className='profile-eyebrow'>החשבון המקומי שלי</span>
            <h2 id='profile-name'>{displayName}</h2>
            <p>המתכונים וההעדפות שלך נשמרים במכשיר הזה.</p>
          </div>
        </section>

        <dl className='profile-stats' aria-label='סיכום הפעילות'>
          <div>
            <dd>{stats.added}</dd>
            <dt>הוספתי</dt>
          </div>
          <div>
            <dd>{stats.liked}</dd>
            <dt>אהבתי</dt>
          </div>
          <div>
            <dd>{stats.cooked}</dd>
            <dt>בישלתי</dt>
          </div>
        </dl>

        <section className='settings-section' aria-labelledby='identity-title'>
          <div className='settings-section-row'>
            <span className='settings-row-icon' aria-hidden='true'>
              <IconUser size={22} />
            </span>
            <div className='settings-section-heading'>
              <h2 id='identity-title'>השם שלי</h2>
              <p id='name-help'>
                השם יוצג בברכה במסך הבית. אפשר גם להשאיר אותו ריק.
              </p>
            </div>
          </div>
          <form className='settings-form' onSubmit={saveProfile}>
            <label className='field-label'>
              <span>שם לתצוגה</span>
              <input
                className='field-input'
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setMessage('');
                }}
                aria-describedby='name-help'
                autoComplete='name'
              />
            </label>
            <button type='submit' className='primary-action settings-save'>
              שמירת הפרופיל
            </button>
          </form>
        </section>

        <section className='settings-section' aria-labelledby='appearance-title'>
          <div className='settings-section-heading'>
            <h2 id='appearance-title'>מראה האפליקציה</h2>
            <p>בחרו את המראה שנוח לכם. הבחירה חלה על כל מסכי האפליקציה.</p>
          </div>
          <div
            className='theme-options'
            role='radiogroup'
            aria-labelledby='appearance-title'
          >
            {themeOptions.map((option) => {
              const ThemeIcon = option.icon;
              return (
                <button
                  key={option.value}
                  type='button'
                  className={`theme-option ${theme === option.value ? 'is-active' : ''}`}
                  role='radio'
                  aria-checked={theme === option.value}
                  onClick={() => chooseTheme(option.value)}
                >
                  <ThemeIcon size={22} />
                  <strong>{option.label}</strong>
                  <small>{option.description}</small>
                </button>
              );
            })}
          </div>
        </section>

        <section className='settings-section' aria-labelledby='sounds-title'>
          <div className='settings-section-row'>
            <span className='settings-row-icon' aria-hidden='true'>
              <IconPlay size={22} />
            </span>
            <div className='settings-section-heading'>
              <h2 id='sounds-title'>צלילים באפליקציה</h2>
              <p>צלילי פעולות, ניווט וטיימר. כיבוי הצלילים לא ישפיע על התראות מערכת ורטט.</p>
            </div>
          </div>
          <button
            type='button'
            className={`settings-toggle-btn ${soundsOn ? 'is-on' : ''}`}
            onClick={toggleSounds}
            role='switch'
            aria-checked={soundsOn}
          >
            <span className='settings-toggle-track'>
              <span className='settings-toggle-thumb' />
            </span>
            <span>{soundsOn ? 'פעיל' : 'כבוי'}</span>
          </button>
        </section>

        <section className='settings-section' aria-labelledby='timer-alert-title'>
          <div className='settings-section-row'>
            <span className='settings-row-icon' aria-hidden='true'>
              <IconTimer size={22} />
            </span>
            <div className='settings-section-heading'>
              <h2 id='timer-alert-title'>התראת טיימר</h2>
              <p>
                בחרו איך האפליקציה תודיע כשהטיימר מסתיים.
                {!vibrationSupported && ' המכשיר הזה אינו תומך ברטט מהדפדפן — מומלץ לבחור צליל.'}
              </p>
            </div>
          </div>
          <div
            className='theme-options timer-alert-options'
            role='radiogroup'
            aria-labelledby='timer-alert-title'
          >
            {timerAlertOptions.map((option) => {
              const vibeOnly = option.value === 'vibration';
              const vibeUnsupported = !vibrationSupported && (vibeOnly || option.value === 'sound-vibration');
              return (
                <button
                  key={option.value}
                  type='button'
                  className={`theme-option ${timerAlert === option.value ? 'is-active' : ''} ${vibeUnsupported ? 'unsupported' : ''}`}
                  role='radio'
                  aria-checked={timerAlert === option.value}
                  onClick={() => chooseTimerAlert(option.value)}
                >
                  <IconTimer size={22} />
                  <strong>{option.label}</strong>
                  <small>
                    {vibeUnsupported
                      ? vibeOnly
                        ? 'לא נתמך במכשיר הזה'
                        : 'הרטט לא נתמך — ישתמש בצליל בלבד'
                      : option.description}
                  </small>
                </button>
              );
            })}
          </div>
          <button
            type='button'
            className='secondary-action timer-alert-preview'
            onClick={previewTimerAlert}
          >
            <IconPlay size={18} />
            בדיקת ההתראה
          </button>
        </section>

        {notifSupported && (
          <section className='settings-section' aria-labelledby='notif-title'>
            <div className='settings-section-row'>
              <span className='settings-row-icon' aria-hidden='true'>
                <IconTimer size={22} />
              </span>
              <div className='settings-section-heading'>
                <h2 id='notif-title'>התראות</h2>
                <p>
                  {notifPermission === 'granted'
                    ? 'התראות פעילות — תקבלו עדכון כשהטיימר מסתיים, גם מחוץ לאפליקציה.'
                    : notifPermission === 'denied'
                      ? 'ההתראות חסומות. אפשר לאפשר אותן בהגדרות הדפדפן.'
                      : 'אפשרו התראות כדי לקבל עדכון כשהטיימר מסתיים, גם כשהאפליקציה ברקע.'}
                </p>
              </div>
            </div>
            {notifPermission !== 'granted' && notifPermission !== 'denied' && (
              <button
                type='button'
                className='primary-action settings-save'
                onClick={enableNotifications}
              >
                הפעלת התראות
              </button>
            )}
            {notifPermission === 'granted' && (
              <p className='notif-status-active'>התראות מופעלות</p>
            )}
          </section>
        )}

        <section className='settings-section' aria-labelledby='cooking-title'>
          <div className='settings-section-row'>
            <span className='settings-row-icon' aria-hidden='true'>
              <IconChef size={22} />
            </span>
            <div className='settings-section-heading'>
              <h2 id='cooking-title'>התקדמות בישול</h2>
              <p>
                {session
                  ? session.phase === 'prep'
                    ? 'קיימת הכנה שמורה שאפשר להמשיך ממסך הבית.'
                    : `קיים בישול שמור בשלב ${session.stepIndex + 1}.`
                  : 'אין כרגע התקדמות בישול שמורה.'}
              </p>
            </div>
          </div>
          <button
            type='button'
            className='settings-reset'
            onClick={() => setConfirmReset(true)}
            disabled={!session}
          >
            איפוס התקדמות הבישול
          </button>
          {confirmReset && (
            <div
              className='inline-confirm'
              role='alert'
              onKeyDown={(event) => {
                if (event.key === 'Escape') setConfirmReset(false);
              }}
            >
              <div>
                <strong>לאפס את ההתקדמות?</strong>
                <p>שלב ההכנה או הבישול והטיימר השמור יימחקו מהמכשיר.</p>
              </div>
              <div className='inline-confirm-actions'>
                <button
                  ref={resetConfirmRef}
                  className='danger-action'
                  onClick={resetCookingProgress}
                >
                  איפוס
                </button>
                <button
                  className='cancel-action'
                  onClick={() => setConfirmReset(false)}
                >
                  ביטול
                </button>
              </div>
            </div>
          )}
        </section>

        <section className='settings-note' aria-label='שמירת נתונים'>
          <span aria-hidden='true'>
            <IconInfo size={20} />
          </span>
          <div>
            <strong>הכול נשאר אצלכם</strong>
            <p>
              אין כרגע חשבון ענן. מחיקת נתוני הדפדפן תמחק גם את המתכונים
              וההעדפות המקומיות.
            </p>
          </div>
        </section>

        <p className='settings-status' role='status' aria-live='polite'>
          {message}
        </p>
      </main>

      <BottomNav />
    </div>
  );
}
