// Statistikk: hvor mange utdelinger kan vinnes av
//  P = perfekt spiller som kjenner alle kort (løseren)
//  B = vanlig dyktig spiller (ser bare åpne kort, gjør også litt avanserte flytt)
//  A = enkel spiller uten avanserte flytt (ser bare åpne kort)
// Bruk: node stats.js <antall> <trekk 1|3> <nodegrense> [frø]
const { solve, shuffle } = require('../spill/kabal-loser.js');
const SU = c => (c / 13) | 0, RK = c => c % 13 + 1, RED = c => { const s = (c / 13) | 0; return s === 1 || s === 2; };

function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// En spiller som bare ser åpne kort, med ekte bunke (trekk 1 eller 3, ubegrenset antall runder).
function play(deck, draw, level) {
  const t = [], h = []; let k = 0;
  for (let i = 0; i < 7; i++) { t.push(deck.slice(k, k + i + 1)); h.push(i); k += i + 1; }
  let stock = deck.slice(k), waste = []; const f = [0, 0, 0, 0];
  const top = a => a[a.length - 1];
  const canF = c => f[SU(c)] === RK(c) - 1;
  const canT = (c, j) => { const a = t[j]; if (!a.length) return RK(c) === 13; const x = top(a); return RED(x) !== RED(c) && RK(x) === RK(c) + 1; };
  const flip = i => { if (t[i].length && h[i] >= t[i].length) h[i] = t[i].length - 1; };
  const safe = c => { const r = RK(c); if (r <= 2) return true; const o = RED(c) ? [0, 3] : [1, 2]; return f[o[0]] >= r - 1 && f[o[1]] >= r - 1; };
  const tabToF = (i) => { const c = t[i].pop(); f[SU(c)]++; flip(i); };
  const target = (c, from) => { // ikke-tom kolonne først, ellers tom kolonne for konge
    let e = -1;
    for (let j = 0; j < 7; j++) { if (j === from || !canT(c, j)) continue; if (t[j].length) return j; if (e < 0) e = j; }
    return e;
  };
  // Flytt hele den åpne rekken fra en kolonne med skjulte kort, velg kolonnen med flest skjulte.
  const reveal = () => {
    let best = -1, bj = -1;
    for (let i = 0; i < 7; i++) {
      if (!h[i] || t[i].length === h[i]) continue;
      const j = target(t[i][h[i]], i);
      if (j >= 0 && (best < 0 || h[i] > h[best])) { best = i; bj = j; }
    }
    if (best < 0) return false;
    t[bj].push(...t[best].splice(h[best])); flip(best); return true;
  };
  const wasteToT = () => { if (!waste.length) return false; const j = target(top(waste), -1); if (j < 0) return false; t[j].push(waste.pop()); return true; };

  function stepA() {
    for (let i = 0; i < 7; i++) if (t[i].length && canF(top(t[i]))) { tabToF(i); return true; }
    if (waste.length && canF(top(waste))) { f[SU(waste.pop())]++; return true; }
    if (reveal()) return true;
    if (wasteToT()) return true;
    return false;
  }
  function stepB() {
    // 1) til de øverste bunkene når det avdekker et kort, eller når det er trygt
    for (let i = 0; i < 7; i++) {
      if (!t[i].length) continue; const c = top(t[i]);
      if (canF(c) && ((h[i] > 0 && t[i].length - 1 === h[i]) || safe(c))) { tabToF(i); return true; }
    }
    if (waste.length && canF(top(waste)) && safe(top(waste))) { f[SU(waste.pop())]++; return true; }
    // 2) avdekk skjulte kort
    if (reveal()) return true;
    // 3) delvis flytt som lar kortet under gå til de øverste bunkene
    for (let i = 0; i < 7; i++) for (let x = h[i] + 1; x < t[i].length; x++) {
      if (!canF(t[i][x - 1])) continue;
      const j = target(t[i][x], i); if (j < 0 || (!t[j].length && x === 0)) continue;
      t[j].push(...t[i].splice(x)); return true;
    }
    // 4) fra bunken til bordet
    if (wasteToT()) return true;
    // 5) hent et kort ned fra de øverste bunkene så kortet i bunken får plass
    if (waste.length) {
      const w = top(waste);
      for (let s = 0; s < 4; s++) {
        const r = f[s]; if (r < 3) continue; const c = s * 13 + r - 1;
        if (!(RED(w) !== RED(c) && RK(w) === RK(c) - 1)) continue;
        const j = target(c, -1); if (j < 0 || !t[j].length) continue;
        f[s]--; t[j].push(c); t[j].push(waste.pop()); return true;
      }
    }
    // 6) utrygge flytt til de øverste bunkene som siste utvei før man trekker
    for (let i = 0; i < 7; i++) if (t[i].length && canF(top(t[i]))) { tabToF(i); return true; }
    if (waste.length && canF(top(waste))) { f[SU(waste.pop())]++; return true; }
    return false;
  }
  // C) Flink spiller: tenker flere trekk frem med bare de kortene som synes (bunken som ligger åpen inkludert),
  //    og velger den korteste veien til å avdekke et skjult kort, bruke et kort fra bunken eller legge opp trygt.
  function stepC() {
    const st0 = { t: t.map(a => a.slice()), h: h.slice(), w: waste.slice(), f: f.slice() };
    const keyOf = s => s.t.map((a, i) => s.h[i] + ':' + a.join(',')).sort().join('/') + '|' + s.w.length + '|' + s.f.join(',');
    const seen = new Set([keyOf(st0)]);
    let q = [{ s: st0, path: [] }], best = null, bestScore = 0, nodes = 0;
    const W0 = waste.length, F0 = f[0] + f[1] + f[2] + f[3];
    const score = (s, revealed) => revealed * 100 + (W0 - s.w.length) * 10 + (s.f[0] + s.f[1] + s.f[2] + s.f[3] - F0);
    while (q.length && nodes < 4000) {
      const nq = [];
      for (const { s, path } of q) {
        const cf = c => s.f[SU(c)] === RK(c) - 1;
        const ct = (c, j) => { const a = s.t[j]; if (!a.length) return RK(c) === 13; const x = a[a.length - 1]; return RED(x) !== RED(c) && RK(x) === RK(c) + 1; };
        const mv = [];
        for (let i = 0; i < 7; i++) { const a = s.t[i]; if (a.length && cf(a[a.length - 1])) mv.push(['tf', i]); }
        if (s.w.length && cf(s.w[s.w.length - 1])) mv.push(['wf']);
        for (let i = 0; i < 7; i++) for (let x = s.h[i]; x < s.t[i].length; x++) for (let j = 0; j < 7; j++) {
          if (j === i || !ct(s.t[i][x], j)) continue; if (!s.t[j].length && x === 0) continue; mv.push(['tt', i, x, j]);
        }
        if (s.w.length) for (let j = 0; j < 7; j++) if (ct(s.w[s.w.length - 1], j)) mv.push(['wt', j]);
        for (let su = 0; su < 4; su++) if (s.f[su] >= 2) { const c = su * 13 + s.f[su] - 1; for (let j = 0; j < 7; j++) if (s.t[j].length && ct(c, j)) mv.push(['ft', su, j]); }
        for (const m of mv) {
          if (++nodes > 4000) break;
          const n = { t: s.t.map(a => a.slice()), h: s.h.slice(), w: s.w.slice(), f: s.f.slice() };
          let rev = 0;
          const fl = i => { if (n.t[i].length && n.h[i] >= n.t[i].length) { n.h[i] = n.t[i].length - 1; rev = 1; } };
          if (m[0] === 'tf') { const c = n.t[m[1]].pop(); n.f[SU(c)]++; fl(m[1]); }
          else if (m[0] === 'wf') { n.f[SU(n.w.pop())]++; }
          else if (m[0] === 'tt') { n.t[m[3]].push(...n.t[m[1]].splice(m[2])); fl(m[1]); }
          else if (m[0] === 'wt') { n.t[m[1]].push(n.w.pop()); }
          else { n.f[m[1]]--; n.t[m[2]].push(m[1] * 13 + n.f[m[1]]); }
          const k = keyOf(n); if (seen.has(k)) continue; seen.add(k);
          const p2 = path.concat([m]), sc = score(n, rev);
          if (sc > bestScore || (sc === bestScore && best && p2.length < best.length)) { bestScore = sc; best = p2; }
          if (!rev) nq.push({ s: n, path: p2 });   // et nytt kort er avdekket: lenger frem kan man ikke planlegge
        }
      }
      q = nq;
      if (bestScore >= 100) break;               // korteste vei til å avdekke et kort er funnet
    }
    if (!best || bestScore <= 0) return false;
    for (const m of best) {                       // utfør planen i det ekte spillet
      if (m[0] === 'tf') tabToF(m[1]);
      else if (m[0] === 'wf') f[SU(waste.pop())]++;
      else if (m[0] === 'tt') { t[m[3]].push(...t[m[1]].splice(m[2])); flip(m[1]); }
      else if (m[0] === 'wt') t[m[1]].push(waste.pop());
      else { f[m[1]]--; t[m[2]].push(m[1] * 13 + f[m[1]]); }
    }
    return true;
  }
  const step = level === 'A' ? stepA : level === 'B' ? stepB : stepC;
  let idle = 0;
  for (let n = 0; n < 5000; n++) {
    if (f[0] + f[1] + f[2] + f[3] === 52) return true;
    if (step()) { idle = 0; continue; }
    if (!stock.length) { if (!waste.length) return false; stock = waste.reverse(); waste = []; }
    for (let i = 0; i < draw && stock.length; i++) waste.push(stock.pop());
    idle++;
    if (idle > Math.ceil((stock.length + waste.length) / draw) + 2) return false;
  }
  return false;
}

const N = +process.argv[2] || 200, DRAW = +process.argv[3] || 1, LIMIT = +process.argv[4] || 200000, SEED = +process.argv[5] || 12345;
const rand = mulberry32(SEED);
let P = 0, Pu = 0, Pno = 0, A = 0, B = 0, C = 0, bad = 0, nodes = 0, AnotC = 0;
const t0 = Date.now();
for (let n = 0; n < N; n++) {
  const d = shuffle(rand);
  const r = solve(d, DRAW, LIMIT); nodes += r.nodes;
  const a = play(d, DRAW, 'A'), b = play(d, DRAW, 'B'), c = play(d, DRAW, 'C');
  if (r.ok === true) P++; else if (r.ok === null) Pu++; else Pno++;
  if (a) A++; if (b) B++; if (c) C++; if (a && !c) AnotC++;
  if ((a || b || c) && r.ok === false) bad++;
}
const pc = x => (100 * x / N).toFixed(1) + ' %';
console.log(JSON.stringify({ N, draw: DRAW, limit: LIMIT, seed: SEED, perfekt_kan_vinnes: P, perfekt_kan_ikke: Pno, uavgjort: Pu, flink_spiller: C, regelspiller: B, enkel_spiller: A, enkel_men_ikke_flink: AnotC, motsigelser: bad, sek: ((Date.now() - t0) / 1000).toFixed(1), snitt_noder: Math.round(nodes / N) }));
console.log(`Perfekt (alle kort kjent): ${pc(P)} vinnes, ${pc(Pno)} umulige, ${pc(Pu)} ikke avgjort | Flink (tenker frem): ${pc(C)} | Regelspiller: ${pc(B)} | Enkel uten avanserte flytt: ${pc(A)}`);
