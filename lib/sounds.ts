import { vibrate } from './vibration';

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

interface Note {
  freq: number;
  start: number;
  dur: number;
  vol: number;
  type?: OscillatorType;
}

function melody(notes: Note[], context: AudioContext) {
  const t0 = context.currentTime;
  for (const n of notes) {
    const osc = context.createOscillator();
    const gain = context.createGain();
    const t = t0 + n.start;
    osc.type = n.type ?? 'sine';
    osc.frequency.setValueAtTime(n.freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(n.vol, t + 0.01);
    gain.gain.setValueAtTime(n.vol, t + n.dur * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(t);
    osc.stop(t + n.dur + 0.01);
  }
}

function haptic(pattern: number[]) {
  vibrate(pattern);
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
  melody([
    { freq: 523, start: 0,    dur: 0.1,  vol: 0.18 },
    { freq: 659, start: 0.08, dur: 0.1,  vol: 0.22 },
    { freq: 784, start: 0.16, dur: 0.15, vol: 0.25 },
    { freq: 1047, start: 0.26, dur: 0.2, vol: 0.2, type: 'triangle' },
  ], c);
  haptic([40, 30, 60]);
}

export function playStepBack() {
  const c = getContext();
  if (!c) return;
  melody([
    { freq: 784, start: 0,    dur: 0.1,  vol: 0.18 },
    { freq: 659, start: 0.08, dur: 0.1,  vol: 0.2 },
    { freq: 523, start: 0.16, dur: 0.18, vol: 0.22 },
  ], c);
  haptic([40, 30, 60]);
}

export function playTimerStart() {
  const c = getContext();
  if (!c) return;
  melody([
    { freq: 392, start: 0,    dur: 0.12, vol: 0.16 },
    { freq: 494, start: 0.1,  dur: 0.12, vol: 0.18 },
    { freq: 587, start: 0.2,  dur: 0.12, vol: 0.2 },
    { freq: 784, start: 0.3,  dur: 0.25, vol: 0.25 },
    { freq: 784, start: 0.3,  dur: 0.25, vol: 0.12, type: 'triangle' },
  ], c);
  haptic([60, 40, 60, 40, 100]);
}

export function playTimerPause() {
  const c = getContext();
  if (!c) return;
  melody([
    { freq: 659, start: 0,    dur: 0.18, vol: 0.16 },
    { freq: 440, start: 0.15, dur: 0.25, vol: 0.14 },
  ], c);
  haptic([80, 60, 80]);
}

export function playTimerResume() {
  const c = getContext();
  if (!c) return;
  melody([
    { freq: 440, start: 0,    dur: 0.12, vol: 0.16 },
    { freq: 659, start: 0.1,  dur: 0.18, vol: 0.2 },
    { freq: 784, start: 0.22, dur: 0.15, vol: 0.18, type: 'triangle' },
  ], c);
  haptic([50, 30, 50, 30, 80]);
}

export function playTimerCancel() {
  const c = getContext();
  if (!c) return;
  melody([
    { freq: 523, start: 0,    dur: 0.15, vol: 0.14 },
    { freq: 440, start: 0.12, dur: 0.15, vol: 0.12 },
    { freq: 349, start: 0.24, dur: 0.22, vol: 0.1 },
  ], c);
  haptic([60, 80, 120]);
}

export function playAddMinute() {
  const c = getContext();
  if (!c) return;
  melody([
    { freq: 784, start: 0,    dur: 0.08, vol: 0.16 },
    { freq: 988, start: 0.07, dur: 0.12, vol: 0.2 },
  ], c);
  haptic([30, 20, 50]);
}

export function playToggle(opening: boolean) {
  const c = getContext();
  if (!c) return;
  if (opening) {
    melody([
      { freq: 440, start: 0,    dur: 0.08, vol: 0.12 },
      { freq: 587, start: 0.06, dur: 0.08, vol: 0.14 },
      { freq: 740, start: 0.12, dur: 0.12, vol: 0.16 },
    ], c);
  } else {
    melody([
      { freq: 740, start: 0,    dur: 0.08, vol: 0.12 },
      { freq: 587, start: 0.06, dur: 0.08, vol: 0.14 },
      { freq: 440, start: 0.12, dur: 0.12, vol: 0.12 },
    ], c);
  }
  haptic([30]);
}

export function playVoiceStart() {
  const c = getContext();
  if (!c) return;
  melody([
    { freq: 587, start: 0,    dur: 0.08, vol: 0.14 },
    { freq: 784, start: 0.06, dur: 0.08, vol: 0.18 },
    { freq: 988, start: 0.12, dur: 0.1,  vol: 0.22 },
    { freq: 1175, start: 0.2, dur: 0.15, vol: 0.18, type: 'triangle' },
  ], c);
  haptic([40, 30, 40, 30, 60]);
}

export function playVoiceStop() {
  const c = getContext();
  if (!c) return;
  melody([
    { freq: 988, start: 0,    dur: 0.08, vol: 0.14 },
    { freq: 784, start: 0.06, dur: 0.08, vol: 0.12 },
    { freq: 587, start: 0.12, dur: 0.14, vol: 0.1 },
  ], c);
  haptic([50, 40, 30]);
}

export function playVoiceRecognized() {
  const c = getContext();
  if (!c) return;
  melody([
    { freq: 659, start: 0,    dur: 0.06, vol: 0.14, type: 'triangle' },
    { freq: 988, start: 0.05, dur: 0.06, vol: 0.18, type: 'triangle' },
    { freq: 1319, start: 0.1, dur: 0.14, vol: 0.22 },
  ], c);
  haptic([30, 20, 60]);
}

export function playFinish() {
  const c = getContext();
  if (!c) return;
  melody([
    { freq: 523, start: 0,    dur: 0.15, vol: 0.2 },
    { freq: 659, start: 0.12, dur: 0.15, vol: 0.22 },
    { freq: 784, start: 0.24, dur: 0.15, vol: 0.24 },
    { freq: 1047, start: 0.38, dur: 0.35, vol: 0.28 },
    { freq: 523, start: 0.38, dur: 0.35, vol: 0.1, type: 'triangle' },
    { freq: 784, start: 0.38, dur: 0.35, vol: 0.1, type: 'triangle' },
    { freq: 1319, start: 0.6, dur: 0.3,  vol: 0.15, type: 'triangle' },
    { freq: 1568, start: 0.7, dur: 0.25, vol: 0.1, type: 'triangle' },
  ], c);
  haptic([80, 50, 80, 50, 80, 80, 200]);
}

export function playCheckbox() {
  const c = getContext();
  if (!c) return;
  melody([
    { freq: 1200, start: 0,    dur: 0.04, vol: 0.12 },
    { freq: 1800, start: 0.03, dur: 0.06, vol: 0.16 },
    { freq: 2400, start: 0.06, dur: 0.08, vol: 0.12, type: 'triangle' },
  ], c);
  haptic([40]);
}

export function playDismiss() {
  const c = getContext();
  if (!c) return;
  melody([
    { freq: 659, start: 0,    dur: 0.1,  vol: 0.12 },
    { freq: 494, start: 0.08, dur: 0.12, vol: 0.1 },
    { freq: 349, start: 0.16, dur: 0.16, vol: 0.08 },
  ], c);
  haptic([50, 30, 30]);
}

export function playTap() {
  const c = getContext();
  if (!c) return;
  melody([
    { freq: 800, start: 0, dur: 0.05, vol: 0.1 },
    { freq: 1200, start: 0.02, dur: 0.04, vol: 0.08, type: 'triangle' },
  ], c);
  haptic([25]);
}
