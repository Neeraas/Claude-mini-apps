// Lagrer hele kabalen på enheten, slik at den virker uten internett.
// Øk VERSJON når filene endres, så henter iPaden/iPhonen den nye utgaven neste gang den er på nett.
const VERSJON = 'kabal-v61';
const FILER = [
  './',
  'index.html',
  'decks-art.js',
  'decks.js',
  'felles/bordmotor.js',
  'felles/kontrakt-ai.js',
  'felles/kontrakt-regler.js',
  'felles/kontrakt.js',
  'felles/kort.js',
  'felles/nett.js',
  'felles/peerjs.min.js',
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
  'spill/brikker-regler.js',
  'spill/brikker.js',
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
  'spill/pyramide.js',
  'spill/takeit.js',
  'spill/tressflush.js'
];

self.addEventListener('install', e => {
  // cache: 'reload' henter filene på nytt fra nettet. Ellers kan nettleserens eget mellomlager gi gamle filer
  // de første minuttene etter en oppdatering, og da blir gammelt og nytt blandet til neste utgave kommer.
  e.waitUntil(caches.open(VERSJON).then(c => c.addAll(FILER.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => {
      const gamle = keys.filter(k => k !== VERSJON);
      return Promise.all(gamle.map(k => caches.delete(k)))
        .then(() => self.clients.claim())
        // En side som står åpen fra forrige utgave, ber om filer som ikke finnes lenger (bilder som ikke lastes).
        // Derfor lastes åpne sider på nytt når en oppdatering tar over. Skjer ikke ved første installasjon.
        .then(() => gamle.length ? self.clients.matchAll({ type: 'window' }) : [])
        // Det ventes ikke på at siden er lastet: den hentes gjennom denne arbeideren, som først må bli ferdig her.
        .then(cs => { cs.forEach(c => { try { if (c.navigate) c.navigate(c.url).catch(() => { }); } catch (_) { } }); })
        .catch(() => { });
    })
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
