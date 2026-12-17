// Cache the offline notice and its artwork together so the board works offline.
const cacheName = 'wt-offline-2';
const offlineAssets = ['/offline.html', '/styles/error-pages.css', '/favicon.svg'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(offlineAssets)));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.delete('wt-offline-1'));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.open(cacheName).then(cache => cache.match('/offline.html'))));
  } else if (offlineAssets.includes(url.pathname)) {
    event.respondWith(fetch(request).catch(() => caches.open(cacheName).then(cache => cache.match(url.pathname))));
  }
});
