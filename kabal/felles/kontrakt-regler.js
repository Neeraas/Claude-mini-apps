// Kontraktspill med to kortstokker og jokere: selve reglene, uten tegning. Delt av flere spill – alt som er
// særegent for ett spill kommer inn gjennom cfg. Setter Spill.KontraktRegler.
//
// KORT   id 0..103 er vanlige kort (to av hvert): rank(id) = id % 13 + 1 (1 = ess, 11 knekt, 12 dame, 13 konge),
//        suit(id) = Math.floor((id % 52) / 13) (0 spar, 1 hjerter, 2 ruter, 3 kløver). Jokere er id 104, 105, …
// CFG    { nJoker, minEkte, runder: [{ kort, krav: { tress, serie, flush }, alt }], kjop: 'rop'|'bunke', maksBunke, poeng(id) }
// MELD   { type: 'tress'|'serie'|'flush', ids: [id], verdi }
//        tress: verdi = rang. ids: ekte kort først, jokere sist.
//        flush: verdi = farge. ids: ekte kort etter rang, jokere sist.
//        serie: verdi = { farge, lav }. ids står lavt → høyt, og plass i står for rang lav + i (14 = høyt ess).
//
// rank(id), suit(id), erJoker(id), stokk(nJoker) → alle id-ene, ustokket
// gyldig(type, ids, cfg)          → meld eller null. Rekkefølgen på ids har ingenting å si. I en serie settes jokerne
//                                   først i hullene, og de som er til overs øverst (så nederst når toppen er nådd).
// sjekk(meld, cfg)                → true hvis melden er lovlig slik den ligger (jokerne der de står)
// staarFor(meld, i)               → { rank, suit, pos } for plass i. serie: rank 1..13 (høyt ess gir rank 1, pos 14),
//                                   tress: suit er null, flush: rank er null
// finnKontrakt(hand, krav, cfg, alt) → [meld] (tress først, så serie, så flush) eller null. alt: alle kortene må med.
//                                   Ellers: færrest poeng igjen på hånden, så færrest jokere brukt, så flest kort lagt.
// sjekkValg(ids, krav, cfg)       → [meld] hvis akkurat disse kortene (alle) kan deles i kontrakten, ellers null
// mangler(hand, krav, cfg, alt)   → omtrent hvor mange kort hånden er unna kontrakten. 0 = kan legge ned (sikkert).
//                                   Med alt = true telles også kort som ikke passer inn; 0 = kan gå ut med alle kortene.
// avstand(hand, krav, cfg, alt)   → { m, l }: m = kort som mangler, l = løse kort som ikke passer inn (anslag når m > 0)
// kanPaa(meld, id, cfg, ende)     → ny meld hvis kortet kan legges på, ellers null. ende: 'lav'|'hoy' tvinger enden
//                                   i en serie; uten ende velges den høye når begge går.
// bytte(meld, id)                 → { meld, joker } hvis kortet kan ta plassen til en joker, ellers null
// sum(ids, cfg)                   → straffepoeng for kortene
(function () {
  'use strict';
  const S = window.Spill = window.Spill || {};
  const rank = id => id % 13 + 1, suit = id => Math.floor(id % 52 / 13), erJoker = id => id >= 104;
  const stokk = nJoker => { const a = []; for (let i = 0; i < 104 + (nJoker || 0); i++) a.push(i); return a; };
  const minE = cfg => cfg && cfg.minEkte != null ? cfg.minEkte : 2;
  const sum = (ids, cfg) => { let s = 0; for (const id of ids) s += cfg.poeng(id); return s; };
  const ix = id => suit(id) * 13 + rank(id) - 1, ip = (s, p) => s * 13 + (p === 14 ? 0 : p - 1);   // plass i tabeller på 52

  // ── En meld ──────────────────────────────────────────────────────────────────────────────────────────────────────
  function gyldig(type, ids, cfg) {
    const me = minE(cfg), e = [], j = [];
    for (const id of ids) (erJoker(id) ? j : e).push(id);
    j.sort((a, b) => a - b);
    if (!e.length || e.length < me) return null;
    if (type === 'tress') {                                                // minst tre av samme rang, fargen er fri
      if (ids.length < 3) return null; const r = rank(e[0]);
      for (const id of e) if (rank(id) !== r) return null;
      return { type, ids: e.sort((a, b) => suit(a) - suit(b) || a - b).concat(j), verdi: r };
    }
    const f = suit(e[0]); for (const id of e) if (suit(id) !== f) return null;
    if (type === 'flush') {                                                // minst fire i samme farge, like kort går fint
      if (ids.length < 4) return null;
      return { type, ids: e.sort((a, b) => rank(a) - rank(b) || a - b).concat(j), verdi: f };
    }
    if (type !== 'serie') return null;
    const n = ids.length; if (n < 4 || n > 13) return null;               // aldri to ess, så høyst 13 kort
    for (const ess of [1, 14]) {                                           // esset prøves først lavt, så høyt
      const paa = {}; let mn = 99, mx = 0, ok = true;
      for (const id of e) { const p = rank(id) === 1 ? ess : rank(id); if (paa[p] != null) { ok = false; break; } paa[p] = id; if (p < mn) mn = p; if (p > mx) mx = p; }
      if (!ok) return null;                                                // samme rang to ganger
      if (mx - mn + 1 <= n) {
        const lav = Math.min(mn, 15 - n), ut = []; let q = 0;              // jokere til overs øverst, resten nederst
        for (let p = lav; p < lav + n; p++) ut.push(paa[p] != null ? paa[p] : j[q++]);
        return { type, ids: ut, verdi: { farge: f, lav } };
      }
      if (mn !== 1) break;                                                 // uten ess er det ingenting mer å prøve
    }
    return null;
  }
  function staarFor(meld, i) {
    if (meld.type === 'tress') return { rank: meld.verdi, suit: null, pos: meld.verdi };
    if (meld.type === 'flush') return { rank: null, suit: meld.verdi, pos: null };
    const p = meld.verdi.lav + i; return { rank: p === 14 ? 1 : p, suit: meld.verdi.farge, pos: p };
  }
  function sjekk(meld, cfg) {
    if (!meld || !meld.ids) return false;
    if (meld.type !== 'serie') { const g = gyldig(meld.type, meld.ids, cfg); return !!g && g.verdi === meld.verdi; }
    const n = meld.ids.length, v = meld.verdi; let e = 0;
    if (n < 4 || n > 13 || v.lav < 1 || v.lav + n - 1 > 14) return false;
    for (let i = 0; i < n; i++) { const id = meld.ids[i]; if (erJoker(id)) continue; e++; const p = v.lav + i; if (suit(id) !== v.farge || rank(id) !== (p === 14 ? 1 : p)) return false; }
    return e >= Math.max(1, minE(cfg));
  }
  // Legge på: tress – samme rang, flush – samme farge, serie – neste kort i en av endene. Joker går overalt.
  function kanPaa(meld, id, cfg, ende) {
    const jo = erJoker(id);
    if (meld.type === 'tress') return jo || rank(id) === meld.verdi ? gyldig('tress', meld.ids.concat(id), cfg) : null;
    if (meld.type === 'flush') return jo || suit(id) === meld.verdi ? gyldig('flush', meld.ids.concat(id), cfg) : null;
    const n = meld.ids.length, lav = meld.verdi.lav, top = lav + n - 1, f = meld.verdi.farge;
    if (n >= 13) return null;
    let hoy = top < 14, la = lav > 1;
    if (!jo) { if (suit(id) !== f) return null; const r = rank(id); hoy = hoy && (r === 1 ? top === 13 : r === top + 1); la = la && r === lav - 1; }
    if (ende === 'lav') hoy = false; else if (ende === 'hoy') la = false;
    if (hoy) return { type: 'serie', ids: meld.ids.concat(id), verdi: { farge: f, lav } };
    if (la) return { type: 'serie', ids: [id].concat(meld.ids), verdi: { farge: f, lav: lav - 1 } };
    return null;
  }
  // Bytte ut en joker: kortet må være det jokeren står for (tress: rangen, flush: fargen, serie: akkurat kortet)
  function bytte(meld, id) {
    if (erJoker(id)) return null;
    let k = -1;
    if (meld.type === 'serie') { for (let i = 0; i < meld.ids.length && k < 0; i++) if (erJoker(meld.ids[i])) { const s = staarFor(meld, i); if (s.rank === rank(id) && s.suit === suit(id)) k = i; } }
    else if (meld.type === 'tress' ? rank(id) === meld.verdi : suit(id) === meld.verdi) k = meld.ids.findIndex(erJoker);
    if (k < 0) return null;
    const joker = meld.ids[k], ids = meld.ids.slice(); ids[k] = id;
    if (meld.type === 'serie') return { meld: { type: 'serie', ids, verdi: { farge: meld.verdi.farge, lav: meld.verdi.lav } }, joker };
    return { meld: gyldig(meld.type, ids, { minEkte: 1 }), joker };
  }

  // ── Finne kontrakten på en hånd ──────────────────────────────────────────────────────────────────────────────────
  // Trinn 2: kortene som er igjen når seriene er tatt (n = antall per farge og rang) skal gi nT tress og nF flush.
  // Velger rang for hver tress og farge for hver flush. Alle kort i en valgt rang eller farge blir med. Kort som
  // passer begge steder (mv) flyttes fra flushen til tressen når tressen trenger dem.
  // → { rest, la, def, t, f, mv } med minst vekt igjen (rest), så færrest jokere som trengs (def), eller null
  function trinn2(n, J, nT, nF, me, alt, w) {
    let best = null, ferdig = false;
    const f = [0, 0, 0, 0], fl = [0, 0, 0, 0], t = new Array(13).fill(0), mv = [];
    function rang(r, igjen, def, rest, la) {
      if (ferdig || def > J || best && rest > best.rest) return;
      if (r === 13) {
        if (igjen) return; let d = def;
        for (let s = 0; s < 4; s++) if (f[s]) { if (fl[s] < f[s] * me) return; d += Math.max(0, 4 * f[s] - fl[s]); }
        if (d > J) return;
        if (!best || rest < best.rest || rest === best.rest && d < best.def) best = { rest, la, def: d, t: t.slice(), f: f.slice(), mv: mv.slice() };
        if (alt) ferdig = true; return;
      }
      let b = 0, lr = 0, x = 0; const xs = [];
      for (let s = 0; s < 4; s++) { const c = n[s * 13 + r]; if (!c) continue; if (f[s]) { xs.push(s); x += c; } else { b += c; lr += c * w[s * 13 + r]; } }
      if (!(alt && b)) rang(r + 1, igjen, def, rest + lr, la + b);         // ingen tress i denne rangen
      for (let k = 1; k <= igjen && b + x >= k * me; k++) {                // k tress i samme rang (to kortstokker)
        const tak = Math.max(3 * k, k * me); t[r] = k;
        (function flytt(i, har) {
          if (i === xs.length) { if (har >= k * me) rang(r + 1, igjen - k, def + Math.max(0, 3 * k - har), rest, la); return; }
          const s = xs[i], c = n[s * 13 + r];
          for (let q = 0; q <= c && (q === 0 || har + q <= tak); q++) { fl[s] -= q; if (q) mv.push(s * 13 + r, q); flytt(i + 1, har + q); if (q) mv.length -= 2; fl[s] += q; }
        })(0, b);
        t[r] = 0;
      }
    }
    (function farger(s, igjen) {
      if (s === 4) { if (igjen) return; for (let q = 0; q < 4; q++) { fl[q] = 0; if (f[q]) for (let r = 0; r < 13; r++) fl[q] += n[q * 13 + r]; } rang(0, nT, 0, 0, 0); return; }
      for (let k = 0; k <= igjen && !ferdig; k++) { f[s] = k; farger(s + 1, igjen - k); } f[s] = 0;
    })(0, nF);
    return best;
  }
  // Alle måter å ta en serie ut av hånden på: fra kort a til kort b i en farge, med jokere i hullene. Et kort inne i
  // serien kan også hoppes over (joker i stedet) når det kan trenges i en tress eller flush.
  function vinduer(n, J, me, nT, nF) {
    const W = [];
    for (let s = 0; s < 4; s++) for (let a = 1; a <= 14; a++) if (n[ip(s, a)]) for (let b = a; b <= 14 && b - a < 13; b++) if (n[ip(s, b)]) {
      const inne = [], hopp = []; let hull = 0;
      for (let p = a + 1; p < b; p++) { const i = ip(s, p); if (!n[i]) { hull++; continue; } inne.push(i); if (nF) hopp.push(i); else if (nT && n[i] === 1) { const r = i % 13; let c = 0; for (let q = 0; q < 4; q++) if (q !== s) c += n[q * 13 + r]; if (c) hopp.push(i); } }
      const fast = hull + Math.max(0, 4 - (b - a + 1)), lov = Math.min(2, J - fast), ender = a === b ? [ip(s, a)] : [ip(s, a), ip(s, b)];
      if (lov < 0) continue;
      const lag = bort => { const bruk = ender.concat(inne.filter(i => bort.indexOf(i) < 0)); if (bruk.length >= Math.max(1, me)) W.push({ s, a, b, bruk, jok: fast + bort.length, len: Math.max(4, b - a + 1) }); };
      lag([]);
      if (lov >= 1) for (let i = 0; i < hopp.length; i++) { lag([hopp[i]]); if (lov >= 2) for (let k = i + 1; k < hopp.length; k++) lag([hopp[i], hopp[k]]); }
    }
    return W;
  }
  const MAKS = 20000, MS = 30;                                             // tak på søket: antall forsøk og tid
  // o.alt: alle kort må med. o.tell: tell kort i stedet for poeng. o.en: første løsning holder.
  // → { rest, plan } der plan kan bygges til melder
  function sok(hand, krav, cfg, o) {
    const me = minE(cfg), nT = krav.tress | 0, nS = krav.serie | 0, nF = krav.flush | 0, alt = !!o.alt;
    if (hand.length < 3 * nT + 4 * nS + 4 * nF || !(nT + nS + nF)) return null;
    const n = new Array(52).fill(0), w = new Array(52).fill(0); let J = 0, wJ = 0, ekte = 0;
    for (const id of hand) if (erJoker(id)) { J++; wJ = o.tell ? 1 : cfg.poeng(id); } else { const i = ix(id); n[i]++; ekte++; w[i] = o.tell ? 1 : cfg.poeng(id); }
    const W = nS ? vinduer(n, J, me, nT, nF) : [], valgt = [], t0 = Date.now();
    let best = null, noder = 0, stopp = false;
    function ser(i, fra, Jr, brukt) {
      if (stopp) return;
      if (i === nS) {
        if (++noder > MAKS || (noder & 31) === 0 && Date.now() - t0 > MS) stopp = true;
        const b = trinn2(n, Jr, nT, nF, me, alt, w); if (!b) return;
        let kap = 99; if (!nT && !nF) { kap = 0; for (const v of valgt) kap += 13 - v.len; }
        const ledig = Jr - b.def, dump = alt || wJ > 0 ? Math.min(ledig, kap) : 0;   // jokere til overs legges også ned
        if (alt && dump < ledig) return;
        const rest = b.rest + (ledig - dump) * wJ, jb = J - ledig + dump, lagt = ekte - b.la + jb;
        if (!best || rest < best.rest || rest === best.rest && (jb < best.jb || jb === best.jb && lagt > best.lagt))
          best = { rest, jb, lagt, dump, loese: b.la + ledig - dump, ser: valgt.slice(), b };
        if (alt || o.en) stopp = true; return;
      }
      for (let k = fra; k < W.length && !stopp; k++) {
        const v = W[k]; if (v.jok > Jr) continue; let ok = true;
        for (const q of v.bruk) if (!n[q]) { ok = false; break; }
        if (!ok) continue;
        for (const q of v.bruk) n[q]--; valgt.push(v);
        ser(i + 1, k, Jr - v.jok, brukt + v.bruk.length);
        valgt.pop(); for (const q of v.bruk) n[q]++;
      }
    }
    ser(0, 0, J, 0);
    return best;
  }
  // Gjør planen fra søket om til melder med ekte kort-id
  function bygg(hand, p, cfg) {
    const ids = []; for (let i = 0; i < 52; i++) ids.push([]); const jok = [];
    for (const id of hand) (erJoker(id) ? jok : ids[ix(id)]).push(id);
    jok.sort((a, b) => b - a);
    const tr = [], se = [], fl = [], flyttet = {};
    for (const v of p.ser) { const m = v.bruk.map(i => ids[i].pop()); for (let k = 0; k < v.jok; k++) m.push(jok.pop()); se.push(m); }
    for (let i = 0; i < p.b.mv.length; i += 2) flyttet[p.b.mv[i]] = p.b.mv[i + 1];
    const del = (kort, k, min, til) => { const d = []; for (let i = 0; i < k; i++) d.push([]); kort.forEach((id, i) => d[i % k].push(id)); for (const m of d) { while (m.length < min) m.push(jok.pop()); til.push(m); } };
    for (let r = 0; r < 13; r++) if (p.b.t[r]) {                           // tress: alle i rangen, delt jevnt når det er flere
      const kort = [];
      for (let s = 0; s < 4; s++) { const i = s * 13 + r; let ant = p.b.f[s] ? flyttet[i] || 0 : ids[i].length; while (ant-- > 0) kort.push(ids[i].pop()); }
      del(kort, p.b.t[r], 3, tr);
    }
    for (let s = 0; s < 4; s++) if (p.b.f[s]) { const kort = []; for (let r = 0; r < 13; r++) { const a = ids[s * 13 + r]; while (a.length) kort.push(a.pop()); } del(kort, p.b.f[s], 4, fl); }
    for (let d = p.dump; d > 0; d--) {                                     // jokere til overs: helst på en tress eller flush
      const m = tr[0] || fl[0] || se.find(x => x.length < 13); if (!m) return null; m.push(jok.pop());
    }
    const ut = [];
    for (const m of tr) ut.push(gyldig('tress', m, cfg));
    for (const m of se) ut.push(gyldig('serie', m, cfg));
    for (const m of fl) ut.push(gyldig('flush', m, cfg));
    return ut.every(Boolean) ? ut : null;
  }
  function finnKontrakt(hand, krav, cfg, alt) { const p = sok(hand, krav, cfg, { alt: !!alt }); return p ? bygg(hand, p, cfg) : null; }
  const sjekkValg = (ids, krav, cfg) => finnKontrakt(ids, krav, cfg, true);

  // ── Hvor langt unna er hånden? ───────────────────────────────────────────────────────────────────────────────────
  // Grovt og raskt: hver serie er et vindu på fire plasser, tress og flush tar de rangene og fargene det er mest av.
  // Jokere fyller plasser som mangler, men ikke dem som må være ekte kort (minEkte).
  function anslag(hand, krav, cfg, alt) {
    const me = minE(cfg), nT = krav.tress | 0, nS = krav.serie | 0, nF = krav.flush | 0;
    const n = new Array(52).fill(0); let J = 0, ekte = 0;
    for (const id of hand) if (erJoker(id)) J++; else { n[ix(id)]++; ekte++; }
    const V = [[]], sett = {};
    if (nS) for (let s = 0; s < 4; s++) for (let a = 1; a <= 11; a++) { const v = []; for (let p = a; p < a + 4; p++) if (n[ip(s, p)]) v.push(ip(s, p)); if (v.length && !sett[v.join()]) { sett[v.join()] = 1; V.push(v); } }
    let bm = 99, bl = 99;
    const fs = []; (function f(s, igjen, a) { if (s === 4) { if (!igjen) fs.push(a.slice()); return; } for (let k = 0; k <= igjen; k++) { a[s] = k; f(s + 1, igjen - k, a); } })(0, nF, [0, 0, 0, 0]);
    const cr = new Array(13), ord = [];
    function slutt(need, jb, used) {
      for (const f of fs) {
        let nd = need, j = jb, u = used; const over = [0, 0, 0, 0];
        for (let s = 0; s < 4; s++) if (f[s]) { let c = 0; for (let r = 0; r < 13; r++) c += n[s * 13 + r]; u += c; over[s] = Math.max(0, c - Math.max(4, me) * f[s]); const mg = Math.max(0, 4 * f[s] - c); nd += mg; j += mg - Math.min(mg, Math.max(0, me * f[s] - c)); }
        if (nT) {
          ord.length = 0;
          for (let r = 0; r < 13; r++) { let b = 0, x = 0; for (let s = 0; s < 4; s++) { const c = n[s * 13 + r]; if (!f[s]) b += c; else if (over[s]) x += Math.min(c, over[s]); } cr[r] = b; let c = b + x, d = 0; while (c > 0 && d < nT) { ord.push((Math.min(c, 3) << 8) | (d ? 0 : 16) | r); c -= 3; d++; } }
          ord.sort((p, q) => q - p);
          const sett2 = {};
          for (let i = 0; i < nT; i++) {
            if (i >= ord.length) { nd += 3; j += Math.max(0, 3 - me); continue; }
            const r = ord[i] & 15; let har;
            if (sett2[r] == null) { har = Math.min(3, cr[r]); u += cr[r]; sett2[r] = cr[r] - har; for (let s = 0; s < 4 && har < 3; s++) if (f[s] && over[s] && n[s * 13 + r]) { const q = Math.min(3 - har, n[s * 13 + r], over[s]); har += q; over[s] -= q; } }
            else { har = Math.min(3, sett2[r]); sett2[r] -= har; }
            const mg = 3 - har; nd += mg; j += mg - Math.min(mg, Math.max(0, me - har));
          }
        }
        const m = nd - Math.min(J, j), l = Math.max(0, ekte - u), v = alt ? Math.max(m, l) : m, bv = alt ? Math.max(bm, bl) : bm;
        if (v < bv || v === bv && m + l < bm + bl) { bm = m; bl = l; }
      }
    }
    (function ser(i, fra, need, jb, used) {
      if (i === nS) { slutt(need, jb, used); return; }
      for (let k = fra; k < V.length; k++) {
        const v = V[k].filter(q => n[q] > 0), c = v.length, mg = 4 - c; if (k && !c) continue;
        for (const q of v) n[q]--;
        ser(i + 1, k, need + mg, jb + mg - Math.min(mg, Math.max(0, me - c)), used + c);
        for (const q of v) n[q]++;
      }
    })(0, 0, 0, 0, 0);
    return { m: bm, l: bl };
  }
  function avstand(hand, krav, cfg, alt) {
    const a = anslag(hand, krav, cfg, alt); let J = 0; for (const id of hand) if (erJoker(id)) J++;
    // anslaget kan bomme når jokere spenner langt eller kort kan stå to steder – da avgjør det nøyaktige søket
    if (a.m > 0 && a.m <= 2 && (J >= 2 || krav.flush) && sok(hand, krav, cfg, { en: true })) a.m = 0;
    if (a.m === 0) { const p = sok(hand, krav, cfg, alt ? { tell: true } : { en: true }); if (!p) a.m = 1; else if (alt) a.l = p.loese; }
    return a;
  }
  const mangler = (hand, krav, cfg, alt) => { const a = avstand(hand, krav, cfg, alt); return alt ? Math.max(a.m, a.l) : a.m; };

  S.KontraktRegler = { rank, suit, erJoker, stokk, gyldig, sjekk, staarFor, finnKontrakt, sjekkValg, mangler, avstand, kanPaa, bytte, sum };
})();
