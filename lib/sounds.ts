import { vibrate } from './vibration';

// ── Sound IDs ──────────────────────────────────────────────

export type SoundId =
  | 'buttonClick'
  | 'secondaryClick'
  | 'toggle'
  | 'checkboxOn'
  | 'checkboxOff'
  | 'addIngredient'
  | 'removeIngredient'
  | 'saveRecipe'
  | 'favorite'
  | 'unfavorite'
  | 'openModal'
  | 'closeModal'
  | 'swipe'
  | 'navigation'
  | 'success'
  | 'warning'
  | 'error'
  | 'loaded'
  | 'cookingStart'
  | 'nextStep'
  | 'previousStep'
  | 'stepComplete'
  | 'recipeComplete'
  | 'timerStart'
  | 'timerOneMinute'
  | 'timerThirtySeconds'
  | 'timerTick'
  | 'timerFinished'
  | 'timerReminder'
  | 'generalNotification'
  | 'generalReminder'
  | 'shoppingReminder'
  | 'cookingReminder'
  | 'dailyReminder';

// ── Volume categories ──────────────────────────────────────

type SoundCategory = 'ui' | 'cooking' | 'timer' | 'notifications';

const CATEGORY_VOLUME: Record<SoundCategory, number> = {
  ui: 0.3,
  cooking: 0.42,
  timer: 0.55,
  notifications: 0.48,
};

// ── Sound registry ─────────────────────────────────────────

interface SoundEntry {
  path: string;
  category: SoundCategory;
  haptic?: number[];
}

const SOUND_MAP: Record<SoundId, SoundEntry> = {
  buttonClick:         { path: '/sounds/ui/button-click.wav',    category: 'ui', haptic: [40] },
  secondaryClick:      { path: '/sounds/ui/secondary-click.wav', category: 'ui', haptic: [25] },
  toggle:              { path: '/sounds/ui/toggle.wav',          category: 'ui', haptic: [30] },
  checkboxOn:          { path: '/sounds/ui/checkbox-on.wav',     category: 'ui', haptic: [40] },
  checkboxOff:         { path: '/sounds/ui/checkbox-off.wav',    category: 'ui', haptic: [25] },
  addIngredient:       { path: '/sounds/ui/add.wav',             category: 'ui', haptic: [30, 20, 50] },
  removeIngredient:    { path: '/sounds/ui/remove.wav',          category: 'ui', haptic: [50, 30, 30] },
  saveRecipe:          { path: '/sounds/ui/save.wav',            category: 'ui', haptic: [60, 40, 60] },
  favorite:            { path: '/sounds/ui/favorite.wav',        category: 'ui', haptic: [40, 30, 60] },
  unfavorite:          { path: '/sounds/ui/unfavorite.wav',      category: 'ui', haptic: [30] },
  openModal:           { path: '/sounds/ui/open.wav',            category: 'ui', haptic: [30] },
  closeModal:          { path: '/sounds/ui/close.wav',           category: 'ui', haptic: [30] },
  swipe:               { path: '/sounds/ui/swipe.wav',           category: 'ui' },
  navigation:          { path: '/sounds/ui/navigation.wav',      category: 'ui' },
  success:             { path: '/sounds/ui/success.wav',         category: 'ui', haptic: [60, 40, 60, 40, 100] },
  warning:             { path: '/sounds/ui/warning.wav',         category: 'ui', haptic: [80, 60, 80] },
  error:               { path: '/sounds/ui/error.wav',           category: 'ui', haptic: [60, 80, 120] },
  loaded:              { path: '/sounds/ui/loaded.wav',          category: 'ui' },

  cookingStart:        { path: '/sounds/cooking/cooking-start.wav',   category: 'cooking', haptic: [60, 40, 60, 40, 100] },
  nextStep:            { path: '/sounds/cooking/next-step.wav',       category: 'cooking', haptic: [40, 30, 60] },
  previousStep:        { path: '/sounds/cooking/previous-step.wav',   category: 'cooking', haptic: [40, 30, 60] },
  stepComplete:        { path: '/sounds/cooking/step-complete.wav',   category: 'cooking', haptic: [40, 30, 40, 30, 60] },
  recipeComplete:      { path: '/sounds/cooking/recipe-complete.wav', category: 'cooking', haptic: [80, 50, 80, 50, 80, 80, 200] },

  timerStart:          { path: '/sounds/timer/timer-start.wav',    category: 'timer', haptic: [60, 40, 60, 40, 100] },
  timerOneMinute:      { path: '/sounds/timer/one-minute.wav',     category: 'timer', haptic: [80, 60, 80] },
  timerThirtySeconds:  { path: '/sounds/timer/thirty-seconds.wav', category: 'timer', haptic: [80, 60, 80] },
  timerTick:           { path: '/sounds/timer/tick.wav',           category: 'timer' },
  timerFinished:       { path: '/sounds/timer/timer-finished.wav', category: 'timer', haptic: [300, 150, 300, 150, 300, 200, 500] },
  timerReminder:       { path: '/sounds/timer/reminder.wav',       category: 'timer', haptic: [300, 150, 300, 150, 300, 200, 500] },

  generalNotification: { path: '/sounds/notifications/notification.wav', category: 'notifications', haptic: [80, 60, 80] },
  generalReminder:     { path: '/sounds/notifications/reminder.wav',     category: 'notifications', haptic: [80, 60, 80] },
  shoppingReminder:    { path: '/sounds/notifications/shopping.wav',     category: 'notifications', haptic: [80, 60, 80] },
  cookingReminder:     { path: '/sounds/notifications/cooking.wav',      category: 'notifications', haptic: [80, 60, 80] },
  dailyReminder:       { path: '/sounds/notifications/daily.wav',        category: 'notifications', haptic: [80, 60, 80] },
};

// ── Preload list (short, common sounds) ────────────────────

const PRELOAD_IDS: SoundId[] = [
  'buttonClick', 'secondaryClick', 'checkboxOn', 'checkboxOff',
  'toggle', 'nextStep', 'previousStep', 'timerTick',
];

// ── State ──────────────────────────────────────────────────

const STORAGE_KEY = 'recipe-os:sounds-enabled';
const VOLUME_KEY = 'recipe-os:sounds-volume';
const CHANGE_EVENT = 'recipe-os:sounds-changed';

let soundsEnabled: boolean | null = null;
let masterVolume: number | null = null;
const audioCache = new Map<string, HTMLAudioElement>();
let activeInstances = new Map<SoundId, HTMLAudioElement>();
let preloaded = false;

function isSsr(): boolean {
  return typeof window === 'undefined';
}

function readEnabled(): boolean {
  if (isSsr()) return true;
  if (soundsEnabled !== null) return soundsEnabled;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    soundsEnabled = raw === null ? true : JSON.parse(raw) === true;
  } catch {
    soundsEnabled = true;
  }
  return soundsEnabled!;
}

function readVolume(): number {
  if (isSsr()) return 0.7;
  if (masterVolume !== null) return masterVolume;
  try {
    const raw = localStorage.getItem(VOLUME_KEY);
    if (raw !== null) {
      const v = parseFloat(raw);
      masterVolume = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.7;
    } else {
      masterVolume = 0.7;
    }
  } catch {
    masterVolume = 0.7;
  }
  return masterVolume!;
}

// ── Public API ─────────────────────────────────────────────

export function getSoundsEnabled(): boolean {
  return readEnabled();
}

export function setSoundsEnabled(enabled: boolean): void {
  if (isSsr()) return;
  soundsEnabled = enabled;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(enabled));
  } catch {}
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function getSoundsVolume(): number {
  return readVolume();
}

export function setSoundsVolume(volume: number): void {
  if (isSsr()) return;
  masterVolume = Math.max(0, Math.min(1, volume));
  try {
    localStorage.setItem(VOLUME_KEY, JSON.stringify(masterVolume));
  } catch {}
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function subscribeSoundsChange(listener: () => void): () => void {
  if (isSsr()) return () => {};
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === VOLUME_KEY) {
      soundsEnabled = null;
      masterVolume = null;
      listener();
    }
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener('storage', handleStorage);
  };
}

export function preloadSounds(): void {
  if (isSsr() || preloaded) return;
  preloaded = true;
  for (const id of PRELOAD_IDS) {
    const entry = SOUND_MAP[id];
    if (!audioCache.has(entry.path)) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = entry.path;
      audioCache.set(entry.path, audio);
    }
  }
}

export function playSound(id: SoundId): void {
  if (isSsr() || !readEnabled()) return;

  const entry = SOUND_MAP[id];
  if (!entry) return;

  if (entry.haptic) vibrate(entry.haptic);

  const vol = readVolume() * CATEGORY_VOLUME[entry.category];

  let audio = audioCache.get(entry.path);
  if (audio) {
    audio.currentTime = 0;
    audio.volume = vol;
    audio.play().catch(() => {});
  } else {
    audio = new Audio(entry.path);
    audio.volume = vol;
    audioCache.set(entry.path, audio);
    audio.play().catch(() => {});
  }

  activeInstances.set(id, audio);
}

export function stopSound(id: SoundId): void {
  const audio = activeInstances.get(id);
  if (!audio) return;
  audio.pause();
  audio.currentTime = 0;
  activeInstances.delete(id);
}

export function stopAllSounds(): void {
  for (const [id, audio] of activeInstances) {
    audio.pause();
    audio.currentTime = 0;
    activeInstances.delete(id);
  }
}

// ── Priming (for iOS autoplay restrictions) ────────────────

let primed = false;

export function prime(): void {
  if (isSsr() || primed) return;
  primed = true;
  preloadSounds();
  const audio = new Audio();
  audio.volume = 0.0001;
  audio.src = SOUND_MAP.buttonClick.path;
  audio.play().then(() => audio.pause()).catch(() => {});
}

// ── Legacy-compatible named exports ────────────────────────

export function playStepNext()       { playSound('nextStep'); }
export function playStepBack()       { playSound('previousStep'); }
export function playTimerStart()     { playSound('timerStart'); }
export function playTimerPause()     { playSound('secondaryClick'); }
export function playTimerResume()    { playSound('timerStart'); }
export function playTimerCancel()    { playSound('closeModal'); }
export function playAddMinute()      { playSound('secondaryClick'); }
export function playToggle(_opening: boolean) { playSound('toggle'); }
export function playVoiceStart()     { playSound('openModal'); }
export function playVoiceStop()      { playSound('closeModal'); }
export function playVoiceRecognized(){ playSound('success'); }
export function playFinish()         { playSound('recipeComplete'); }
export function playCheckbox()       { playSound('checkboxOn'); }
export function playDismiss()        { playSound('closeModal'); }
export function playTap()            { playSound('buttonClick'); }
