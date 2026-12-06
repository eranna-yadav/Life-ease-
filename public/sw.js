/* LIFE-EASE service worker – powers the Offline Lifeline.
 * - Caches the app shell and built assets so saved contacts, routines,
 *   guides and notes (stored on-device) remain usable without internet.
 * - Shows push notifications sent through Firebase Cloud Messaging.
 * Cloud AI and remote notifications still need an internet connection. */
const CACHE = 'life-ease-v2';
const SHELL = ['/', '/index.html', '/icon.svg', '/manifest.webmanifest',
  ...['lion', 'panda', 'unicorn', 'tiger', 'frog', 'monkey', 'fox', 'rabbit', 'rocket', 'soccer', 'old-woman', 'old-man', 'older-person', 'cherry-blossom', 'sunflower', 'lotus', 'dove', 'herb', 'woman', 'man', 'person', 'woman-health-worker', 'home', 'green-heart', 'happy', 'sad', 'worried', 'lonely', 'scared', 'angry', 'confused', 'stressed'].map((n) => `/emoji3d/${n}.webp`)];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Never cache API / Firebase / AI traffic.
  if (url.hostname.includes('googleapis.com') && !url.hostname.startsWith('fonts')) return;
  if (url.hostname.includes('cloudfunctions.net') || url.hostname.includes('firebaseio.com') || url.pathname.startsWith('/__')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('/index.html', copy));
          return res;
        })
        .catch(() => caches.match('/index.html')),
    );
    return;
  }

  const cacheable = url.origin === self.location.origin || url.hostname.startsWith('fonts.g');
  if (!cacheable) return;
  event.respondWith(
    caches.match(req).then((hit) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || network;
    }),
  );
});

self.addEventListener('push', (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (e) { payload = { notification: { title: 'LIFE-EASE', body: event.data && event.data.text() } }; }
  const n = payload.notification || payload.data || {};
  event.waitUntil(
    self.registration.showNotification(n.title || 'LIFE-EASE', {
      body: n.body || '',
      icon: '/icon.svg',
      badge: '/icon.svg',
      data: { url: (payload.data && payload.data.url) || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
      for (const w of wins) { if ('focus' in w) { w.navigate(url); return w.focus(); } }
      return self.clients.openWindow(url);
    }),
  );
});
