// Lagrer hele kabalen på enheten, slik at den virker uten internett.
// Øk VERSJON når filene endres, så henter iPaden den nye utgaven neste gang den er på nett.
const VERSJON = 'kabal-v1';
const FILER = [
  './',
  'index.html',
  'manifest.webmanifest',
  'fonts/ah-400.woff2',
  'fonts/ah-700.woff2',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png'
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
