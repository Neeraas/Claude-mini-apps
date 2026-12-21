// Lagrer hele kabalen på enheten, slik at den virker uten internett.
// Øk VERSJON når filene endres, så henter iPaden/iPhonen den nye utgaven neste gang den er på nett.
const VERSJON = 'kabal-v21';
const FILER = [
  './',
  'index.html',
  'manifest.webmanifest',
  'solver.js',
  'idiot.js',
  'decks.js',
  'decks-art.js',
  'fonts/ah-400.woff2',
  'fonts/ah-700.woff2',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'img/a-0.webp',
  'img/a-1.webp',
  'img/a-2.webp',
  'img/a-3.webp',
  'img/b-0.webp',
  'img/b-1.webp',
  'img/b-2.webp',
  'img/b-3.webp',
  'img/b-4.webp',
  'img/b-5.webp',
  'img/j-0.webp',
  'img/j-1.webp',
  'img/j-2.webp',
  'img/j-3.webp',
  'img/k-0.webp',
  'img/k-1.webp',
  'img/k-2.webp',
  'img/k-3.webp',
  'img/q-0.webp',
  'img/q-1.webp',
  'img/q-2.webp',
  'img/q-3.webp'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSJON).then(c => c.addAll(FILER)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSJON).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(e.request).catch(() =>
        e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()
      );
    })
  );
});
