// Kontraktspill med to kortstokker og jokere: maskinspilleren. Bruker bare reglene i kontrakt-regler.js og bare det
// en spiller kan se. Setter Spill.KontraktAI.
//
// Alle funksjonene tar c = { hand, krav, cfg, alt, nede, bord, bunke, stokkIgjen, andre, lvl }
//   hand: kortene mine, krav/alt: rundens kontrakt, nede: jeg har lagt ned, bord: meldene på bordet,
//   bunke: kastebunken (siste = øverst), stokkIgjen: kort i stokken, andre: antall kort hos de andre, lvl: 1–3
// trekk(c)   → 'stokk' eller { bunke: k } (k = 1 når cfg.kjop er 'rop', 1..cfg.maksBunke når den er 'bunke')
// rop(c)     → true hvis jeg (utenfor tur, ikke nede) vil rope på det øverste kortet og ta et straffekort
// gi(c, id)  → 'selv' (jeg tar kortet som mitt trekk) eller 'gi' (den som ropte får det)
// tur(c)     → det som skal gjøres etter trekket og før kastet, i rekkefølge:
//              { a: 'ned', melds }  legg ned kontrakten
//              { a: 'paa', id, m, ende }  legg kort id på bord[m]. ende er bare satt ('lav') når en joker skal
//                                   nederst i en serie: bruk kanPaa(bord[m], id, cfg, ende)
//              { a: 'bytt', id, m } bytt ut en joker i bord[m] med kort id (jokeren kommer på hånden)
//              m teller i bordet slik det er akkurat da: mine nye melder legges bakerst i den rekkefølgen de står i melds.
// kast(c)    → kortet som skal kastes fra c.hand (kalles etter tur, aldri med tom hånd)
(function () {
  'use strict';
  const S = window.Spill = window.Spill || {}, R = S.KontraktRegler, rank = R.rank, suit = R.suit, erJoker = R.erJoker;
  const uten = (h, id) => { const a = h.slice(); a.splice(a.indexOf(id), 1); return a; };
  const minst = a => a && a.length ? Math.min.apply(null, a) : 99;
  // Hvor langt unna kontrakten hånden er. 10 per kort som mangler; når alle kort må med teller de løse også.
  function verdi(h, c) { const a = R.avstand(h, c.krav, c.cfg, c.alt); return c.alt ? 10 * Math.max(a.m, a.l) + a.m + a.l : 10 * a.m; }
  // Muligheter: kort som har selskap (samme rang, nær i samme farge, samme farge) er verdt å beholde
  function nytte(id, h, krav) {
    const r = rank(id), f = suit(id); let lik = 0, nabo = 0, farge = 0, dobbel = false;
    for (const x of h) if (x !== id && !erJoker(x)) {
      if (rank(x) === r) { lik++; if (suit(x) === f) dobbel = true; }
      else if (suit(x) === f) { let d = Math.abs(rank(x) - r); if (r === 1 || rank(x) === 1) d = Math.min(d, 13 - d); nabo += d === 1 ? 2 : d === 2 ? 1.2 : d === 3 ? .5 : 0; }
      if (suit(x) === f) farge++;
    }
    return (krav.tress && lik ? 1.5 + lik : 0) + (krav.serie ? nabo * (dobbel ? .5 : 1) : 0) + (krav.flush ? farge * .8 : 0);
  }
  // Kan kortet brukes på bordet (legges på eller byttes mot en joker)?
  const passer = (id, bord, cfg) => bord.some(m => R.kanPaa(m, id, cfg) || cfg.bytt !== false && m.type === 'serie' && R.bytte(m, id));
  // Gevinsten ved å ta disse kortene fra bunken, målt i verdi(). Positiv = nærmere kontrakten.
  function gevinst(c, kort, v0) {
    const h = c.hand.concat(kort);
    if (!c.alt) return v0 - verdi(h, c);
    if (R.finnKontrakt(h, c.krav, c.cfg, true)) return 999;
    let b = 1e9; const sett = {};                                           // alle kort må med: regn med det beste kastet
    for (const x of h) { if (erJoker(x)) continue; const k = x % 52; if (sett[k]) continue; sett[k] = 1; const v = verdi(uten(h, x), c); if (v < b) b = v; }
    return v0 - b - 10 * (kort.length - 1);
  }
  function trekk(c) {
    const cfg = c.cfg, n = c.bunke.length, lvl = c.lvl || 2; if (!n) return 'stokk';
    const topp = c.bunke[n - 1];
    if (c.nede) {                                                          // etter at jeg er nede teller bare kort som kan legges
      const bra = passer(topp, c.bord, cfg);
      return (lvl === 1 ? Math.random() < (bra ? .5 : .05) : bra) ? { bunke: 1 } : 'stokk';
    }
    const v0 = verdi(c.hand, c), maks = cfg.kjop === 'bunke' ? Math.min(cfg.maksBunke || 1, n, 1 + (c.stokkIgjen | 0), lvl === 3 ? 9 : 2) : 1;
    let bk = 0, bu = c.alt ? 0 : .35;
    for (let k = 1; k <= maks; k++) {                                      // flere kort fra bunken koster like mange ekstra fra stokken
      const g = gevinst(c, c.bunke.slice(n - k), v0) / 10, u = c.alt ? g : g - .6 * (k - 1);
      if (u > bu) { bu = u; bk = k; }
    }
    if (lvl === 1) return Math.random() < (bk ? .5 : .08) ? { bunke: bk || 1 } : 'stokk';
    return bk ? { bunke: bk } : 'stokk';
  }
  function rop(c) {
    const n = c.bunke.length, lvl = c.lvl || 2; if (c.nede || c.cfg.kjop !== 'rop' || !n) return false;
    const h = c.hand.concat(c.bunke[n - 1]), a0 = R.avstand(c.hand, c.krav, c.cfg, c.alt), a1 = R.avstand(h, c.krav, c.cfg, c.alt);
    // straffekortet passer sjelden, så når alle kort må med teller det som ett løst kort til
    const bra = c.alt ? Math.max(a1.m, a1.l + 1) < Math.max(a0.m, a0.l) : a1.m < a0.m;
    if (lvl === 1) return Math.random() < (bra ? .35 : .04);
    if (lvl === 2) return bra;
    return bra && (a1.m === 0 || minst(c.andre) >= 3 && (a1.m <= 1 || c.hand.length <= 3 * (c.krav.tress | 0) + 4 * (c.krav.serie | 0) + 4 * (c.krav.flush | 0) + 3));
  }
  const gi = (c, id) => { const t = trekk(c); return t === 'stokk' ? 'gi' : 'selv'; };
  function tur(c) {
    const cfg = c.cfg, lvl = c.lvl || 2, ut = [], bord = c.bord.slice(); let hand = c.hand.slice(), nede = c.nede;
    if (!nede) {
      const melds = R.finnKontrakt(hand, c.krav, cfg, c.alt); if (!melds) return ut;
      ut.push({ a: 'ned', melds }); for (const m of melds) { bord.push(m); for (const id of m.ids) hand = uten(hand, id); }
    }
    const glemt = {};                                                      // nivå 1 overser noen kort
    if (lvl === 1) for (const id of hand) if (Math.random() < .35) glemt[id] = 1;
    const legg = (id, m, ny, ende) => { const a = { a: 'paa', id, m }; if (ende) a.ende = ende; ut.push(a); bord[m] = ny; hand = uten(hand, id); };
    for (let igjen = true; igjen && hand.length;) {
      igjen = false;
      for (const id of hand) {                                             // vanlige kort som passer på en meld
        if (erJoker(id) || glemt[id]) continue;
        let m = -1, ny = null; for (let i = 0; i < bord.length && m < 0; i++) { ny = R.kanPaa(bord[i], id, cfg); if (ny) m = i; }
        if (m >= 0) { legg(id, m, ny); igjen = true; break; }
        if (lvl === 1 || cfg.bytt === false) continue;
        for (let i = 0; i < bord.length && m < 0; i++) if (bord[i].type === 'serie') { const b = R.bytte(bord[i], id); if (b) { m = i; ut.push({ a: 'bytt', id, m }); bord[i] = b.meld; hand = uten(hand, id); hand.push(b.joker); } }
        if (m >= 0) { igjen = true; break; }
      }
      if (igjen) continue;
      const j = hand.find(id => erJoker(id) && !glemt[id]); if (j == null) break;
      let valg = null, bv = -1;                                            // joker: helst i en serie der den slipper et kort til
      for (let i = 0; i < bord.length; i++) for (const ende of ['hoy', 'lav']) {
        if (ende === 'lav' && bord[i].type !== 'serie') continue;
        const ny = R.kanPaa(bord[i], j, cfg, ende); if (!ny) continue;
        let v = lvl < 3 ? 1 : bord[i].type === 'serie' ? 3 : bord[i].type === 'tress' ? 2 : 1;
        if (lvl === 3 && bord[i].type === 'serie' && hand.some(x => !erJoker(x) && R.kanPaa(ny, x, cfg))) v = 5;
        if (v > bv) { bv = v; valg = { i, ny, ende }; }
      }
      if (!valg) break;
      legg(j, valg.i, valg.ny, valg.ende === 'lav' ? 'lav' : null); igjen = true;
    }
    // Når det siste kortet ikke kan kastes, må alt legges i samme tur for å gå ut. Blir det kort igjen som ikke passer,
    // beholdes derfor ett kort som passer (det siste i planen), og et som ikke passer, kastes. Neste tur trengs da bare ett kort til.
    if (cfg.ikkeKastUt && hand.length && ut.length && ut[ut.length - 1].a === 'paa') ut.pop();
    return ut;
  }
  function kast(c) {
    const h = c.hand, cfg = c.cfg, lvl = c.lvl || 2, ekte = h.filter(id => !erJoker(id));
    if (!ekte.length) return h[0];
    const tilf = () => ekte[Math.floor(Math.random() * ekte.length)];
    if (c.nede) {                                                          // nede: kvitt meg med de dyreste kortene
      if (lvl === 1 && !cfg.ikkeKastUt) return tilf();
      let b = ekte[0], bs = -1e9; for (const id of ekte) { const s = cfg.poeng(id) + Math.random() - ((lvl === 3 || cfg.ikkeKastUt) && passer(id, c.bord, cfg) ? 100 : 0); if (s > bs) { bs = s; b = id; } } return b;
    }
    if (lvl === 1 && Math.random() < .35) return tilf();
    const fare = minst(c.andre) <= 2, sett = {}; let b = ekte[0], bs = 1e9;
    for (const id of ekte) {
      const k = id % 52; if (sett[k]) continue; sett[k] = 1;
      const rest = uten(h, id), v = verdi(rest, c); let s = v * 10 + Math.random() * .5;
      if (lvl >= 2) s += nytte(id, rest, c.krav) * 3 - cfg.poeng(id) * .1;
      if (lvl === 3) {
        if (fare) s -= cfg.poeng(id) * (v >= 30 ? 8 : 1.5);                // noen går snart ut: dyre kort først
        if (c.bord.length && passer(id, c.bord, cfg)) s += 4;              // ikke gi bort kort som passer på bordet
      }
      if (s < bs) { bs = s; b = id; }
    }
    return b;
  }
  S.KontraktAI = { trekk, rop, gi, tur, kast };
})();
