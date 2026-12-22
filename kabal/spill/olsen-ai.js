// Olsen: prøvespilling for nivået «Vanskelig». Bruker bare reglene i Olsen.
(function () {
  'use strict';
  const shuffle = Spill.stokk, pick = Spill.pick;
  /* ---------- Olsen ---------- */
  const S = id => Math.floor(id / 13), K = id => id % 13 + 1;
  function olsenSim(s, me, first) {
    const r = s.rules, P = s.ps, n = P.length; let { pile, deck, wish, due, turns } = s, t = me, placed = s.placed, drawn = s.drawn, act = first, steps = 0, idle = 0;
    const next = i => { do { i = (i + 1) % n; } while (P[i].place); return i; };
    const ok = id => { const k = K(id), x = pile[pile.length - 1]; if (due) return k === 2; if (k === 8) return !(r.first8 && turns < n); return S(id) === (wish >= 0 ? wish : S(x)) || (wish < 0 && k === K(x)); };
    const draw = p => { if (!deck.length) { if (pile.length < 2) return false; const x = pile.pop(); deck = shuffle(pile); pile = [x]; } p.hand.push(deck.pop()); return true; };
    const major = h => { const c = [0, 0, 0, 0]; for (const id of h) if (K(id) !== 8) c[S(id)]++; return c.indexOf(Math.max(...c)); };
    while (steps++ < 200) {
      const p = P[t]; let ids = null, w = -1, pass = false;
      if (act) { ids = act.ids; w = act.wish == null ? -1 : act.wish; pass = !!act.pass; if (act.draw) { act = null; if (draw(p)) drawn++; continue; } act = null; }
      else {
        const c = [0, 0, 0, 0]; for (const id of p.hand) if (K(id) !== 8) c[S(id)]++;
        let bs = -1, e = -1;
        for (const id of p.hand) { if (!ok(id)) continue; if (K(id) === 8) { e = id; continue; }
          let g = [id], tp = id; if (r.multi) for (const x of p.hand) if (x !== id && K(x) === K(id)) { g.push(x); }
          if (g.length > 1) { let b = 1; for (let i = 2; i < g.length; i++) if (c[S(g[i])] > c[S(g[b])]) b = i; tp = g.splice(b, 1)[0]; g.push(tp); }
          const sc = g.length * 3 + c[S(tp)]; if (sc > bs) { bs = sc; ids = g; } }
        if (!ids && e >= 0) { ids = [e]; w = major(p.hand); }
        if (!ids) {
          if (due) { while (due > 0 && draw(p)) due--; due = 0; pass = true; }
          else if (drawn < r.draws && draw(p)) { drawn++; continue; } else pass = true;
        }
      }
      if (ids) { idle = 0; p.hand = p.hand.filter(x => !ids.includes(x)); for (const x of ids) pile.push(x); wish = K(ids[0]) === 8 ? w : -1; if (r.two && K(ids[0]) === 2) due += 2 * ids.length; }
      else if (!drawn) idle++;
      turns++; drawn = 0;
      if (!p.hand.length) { p.place = ++placed; if (t === me) return 1 - (p.place - 1) / (n - 1); if (r.stop || P.filter(q => !q.place).length === 1) break; }
      if (idle > n * 2) break;
      t = next(t);
    }
    const m = P[me].hand.length, o = P.filter((q, i) => i !== me); return (n - 1 - o.filter(q => q.place || q.hand.length < m).length) / (n - 1) * .8 - m * .004;
  }
  function olsen(G, pi, cands, rules, ms) {
    const unk = G.deck.slice(); G.players.forEach((q, i) => { if (i !== pi) unk.push(...q.hand.filter(id => !(q.seen || []).includes(id))); });
    const placed = G.players.filter(q => q.place).length;
    return pick(cands, () => shuffle(unk.slice()), (u, c) => {
      let k = 0;
      const ps = G.players.map((q, i) => { if (i === pi) return { hand: q.hand.slice(), place: q.place }; const kn = q.hand.filter(id => (q.seen || []).includes(id)), m = q.hand.length - kn.length; return { hand: kn.concat(u.slice(k, k += m)), place: q.place }; });
      return olsenSim({ rules, ps, pile: G.pile.slice(), deck: u.slice(k), wish: G.wish == null ? -1 : G.wish, due: G.due, turns: G.turns, placed, drawn: G.drawn }, pi, c);
    }, ms);
  }
  window.OlsenAI = olsen;
})();
