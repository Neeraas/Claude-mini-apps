// Felles: prøvespilling for «Vanskelig». Kjenner ingen spilleregler – hvert spill har sin egen simulering i spill/<navn>-ai.js.
(function () {
  'use strict';
  const R = n => Math.floor(Math.random() * n), now = () => performance.now();
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Prøver valgene til tiden er ute. Alle valg prøves på samme tenkte kortfordeling (world), så forskjellen skyldes valget og ikke flaksen.
  // Valg som ligger klart etter, faller ut underveis. run(fordeling, valg) gir en poengsum (høyere er bedre).
  function pick(cands, world, run, ms) {
    if (cands.length < 2) return cands[0];
    let a = cands.map(c => ({ c, s: 0 })), n = 0; const end = now() + ms;
    do {
      const w = world(); for (const x of a) x.s += run(w, x.c);
      if (++n % 40 === 0 && a.length > 2) { a.sort((x, y) => y.s - x.s); a = a.slice(0, Math.ceil(a.length * .7)); }
    } while (now() < end && n < 1500);
    return a.reduce((x, y) => y.s > x.s ? y : x).c;
  }
  Object.assign(window.Spill, { pick, stokk: shuffle, MS: 260 });
})();
