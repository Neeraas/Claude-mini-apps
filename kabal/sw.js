// Lagrer hele kabalen på enheten, slik at den virker uten internett.
// Øk VERSJON når filene endres, så henter iPaden/iPhonen den nye utgaven neste gang den er på nett.
const VERSJON = 'kabal-v33';
const FILER = [
  './',
  'index.html',
  'decks-art.js',
  'decks.js',
  'felles/bordmotor.js',
  'felles/kort.js',
  'felles/proving.js',
  'felles/skall.js',
  'felles/solo.js',
  'felles/spillere.js',
  'fonts/ah-400.woff2',
  'fonts/ah-700.woff2',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'img/b-0.webp',
  'img/b-1.webp',
  'img/b-2.webp',
  'img/b-3.webp',
  'img/b-4.webp',
  'img/b-5.webp',
  'manifest.webmanifest',
  'spill/casino-ai.js',
  'spill/casino-regler.js',
  'spill/casino.js',
  'spill/frikabal-nivaa.js',
  'spill/frikabal.js',
  'spill/gin-ai.js',
  'spill/gin-regler.js',
  'spill/gin.js',
  'spill/idiot-ai.js',
  'spill/idiot.js',
  'spill/kabal-loser.js',
  'spill/kabal-nivaa.js',
  'spill/kabal.js',
  'spill/olsen-ai.js',
  'spill/olsen.js',
  'spill/pyramide-nivaa.js',
  'spill/pyramide.js'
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
