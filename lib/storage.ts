const KEYS = {
  onboarded: 'recipe-os:onboarded',
  favorites: 'recipe-os:favorites',
  recentlyCooked: 'recipe-os:recently-cooked',
  userName: 'recipe-os:user-name',
  cookingSession: 'recipe-os:cooking-session',
  themePreference: 'recipe-os:theme-preference',
  timerAlertPreference: 'recipe-os:timer-alert-preference',
  keepScreenAwake: 'recipe-os:keep-screen-awake',
} as const;

const FAVORITES_CHANGE_EVENT = 'recipe-os:favorites-changed';
const THEME_CHANGE_EVENT = 'recipe-os:theme-changed';
const COOKING_SESSION_CHANGE_EVENT = 'recipe-os:cooking-session-changed';
const TIMER_PREFERENCE_CHANGE_EVENT = 'recipe-os:timer-preference-changed';
const KEEP_AWAKE_CHANGE_EVENT = 'recipe-os:keep-awake-changed';

export type ThemePreference = 'dark' | 'light' | 'system';
export type TimerAlertPreference = 'sound-vibration' | 'sound' | 'vibration';

export type StoredCookingTimer = {
  recipeId: string;
  stepIndex: number;
  durationSeconds: number;
  remainingSeconds: number;
  startedAt: number;
  dueAt: number;
  status: 'running' | 'paused';
};

export type CookingSession = {
  version: 2;
  recipeId: string;
  phase: 'prep' | 'cooking';
  selectedServings: number | null;
  checkedIngredientIds: string[];
  stepIndex: number;
  timer: StoredCookingTimer | null;
  updatedAt: number;
};

export type CookingSessionInput = Omit<CookingSession, 'version' | 'updatedAt'>;

function get<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function set(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function isOnboarded(): boolean {
  return get(KEYS.onboarded, false);
}

export function setOnboarded() {
  set(KEYS.onboarded, true);
}

export function getUserName(): string {
  return get(KEYS.userName, '');
}

export function setUserName(name: string) {
  set(KEYS.userName, name);
}

export function getThemePreference(): ThemePreference {
  const preference = get<ThemePreference>(KEYS.themePreference, 'dark');
  return preference === 'light' || preference === 'system'
    ? preference
    : 'dark';
}

export function applyThemePreference(preference: ThemePreference) {
  if (typeof window === 'undefined') return;
  const resolved =
    preference === 'system'
      ? window.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark'
      : preference;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.themePreference = preference;
  document.documentElement.style.colorScheme = resolved;
  document
    .querySelector('meta[name=theme-color]')
    ?.setAttribute('content', resolved === 'light' ? '#f5f2ea' : '#0a0d0c');
}

export function setThemePreference(preference: ThemePreference) {
  set(KEYS.themePreference, preference);
  applyThemePreference(preference);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT));
  }
}

export function subscribeThemePreference(listener: () => void) {
  if (typeof window === 'undefined') return () => undefined;
  const handleStorage = (event: StorageEvent) => {
    if (event.key === KEYS.themePreference) listener();
  };
  window.addEventListener(THEME_CHANGE_EVENT, listener);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, listener);
    window.removeEventListener('storage', handleStorage);
  };
}

export function getTimerAlertPreference(): TimerAlertPreference {
  const preference = get<TimerAlertPreference>(
    KEYS.timerAlertPreference,
    'sound-vibration',
  );
  return preference === 'sound' || preference === 'vibration'
    ? preference
    : 'sound-vibration';
}

export function setTimerAlertPreference(
  preference: TimerAlertPreference,
) {
  set(KEYS.timerAlertPreference, preference);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(TIMER_PREFERENCE_CHANGE_EVENT));
  }
}

export function subscribeTimerAlertPreference(listener: () => void) {
  if (typeof window === 'undefined') return () => undefined;
  const handleStorage = (event: StorageEvent) => {
    if (event.key === KEYS.timerAlertPreference) listener();
  };
  window.addEventListener(TIMER_PREFERENCE_CHANGE_EVENT, listener);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(TIMER_PREFERENCE_CHANGE_EVENT, listener);
    window.removeEventListener('storage', handleStorage);
  };
}

export function getKeepScreenAwake(): boolean {
  return get(KEYS.keepScreenAwake, true);
}

export function setKeepScreenAwake(keepAwake: boolean) {
  set(KEYS.keepScreenAwake, keepAwake);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(KEEP_AWAKE_CHANGE_EVENT));
  }
}

export function subscribeKeepScreenAwake(listener: () => void) {
  if (typeof window === 'undefined') return () => undefined;
  const handleStorage = (event: StorageEvent) => {
    if (event.key === KEYS.keepScreenAwake) listener();
  };
  window.addEventListener(KEEP_AWAKE_CHANGE_EVENT, listener);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(KEEP_AWAKE_CHANGE_EVENT, listener);
    window.removeEventListener('storage', handleStorage);
  };
}

export function getFavorites(): string[] {
  return get<string[]>(KEYS.favorites, []);
}

export function toggleFavorite(recipeId: string): string[] {
  const current = getFavorites();
  const next = current.includes(recipeId)
    ? current.filter((id) => id !== recipeId)
    : [...current, recipeId];
  set(KEYS.favorites, next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(FAVORITES_CHANGE_EVENT));
  }
  return next;
}

export function subscribeFavorites(listener: () => void) {
  if (typeof window === 'undefined') return () => undefined;

  const handleStorage = (event: StorageEvent) => {
    if (event.key === KEYS.favorites) listener();
  };
  window.addEventListener(FAVORITES_CHANGE_EVENT, listener);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(FAVORITES_CHANGE_EVENT, listener);
    window.removeEventListener('storage', handleStorage);
  };
}

export function isFavorite(recipeId: string): boolean {
  return getFavorites().includes(recipeId);
}

export function getRecentlyCooked(): string[] {
  return get<string[]>(KEYS.recentlyCooked, []);
}

export function markCooked(recipeId: string) {
  const current = getRecentlyCooked().filter((id) => id !== recipeId);
  current.unshift(recipeId);
  set(KEYS.recentlyCooked, current.slice(0, 10));
}

export function getCookingSession(): CookingSession | null {
  const session = get<Partial<CookingSession> | null>(KEYS.cookingSession, null);
  if (
    !session ||
    typeof session.recipeId !== 'string' ||
    !Number.isInteger(session.stepIndex)
  ) {
    return null;
  }
  return {
    version: 2,
    recipeId: session.recipeId,
    phase: session.phase === 'prep' ? 'prep' : 'cooking',
    selectedServings:
      typeof session.selectedServings === 'number' &&
      Number.isFinite(session.selectedServings) &&
      session.selectedServings > 0
        ? session.selectedServings
        : null,
    checkedIngredientIds: Array.isArray(session.checkedIngredientIds)
      ? session.checkedIngredientIds.filter(
          (id): id is string => typeof id === 'string',
        )
      : [],
    stepIndex: session.stepIndex as number,
    timer: session.timer ?? null,
    updatedAt:
      typeof session.updatedAt === 'number' ? session.updatedAt : Date.now(),
  };
}

export function saveCookingSession(session: CookingSessionInput) {
  set(KEYS.cookingSession, {
    ...session,
    version: 2,
    updatedAt: Date.now(),
  });
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(COOKING_SESSION_CHANGE_EVENT));
  }
}

export function clearCookingSession() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(KEYS.cookingSession);
  } catch {}
  window.dispatchEvent(new CustomEvent(COOKING_SESSION_CHANGE_EVENT));
}

export function subscribeCookingSession(listener: () => void) {
  if (typeof window === 'undefined') return () => undefined;
  const handleStorage = (event: StorageEvent) => {
    if (event.key === KEYS.cookingSession) listener();
  };
  window.addEventListener(COOKING_SESSION_CHANGE_EVENT, listener);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(COOKING_SESSION_CHANGE_EVENT, listener);
    window.removeEventListener('storage', handleStorage);
  };
}
