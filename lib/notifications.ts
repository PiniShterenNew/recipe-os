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

export async function showTimerCompleteNotification(
  recipeTitle: string,
  stepNumber: number,
): Promise<void> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return;

  const registration = await navigator.serviceWorker?.ready;
  if (registration) {
    await registration.showNotification('הטיימר הסתיים!', {
      body: `${recipeTitle} — שלב ${stepNumber}`,
      icon: '/icons/icon-192.svg',
      badge: '/icons/icon-192.svg',
      tag: 'timer-complete',
      requireInteraction: true,
      vibrate: [300, 150, 300, 150, 300],
      data: { type: 'timer-complete' },
    } as NotificationOptions);
  } else {
    new Notification('הטיימר הסתיים!', {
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

  const registration = await navigator.serviceWorker?.ready;
  if (registration) {
    await registration.showNotification('טיימר פעיל', {
      body: `${recipeTitle} — שלב ${stepNumber} · ${timeStr}`,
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

  const registration = await navigator.serviceWorker?.ready;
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
  navigator.serviceWorker?.ready.then((registration) => {
    registration.getNotifications({ tag: 'timer-active' }).then((notifications) => {
      notifications.forEach((n) => n.close());
    });
    registration.getNotifications({ tag: 'timer-complete' }).then((notifications) => {
      notifications.forEach((n) => n.close());
    });
  });
}
