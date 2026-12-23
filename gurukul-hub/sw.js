// Gurukul Hub Service Worker — Offline-ready App Shell Caching for PWA / PWABuilder
// Never caches Firebase Auth, Cloud Firestore, Firebase Storage, or gstatic CDN requests.
const CACHE_NAME = 'gurukul-hub-v4';

const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/styles/main.css',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/js/firebase-config.js',
  '/js/firebase.js',
  '/js/app.js',
  '/js/icons.js',
  '/js/utils.js',
  '/js/store.js',
  '/js/ai-solver.js',
  '/js/pages/auth.js',
  '/js/pages/dashboards.js',
  '/js/pages/classroom.js',
  '/js/pages/vault.js',
  '/js/pages/ai-doubt.js',
  '/js/pages/inbox.js',
  '/js/pages/notices.js',
  '/js/pages/admin.js',
];

const BYPASS_HOSTS = [
  'gstatic.com',
  'googleapis.com',
  'firebaseio.com',
  'firebaseapp.com',
  'firebasestorage.app',
  'google.com',
  'googleusercontent.com',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);

  // Never intercept cross-origin or Firebase/Auth/Firestore/Storage/gstatic requests
  if (reqUrl.origin !== self.location.origin) return;
  if (BYPASS_HOSTS.some((h) => reqUrl.hostname.endsWith(h))) return;

  // Network-first for navigation requests so updates load immediately when online
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone));
          return response;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Stale-while-revalidate for local static app-shell assets
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
