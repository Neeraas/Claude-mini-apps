// Kabal-løser (7-kabal / Klondike).
// Avgjør om en utdeling kan vinnes når man kjenner alle kortene (perfekt spill, ubegrenset antall runder gjennom bunken).
// Brukes både av appen (i en Web Worker) og av statistikk-skriptet i Node.
(function (root) {
  'use strict';
  const SU = c => (c / 13) | 0, RK = c => c % 13 + 1, RED = c => { const s = (c / 13) | 0; return s === 1 || s === 2; };

  // Samme utdeling som appen: kolonne i får i+1 kort, resten er bunken, og bunken trekkes fra slutten.
  function fromDeck(d) {
    const t = [], h = []; let k = 0;
    for (let i = 0; i < 7; i++) { t.push(d.slice(k, k + i + 1)); h.push(i); k += i + 1; }
    return { t, h, tal: d.slice(k).reverse(), p: 0, f: [0, 0, 0, 0] };
  }
  const clone = s => ({ t: s.t.map(a => a.slice()), h: s.h.slice(), tal: s.tal.slice(), p: s.p, f: s.f.slice() });
  const canF = (s, c) => s.f[SU(c)] === RK(c) - 1;
  const canT = (s, c, j) => {
    const a = s.t[j]; if (!a.length) return RK(c) === 13;
    const x = a[a.length - 1]; return RED(x) !== RED(c) && RK(x) === RK(c) + 1;
  };
  const flip = (s, i) => { if (s.t[i].length && s.h[i] >= s.t[i].length) s.h[i] = s.t[i].length - 1; };
  const safe = (s, c) => { const r = RK(c); if (r <= 2) return true; const o = RED(c) ? [0, 3] : [1, 2]; return s.f[o[0]] >= r - 1 && s.f[o[1]] >= r - 1; };

  // Hvilke kort i bunken man kan få fram ved å trekke videre (og snu bunken) uten å flytte noe annet.
  function reach(len, p, step) {
    const r = [];
    if (!len) return r;
    if (step === 1) { for (let i = 0; i < len; i++) r.push(i); return r; }
    const set = new Set();
    if (p > 0) set.add(p - 1);
    for (let q = p - 1 + step; q < len - 1 + step; q += step) set.add(Math.min(q, len - 1));
    for (let q = step - 1; q < len - 1 + step; q += step) set.add(Math.min(q, len - 1));
    return [...set];
  }

  // Trygge flytt til de øverste bunkene gjøres alltid, uten å forgreine søket.
  function autoplay(s) {
    let ch = true;
    while (ch) {
      ch = false;
      for (let i = 0; i < 7; i++) {
        const a = s.t[i]; if (!a.length) continue;
        const c = a[a.length - 1];
        if (canF(s, c) && safe(s, c)) { a.pop(); s.f[SU(c)]++; flip(s, i); ch = true; }
      }
      if (s.p > 0) { const c = s.tal[s.p - 1]; if (canF(s, c) && safe(s, c)) { s.tal.splice(s.p - 1, 1); s.p--; s.f[SU(c)]++; ch = true; } }
    }
  }
  const won = s => (s.f[0] + s.f[1] + s.f[2] + s.f[3] === 52) || (!s.tal.length && s.h.every(x => x === 0));
  const key = (s, step) => s.t.map((a, i) => s.h[i] + ':' + a.join(',')).sort().join('/') + '|' + s.tal.join(',') + (step === 1 ? '' : '@' + s.p) + '|' + s.f.join(',');

  function moves(s, step) {
    const m = [], R = reach(s.tal.length, s.p, step);
    // Står det en konge som kan ha nytte av en tom kolonne?
    let kingWaits = s.tal.some(c => RK(c) === 13);
    for (let i = 0; i < 7 && !kingWaits; i++) { const h = s.h[i], a = s.t[i]; if (h > 0 && a.length > h && RK(a[h]) === 13) kingWaits = true; }
    // Kort som ligger åpent og kan få nytte av et kort som hentes ned fra de øverste bunkene
    const open = new Set(R.map(j => s.tal[j]));
    for (let i = 0; i < 7; i++) for (let x = s.h[i]; x < s.t[i].length; x++) open.add(s.t[i][x]);
    for (let i = 0; i < 7; i++) {
      const a = s.t[i]; if (!a.length) continue;
      const c = a[a.length - 1];
      if (canF(s, c)) m.push({ k: 'tf', i, pri: (a.length - 1 === s.h[i] && s.h[i] > 0) ? 100 : 60 });
    }
    for (const j of R) if (canF(s, s.tal[j])) m.push({ k: 'wf', j, pri: 55 });
    for (let i = 0; i < 7; i++) {
      const a = s.t[i], h = s.h[i]; if (a.length === h) continue;
      for (let x = h; x < a.length; x++) {
        const c = a[x], partial = x > h;
        if (partial && !canF(s, a[x - 1])) continue;          // delvis flytt bare når kortet under kan legges opp
        if (!partial && h === 0 && !kingWaits) continue;       // tømme en kolonne lønner seg bare hvis en konge venter
        let emptyDone = false;
        for (let j = 0; j < 7; j++) {
          if (j === i || !canT(s, c, j)) continue;
          const empt = !s.t[j].length;
          if (empt) { if (emptyDone || x === 0) continue; emptyDone = true; }
          m.push({ k: 'tt', i, x, j, pri: partial ? 50 : (h > 0 ? 80 + h : (empt ? 5 : 20)) });
        }
      }
    }
    for (const j of R) {
      const c = s.tal[j]; let emptyDone = false;
      for (let t = 0; t < 7; t++) {
        if (!canT(s, c, t)) continue;
        const e = !s.t[t].length; if (e) { if (emptyDone) continue; emptyDone = true; }
        m.push({ k: 'wt', j, t, pri: e ? 30 : 40 });
      }
    }
    for (let su = 0; su < 4; su++) {
      const r = s.f[su]; if (r < 3) continue;
      const c = su * 13 + r - 1;
      let useful = false;
      for (const d of open) if (RED(d) !== RED(c) && RK(d) === r - 1) { useful = true; break; }
      if (!useful) continue;                                   // hent bare ned et kort hvis noe kan legges på det
      for (let t = 0; t < 7; t++) if (s.t[t].length && canT(s, c, t)) m.push({ k: 'ft', su, t, pri: 1 });
    }
    return m.sort((a, b) => b.pri - a.pri);
  }
  function apply(s, mv) {
    const n = clone(s);
    if (mv.k === 'tf') { const c = n.t[mv.i].pop(); n.f[SU(c)]++; flip(n, mv.i); }
    else if (mv.k === 'wf') { const c = n.tal.splice(mv.j, 1)[0]; n.p = mv.j; n.f[SU(c)]++; }
    else if (mv.k === 'tt') { const run = n.t[mv.i].splice(mv.x); n.t[mv.j].push(...run); flip(n, mv.i); }
    else if (mv.k === 'wt') { const c = n.tal.splice(mv.j, 1)[0]; n.p = mv.j; n.t[mv.t].push(c); }
    else if (mv.k === 'ft') { n.f[mv.su]--; n.t[mv.t].push(mv.su * 13 + n.f[mv.su]); }
    return n;
  }

  // Svar: ok=true (kan vinnes), ok=false (kan ikke vinnes), ok=null (ikke avgjort innen nodegrensen).
  function solve(deck, step, limit) {
    let nodes = 0; const seen = new Set();
    const dfs = s => {
      if (++nodes > limit) throw 0;
      autoplay(s);
      if (won(s)) return true;
      const k = key(s, step);
      if (seen.has(k)) return false;
      seen.add(k);
      for (const mv of moves(s, step)) if (dfs(apply(s, mv))) return true;
      return false;
    };
    try { return { ok: dfs(fromDeck(deck)), nodes }; }
    catch (e) { if (e === 0) return { ok: null, nodes }; throw e; }
  }

  function shuffle(rand) {
    const d = [...Array(52).keys()];
    for (let i = 51; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }
  function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // Samme frø gir alltid samme stokking: frøet er spillets ID.
  const seedDeck = seed => shuffle(mulberry32(seed >>> 0));
  function cryptoSeed() { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0]; }
  function cryptoRand() { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; }

  const api = { solve, fromDeck, shuffle, seedDeck, cryptoSeed };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KabalSolver = api;

  // Som Web Worker: finn en utdeling som kan vinnes og send den tilbake.
  if (typeof window === 'undefined' && typeof importScripts === 'function') {
    self.onmessage = e => {
      const { draw, limit, max } = e.data;
      for (let n = 1; n <= max; n++) {
        const seed = cryptoSeed(), d = seedDeck(seed), r = solve(d, draw, limit);
        if (r.ok) { self.postMessage({ seed, tries: n, draw }); return; }
      }
      self.postMessage({ seed: null, draw });
    };
  }
})(typeof self !== 'undefined' ? self : this);
