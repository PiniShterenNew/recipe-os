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

export async function playTimerAlertSound() {
  const context = await primeTimerAudio();
  if (!context || context.state !== 'running') return false;

  try {
    const startAt = context.currentTime;
    const notes = [
      { delay: 0, frequency: 880 },
      { delay: 0.28, frequency: 1040 },
      { delay: 0.56, frequency: 880 },
    ];

    notes.forEach(({ delay, frequency }) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const noteStart = startAt + delay;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, noteStart);
      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(0.24, noteStart + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.2);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + 0.22);
    });
    return true;
  } catch {
    return false;
  }
}

export function startRepeatingAlarm() {
  stopRepeatingAlarm();
  playTimerAlertSound();
  repeatingAlarmInterval = setInterval(() => {
    playTimerAlertSound();
    if ('vibrate' in navigator) navigator.vibrate([250, 120, 250]);
  }, 3000);
}

export function stopRepeatingAlarm() {
  if (repeatingAlarmInterval !== null) {
    clearInterval(repeatingAlarmInterval);
    repeatingAlarmInterval = null;
  }
}
