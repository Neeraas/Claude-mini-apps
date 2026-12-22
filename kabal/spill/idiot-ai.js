// Idiot: prøvespilling for nivået «Vanskelig». Bruker bare reglene i Idiot.
(function () {
  'use strict';
  const shuffle = Spill.stokk, pick = Spill.pick, R = n => Math.floor(Math.random() * n);
  const total = a => { let s = 0; for (let v = 2; v < 15; v++) s += a[v]; return s; };

  /* ---------- Idiot: bare verdiene betyr noe, så hendene er antall per verdi (2–14) ---------- */
  function idiotSim(s, me, first) {
    const r = s.rules, P = s.ps, n = P.length; let pile = s.pile, deck = s.deck, t = me, places = s.placed, steps = 0;
    const topv = () => pile.length ? pile[pile.length - 1] : 0;
    const legal = v => { const x = topv(); return v === 2 || v === 10 || !x || x === 2 || (r.five && x === 5 ? v <= 5 : v >= x); };
    const fits = v => { const x = topv(); return x && ((v === x && legal(v)) || (r.series && v === x + 1 && x !== 2 && x !== 10 && v !== 10)); };
    const out = p => !p.nh && !p.nu && !p.down.length;
    // legg vals (stigende) – gir true hvis samme spiller skal på nytt
    const put = vals => {
      const k0 = pile.length; for (const v of vals) pile.push(v);
      let burn = vals.includes(10);
      if (!burn) for (let i = pile.length - 1; i >= 3 && !burn; i--) { if (pile[i] === pile[i - 1] && pile[i] === pile[i - 2] && pile[i] === pile[i - 3] && i >= k0) burn = true; }
      if (burn) { pile = []; return true; }
      return !!r.twoAgain && vals[vals.length - 1] === 2;
    };
    const take = (p, vals, z) => { for (const v of vals) { p[z][v]--; if (z === 'hand') p.nh--; else p.nu--; } };
    const refill = p => { const g = []; while (p.nh < 3 && deck.length) { const v = deck.pop(); p.hand[v]++; p.nh++; g.push(v); } return g; };
    const pickUp = p => { for (const v of pile) p.hand[v]++; p.nh += pile.length; pile = []; };
    const choose = (p, z) => {
      const c = p[z];
      for (let v = 3; v < 15; v++) if (v !== 10 && c[v] && legal(v)) {
        const a = []; let x = v; do { for (let k = 0; k < c[x]; k++) a.push(x); x++; } while (r.series && x < 15 && x !== 10 && c[x]); return a;
      }
      if (c[10] && (pile.length >= 4 || !c[2])) return [10]; if (c[2]) return [2]; return c[10] ? [10] : null;
    };
    let act = first;
    while (steps++ < 260) {
      const p = P[t]; let again = false, done = false;
      // ett trekk
      const a = act; act = null;
      let z = p.nh ? 'hand' : p.nu ? 'up' : 'down', cont = !!(a && a.cont);
      if (a && a.end) { t = next(t); continue; }
      if (a && a.chance || !a && z !== 'down' && !(p._c = choose(p, z)) && r.chance && deck.length) {
        const v = deck.pop(); if (legal(v)) again = put([v]); else { p.hand[v]++; p.nh++; pickUp(p); } done = true;
      }
      if (!done && z === 'down') {
        let k = R(p.down.length), v = p.down[k];
        if (!legal(v)) { p.down.splice(k, 1); p.hand[v]++; p.nh++; pickUp(p); }
        else {
          p.down.splice(k, 1); again = put([v]);
          while (r.chain && !again && p.down.length) { k = R(p.down.length); v = p.down.splice(k, 1)[0]; if (!fits(v)) { p.up[v]++; p.nu++; break; } again = put([v]); }
        }
      } else if (!done) {
        let vals = a ? a.vals : p._c;
        if (!vals) pickUp(p);
        else {
          take(p, vals, z); again = put(vals); let g = refill(p);
          while (!again) {
            if (z === 'hand' && !p.nh && p.nu) { let v = topv(); if (!(p.up[v] && fits(v))) v++; if (v < 15 && p.up[v] && fits(v)) { vals = Array(p.up[v]).fill(v); take(p, vals, 'up'); again = put(vals); continue; } }
            if (r.chain && g.length) { const f = g.filter(fits); if (f.length) { const v = Math.min(...f), m = f.filter(x => x === v); g = g.filter(x => x !== v); take(p, m, 'hand'); again = put(m); g = g.concat(refill(p)); continue; } }
            break;
          }
        }
      }
      if (out(p)) { p.place = ++places; if (t === me) return 1 - (p.place - 1) / (n - 1); again = false; if (P.filter(q => !q.place).length === 1) return 0; }
      if (!again) t = next(t);
    }
    // ikke ferdig: færrest kort igjen er best
    const c = q => q.nh + q.nu + q.down.length * 1.5, m = c(P[me]), o = P.filter((q, i) => i !== me && !q.place).map(c);
    return .5 + .4 * (o.reduce((x, y) => x + y, 0) / o.length - m) / 30;
    function next(i) { do { i = (i + 1) % n; } while (P[i].place); return i; }
  }
  function idiot(G, pi, cands, VAL, ms) {
    const me = G.players[pi], seen = q => (q.seen || []).filter(id => q.hand.includes(id));
    // det maskinen ikke vet: kortstokken, alle skjulte kort (også sine egne) og kort på andres hender som ikke er tatt opp fra bunken
    const unk = G.deck.slice(); G.players.forEach((q, i) => { unk.push(...q.down); if (i !== pi) { const s = seen(q); unk.push(...q.hand.filter(id => !s.includes(id))); } });
    const uv = unk.map(VAL), cnt = ids => { const c = new Array(15).fill(0); for (const id of ids) c[VAL(id)]++; return c; };
    const base = G.players.map((q, i) => { const k = i === pi ? q.hand : seen(q); return { h: cnt(k), u: cnt(q.up), nu: q.up.length, un: q.hand.length - k.length, nh: q.hand.length, d: q.down.length, place: q.place }; });
    const pile = G.pile.map(VAL), dn = G.deck.length, placed = G.players.filter(q => q.place).length;
    return pick(cands, () => shuffle(uv.slice()), (u, c) => {
      let k = 0;
      const ps = base.map(b => { const hand = b.h.slice(); for (let i = 0; i < b.un; i++) hand[u[k++]]++; const down = u.slice(k, k += b.d); return { hand, up: b.u.slice(), nh: b.nh, nu: b.nu, down, place: b.place }; });
      return idiotSim({ rules: G.rules, ps, pile: pile.slice(), deck: u.slice(k, k + dn), placed }, pi, c);
    }, ms);
  }
  window.IdiotAI = idiot;
})();
