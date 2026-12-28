// Prøver reglene og maskinspilleren for kontraktspillene: enkelttilfeller, og hele spill maskin mot maskin.
// Kjør: node tools/kontrakt-test.js [antall spill per oppsett, standard 210]
'use strict';
const path = require('path');
global.window = { Spill: {} };
// Fast frø, så tallene blir de samme hver gang
let fro = 20261228; Math.random = function () { fro |= 0; fro = fro + 0x6D2B79F5 | 0; let t = Math.imul(fro ^ fro >>> 15, 1 | fro); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
require(path.join(__dirname, '..', 'felles', 'kontrakt-regler.js'));
const R = window.Spill.KontraktRegler;
// Tidtaking av finnKontrakt (maskinspilleren slår opp funksjonen på R hver gang, så den måles også der)
const tid = { fk: { n: 0, sum: 0, maks: 0 }, tur: { n: 0, sum: 0, maks: 0 } };
const maal = (t, ms) => { t.n++; t.sum += ms; if (ms > t.maks) t.maks = ms; };
const naa = () => { const t = process.hrtime(); return t[0] * 1e3 + t[1] / 1e6; };
const fk0 = R.finnKontrakt; R.finnKontrakt = function (h, k, c, a) { const t = naa(), r = fk0(h, k, c, a); maal(tid.fk, naa() - t); return r; };
require(path.join(__dirname, '..', 'felles', 'kontrakt-ai.js'));
const AI = window.Spill.KontraktAI;

const A = { navn: 'A', nJoker: 4, minEkte: 2, kjop: 'rop', runder: [
  { kort: 7, krav: { tress: 2 } }, { kort: 8, krav: { tress: 1, serie: 1 } }, { kort: 9, krav: { serie: 2 } }, { kort: 10, krav: { tress: 3 } },
  { kort: 11, krav: { tress: 2, serie: 1 } }, { kort: 12, krav: { tress: 1, serie: 2 } }, { kort: 13, krav: { tress: 3, serie: 1 }, alt: true }],
  poeng: id => R.erJoker(id) ? 50 : R.rank(id) === 1 ? 20 : R.rank(id) >= 8 ? 10 : 5 };
const B = { navn: 'B', nJoker: 4, minEkte: 2, kjop: 'bunke', maksBunke: 3, runder: [
  { kort: 10, krav: { tress: 2 } }, { kort: 10, krav: { tress: 1, flush: 1 } }, { kort: 10, krav: { flush: 2 } }, { kort: 10, krav: { tress: 3 } },
  { kort: 10, krav: { tress: 2, flush: 1 }, alt: true }],
  poeng: id => R.erJoker(id) ? 20 : R.rank(id) === 1 || R.rank(id) >= 11 ? 10 : R.rank(id) };

// ── Enkelttilfeller ────────────────────────────────────────────────────────────────────────────────────────────────
let feil = 0, prover = 0;
const ok = (b, tekst) => { prover++; if (!b) { feil++; console.log('FEIL: ' + tekst); } };
// 'Ah' = hjerteress, '7s2' = den andre sparsjueren, 'X0'..'X3' = jokere
const K = t => { if (t[0] === 'X') return 104 + +t[1]; const r = 'A23456789TJQK'.indexOf(t[0]), s = 'shdc'.indexOf(t[1]); return s * 13 + r + (t[2] === '2' ? 52 : 0); };
const H = t => t.split(' ').filter(Boolean).map(K);
const navn = id => R.erJoker(id) ? 'X' + (id - 104) : 'A23456789TJQK'[R.rank(id) - 1] + 'shdc'[R.suit(id)];
const typer = ms => ms.map(m => m.type).sort().join();
const kravOk = (ms, krav) => typer(ms) === [].concat(Array(krav.tress | 0).fill('tress'), Array(krav.serie | 0).fill('serie'), Array(krav.flush | 0).fill('flush')).sort().join();
const sammeKort = (a, b) => a.slice().sort((x, y) => x - y).join() === b.slice().sort((x, y) => x - y).join();

(function enkle() {
  let m;
  ok(R.stokk(4).length === 108 && R.rank(K('Kc2')) === 13 && R.suit(K('Kc2')) === 3 && R.erJoker(104) && !R.erJoker(103), 'kort');
  // tress
  m = R.gyldig('tress', H('7s 7h 7d'), A); ok(m && m.verdi === 7, 'tress 777');
  ok(R.gyldig('tress', H('7s 7s2 7h 7h2 7d'), A), 'tress med like kort');
  ok(R.gyldig('tress', H('7s 7h X0'), A), 'tress med joker');
  ok(R.gyldig('tress', H('7s X1 7h X0 X2'), A), 'tress to ekte tre jokere');
  ok(!R.gyldig('tress', H('7s X0 X1'), A), 'tress med bare ett ekte kort');
  ok(!R.gyldig('tress', H('X0 X1 X2'), A), 'tress av bare jokere');
  ok(!R.gyldig('tress', H('7s 7h'), A), 'tress for kort');
  ok(!R.gyldig('tress', H('7s 7h 8d'), A), 'tress ulik rang');
  ok(R.gyldig('tress', H('7s X0 X1'), { minEkte: 1 }), 'tress minEkte 1');
  // serie
  m = R.gyldig('serie', H('6h 4h 5h 7h'), A); ok(m && m.verdi.lav === 4 && m.verdi.farge === 1 && m.ids.map(navn).join(' ') === '4h 5h 6h 7h', 'serie sortert');
  m = R.gyldig('serie', H('Ah 2h 3h 4h'), A); ok(m && m.verdi.lav === 1, 'serie ess lavt');
  m = R.gyldig('serie', H('Jh Qh Kh Ah'), A); ok(m && m.verdi.lav === 11 && navn(m.ids[3]) === 'Ah', 'serie ess høyt');
  ok(!R.gyldig('serie', H('Qh Kh Ah 2h'), A), 'serie rundt hjørnet');
  ok(!R.gyldig('serie', H('Kh Ah 2h 3h X0'), A), 'serie rundt hjørnet med joker');
  ok(!R.gyldig('serie', H('4h 5h 6h'), A), 'serie for kort');
  ok(!R.gyldig('serie', H('4h 5h 6h 7s'), A), 'serie to farger');
  ok(!R.gyldig('serie', H('4h 5h 5h2 6h'), A), 'serie samme kort to ganger');
  ok(!R.gyldig('serie', H('4h 5h 6h 8h'), A), 'serie med hull');
  m = R.gyldig('serie', H('4h X0 6h 7h'), A); ok(m && m.verdi.lav === 4 && R.erJoker(m.ids[1]) && R.staarFor(m, 1).rank === 5 && R.staarFor(m, 1).suit === 1, 'serie joker i hullet');
  m = R.gyldig('serie', H('X0 5h 6h 7h'), A); ok(m && m.verdi.lav === 5 && R.erJoker(m.ids[3]) && R.staarFor(m, 3).rank === 8, 'serie joker til overs øverst');
  m = R.gyldig('serie', H('X0 Qh Kh Ah'), A); ok(m && m.verdi.lav === 11 && R.erJoker(m.ids[0]), 'serie joker nederst når toppen er nådd');
  m = R.gyldig('serie', H('X0 Jh Qh Kh'), A); ok(m && m.verdi.lav === 11 && R.staarFor(m, 3).rank === 1 && R.staarFor(m, 3).pos === 14, 'serie joker som høyt ess');
  m = R.gyldig('serie', H('Ah X0 X1 4h'), A); ok(m && m.verdi.lav === 1, 'serie ess lavt med to jokere');
  m = R.gyldig('serie', H('Ah X0 X1 Jh'), A); ok(m && m.verdi.lav === 11, 'serie ess høyt med to jokere');
  ok(!R.gyldig('serie', H('5h X0 X1 X2'), A), 'serie ett ekte kort');
  ok(!R.gyldig('serie', H('Ah 2h 3h 4h 5h 6h 7h 8h 9h Th Jh Qh Kh Ah2'), A), 'serie to ess');
  m = R.gyldig('serie', H('Ah 2h 3h 4h 5h 6h 7h 8h 9h Th Jh Qh Kh'), A); ok(m && m.ids.length === 13, 'serie 13 kort');
  ok(!R.gyldig('serie', H('Ah 2h 3h 4h 5h 6h 7h 8h 9h Th Jh Qh Kh X0'), A), 'serie 14 kort');
  // flush
  m = R.gyldig('flush', H('2h 9h 9h2 Kh'), B); ok(m && m.verdi === 1, 'flush med like kort');
  ok(R.gyldig('flush', H('2h 9h X0 X1'), B), 'flush to jokere');
  ok(!R.gyldig('flush', H('2h X2 X0 X1'), B), 'flush ett ekte kort');
  ok(!R.gyldig('flush', H('2h 9h Kh'), B), 'flush for kort');
  ok(!R.gyldig('flush', H('2h 9h Kh 3s'), B), 'flush to farger');
  // legge på
  const t7 = R.gyldig('tress', H('7s 7h 7d'), A), s47 = R.gyldig('serie', H('4h 5h 6h 7h'), A), fh = R.gyldig('flush', H('2h 9h Th Kh'), B);
  ok(R.kanPaa(t7, K('7c'), A) && R.kanPaa(t7, K('7s2'), A) && R.kanPaa(t7, K('X0'), A) && !R.kanPaa(t7, K('8s'), A), 'på tress');
  m = R.kanPaa(s47, K('8h'), A); ok(m && m.verdi.lav === 4 && m.ids.length === 5 && R.sjekk(m, A), 'på serie øverst');
  m = R.kanPaa(s47, K('3h'), A); ok(m && m.verdi.lav === 3 && navn(m.ids[0]) === '3h' && R.sjekk(m, A), 'på serie nederst');
  ok(!R.kanPaa(s47, K('9h'), A) && !R.kanPaa(s47, K('8s'), A) && !R.kanPaa(s47, K('5h2'), A), 'på serie: feil kort');
  m = R.kanPaa(s47, K('X0'), A); ok(m && m.verdi.lav === 4 && R.erJoker(m.ids[4]), 'joker på serie går øverst');
  m = R.kanPaa(s47, K('X0'), A, 'lav'); ok(m && m.verdi.lav === 3 && R.erJoker(m.ids[0]) && R.sjekk(m, A), 'joker på serie nederst når det bes om');
  ok(!R.kanPaa(s47, K('3h'), A, 'hoy') && !R.kanPaa(s47, K('8h'), A, 'lav'), 'på serie: feil ende');
  const sJA = R.gyldig('serie', H('Jh Qh Kh Ah'), A), sA4 = R.gyldig('serie', H('Ah 2h 3h 4h'), A), s2K = R.gyldig('serie', H('2h 3h 4h 5h 6h 7h 8h 9h Th Jh Qh Kh'), A);
  ok(!R.kanPaa(sJA, K('2h'), A) && !R.kanPaa(sJA, K('X0'), A, 'hoy') && R.kanPaa(sJA, K('X0'), A).verdi.lav === 10 && R.kanPaa(sJA, K('Th'), A), 'på serie med høyt ess');
  ok(!R.kanPaa(sA4, K('Kh'), A) && !R.kanPaa(sA4, K('X0'), A, 'lav') && R.kanPaa(sA4, K('5h'), A), 'på serie med lavt ess');
  m = R.kanPaa(s2K, K('Ah'), A); ok(m && m.verdi.lav === 2 && m.ids.length === 13 && !R.kanPaa(m, K('X0'), A) && !R.kanPaa(m, K('Ah2'), A), 'ess på 2–K blir høyt, og 13 er fullt');
  m = R.kanPaa(R.gyldig('serie', H('Th Jh Qh Kh'), A), K('Ah'), A); ok(m && m.verdi.lav === 10 && R.staarFor(m, 4).pos === 14, 'ess øverst');
  m = R.kanPaa(R.gyldig('serie', H('2h 3h 4h 5h'), A), K('Ah'), A); ok(m && m.verdi.lav === 1, 'ess nederst');
  ok(R.kanPaa(fh, K('9h'), B) && R.kanPaa(fh, K('X0'), B) && !R.kanPaa(fh, K('9s'), B), 'på flush');
  // bytte joker
  let b = R.bytte(R.gyldig('tress', H('7s 7h X0'), A), K('7c')); ok(b && b.joker === 104 && sammeKort(b.meld.ids, H('7s 7h 7c')) && b.meld.verdi === 7, 'bytte i tress');
  ok(!R.bytte(R.gyldig('tress', H('7s 7h X0'), A), K('8c')) && !R.bytte(t7, K('7c')) && !R.bytte(R.gyldig('tress', H('7s 7h X0'), A), K('X1')), 'bytte i tress: feil');
  const sj = R.gyldig('serie', H('4h X0 6h 7h X1'), A);
  b = R.bytte(sj, K('5h')); ok(b && b.joker === 104 && b.meld.ids.map(navn).join(' ') === '4h 5h 6h 7h X1' && R.sjekk(b.meld, A), 'bytte i serie, i hullet');
  b = R.bytte(sj, K('8h2')); ok(b && b.joker === 105 && navn(b.meld.ids[4]) === '8h', 'bytte i serie, øverst');
  ok(!R.bytte(sj, K('5s')) && !R.bytte(sj, K('9h')) && !R.bytte(sj, K('6h2')), 'bytte i serie: feil kort');
  b = R.bytte(R.gyldig('serie', H('X0 Jh Qh Kh'), A), K('Ah')); ok(b && b.meld.verdi.lav === 11 && navn(b.meld.ids[3]) === 'Ah', 'bytte joker som står for høyt ess');
  b = R.bytte(R.gyldig('flush', H('2h 9h X0 Kh'), B), K('5h')); ok(b && b.joker === 104 && b.meld.type === 'flush' && b.meld.ids.length === 4, 'bytte i flush');
  ok(!R.bytte(R.gyldig('flush', H('2h 9h X0 Kh'), B), K('5s')), 'bytte i flush: feil farge');
  ok(R.sum(H('Ah 7s Ks X0'), A) === 85 && R.sum(H('Ah 7s Ks X0'), B) === 47, 'poeng');
  // sjekkValg
  m = R.sjekkValg(H('7s 7h 7d 9s 9h X0'), { tress: 2 }, A); ok(m && m.length === 2 && kravOk(m, { tress: 2 }), 'valg: to tress');
  ok(!R.sjekkValg(H('7s 7h 7d 9s 9h X0 Ks'), { tress: 2 }, A), 'valg: ett kort for mye');
  ok(!R.sjekkValg(H('7s 7h 7d 9s 9h'), { tress: 2 }, A), 'valg: for få');
  ok(!R.sjekkValg(H('7s 7h 7d 9s X1 X0'), { tress: 2 }, A), 'valg: tress med ett ekte kort');
  m = R.sjekkValg(H('7s 7h 7d 7c 7s2 7h2'), { tress: 2 }, A); ok(m && m.length === 2 && m[0].ids.length === 3, 'valg: to tress i samme rang');
  m = R.sjekkValg(H('7s 7h 7d 4h 5h 6h 7h2'), { tress: 1, serie: 1 }, A); ok(m && kravOk(m, { tress: 1, serie: 1 }), 'valg: tress og serie');
  m = R.sjekkValg(H('5h 6h 7h 8h 6s X0 X1'), { tress: 1, serie: 1 }, A); ok(m && kravOk(m, { tress: 1, serie: 1 }), 'valg: kort i serien må over i tressen');
  m = R.sjekkValg(H('4h 5h 6h 7h 4h2 5h2 6h2 7h2'), { serie: 2 }, A); ok(m && m.length === 2, 'valg: to like serier');
  m = R.sjekkValg(H('4h 5h 6h 7h 8h 9h Th Jh'), { serie: 2 }, A); ok(m && m.length === 2 && m[0].ids.length === 4, 'valg: lang rekke delt i to serier');
  ok(!R.sjekkValg(H('4h 5h 6h 7h 8h 9h Th'), { serie: 2 }, A), 'valg: sju på rad er ikke to serier');
  m = R.sjekkValg(H('2h 5h 9h Kh 2s 2d 2c'), { tress: 1, flush: 1 }, B); ok(m && kravOk(m, { tress: 1, flush: 1 }), 'valg: tress og flush');
  m = R.sjekkValg(H('2h 5h 9h Kh 3h 2s X0'), { tress: 1, flush: 1 }, B); ok(m && kravOk(m, { tress: 1, flush: 1 }), 'valg: felles kort mellom tress og flush');
  m = R.sjekkValg(H('2h 5h 9h Kh 3h 6h Th Qh'), { flush: 2 }, B); ok(m && m.length === 2, 'valg: to flush i samme farge');
  m = R.sjekkValg(H('5h X0 X1 X2 9h 2s 2d 2c'), { tress: 1, serie: 1 }, A); ok(m && kravOk(m, { tress: 1, serie: 1 }), 'valg: serie med tre jokere');
  // finnKontrakt
  ok(R.finnKontrakt(H('7s 7h 9d 9s Ks 2c 4d 5d'), { tress: 2 }, A) === null, 'finn: ingen tress');
  m = R.finnKontrakt(H('7s 7h 7d 9s 9h 9d Ks 2c'), { tress: 2 }, A); ok(m && m.length === 2 && m.every(x => x.ids.length === 3), 'finn: to tress');
  m = R.finnKontrakt(H('7s 7h 7d 9s 9h 9d Ks Kh Kd 2c'), { tress: 2 }, A); ok(m && m.map(x => x.verdi).sort().join() === '13,9', 'finn: legger de dyreste');
  m = R.finnKontrakt(H('7s 7h 7d 7c 9s 9h X0 2c'), { tress: 2 }, A); ok(m && m.reduce((a, x) => a + x.ids.length, 0) === 7, 'finn: tar med alt som passer');
  m = R.finnKontrakt(H('7s 7h 9s 9h X0 2c 3d'), { tress: 2 }, A); ok(m === null, 'finn: én joker holder ikke til to par');
  m = R.finnKontrakt(H('7s 7h 9s 9h X0 X1 3d'), { tress: 2 }, A); ok(m && m.length === 2, 'finn: to par og to jokere');
  m = R.finnKontrakt(H('3h 4h 5h 6h 7h 7s 7d Kc'), { tress: 1, serie: 1 }, A); ok(m && kravOk(m, { tress: 1, serie: 1 }) && m.reduce((a, x) => a + x.ids.length, 0) === 7, 'finn: 7h deles riktig');
  m = R.finnKontrakt(H('Qh Kh Ah 2h 3h 9s 9d 9c'), { tress: 1, serie: 1 }, A); ok(m === null, 'finn: serie rundt hjørnet finnes ikke');
  m = R.finnKontrakt(H('Qh Kh Ah X0 3h 9s 9d 9c'), { tress: 1, serie: 1 }, A); ok(m && m[1].type === 'serie' && m[1].verdi.lav === 11, 'finn: J-Q-K-A med joker');
  m = R.finnKontrakt(H('4h 5h 6h 7h 9s Ts Js Qs Kd'), { serie: 2 }, A); ok(m && m.length === 2, 'finn: to serier');
  m = R.finnKontrakt(H('4h 5h 6h 7h 9s Ts Js Kd Kc'), { serie: 2 }, A); ok(m === null, 'finn: bare én serie');
  m = R.finnKontrakt(H('2h 5h 9h Kh 2s 5s 9s Ks 3d 4d'), { flush: 2 }, B); ok(m && m.length === 2 && m[0].verdi !== m[1].verdi, 'finn: to flush');
  m = R.finnKontrakt(H('2h 5h 9h 2s 5s 9s Ks 3d 4d 4c'), { flush: 2 }, B); ok(m === null, 'finn: bare én flush');
  // alle kort må med
  const k7 = { tress: 3, serie: 1 };
  m = R.finnKontrakt(H('7s 7h 7d 9s 9h 9d Ks Kh Kd 3c 4c 5c 6c 7c'), k7, A, true); ok(m && m.reduce((a, x) => a + x.ids.length, 0) === 14, 'alt: 14 kort går opp');
  m = R.finnKontrakt(H('7s 7h 7d 9s 9h 9d Ks Kh Kd 3c 4c 5c 6c 2s'), k7, A, true); ok(m === null, 'alt: ett løst kort');
  m = R.finnKontrakt(H('7s 7h 7d 9s 9h 9d Ks Kh Kd 3c 4c 5c 6c 2s'), k7, A, false); ok(m && m.reduce((a, x) => a + x.ids.length, 0) === 13, 'ikke alt: samme hånd går uten det løse kortet');
  m = R.finnKontrakt(H('7s 7h 7d 9s 9h 9d Ks Kh X0 3c 4c 5c 6c X1'), k7, A, true); ok(m && m.reduce((a, x) => a + x.ids.length, 0) === 14, 'alt: med jokere');
  m = R.finnKontrakt(H('2h 5h 9h Kh 3h 7s 7d 7c 9s 9d 9c'), { tress: 2, flush: 1 }, B, true); ok(m && m.reduce((a, x) => a + x.ids.length, 0) === 11, 'alt: tress, tress, flush');
  m = R.finnKontrakt(H('2h 5h 9h Kh 3s 7s 7d 7c 9s 9d 9c'), { tress: 2, flush: 1 }, B, true); ok(m === null, 'alt: flush med et løst kort');
  // mangler
  ok(R.mangler(H('7s 7h 7d 9s 9h 9d Ks 2c'), { tress: 2 }, A) === 0, 'mangler 0');
  ok(R.mangler(H('7s 7h 7d 9s 9h 3d Ks 2c'), { tress: 2 }, A) === 1, 'mangler 1');
  ok(R.mangler(H('7s 7h 3d 9s 9h X0 Ks 2c'), { tress: 2 }, A) === 1, 'mangler 1 med joker');
  ok(R.mangler(H('7s 2h 3d 9s Th X0 Ks 2c'), { tress: 2 }, A) === 2, 'mangler: joker kan ikke stå for et ekte kort for mye');
  ok(R.mangler(H('4h 5h 7h 9s Ts Js Kd Kc 2c'), { serie: 2 }, A) === 2, 'mangler: to serier');
  ok(R.mangler(H('7s 7h 7d 9s 9h 9d Ks Kh Kd 3c 4c 5c 6c 2s'), k7, A, true) === 1 && R.mangler(H('7s 7h 7d 9s 9h 9d Ks Kh Kd 3c 4c 5c 6c 7c'), k7, A, true) === 0, 'mangler når alle kort må med');
})();

// Tilfeldige hender: det finnKontrakt finner skal være lovlig, bruke bare håndens kort, og stemme med mangler
(function tilfeldige() {
  let funnet = 0, n = 0;
  for (const cfg of [A, B]) for (let i = 0; i < 3000; i++) {
    const r = cfg.runder[i % cfg.runder.length], st = stokkOm(R.stokk(cfg.nJoker)), h = st.slice(0, r.kort + 1 + i % 5), alt = !!(i & 8);
    const m = R.finnKontrakt(h, r.krav, cfg, alt), mg = R.mangler(h, r.krav, cfg, alt); n++;
    ok((m === null) === (mg > 0), 'mangler og finnKontrakt er uenige: ' + h.map(navn).join(' ') + ' ' + JSON.stringify(r.krav) + ' alt=' + alt + ' mangler=' + mg);
    if (!m) continue; funnet++;
    const brukt = [].concat.apply([], m.map(x => x.ids)), sett = new Set(brukt);
    ok(kravOk(m, r.krav) && sett.size === brukt.length && brukt.every(id => h.includes(id)) && m.every(x => R.sjekk(x, cfg) && R.gyldig(x.type, x.ids, cfg)), 'ulovlig kontrakt: ' + h.map(navn).join(' '));
    if (alt) ok(brukt.length === h.length, 'alt brukte ikke alle kort');
    else ok(R.sjekkValg(brukt, r.krav, cfg), 'sjekkValg godtar ikke det finnKontrakt fant');
  }
  console.log('Tilfeldige hender: ' + n + ', kontrakt funnet i ' + funnet);
})();
function stokkOm(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

// Store hender med alle jokerne: det verste finnKontrakt og mangler kan få
(function tunge() {
  const t = { n: 0, sum: 0, maks: 0 }, tm = { n: 0, sum: 0, maks: 0 };
  for (const cfg of [A, B]) for (let i = 0; i < 1500; i++) {
    const r = cfg.runder[i % cfg.runder.length], h = stokkOm(R.stokk(0)).slice(0, 16 + i % 7).concat([104, 105, 106, 107].slice(0, 2 + i % 3));
    let t0 = naa(); const m = fk0(h, r.krav, cfg, !!(i & 8)); maal(t, naa() - t0);
    t0 = naa(); const mg = R.mangler(h, r.krav, cfg, !!(i & 8)); maal(tm, naa() - t0);
    ok((m === null) === (mg > 0), 'mangler og finnKontrakt er uenige på stor hånd: ' + h.map(navn).join(' ') + ' ' + JSON.stringify(r.krav));
    if (m) ok(m.every(x => R.sjekk(x, cfg)) && kravOk(m, r.krav), 'ulovlig kontrakt på stor hånd');
  }
  ok(t.maks < 50, 'finnKontrakt brukte ' + t.maks.toFixed(1) + ' ms');
  console.log('Store hender (18–26 kort, 2–4 jokere): finnKontrakt snitt ' + (t.sum / t.n).toFixed(3) + ' ms, maks ' + t.maks.toFixed(2) + ' ms. mangler snitt ' + (tm.sum / tm.n).toFixed(3) + ' ms, maks ' + tm.maks.toFixed(2) + ' ms.');
})();

// ── Hele spill, maskin mot maskin ──────────────────────────────────────────────────────────────────────────────────
const TAK = 400;                                                           // høyst så mange turer i en runde
class Brudd extends Error {}
const krev = (b, tekst) => { if (!b) throw new Brudd(tekst); };
function runde(cfg, ri, lvls, giver, st) {
  const rd = cfg.runder[ri], np = lvls.length, alle = 104 + cfg.nJoker, stokk = stokkOm(R.stokk(cfg.nJoker));
  const hender = lvls.map(() => []), nede = lvls.map(() => false), bord = []; let bunke = [];
  for (let k = 0; k < rd.kort; k++) for (let p = 0; p < np; p++) hender[p].push(stokk.pop());
  bunke.push(stokk.pop());
  const ctx = p => ({ hand: hender[p].slice(), krav: rd.krav, cfg, alt: !!rd.alt, nede: nede[p], bord: bord.slice(), bunke: bunke.slice(), stokkIgjen: stokk.length, andre: hender.filter((h, i) => i !== p).map(h => h.length), lvl: lvls[p] });
  // Hvert kort finnes nøyaktig ett sted, og alt på bordet er lovlig
  const kontroll = hvor => {
    const sett = new Uint8Array(alle); let n = 0;
    const tell = a => { for (const id of a) { krev(id >= 0 && id < alle && !sett[id], 'kort ' + id + ' finnes to ganger (' + hvor + ')'); sett[id] = 1; n++; } };
    tell(stokk); tell(bunke); hender.forEach(tell); bord.forEach(m => tell(m.ids));
    krev(n === alle, n + ' kort i spill, skulle vært ' + alle + ' (' + hvor + ')');
    for (const m of bord) krev(R.sjekk(m, cfg) && R.gyldig(m.type, m.ids, cfg), 'ulovlig meld på bordet (' + hvor + '): ' + m.type + ' ' + m.ids.map(navn).join(' '));
  };
  const fraStokk = () => {                                                 // tom stokk: bunken unntatt det øverste kortet stokkes om
    if (!stokk.length && bunke.length > 1) { const topp = bunke.pop(); stokkOm(bunke).forEach(id => stokk.push(id)); bunke = [topp]; st.omstokk++; }
    return stokk.length ? stokk.pop() : null;
  };
  const ta = (p, id) => { const i = hender[p].indexOf(id); krev(i >= 0, 'spiller ' + p + ' har ikke kort ' + id); hender[p].splice(i, 1); };
  kontroll('utdeling');
  let p = (giver + 1) % np, turer = 0, ut = null;
  for (; turer < TAK; turer++, p = (p + 1) % np) {
    let brukt = 0;
    // 1. Få kort
    let roper = -1;
    if (cfg.kjop === 'rop' && bunke.length) for (let d = 1; d < np && roper < 0; d++) { const q = (p + d) % np; if (!nede[q] && AI.rop(ctx(q))) roper = q; }
    if (roper >= 0) {
      st.rop++;
      const svar = AI.gi(ctx(p), bunke[bunke.length - 1]); krev(svar === 'selv' || svar === 'gi', 'gi svarte ' + svar);
      if (svar === 'selv') hender[p].push(bunke.pop());
      else { st.ropFikk++; hender[roper].push(bunke.pop()); const s = fraStokk(); if (s != null) hender[roper].push(s); const e = fraStokk(); if (e != null) hender[p].push(e); else st.tomt++; }
    } else {
      const tT = naa(), t = AI.trekk(ctx(p)); brukt += naa() - tT; let s = null;
      if (t === 'stokk') { s = fraStokk(); if (s != null) hender[p].push(s); else if (bunke.length) hender[p].push(bunke.pop()); else st.tomt++; }
      else {
        const k = t && t.bunke; krev(Number.isInteger(k) && k >= 1 && k <= bunke.length && k <= (cfg.kjop === 'bunke' ? cfg.maksBunke : 1), 'ulovlig trekk fra bunken: ' + JSON.stringify(t));
        if (k > 1) st.flere++;
        for (let i = 0; i < k; i++) hender[p].push(bunke.pop());
        for (let i = 1; i < k; i++) { s = fraStokk(); if (s != null) hender[p].push(s); else st.tomt++; }
      }
    }
    kontroll('trekk');
    // 2. Legge ned, legge på, bytte joker
    const bleNede = !nede[p], c = ctx(p), tA = naa(), hand = tur0(c); brukt += naa() - tA;
    for (const h of hand) {
      if (h.a === 'ned') {
        krev(!nede[p], 'la ned to ganger'); krev(kravOk(h.melds, rd.krav), 'feil melder for kontrakten: ' + typer(h.melds));
        for (const m of h.melds) { krev(R.sjekk(m, cfg) && R.gyldig(m.type, m.ids, cfg), 'ulovlig meld lagt ned'); for (const id of m.ids) ta(p, id); bord.push(m); }
        nede[p] = true; krev(!rd.alt || hender[p].length === 0, 'alle kort skulle vært lagt ned');
      } else if (h.a === 'paa') {
        krev(nede[p], 'la på uten å være nede'); const ny = R.kanPaa(bord[h.m], h.id, cfg, h.ende); krev(ny, 'ulovlig å legge ' + navn(h.id) + ' på meld ' + h.m); ta(p, h.id); bord[h.m] = ny; st.paa++;
      } else if (h.a === 'bytt') {
        krev(nede[p], 'byttet joker uten å være nede'); const b = R.bytte(bord[h.m], h.id); krev(b, 'ulovlig bytte'); ta(p, h.id); hender[p].push(b.joker); bord[h.m] = b.meld; st.bytt++;
      } else krev(false, 'ukjent handling ' + h.a);
      kontroll(h.a);
    }
    // 3. Kaste
    if (hender[p].length) { const tB = naa(), id = AI.kast(ctx(p)); brukt += naa() - tB; ta(p, id); bunke.push(id); kontroll('kast'); }
    maal(tid.tur, brukt);
    if (!hender[p].length) { ut = { p, strak: bleNede }; turer++; break; }
  }
  return { turer, ut, poeng: hender.map(h => R.sum(h, cfg)), nede };
}
const tur0 = c => AI.tur(c);

function kjor(cfg, antall) {
  const st = { omstokk: 0, rop: 0, ropFikk: 0, tomt: 0, flere: 0, paa: 0, bytt: 0 };
  const pr = cfg.runder.map(() => ({ n: 0, turer: 0, strak: 0, tak: 0, np: 0 })), lvl = [0, 1, 2, 3].map(() => ({ spill: 0, poeng: 0, seire: 0, runder: 0, ut: 0, tak: 0 }));
  const duell = { n: 0, v3: 0, p1: 0, p3: 0 };
  for (let g = 0; g < antall; g++) {
    const np = 2 + g % 3, lvls = [];
    // alle blandinger: annethvert spill rene nivå 1 mot 3, ellers tilfeldig
    for (let i = 0; i < np; i++) lvls.push(g % 2 ? 1 + Math.floor(Math.random() * 3) : (i + (g >> 1)) % 2 ? 1 : 3);
    const tot = lvls.map(() => 0);
    for (let ri = 0; ri < cfg.runder.length; ri++) {
      const r = runde(cfg, ri, lvls, (g + ri) % np, st), s = pr[ri];
      s.n++; s.turer += r.turer; s.np += np; if (!r.ut) { s.tak++; lvls.forEach(l => lvl[l].tak++); } else { if (r.ut.strak) s.strak++; lvl[lvls[r.ut.p]].ut++; }
      r.poeng.forEach((x, i) => { tot[i] += x; lvl[lvls[i]].runder++; });
    }
    const best = Math.min.apply(null, tot);
    lvls.forEach((l, i) => { lvl[l].spill++; lvl[l].poeng += tot[i]; if (tot[i] === best) lvl[l].seire += 1 / tot.filter(x => x === best).length; });
    if (np === 2 && g % 2 === 0) { const i3 = lvls.indexOf(3); duell.n++; duell.p3 += tot[i3]; duell.p1 += tot[1 - i3]; if (tot[i3] < tot[1 - i3]) duell.v3++; else if (tot[i3] === tot[1 - i3]) duell.v3 += .5; }
  }
  const f = (x, d) => x.toFixed(d == null ? 1 : d);
  console.log('\n== Oppsett ' + cfg.navn + ': ' + antall + ' spill (2, 3 og 4 spillere, alle nivåblandinger) ==');
  cfg.runder.forEach((r, i) => { const s = pr[i]; console.log('  runde ' + (i + 1) + ' ' + JSON.stringify(r.krav).replace(/"/g, '') + (r.alt ? ' alt' : '') + ': ' + f(s.turer / s.n) + ' turer i snitt (' + f(s.turer / s.np) + ' per spiller), gikk ut i samme tur som kontrakten ble lagt ' + f(100 * s.strak / s.n, 0) + ' %, nådde taket på ' + TAK + ' turer: ' + s.tak + ' av ' + s.n + ' (' + f(100 * s.tak / s.n) + ' %)'); });
  for (let l = 1; l <= 3; l++) { const s = lvl[l]; console.log('  nivå ' + l + ': ' + s.spill + ' plasser, ' + f(s.poeng / s.spill) + ' poeng per spill i snitt, vant ' + f(100 * s.seire / s.spill, 0) + ' % av spillene, gikk ut i ' + f(100 * s.ut / s.runder, 0) + ' % av rundene'); }
  console.log('  duell nivå 3 mot nivå 1 (to spillere): ' + duell.n + ' spill, nivå 3 vant ' + f(100 * duell.v3 / duell.n, 0) + ' %, snittpoeng ' + f(duell.p3 / duell.n) + ' mot ' + f(duell.p1 / duell.n));
  console.log('  rop: ' + st.rop + ' (fikk kortet ' + st.ropFikk + '), flere kort fra bunken: ' + st.flere + ', lagt på: ' + st.paa + ', jokerbytter: ' + st.bytt + ', omstokk: ' + st.omstokk + ', trekk uten kort igjen: ' + st.tomt);
  return { pr, lvl, duell };
}
const antall = +process.argv[2] || 210, res = [];
try { for (const cfg of [A, B]) res.push(kjor(cfg, antall)); }
catch (e) { if (!(e instanceof Brudd)) throw e; feil++; console.log('REGELBRUDD i spill: ' + e.message); }
console.log('\nTid: finnKontrakt snitt ' + (tid.fk.sum / tid.fk.n).toFixed(3) + ' ms, maks ' + tid.fk.maks.toFixed(2) + ' ms (' + tid.fk.n + ' kall). Én maskintur (trekk + tur + kast) snitt ' + (tid.tur.sum / tid.tur.n).toFixed(3) + ' ms, maks ' + tid.tur.maks.toFixed(2) + ' ms (' + tid.tur.n + ' turer).');
// Nivå 3 skal slå nivå 1 klart
for (const r of res) ok(r.lvl[3].poeng / r.lvl[3].spill < .8 * r.lvl[1].poeng / r.lvl[1].spill && r.duell.v3 / r.duell.n > .6, 'nivå 3 slår ikke nivå 1 klart nok');
console.log('\n' + prover + ' prøver, ' + feil + ' feil');
process.exit(feil ? 1 : 0);
