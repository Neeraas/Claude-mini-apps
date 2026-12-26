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
  // alt: om resten av bordet også blir tatt (da er det tabbe når alle disse går med)
  function best(b, v, vekt, maa, alt) {
    const g = grupper(b, v); if (!g.length) return null; const w = b.map(vekt), n = b.length, krav = (maa || []).reduce((m, x) => m | 1 << b.indexOf(x), 0);
    const vm = m => { let s = 0; for (let i = 0; i < n; i++) if (m >> i & 1) s += w[i]; return s; }, sett = new Set(); let bm = 0, bs = -1, t = 0;
    (function f(i, m) {
      if (sett.has(m) || t++ > 4000) return; sett.add(m);
      if (m && (m & krav) === krav) { const s = vm(m) + (alt !== false && m === (1 << n) - 1 ? 1 : 0); if (s > bs) { bs = s; bm = m; } }
      for (let j = i; j < g.length; j++) if (!(g[j] & m)) f(j + 1, m | g[j]);
    })(0, 0);
    return bs < 0 ? null : { ids: b.filter((x, i) => bm >> i & 1), s: bs };
  }
  // Hvor mye et kort er verdt å få inn
  const vekt = r => id => .07 * (r.kort ? 1 : .2) + (suit(id) === 0 ? .16 * r.spar : 0) + (rank(id) === 1 ? 1 : id === SPAR2 ? 1 : id === RUTER10 ? 2 : 0);
  // b: løse kort på bordet, bygg: [{ v, ids, av }]. Et bygg tas samlet, og bare av et kort som er verdt nøyaktig v.
  function besteTak(b, id, r, maa, bygg, w) {
    const by = bygg || [], krav = maa || [], losKrav = krav.filter(x => b.includes(x)); let q = null; w = w || vekt(r);
    for (const v of haand(id, r)) {
      const med = by.filter(x => x.v === v), alt = med.length === by.length; if (krav.some(x => !b.includes(x) && !med.some(y => y.ids.includes(x)))) continue;
      let x = best(b, v, w, losKrav, alt); if (!x) { if (!med.length || losKrav.length) continue; x = { ids: [], s: alt && !b.length ? 1 : 0 }; }
      const ids = x.ids.concat(...med.map(y => y.ids)), s = med.reduce((a, y) => a + y.ids.reduce((c, z) => c + w(z), 0), x.s); if (!q || s > q.s) q = { ids, s, v };
    }
    return q;
  }
  /* ---------- bygging ----------
     Et kort fra hånden legges oppå ett eller flere kort på bordet, eller på et bygg. Alle kort teller bordverdien
     (ess 1, spar 2 er 2, ruter 10 er 10). Spilleren sier hva bygget er verdt:
     – summen av kortene (5 på 5 blir 10), eller
     – en lavere verdi som kortene går opp i, gruppe for gruppe (5 på 5 blir 5; 10 på 1, 2 og 7 blir 10). Da er bygget «likt» (fler).
     Verdien må være noe et kort kan ta fra hånden: høyst 16. Et likt bygg kan ikke økes, bare få flere kort med samme verdi. */
  const harKort = (hand, id, v, r) => hand.some(x => x !== id && haand(x, r).includes(v));
  // samlet: kort på bordet som spilleren har lagt sammen selv, og som det kan bygges på under ett.
  function byggValg(hand, id, b, bygg, pi, r, samlet) {                             // → [{ paa: [kort], v }], summen først
    if (!r.bygg) return []; const ut = [], k = bord(id), prov = (paa, v) => { if (v <= 16 && (!r.byggHa || harKort(hand, id, v, r))) ut.push({ paa, v }); };
    const los = paa => { const alle = paa.concat(id), sum = alle.reduce((a, x) => a + bord(x), 0); prov(paa, sum); for (let v = Math.min(16, sum - 1); v >= k; v--) if (gyldig(alle, v)) prov(paa, v); };
    const s = samlet || []; for (const x of b) if (!s.some(q => q.includes(x))) los([x]); for (const q of s) los(q);
    for (const y of bygg || []) { if (y.av !== pi && !y.fler) prov(y.ids, y.v + k); if (k === y.v) prov(y.ids, y.v); }
    return ut;
  }
  function leggBygg(b, bygg, id, paa, v, pi) {
    const gml = bygg.find(y => y.ids.includes(paa[0])), sum = (gml ? gml.v : paa.reduce((a, x) => a + bord(x), 0)) + bord(id), ny = { v, ids: paa.concat(id), av: pi }; if (v !== sum || gml && gml.fler) ny.fler = true;
    return { bord: b.filter(x => !paa.includes(x)), bygg: bygg.filter(y => y !== gml).concat(ny) };
  }
  /* ---------- fritt utvalg ----------
     Spilleren peker selv ut hva kortet skal brukes på: løse kort (los) og hele bygg (by). Reglene svarer på hva som går an med akkurat det. */
  // Kan tallene deles i grupper som hver blir v?
  function delbar(w, v) {
    const n = w.length; if (!n) return true; if (w.reduce((a, x) => a + x, 0) % v || w.some(x => x > v)) return false; const g = [], alle = (1 << n) - 1;
    (function f(i, s, m) { if (s === v) { g.push(m); return; } for (let j = i; j < n; j++) if (s + w[j] <= v) f(j + 1, s + w[j], m | 1 << j); })(0, 0, 0);
    return (function f(m) { if (m === alle) return true; const lav = ~m & (m + 1); for (const x of g) if (x & lav && !(x & m) && f(m | x)) return true; return false; })(0);
  }
  // Verdien kortet tar utvalget med, eller 0. Bygg tas bare av nøyaktig sin verdi, løse kort i grupper som hver blir verdien.
  function taUtvalg(id, los, by, r) { if (!los.length && !by.length) return 0; for (const v of haand(id, r)) if (by.every(y => y.v === v) && delbar(los.map(bord), v)) return v; return 0; }
  // Alle verdier kortet kan bygge utvalget til. Kortet og de løse kortene teller bordverdien. Et bygg på samme verdi blir liggende som det er.
  // Et bygg med en annen verdi teller som ett tall og kan legges sammen med andre, så sant det ikke er et likt bygg (fler).
  // uten: se bort fra kravet om å ha kortet som tar bygget (brukes til å forklare hvorfor noe ikke går)
  function byggUtvalg(hand, id, los, by, r, uten) {
    if (!r.bygg || !los.length && !by.length) return []; const ut = [], k = bord(id);
    for (let v = 1; v <= 16; v++) {
      if (r.byggHa && !uten && !harKort(hand, id, v, r)) continue; const rest = by.filter(y => y.v !== v); if (rest.some(y => y.fler)) continue;
      if (delbar(los.map(bord).concat(k, rest.map(y => y.v)), v)) ut.push(v);
    }
    return ut;
  }
  function leggUtvalg(b, bygg, id, los, by, v, pi) {
    const sum = los.reduce((a, x) => a + bord(x), 0) + bord(id) + by.reduce((a, y) => a + y.v, 0), ny = { v, ids: [].concat(...by.map(y => y.ids), los, id), av: pi }; if (sum !== v || by.some(y => y.fler)) ny.fler = true;
    return { bord: b.filter(x => !los.includes(x)), bygg: bygg.filter(y => !by.includes(y)).concat(ny) };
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
  const STD = { ess1: false, spar: 1, kort: true, siste: true, tabbe: true, maal: 16, bygg: true, byggHa: true };
  return { suit, rank, bord, haand, grupper, gyldig, best, besteTak, harKort, byggValg, taUtvalg, byggUtvalg, leggUtvalg, leggBygg, kanTa, vekt, poeng, STD, SPAR2, RUTER10 };
})();
