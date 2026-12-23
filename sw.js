const CACHE_NAME = 'vidyasetu-v2';

self.addEventListener('install', () => {
  self.skipWaiting(); // Turant naya version activate kare
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim(); // Open tabs par bhi turant apply kare
});
