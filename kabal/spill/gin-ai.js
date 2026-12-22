// Gin rummy: maskinspilleren. Bruker bare reglene i gin-regler.js, og bare det en spiller kan se.
(function () {
  'use strict';
  const R = window.GinRegler, { rank, suit, verdi, dw } = R;
  // Muligheter: kort som nesten er en gruppe, er verdt å beholde. ute: kort som er kastet eller ligger hos motstanderen
  function nytte(id, h, ute) {
    let s = 0; const r = rank(id), f = suit(id);
    for (const x of h) if (x !== id) { if (rank(x) === r) s += 2; else if (suit(x) === f) { const d = Math.abs(rank(x) - r); if (d === 1) s += 2; else if (d === 2) s += 1; } }
    if (ute && s) { let borte = 0; for (let q = 0; q < 4; q++) if (ute.has(q * 13 + r - 1)) borte++; if (r > 1 && ute.has(id - 1)) borte++; if (r < 13 && ute.has(id + 1)) borte++; s = Math.max(0, s - borte * P.b); }
    return s;
  }
  const P = { n: 1.1, f: 1, b: .4, v: .02 };                               // vekter, funnet ved å la maskinene spille mot hverandre
  function kast(h, ikke, ute, kjent) {                                      // → [{ id, dw, s }] best først
    return h.filter(id => id !== ikke).map(id => {
      const rest = h.filter(x => x !== id), d = dw(rest); let s = d - verdi(id) * (ute ? P.v : .02) + nytte(id, h, ute) * (ute ? P.n : 1.1);
      if (kjent && kjent.length) for (const x of kjent) if (rank(x) === rank(id) || suit(x) === suit(id) && Math.abs(rank(x) - rank(id)) === 1) s += P.f;
      return { id, dw: d, s };
    }).sort((a, b) => a.s - b.s);
  }
  const tarBunken = (h, id) => { const naa = dw(h), k = Math.min(...h.map(x => dw(h.filter(y => y !== x).concat(id)))); return R.alle(h.concat(id)).some(m => m >> h.length & 1) && k < naa || k <= 10 && naa > 10 && naa - k >= 1; };
  const banker = (d, grense, trekk) => d <= grense && (d === 0 || trekk < 7 || d <= 6);
  // Prøvespill: to vanlige spillere spiller ferdig hånden. → poeng for meg minus poeng for den andre
  function sim(s, me, forste, r) {
    const H = s.hender; let t = me, c = forste, { stokk, bunke, trekk } = s;
    for (let n = 0; n < 44; n++) {
      if (!c) {
        const b = bunke[bunke.length - 1]; let fra = null; if (tarBunken(H[t], b)) { bunke.pop(); H[t].push(b); fra = b; } else H[t].push(stokk.pop()); trekk++;
        const k = H[t].filter(x => x !== fra).map(id => { const d = dw(H[t].filter(x => x !== id)); return { id, dw: d, s: d + nytte(id, H[t]) * 1.1 - verdi(id) * .02 }; }).reduce((a, x) => x.s < a.s ? x : a); c = { id: k.id, bank: banker(k.dw, s.grense, trekk / 2) };
      }
      H[t].splice(H[t].indexOf(c.id), 1); bunke.push(c.id);
      if (c.bank) { const o = R.oppgjor(H[t], H[1 - t], r), p = o.poeng + 20; return (o.vinner === 'banker') === (t === me) ? p : -p; }
      if (stokk.length <= 2) return 0; t = 1 - t; c = null;
    }
    return 0;
  }
  const ukjente = (G, pi) => { const o = G.players[1 - pi]; return G.deck.concat(o.hand.filter(x => !G.kjent[1 - pi].includes(x))); };
  // Tenkt fordeling. En motstander som har spilt lenge, har trolig en god hånd, så det trekkes flere og den beste brukes.
  function verden(G, pi) {
    const n = Math.min(5, 1 + Math.floor(G.trekk / 3)); let b = null, bd = 99; for (let i = 0; i < n; i++) { const w = verden1(G, pi), d = n > 1 ? dw(w.mot) : 0; if (d < bd) { bd = d; b = w; } } return b;
  }
  function verden1(G, pi) { const u = Spill.stokk(ukjente(G, pi)), k = G.kjent[1 - pi].filter(x => G.players[1 - pi].hand.includes(x)), n = G.players[1 - pi].hand.length - k.length; return { mot: k.concat(u.slice(0, n)), stokk: u.slice(n) }; }
  const stilling = (G, pi, w, r) => { const H = []; H[pi] = G.players[pi].hand.slice(); H[1 - pi] = w.mot.slice(); return { hender: H, stokk: w.stokk.slice(), bunke: G.bunke.slice(), trekk: G.trekk, grense: G.grense }; };
  const ute = (G, pi) => new Set(G.bunke.concat(G.kjent[1 - pi]));
  window.GinAI = {
    P,
    // Skal maskinen ta det øverste kortet i bunken?
    ta(G, pi) { const p = G.players[pi], id = G.bunke[G.bunke.length - 1]; if (p.lvl === 1 && Math.random() < .3) return Math.random() < .35; return tarBunken(p.hand, id); },
    // Hvilket kort skal kastes, og skal det bankes? → { id, bank }
    kast(G, pi, r) {
      const p = G.players[pi], l = kast(p.hand, G.tatt, p.lvl > 1 ? ute(G, pi) : null, p.lvl === 3 ? G.kjent[1 - pi] : null);
      if (p.lvl === 1) { const k = l[Math.floor(Math.random() * Math.min(l.length, 4))], q = l.reduce((a, x) => x.dw < a.dw ? x : a); if (q.dw <= G.grense && Math.random() < .5) return { id: q.id, bank: true }; return { id: k.id, bank: false }; }
      const min = l.reduce((a, x) => x.dw < a.dw || x.dw === a.dw && verdi(x.id) > verdi(a.id) ? x : a);
      if (p.lvl === 3) {
        if (min.dw === 0) return { id: min.id, bank: true };
        if (min.dw > G.grense) return { id: l[0].id, bank: false };
        // Kan banke: prøv å banke nå mot å spille videre
        return Spill.pick([{ id: min.id, bank: true }, { id: l[0].id, bank: false }], () => verden(G, pi), (w, x) => sim(stilling(G, pi, w, r), pi, x, r), Spill.MS);
      }
      if (banker(min.dw, G.grense, G.trekk / 2)) return { id: min.id, bank: true };
      // Vanlig bommer av og til på det beste kortet, slik folk gjør
      return { id: l[l.length > 2 && Math.random() < .35 ? 1 + Math.floor(Math.random() * 2) : 0].id, bank: false };
    }
  };
})();
