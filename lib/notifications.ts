export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | null {
  if (!isNotificationSupported()) return null;
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!isNotificationSupported()) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
}

async function getSWRegistration(): Promise<ServiceWorkerRegistration | undefined> {
  return navigator.serviceWorker?.ready;
}

function postToSW(message: Record<string, unknown>): void {
  navigator.serviceWorker?.ready.then((registration) => {
    registration.active?.postMessage(message);
  });
}

export function scheduleTimerAlarm(
  dueAt: number,
  recipeTitle: string,
  stepNumber: number,
): void {
  postToSW({
    type: 'SCHEDULE_TIMER_ALARM',
    dueAt,
    recipeTitle,
    stepNumber,
  });
}

export function cancelTimerAlarm(): void {
  postToSW({ type: 'CANCEL_TIMER_ALARM' });
}

export async function showTimerCompleteNotification(
  recipeTitle: string,
  stepNumber: number,
): Promise<void> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return;

  const registration = await getSWRegistration();
  if (registration) {
    await registration.showNotification('⏰ הטיימר הסתיים!', {
      body: `${recipeTitle} — שלב ${stepNumber}\nהגיע הזמן לחזור למטבח`,
      icon: '/icons/icon-192.svg',
      badge: '/icons/icon-192.svg',
      tag: 'timer-complete',
      requireInteraction: true,
      vibrate: [300, 150, 300, 150, 300, 200, 500],
      data: { type: 'timer-complete' },
    } as NotificationOptions);
  } else {
    new Notification('⏰ הטיימר הסתיים!', {
      body: `${recipeTitle} — שלב ${stepNumber}`,
      icon: '/icons/icon-192.svg',
      tag: 'timer-complete',
    });
  }
}

export async function showCookingActiveNotification(
  recipeTitle: string,
  stepNumber: number,
  remainingSeconds: number,
): Promise<void> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return;

  const minutes = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const timeStr = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const registration = await getSWRegistration();
  if (registration) {
    await registration.showNotification(`⏱ ${timeStr} — ${recipeTitle}`, {
      body: `שלב ${stepNumber} · הטיימר רץ`,
      icon: '/icons/icon-192.svg',
      badge: '/icons/icon-192.svg',
      tag: 'timer-active',
      silent: true,
      data: { type: 'timer-active' },
    });
  }
}

export async function showCookingFinishedNotification(
  recipeTitle: string,
): Promise<void> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return;

  const registration = await getSWRegistration();
  if (registration) {
    await registration.showNotification('בתיאבון! 🎉', {
      body: `סיימתם להכין ${recipeTitle}`,
      icon: '/icons/icon-192.svg',
      badge: '/icons/icon-192.svg',
      tag: 'cooking-finished',
      data: { type: 'cooking-finished' },
    });
  } else {
    new Notification('בתיאבון! 🎉', {
      body: `סיימתם להכין ${recipeTitle}`,
      icon: '/icons/icon-192.svg',
      tag: 'cooking-finished',
    });
  }
}

export function clearTimerNotifications(): void {
  postToSW({ type: 'CLEAR_NOTIFICATIONS', tags: ['timer-active', 'timer-complete'] });
}
