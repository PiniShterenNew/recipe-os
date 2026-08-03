type AudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as AudioWindow;
  const Ctor = window.AudioContext ?? w.webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx || ctx.state === 'closed') ctx = new Ctor();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx.state === 'running' ? ctx : null;
}

function tone(
  frequency: number,
  duration: number,
  volume: number,
  type: OscillatorType,
  offset: number,
  context: AudioContext,
) {
  const osc = context.createOscillator();
  const gain = context.createGain();
  const t = context.currentTime + offset;
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain);
  gain.connect(context.destination);
  osc.start(t);
  osc.stop(t + duration + 0.01);
}

export function prime() {
  const c = getContext();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  g.gain.value = 0.0001;
  osc.connect(g);
  g.connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + 0.01);
}

export function playStepNext() {
  const c = getContext();
  if (!c) return;
  tone(660, 0.08, 0.13, 'sine', 0, c);
  tone(880, 0.1, 0.16, 'sine', 0.06, c);
  haptic([12]);
}

export function playStepBack() {
  const c = getContext();
  if (!c) return;
  tone(660, 0.08, 0.12, 'sine', 0, c);
  tone(520, 0.1, 0.14, 'sine', 0.06, c);
  haptic([12]);
}

export function playTimerStart() {
  const c = getContext();
  if (!c) return;
  tone(440, 0.08, 0.12, 'triangle', 0, c);
  tone(660, 0.08, 0.14, 'triangle', 0.08, c);
  tone(880, 0.12, 0.18, 'triangle', 0.16, c);
  haptic([15, 40, 15]);
}

export function playTimerPause() {
  const c = getContext();
  if (!c) return;
  tone(660, 0.12, 0.1, 'sine', 0, c);
  tone(440, 0.16, 0.08, 'sine', 0.1, c);
  haptic([10]);
}

export function playTimerResume() {
  const c = getContext();
  if (!c) return;
  tone(520, 0.08, 0.1, 'sine', 0, c);
  tone(660, 0.1, 0.14, 'sine', 0.06, c);
  haptic([10, 30, 10]);
}

export function playTimerCancel() {
  const c = getContext();
  if (!c) return;
  tone(520, 0.12, 0.1, 'triangle', 0, c);
  tone(380, 0.18, 0.08, 'triangle', 0.1, c);
  haptic([8]);
}

export function playAddMinute() {
  const c = getContext();
  if (!c) return;
  tone(780, 0.06, 0.1, 'sine', 0, c);
  tone(880, 0.08, 0.12, 'sine', 0.05, c);
  haptic([8]);
}

export function playToggle(opening: boolean) {
  const c = getContext();
  if (!c) return;
  if (opening) {
    tone(600, 0.06, 0.06, 'sine', 0, c);
    tone(720, 0.06, 0.08, 'sine', 0.04, c);
  } else {
    tone(720, 0.06, 0.06, 'sine', 0, c);
    tone(600, 0.06, 0.08, 'sine', 0.04, c);
  }
}

export function playVoiceStart() {
  const c = getContext();
  if (!c) return;
  tone(440, 0.06, 0.1, 'sine', 0, c);
  tone(660, 0.06, 0.12, 'sine', 0.05, c);
  tone(880, 0.08, 0.14, 'sine', 0.1, c);
  haptic([12, 30, 12]);
}

export function playVoiceStop() {
  const c = getContext();
  if (!c) return;
  tone(880, 0.06, 0.1, 'sine', 0, c);
  tone(660, 0.06, 0.08, 'sine', 0.05, c);
  tone(440, 0.08, 0.06, 'sine', 0.1, c);
  haptic([8]);
}

export function playVoiceRecognized() {
  const c = getContext();
  if (!c) return;
  tone(660, 0.05, 0.1, 'triangle', 0, c);
  tone(990, 0.1, 0.14, 'triangle', 0.04, c);
  haptic([15]);
}

export function playFinish() {
  const c = getContext();
  if (!c) return;
  tone(523, 0.12, 0.16, 'sine', 0, c);
  tone(659, 0.12, 0.18, 'sine', 0.12, c);
  tone(784, 0.12, 0.2, 'sine', 0.24, c);
  tone(1047, 0.2, 0.22, 'sine', 0.36, c);
  haptic([15, 40, 15, 40, 25]);
}

export function playCheckbox() {
  const c = getContext();
  if (!c) return;
  tone(880, 0.04, 0.08, 'sine', 0, c);
  tone(1100, 0.06, 0.1, 'sine', 0.03, c);
  haptic([8]);
}

export function playDismiss() {
  const c = getContext();
  if (!c) return;
  tone(600, 0.08, 0.08, 'sine', 0, c);
  tone(480, 0.1, 0.06, 'sine', 0.06, c);
  haptic([6]);
}

export function playTap() {
  const c = getContext();
  if (!c) return;
  tone(700, 0.03, 0.06, 'sine', 0, c);
  haptic([5]);
}

function haptic(pattern: number[]) {
  if ('vibrate' in navigator) navigator.vibrate(pattern);
}
