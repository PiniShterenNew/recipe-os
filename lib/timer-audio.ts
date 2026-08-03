type AudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

let timerAudioContext: AudioContext | null = null;
let primed = false;
let repeatingAlarmInterval: ReturnType<typeof setInterval> | null = null;

export async function primeTimerAudio() {
  if (typeof window === 'undefined') return null;
  const browserWindow = window as AudioWindow;
  const AudioContextConstructor =
    window.AudioContext ?? browserWindow.webkitAudioContext;
  if (!AudioContextConstructor) return null;

  try {
    if (!timerAudioContext || timerAudioContext.state === 'closed') {
      timerAudioContext = new AudioContextConstructor();
      primed = false;
    }
    if (timerAudioContext.state === 'suspended') {
      await timerAudioContext.resume();
    }
    if (!primed && timerAudioContext.state === 'running') {
      const oscillator = timerAudioContext.createOscillator();
      const gain = timerAudioContext.createGain();
      gain.gain.value = 0.0001;
      oscillator.connect(gain);
      gain.connect(timerAudioContext.destination);
      oscillator.start();
      oscillator.stop(timerAudioContext.currentTime + 0.01);
      primed = true;
    }
    return timerAudioContext;
  } catch {
    return null;
  }
}

function alarmNote(
  context: AudioContext,
  freq: number,
  start: number,
  dur: number,
  vol: number,
  type: OscillatorType = 'sine',
) {
  const osc = context.createOscillator();
  const gain = context.createGain();
  const t = context.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.015);
  gain.gain.setValueAtTime(vol, t + dur * 0.65);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(context.destination);
  osc.start(t);
  osc.stop(t + dur + 0.01);
}

export async function playTimerAlertSound() {
  const context = await primeTimerAudio();
  if (!context || context.state !== 'running') return false;

  try {
    // Melodic alarm — iPhone Radar-style two-phrase pattern
    alarmNote(context, 880,  0,    0.15, 0.28);
    alarmNote(context, 1047, 0.14, 0.15, 0.3);
    alarmNote(context, 1175, 0.28, 0.15, 0.32);
    alarmNote(context, 1319, 0.42, 0.22, 0.34);

    alarmNote(context, 1175, 0.65, 0.12, 0.3);
    alarmNote(context, 1047, 0.77, 0.12, 0.28);
    alarmNote(context, 880,  0.89, 0.15, 0.26);
    alarmNote(context, 1047, 1.05, 0.2,  0.3);

    alarmNote(context, 440,  0,    0.5,  0.08, 'triangle');
    alarmNote(context, 523,  0.5,  0.5,  0.08, 'triangle');

    return true;
  } catch {
    return false;
  }
}

export function startRepeatingAlarm() {
  stopRepeatingAlarm();
  playTimerAlertSound();
  if ('vibrate' in navigator) {
    navigator.vibrate([300, 150, 300, 150, 300, 200, 500]);
  }
  repeatingAlarmInterval = setInterval(() => {
    playTimerAlertSound();
    if ('vibrate' in navigator) {
      navigator.vibrate([300, 150, 300, 150, 300, 200, 500]);
    }
  }, 2500);
}

export function stopRepeatingAlarm() {
  if (repeatingAlarmInterval !== null) {
    clearInterval(repeatingAlarmInterval);
    repeatingAlarmInterval = null;
  }
  if ('vibrate' in navigator) navigator.vibrate(0);
}
