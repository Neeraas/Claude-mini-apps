// Casino: maskinspilleren. Bruker bare reglene i casino-regler.js, og bare det en spiller kan se.
(function () {
  'use strict';
  const C = window.CasinoRegler;
  // Alle fornuftige valg: ta det beste med hvert kort, bygge, eller legge kortet ut. Maskinen bygger bare når den selv kan ta bygget.
  const valg = (hand, b, r, bygg, pi) => { const ut = []; hand.forEach(id => { const t = C.besteTak(b, id, r, null, bygg); C.byggValg(hand, id, b, bygg, pi, r).forEach(x => { if (r.byggHa || C.harKort(hand, id, x.v, r)) ut.push({ id, ta: null, paa: x.paa, v: x.v, s: 0 }); }); if (t) ut.push({ id, ta: t.ids, s: t.s }); ut.push({ id, ta: null, s: 0 }); }); return ut; };
  function verdi(c, b, r, hand, bygg, pi) {
    const w = C.vekt(r);
    if (c.paa) { // det bygget gir neste gang, mot sjansen for at en annen tar det. 15 og 16 finnes det bare ett kort til.
      const sum = c.paa.reduce((a, x) => a + w(x), w(c.id)), kort = Math.max(...hand.filter(x => x !== c.id && C.haand(x, r).includes(c.v)).map(w)), p = c.v > 14 ? 0 : .3; return (1 - p) * (sum + kort) * .9 - p * sum - .2;
    }
    if (c.ta) return c.s + w(c.id);
    // Å legge ut: dårlig å gi bort verdier, og å gjøre det lett for neste å tømme bordet
    let sum = C.bord(c.id); for (const x of b) sum += C.bord(x); if (bygg.length) sum = 99;
    return -.25 - (bygg.some(y => y.av === pi && C.haand(c.id, r).includes(y.v)) ? 1 : 0) - w(c.id) * .8 - (r.tabbe && sum <= 16 ? .35 : 0) - (C.bord(c.id) < 5 ? .06 : 0);
  }
  const vanlig = (hand, b, r, bygg, pi) => { let m = null, bs = -99; for (const c of valg(hand, b, r, bygg, pi)) { const s = verdi(c, b, r, hand, bygg, pi); if (s > bs) { bs = s; m = c; } } return m; };
  function lett(hand, b, r, bygg, pi) { const l = valg(hand, b, r, bygg, pi), t = l.filter(c => c.ta), u = l.filter(c => !c.ta); const a = t.length && Math.random() < .7 ? t : u; return a[Math.floor(Math.random() * a.length)]; }
  // Vanskelig: spiller ferdig runden mange ganger med tenkte kort og velger det som gir best forskjell i poeng
  function sim(s, me, forste, r) {
    const n = s.hender.length; let t = me, c = forste, b = s.bord.slice(), by = s.bygg, sist = s.sist;
    for (;;) {
      const h = s.hender[t]; if (!c && h.length) c = vanlig(h, b, r, by, t);
      if (c) { h.splice(h.indexOf(c.id), 1); if (c.ta) { s.tatt[t].push(c.id, ...c.ta); b = b.filter(x => !c.ta.includes(x)); by = by.filter(y => !c.ta.includes(y.ids[0])); sist = t; if (!b.length && !by.length) s.tab[t]++; } else if (c.paa) { const q = C.leggBygg(b, by, c.id, c.paa, c.v, t); b = q.bord; by = q.bygg; } else b.push(c.id); c = null; }
      if (s.hender.every(x => !x.length)) { if (!s.stokk.length) break; for (let k = 0; k < n; k++) s.hender[(me + k) % n] = s.stokk.splice(0, 4); }
      t = (t + 1) % n;
    }
    if (sist >= 0) s.tatt[sist].push(...b, ...[].concat(...by.map(y => y.ids)));
    const p = C.poeng(s.tatt, s.tab, sist, r).sum; let m = -99; p.forEach((x, i) => { if (i !== me) m = Math.max(m, x); }); return p[me] - m * .8;
  }
  function vanskelig(G, pi, r, ms) {
    const hand = G.players[pi].hand, l = valg(hand, G.bord, r, G.bygg, pi), ukjent = G.deck.slice(); G.players.forEach((q, i) => { if (i !== pi) ukjent.push(...q.hand); });
    return Spill.pick(l, () => Spill.stokk(ukjent.slice()), (u, c) => {
      let k = 0; const hender = G.players.map((q, i) => i === pi ? q.hand.slice() : u.slice(k, k += q.hand.length));
      return sim({ hender, stokk: u.slice(k), bord: G.bord, bygg: G.bygg, tatt: G.players.map(q => q.tatt.slice()), tab: G.players.map(q => q.tabber), sist: G.sist }, pi, c, r);
    }, ms);
  }
  window.CasinoAI = { valg, vanlig, lett, vanskelig, velg: (G, pi, r) => { const p = G.players[pi]; return p.lvl === 1 ? lett(p.hand, G.bord, r, G.bygg, pi) : p.lvl === 3 ? vanskelig(G, pi, r, Spill.MS) : vanlig(p.hand, G.bord, r, G.bygg, pi); } };
})();
