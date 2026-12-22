// Gin rummy: selve reglene, uten tegning. Brukes av gin.js og gin-ai.js, og av ingen andre spill.
window.GinRegler = (function () {
  'use strict';
  const suit = id => Math.floor(id / 13), rank = id => id % 13 + 1, verdi = id => Math.min(10, rank(id));
  // Alle sett (3–4 like) og rekker (3 eller flere i samme farge, ess er lavest) på hånden, som bitmasker
  function alle(h) {
    const ut = [], pos = new Array(52).fill(-1); h.forEach((id, i) => { pos[id] = i; });
    for (let r = 0; r < 13; r++) { const a = []; for (let s = 0; s < 4; s++) if (pos[s * 13 + r] >= 0) a.push(1 << pos[s * 13 + r]); if (a.length === 4) { const m = a[0] | a[1] | a[2] | a[3]; ut.push(m); a.forEach(x => ut.push(m ^ x)); } else if (a.length === 3) ut.push(a[0] | a[1] | a[2]); }
    for (let s = 0; s < 4; s++) for (let r = 0; r < 11; r++) { let m = 0, n = 0; for (let k = r; k < 13 && pos[s * 13 + k] >= 0; k++) { m |= 1 << pos[s * 13 + k]; if (++n >= 3) ut.push(m); } }
    return ut;
  }
  // Oppdelingen som gir færrest poeng i løse kort → { dw, grupper: [[kort]], loese: [kort] }
  function del(h) {
    const g = alle(h), n = h.length, w = h.map(verdi), tot = w.reduce((a, b) => a + b, 0), gw = g.map(m => { let s = 0; for (let i = 0; i < n; i++) if (m >> i & 1) s += w[i]; return s; }); let b = 0, bl = [], v = [];
    (function f(i, m, s) { if (s > b) { b = s; bl = v.slice(); } for (let j = i; j < g.length; j++) if (!(g[j] & m)) { v.push(g[j]); f(j + 1, m | g[j], s + gw[j]); v.pop(); } })(0, 0, 0);
    const brukt = bl.reduce((a, x) => a | x, 0), til = m => h.filter((x, i) => m >> i & 1).sort((p, q) => rank(p) - rank(q) || p - q);
    return { dw: tot - b, grupper: bl.map(til), loese: h.filter((x, i) => !(brukt >> i & 1)).sort((p, q) => rank(q) - rank(p) || p - q) };
  }
  const dw = h => {                                                        // bare tallet, raskere
    const g = alle(h); let tot = 0; const w = h.map(x => { const v = verdi(x); tot += v; return v; }); if (!g.length) return tot; const n = h.length, gw = g.map(m => { let s = 0; for (let i = 0; i < n; i++) if (m >> i & 1) s += w[i]; return s; }); let b = 0;
    (function f(i, m, s) { if (s > b) b = s; for (let j = i; j < g.length; j++) if (!(g[j] & m)) f(j + 1, m | g[j], s + gw[j]); })(0, 0, 0); return tot - b;
  };
  // Passer kortet på en gruppe som ligger?
  function passer(id, g) {
    if (rank(g[0]) === rank(g[1])) return g.length < 4 && rank(id) === rank(g[0]);
    if (suit(id) !== suit(g[0])) return false; const r = g.map(rank); return rank(id) === Math.min(...r) - 1 || rank(id) === Math.max(...r) + 1;
  }
  function leggPaa(loese, grupper) {                                       // legg på så mye som mulig
    const g = grupper.map(x => x.slice()), paa = []; let rest = loese.slice(), igjen = true;
    while (igjen) { igjen = false; for (const id of rest) { const k = g.find(x => passer(id, x)); if (k) { k.push(id); paa.push(id); rest = rest.filter(x => x !== id); igjen = true; break; } } }
    return { rest, paa, grupper: g };
  }
  // Motstanderen deler hånden slik at det blir færrest poeng igjen etter at det er lagt på bankerens grupper
  function forsvar(h, bankers) {
    const g = alle(h), n = h.length; let best = null;
    (function f(i, m, v) {
      const l = h.filter((x, k) => !(m >> k & 1)), p = leggPaa(l, bankers), s = p.rest.reduce((a, x) => a + verdi(x), 0);
      if (!best || s < best.dw) best = { dw: s, grupper: v.map(q => h.filter((x, k) => q >> k & 1).sort((a, b) => rank(a) - rank(b) || a - b)), loese: p.rest, paa: p.paa, bankers: p.grupper };
      for (let j = i; j < g.length; j++) if (!(g[j] & m)) f(j + 1, m | g[j], v.concat(g[j]));
    })(0, 0, []);
    return best;
  }
  // Oppgjør når noen banker → { gin, kontra, poeng, vinner: 'banker'|'mot', b, m }
  function oppgjor(banker, mot, r) {
    const b = del(banker), gin = b.dw === 0, m = gin ? { ...del(mot), paa: [], bankers: b.grupper } : forsvar(mot, b.grupper), diff = m.dw - b.dw;
    if (gin) return { gin, kontra: false, poeng: r.gin + m.dw, vinner: 'banker', b, m };
    return diff > 0 ? { gin, kontra: false, poeng: diff, vinner: 'banker', b, m } : { gin, kontra: true, poeng: r.kontra - diff, vinner: 'mot', b, m };
  }
  const STD = { gin: 20, kontra: 10, maal: 100, okl: false };
  return { suit, rank, verdi, alle, del, dw, passer, leggPaa, forsvar, oppgjor, STD };
})();
