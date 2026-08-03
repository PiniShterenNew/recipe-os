let supported: boolean | null = null;

export function isVibrationSupported(): boolean {
  if (supported !== null) return supported;
  if (typeof navigator === 'undefined' || !('vibrate' in navigator)) {
    supported = false;
    return false;
  }
  try {
    supported = navigator.vibrate(0) !== false;
  } catch {
    supported = false;
  }
  return supported;
}

export function vibrate(pattern: number | number[]): boolean {
  if (!isVibrationSupported()) return false;
  try {
    return navigator.vibrate(pattern);
  } catch {
    return false;
  }
}

export function stopVibration(): void {
  if (!isVibrationSupported()) return;
  try {
    navigator.vibrate(0);
  } catch {}
}
