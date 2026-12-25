// Runs inside the offline worker, before its own rules (`importScripts` in vite.config.ts).
// The app card with the icon addresses comes from the network first. From the offline storage
// a phone would get the old card, and the old icon, the first time it opens a new version.
self.addEventListener('fetch', (event) => {
  if (event.request.destination !== 'manifest') return;
  event.respondWith(fetch(event.request, { cache: 'no-cache' }).catch(() => caches.match(event.request, { ignoreSearch: true })));
});
