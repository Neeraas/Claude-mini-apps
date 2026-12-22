// Casino: selve reglene, uten tegning. Brukes av casino.js og casino-ai.js, og av ingen andre spill.
window.CasinoRegler = (function () {
  'use strict';
  const suit = id => Math.floor(id / 13), rank = id => id % 13 + 1, SPAR2 = 1, RUTER10 = 35;
  const bord = id => rank(id);                                              // verdi på bordet: ess 1, knekt 11, dame 12, konge 13
  // Verdi fra hånden. Ess er 14 (eller også 1, hvis dere har valgt det), spar 2 er 15 og ruter 10 er 16.
  const haand = (id, r) => id === SPAR2 ? [15] : id === RUTER10 ? [16] : rank(id) === 1 ? (r.ess1 ? [14, 1] : [14]) : [rank(id)];
  // Alle grupper på bordet som til sammen blir v (som bitmasker)
  function grupper(b, v) {
    const ut = [], n = b.length, w = b.map(bord);
    (function f(i, sum, m) { if (sum === v) { ut.push(m); return; } for (let j = i; j < n; j++) if (sum + w[j] <= v) f(j + 1, sum + w[j], m | 1 << j); })(0, 0, 0);
    return ut;
  }
  // Kan disse kortene deles i grupper som hver blir v?
  function gyldig(ids, v) {
    if (!ids.length || ids.reduce((s, x) => s + bord(x), 0) % v) return false; const g = grupper(ids, v), alle = (1 << ids.length) - 1;
    return (function f(m) { if (m === alle) return true; const lav = ~m & (m + 1); for (const x of g) if (x & lav && !(x & m) && f(m | x)) return true; return false; })(0);
  }
  // Det mest verdifulle dere kan ta med verdien v. maa: kort som må være med.
  function best(b, v, vekt, maa) {
    const g = grupper(b, v); if (!g.length) return null; const w = b.map(vekt), n = b.length, krav = (maa || []).reduce((m, x) => m | 1 << b.indexOf(x), 0);
    const vm = m => { let s = 0; for (let i = 0; i < n; i++) if (m >> i & 1) s += w[i]; return s; }, sett = new Set(); let bm = 0, bs = -1, t = 0;
    (function f(i, m) {
      if (sett.has(m) || t++ > 4000) return; sett.add(m);
      if (m && (m & krav) === krav) { const s = vm(m) + (m === (1 << n) - 1 ? 1 : 0); if (s > bs) { bs = s; bm = m; } }
      for (let j = i; j < g.length; j++) if (!(g[j] & m)) f(j + 1, m | g[j]);
    })(0, 0);
    return bs < 0 ? null : { ids: b.filter((x, i) => bm >> i & 1), s: bs };
  }
  // Hvor mye et kort er verdt å få inn
  const vekt = r => id => .07 * (r.kort ? 1 : .2) + (suit(id) === 0 ? .16 * r.spar : 0) + (rank(id) === 1 ? 1 : id === SPAR2 ? 1 : id === RUTER10 ? 2 : 0);
  function besteTak(b, id, r, maa) {
    let q = null; for (const v of haand(id, r)) { const x = best(b, v, vekt(r), maa); if (x && (!q || x.s > q.s)) q = { ids: x.ids, s: x.s, v }; } return q;
  }
  const kanTa = (ids, id, r) => haand(id, r).some(v => gyldig(ids, v));
  // Poeng etter en runde. tatt: [[kort]], tabber: [antall], sist: nummeret på den som tok sist
  function poeng(tatt, tabber, sist, r) {
    const ut = tatt.map(() => []), flest = f => { const a = tatt.map(t => t.filter(f).length), m = Math.max(...a), h = a.filter(x => x === m); return h.length === 1 && m > 0 ? a.indexOf(m) : -1; };
    const ant = f => tatt.map(t => t.filter(f).length), gi = (navn, i, p) => { if (i >= 0 && p) ut[i].push([navn, p]); };
    tatt.forEach((t, i) => { const e = t.filter(x => rank(x) === 1).length; if (e) ut[i].push([e === 1 ? '1 ess' : e + ' ess', e]); if (t.includes(SPAR2)) ut[i].push(['Spar 2', 1]); if (t.includes(RUTER10)) ut[i].push(['Ruter 10', 2]); });
    gi('Flest spar', flest(x => suit(x) === 0), r.spar); if (r.kort) gi('Flest kort', flest(() => true), 1); if (r.siste) gi('Siste stikk', sist, 1);
    if (r.tabbe) tabber.forEach((n, i) => { if (n) ut[i].push([n === 1 ? '1 tabbe' : n + ' tabber', n]); });
    return { deler: ut, sum: ut.map(l => l.reduce((s, x) => s + x[1], 0)), spar: ant(x => suit(x) === 0), kort: ant(() => true) };
  }
  const STD = { ess1: false, spar: 1, kort: true, siste: true, tabbe: true, maal: 16 };
  return { suit, rank, bord, haand, grupper, gyldig, best, besteTak, kanTa, vekt, poeng, STD, SPAR2, RUTER10 };
})();
