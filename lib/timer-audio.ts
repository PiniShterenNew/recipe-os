import { vibrate, stopVibration } from './vibration';
import { playSound, stopSound, getSoundsEnabled, getSoundsVolume } from './sounds';

let repeatingAlarmInterval: ReturnType<typeof setInterval> | null = null;
let reminderCount = 0;
const MAX_REMINDERS = 20;

export async function primeTimerAudio() {
  // No longer needs a separate AudioContext — priming is handled by sounds.ts
}

export async function playTimerAlertSound(): Promise<boolean> {
  if (!getSoundsEnabled()) return false;
  try {
    playSound('timerFinished');
    return true;
  } catch {
    return false;
  }
}

export function startRepeatingAlarm() {
  stopRepeatingAlarm();
  reminderCount = 0;

  playSound('timerFinished');
  vibrate([300, 150, 300, 150, 300, 200, 500]);

  repeatingAlarmInterval = setInterval(() => {
    reminderCount++;
    if (reminderCount >= MAX_REMINDERS) {
      stopRepeatingAlarm();
      return;
    }
    playSound('timerReminder');
    vibrate([300, 150, 300, 150, 300, 200, 500]);
  }, 5000);
}

export function stopRepeatingAlarm() {
  if (repeatingAlarmInterval !== null) {
    clearInterval(repeatingAlarmInterval);
    repeatingAlarmInterval = null;
  }
  reminderCount = 0;
  stopSound('timerFinished');
  stopSound('timerReminder');
  stopVibration();
}
