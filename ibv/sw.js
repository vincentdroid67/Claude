'use strict';
/* Legt alle Dateien auf dem Gerät ab. bauen.js setzt Fassung und Dateiliste ein.
   Eine neue Fassung lädt im Hintergrund und gilt ab dem nächsten Start. So stört sie keine Probe. */
const SPEICHER = 'ibv-FASSUNG', DATEIEN = [/*DATEIEN*/];

self.addEventListener('install', e => e.waitUntil(
  caches.open(SPEICHER).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting())));

/* Auf derselben Adresse liegen auch andere Apps. Nur eigene alte Speicher löschen. */
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('ibv-') && n !== SPEICHER).map(n => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const frage = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(SPEICHER).then(c => c.match(frage, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
