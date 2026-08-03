const CACHE_NAME = "recipe-os-v2";

const PRECACHE_URLS = [
  "/",
  "/manifest.json",
  "/assets/recipe/curry-hero.png",
  "/assets/recipe/coconut-milk.png",
  "/assets/recipe/green-curry-paste.png",
];

let scheduledTimerId = null;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || !data.type) return;

  if (data.type === "SCHEDULE_TIMER_ALARM") {
    if (scheduledTimerId) clearTimeout(scheduledTimerId);

    const delay = data.dueAt - Date.now();
    if (delay <= 0) {
      showTimerDoneNotification(data.recipeTitle, data.stepNumber);
      return;
    }

    scheduledTimerId = setTimeout(() => {
      scheduledTimerId = null;
      showTimerDoneNotification(data.recipeTitle, data.stepNumber);
    }, delay);
  }

  if (data.type === "CANCEL_TIMER_ALARM") {
    if (scheduledTimerId) {
      clearTimeout(scheduledTimerId);
      scheduledTimerId = null;
    }
    self.registration.getNotifications({ tag: "timer-active" }).then((notifications) => {
      notifications.forEach((n) => n.close());
    });
  }

  if (data.type === "CLEAR_NOTIFICATIONS") {
    const tags = data.tags || ["timer-active", "timer-complete"];
    tags.forEach((tag) => {
      self.registration.getNotifications({ tag }).then((notifications) => {
        notifications.forEach((n) => n.close());
      });
    });
  }
});

function showTimerDoneNotification(recipeTitle, stepNumber) {
  const title = "⏰ הטיימר הסתיים!";
  const body = `${recipeTitle} — שלב ${stepNumber}\nהגיע הזמן לחזור למטבח`;

  self.registration.showNotification(title, {
    body,
    icon: "/icons/icon-192.svg",
    badge: "/icons/icon-192.svg",
    tag: "timer-complete",
    requireInteraction: true,
    vibrate: [300, 150, 300, 150, 300, 200, 500],
    actions: [
      { action: "open", title: "פתח את המתכון" },
      { action: "dismiss", title: "הבנתי" },
    ],
    data: { type: "timer-complete" },
  });
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  if (event.action === "dismiss") return;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.visibilityState === "visible") {
          return client.focus();
        }
      }
      if (clientList.length > 0) {
        return clientList[0].focus();
      }
      return self.clients.openWindow("/");
    })
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  if (event.request.headers.get("accept")?.includes("text/html")) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || caches.match("/")))
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
