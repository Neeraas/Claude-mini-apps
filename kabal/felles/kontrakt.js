// Kontraktspill med to kortstokker og jokere: bordet, turene, knappene, tekstene og innstillingene. Delt av flere spill.
// Reglene ligger i kontrakt-regler.js og maskinspilleren i kontrakt-ai.js. Alt som er særegent for ett spill kommer inn gjennom def:
//   id, navn, om, kort, key (lagringsnøkkel), hjelp (html)
//   kjop: 'rop' (de andre kan be om det øverste kortet i bunken) eller 'bunke' (ta flere kort fra bunken), maksBunke
//   ropOrd: det spillerne sier når de ber om kortet
//   maksRop: høyst så mange kort kan hver spiller be om i en runde. kjopEtterForste: ingen kan be om kort før alle har hatt én tur
//   nedeIkkeBunke: den som har lagt ned, kan ikke ta fra kastebunken, og kan da heller ikke nekte andre kortet
//   ikkeKastUt: det siste kortet kan ikke kastes, det må legges på bordet. sorter: spilleren kan sortere og ordne hånden selv
//   runder[].ingenKjop: ingen kan be om kort i denne runden. runder[].forstUt: runden er over når den første legger ned
//   runder: [{ kort, krav: { tress, serie, flush }, alt }], poeng(id)
//   innst: [{ k, t, s, std, valg: [[verdi, tekst]] }] – valg på regelsiden. Uten valg er det en bryter. Kjente k: nJoker, bytt, vent, maksRop
// Stillingen G: { players: [{ name, human, lvl, seat, hand, act, nede, rop, ny }], turn, phase, deck, bunke, bord: [meld + eier], ri, nJoker, … }
//   phase: 'trekk' (ta kort), 'spill' (legge ned, legge på, kaste), 'rop' (et menneske utenfor tur blir spurt; G.ekte er den som egentlig har tur),
//          'spor' (noen har bedt om kortet, og mennesket som har tur bestemmer), 'over'
(function () {
  'use strict';
  const S = window.Spill, R = S.KontraktRegler, AI = S.KontraktAI, B = S.bord, rank = R.rank, suit = R.suit, erJoker = R.erJoker;
  const FARGE = ['spar', 'hjerter', 'ruter', 'kløver'], RANG = { 1: 'ess', 11: 'knekt', 12: 'dame', 13: 'konge', 14: 'ess' }, FLERE = { 1: 'ess', 11: 'knekter', 12: 'damer', 13: 'konger' }, SORT = [0, 1, 3, 2];
  const top = a => a[a.length - 1], klem = (a, v) => Math.max(a, v), ant = n => n === 1 ? 'ett kort' : n + ' kort';
  const navnPaa = id => erJoker(id) ? 'en joker' : FARGE[suit(id)] + ' ' + (RANG[rank(id)] || rank(id));
  const fjern = (a, id) => { const i = a.indexOf(id); if (i >= 0) a.splice(i, 1); return i >= 0; };
  const kort12 = t => t.length > 12 ? t.slice(0, 11) + '…' : t;
  function kravTekst(k, og) {
    const d = []; if (k.tress) d.push(k.tress + ' tress'); if (k.serie) d.push(k.serie + (k.serie === 1 ? ' serie' : ' serier')); if (k.flush) d.push(k.flush + ' flush');
    return d.join(og);
  }
  function meldTekst(m) {
    if (m.type === 'tress') return m.ids.length + ' ' + (FLERE[m.verdi] || m.verdi + '-ere');
    if (m.type === 'flush') return m.ids.length + ' ' + FARGE[m.verdi];
    const a = m.verdi.lav, b = a + m.ids.length - 1; return FARGE[m.verdi.farge] + ' ' + (RANG[a] || a) + '–' + (RANG[b] || b);
  }

  S.kontrakt = def => {
    const id = def.id, KEY = def.key, rop = def.kjop === 'rop', ord = def.ropOrd || '', NR = def.runder.length;
    let G = null, stand = {}, M = null, valg = [], forslag = null, sp = null, velgB = false, KT = 0, cache = {}, cacheN = 0;
    let hstokk = null, hbunke = null, tall = null, kravE = null; const bokser = [], skilt = [];
    const regler = {}; def.innst.forEach(v => { regler[v.k] = v.std; });
    const si = t => S.toast(t, 1);                                             // meldinger øverst på skjermen, så de ikke dekker hånden
    const CF = { ikkeKastUt: !!def.ikkeKastUt, get bytt() { return !!regler.bytt; }, get nJoker() { return G ? G.nJoker : regler.nJoker; }, minEkte: 2, runder: def.runder, kjop: def.kjop, maksBunke: def.maksBunke || 1, poeng: def.poeng };
    const lagre = () => S.lagre(KEY, { regler, stand, G });
    // Hvordan hånden er ordnet, hører til denne enheten: { nr (runden), modus: { sete: 'tress' | 'serie' | 'egen' }, rekke: { sete: [kort] } }
    const SKEY = KEY + '-hand'; let HS = S.hent(SKEY) || {}; const maksR = () => def.maksRop || regler.maksRop;
    const aktiv = () => G && G.phase !== 'over' && G.players[G.turn].human && !G.players[G.turn].fjern ? G.turn : -1, her = p => p.human && !p.fjern;   // her: sitter ved denne enheten
    const rd = () => def.runder[G.ri], tot = seat => (stand.hist || []).reduce((a, r) => a + (r[seat] || 0), 0);
    const nullstill = () => { valg = []; forslag = null; sp = null; velgB = false; };
    const ctx = pi => { const p = G.players[pi], r = rd(); return { hand: p.hand.slice(), krav: r.krav, cfg: CF, alt: !!r.alt, nede: p.nede, bord: G.bord.slice(), bunke: G.bunke.slice(), stokkIgjen: G.deck.length, andre: G.players.filter(q => q !== p).map(q => q.hand.length), lvl: p.lvl || 2 }; };

    /* ---------- lagret spill ---------- */
    function sunn(g) {
      if (!g || !Array.isArray(g.players) || g.players.length < 2 || g.players.length > 4 || !Array.isArray(g.bord)) return false;
      const np = g.players.length, inne = v => Number.isInteger(v) && v >= 0 && v < np;
      if (!Number.isInteger(g.ri) || g.ri < 0 || g.ri >= NR || !inne(g.turn) || ['trekk', 'spill', 'rop', 'spor', 'over'].indexOf(g.phase) < 0) return false;
      if (!Number.isInteger(g.nJoker) || g.nJoker < 0 || g.nJoker > 6) return false;
      const alle = 104 + g.nJoker, sett = {}, c0 = { minEkte: 1 }; let n = 0, ok = true;
      const tell = a => { if (!Array.isArray(a)) { ok = false; return; } for (const c of a) { if (!Number.isInteger(c) || c < 0 || c >= alle || sett[c]) ok = false; sett[c] = 1; n++; } };
      tell(g.deck); tell(g.bunke);
      for (const p of g.players) { tell(p.hand); if (!p || typeof p.name !== 'string' || !p.seat) return false; if (!Array.isArray(p.ny)) p.ny = []; p.rop = p.rop | 0; p.nede = !!p.nede; }
      for (const m of g.bord) { if (!m) return false; tell(m.ids); if (!ok || !R.sjekk(m, c0) || !inne(m.eier)) return false; }
      if (g.phase === 'rop' && (!inne(g.ekte) || !g.players[g.turn].human)) return false;
      if (g.phase === 'spor' && (!inne(g.roper) || !g.bunke.length || !g.players[g.turn].human)) return false;
      if (!Array.isArray(g.siste)) g.siste = []; if (g.plan && !Array.isArray(g.plan)) g.plan = null;
      return ok && n === alle;
    }
    (function () {
      try {
        const d = S.hent(KEY); if (!d) return;
        for (const v of def.innst) if (d.regler && v.k in d.regler && (v.valg ? v.valg.some(x => x[0] === d.regler[v.k]) : typeof d.regler[v.k] === 'boolean')) regler[v.k] = d.regler[v.k];
        if (d.stand && Array.isArray(d.stand.hist) && d.stand.hist.length <= NR) stand = d.stand;
        if (sunn(d.G) && stand.hist && stand.hist.length === d.G.ri + (d.G.phase === 'over' ? 1 : 0)) G = d.G; else if (d.G) stand = {};
      } catch (_) { G = null; stand = {}; }
    })();

    /* ---------- runden ---------- */
    function nyRunde(forfra) {
      const ps = S.runde(B.liste()).map(p => ({ name: p.name, human: p.human, lvl: p.lvl, seat: p.seat, hand: [], act: '', nede: false, rop: 0, ny: [], ...(p.eier ? { eier: p.eier, fjern: !!p.fjern } : {}) })), hvem = ps.map(p => p.seat).join();
      let videre = false;                                                  // appen ble åpnet mellom to runder: spillet fortsetter
      if (forfra && !G && stand.hist && stand.hist.length && !stand.ferdig && stand.hvem === hvem) { forfra = false; videre = true; }
      if (forfra || stand.hvem !== hvem || stand.ferdig || !stand.hist) stand = { hvem, hist: [], giver: '' };
      const ri = stand.hist.length, r = def.runder[ri], nJ = regler.nJoker, d = S.blandet(R.stokk(nJ));
      let g = ps.findIndex(p => p.seat === stand.giver); g = g < 0 ? S.tilfeldig(ps.length) : (g + 1) % ps.length; stand.giver = ps[g].seat;
      for (let k = 0; k < r.kort; k++) for (const p of ps) p.hand.push(d.pop());
      G = { nr: Date.now(), nTur: 0, players: ps, deck: d, bunke: [d.pop()], bord: [], turn: (g + 1) % ps.length, phase: 'trekk', ri, nJoker: nJ, ropt: !rop, roper: -1, sperret: false, kastAv: -1, ekte: -1, ropD: 1, ropT: 0, plan: null, siste: [], ut: -1 };
      ps[g].act = 'Delte ut'; cache = {}; cacheN = 0; startTur(true); M.utdeling(); lagre();
      if (videre) si('Spillet fortsetter med runde ' + (ri + 1) + '.');
    }
    // Tom stokk: bunken unntatt det øverste kortet stokkes om
    function fraStokk() {
      if (!G.deck.length && G.bunke.length > 1) { const t = G.bunke.pop(); G.deck = S.blandet(G.bunke); G.bunke = [t]; si('Stokken var tom. Kastebunken er stokket om.'); }
      return G.deck.length ? G.deck.pop() : null;
    }
    function startTur(stille) {
      G.phase = 'trekk'; G.ropt = !rop; G.roper = -1; G.sperret = false; G.ropD = 1; G.ekte = -1; G.plan = null; nullstill();
      if (rop) ropRunde(stille); else if (!stille) { M.tegn(); lagre(); }
    }
    /* De andre spørres etter tur om de vil ha det øverste kortet i bunken. Den første som sier ja, er den som ber om det.
       Den som selv kastet kortet, spørres ikke. Maskiner svarer med en gang, mennesker får knapper (phase 'rop'). */
    const kanRope = (q, t) => q !== t && q !== G.kastAv && !G.players[q].nede && G.bunke.length > 0 && !rd().ingenKjop && (!def.kjopEtterForste || (G.nTur | 0) >= G.players.length) && (!maksR() || G.players[q].rop < maksR());
    function ropRunde(stille) {
      const np = G.players.length, t = G.turn;
      for (let d = G.ropD; d < np && G.roper < 0; d++) {
        const q = (t + d) % np, p = G.players[q]; if (!kanRope(q, t)) continue;
        if (p.human) { G.ropD = d; G.ekte = t; G.turn = q; G.phase = 'rop'; G.ropT = Date.now(); nullstill(); klokke(); if (!stille) { M.tegn(); lagre(); } return; }
        if (AI.rop(ctx(q))) { G.roper = q; p.act = 'Sier «' + ord + '»'; }
      }
      G.ropt = true; G.ropD = np; G.phase = G.roper >= 0 && G.players[t].human ? 'spor' : 'trekk';
      // Den som har lagt ned, kan ikke ta kortet selv og kan derfor ikke nekte: den som ba om det, får det
      if (G.roper >= 0 && def.nedeIkkeBunke && G.players[t].nede) { G.phase = 'trekk'; avgjor(false); G.players[t].act = ''; }
      if (!stille) { M.tegn(); lagre(); }
    }
    function svarRop(ja) {
      if (!G || G.phase !== 'rop') return; clearTimeout(KT); const q = G.turn, p = G.players[q]; G.turn = G.ekte; G.ekte = -1; nullstill();
      if (ja) { G.roper = q; p.act = 'Sa «' + ord + '»'; S.snd('place'); } else G.ropD++;
      ropRunde();
    }
    function klokke() {
      clearTimeout(KT); if (!G || G.phase !== 'rop' || !regler.vent) return; const borte = G.players[G.turn].fjern; if (borte && !(S.nett && S.nett.vert)) return;      // en annen enhet svarer. Verten svarer nei for den som ikke svarer selv
      const g = G, igjen = regler.vent * 1000 - (Date.now() - G.ropT) + (borte ? 8000 : 0);
      KT = setTimeout(() => { if (G === g && G.phase === 'rop' && S.aktiv === id) svarRop(false); }, Math.max(0, igjen));
    }
    // Den som har tur, bestemmer: ta kortet selv (det er da trekket), eller la den som ba om det få det sammen med et straffekort
    function avgjor(selv) {
      const tp = G.players[G.turn], c = G.players[G.roper], k = G.bunke.pop(); G.roper = -1; nullstill(); G.siste = [];
      if (selv) { tp.hand.push(k); tp.ny = [k]; tp.act = 'Tok ' + navnPaa(k) + ' selv'; c.act = 'Fikk ikke kortet'; G.phase = 'spill'; }
      else {
        c.hand.push(k); c.ny = [k]; c.rop++; const s = fraStokk(); if (s != null) { c.hand.push(s); c.ny.push(s); if (M.viser(c)) M.fly(s); }
        c.act = 'Fikk ' + navnPaa(k) + (s != null ? ' og et straffekort' : ''); tp.act = 'Lot ' + c.name + ' få kortet'; G.sperret = true; G.phase = 'trekk';
      }
      S.snd('place');
    }
    // k = 0: fra stokken. k ≥ 1: de k øverste i bunken, og k − 1 fra stokken
    function trekk(pi, k) {
      const p = G.players[pi]; p.ny = []; nullstill(); G.siste = [];
      if (!k) {
        let c = fraStokk(), fraB = false; if (c == null && G.bunke.length && !G.sperret) { c = G.bunke.pop(); fraB = true; }
        if (c == null) { p.act = 'Ingen kort å trekke'; if (her(p)) si('Det er ingen kort igjen å trekke.'); }
        else { p.hand.push(c); p.ny = [c]; p.act = fraB ? 'Tok ' + navnPaa(c) : 'Trakk et kort'; if (!fraB && M.viser(p)) M.fly(c); S.snd(fraB ? 'place' : 'flip'); }
      } else {
        const tatt = G.bunke.splice(-k); p.hand.push(...tatt); p.ny = tatt.slice();
        for (let i = 1; i < k; i++) { const c = fraStokk(); if (c != null) { p.hand.push(c); p.ny.push(c); if (M.viser(p)) M.fly(c); } }
        p.act = k === 1 ? 'Tok ' + navnPaa(tatt[0]) : 'Tok ' + k + ' kort fra bunken'; S.snd('place');
      }
      G.phase = 'spill'; G.sperret = false;
    }
    function leggNed(pi, melds) {
      const p = G.players[pi]; G.siste = []; nullstill();
      for (const m of melds) { for (const c of m.ids) { fjern(p.hand, c); G.siste.push(c); } G.bord.push({ type: m.type, ids: m.ids.slice(), verdi: m.verdi, eier: pi }); }
      p.nede = true; p.ny = []; p.act = 'La ned ' + kravTekst(rd().krav, ' og '); S.snd('found');
    }
    // Ny gruppe etter at kontrakten er lagt (innstillingen «nye»): hvilken som helst gyldig gruppe av de typene spillet bruker.
    const TYPER = ['tress', 'serie', 'flush'].filter(t => def.runder.some(r => r.krav[t])), TNAVN = { tress: 'en tress', serie: 'en serie', flush: 'en flush' };
    const nyGruppe = ids => { if (!regler.nye || ids.length < 3) return null; for (const t of TYPER) { const m = R.gyldig(t, ids, CF); if (m) return m; } return null; };
    function leggNy(pi, m) {
      const p = G.players[pi]; G.siste = []; nullstill(); for (const c of m.ids) { fjern(p.hand, c); G.siste.push(c); }
      G.bord.push({ type: m.type, ids: m.ids.slice(), verdi: m.verdi, eier: pi }); p.ny = []; p.act = 'La ned ' + TNAVN[m.type] + ' til'; S.snd('found');
    }
    function paaMeld(pi, k, mi, ende) {
      const p = G.players[pi], m = G.bord[mi], ny = R.kanPaa(m, k, CF, ende || undefined); if (!ny || !fjern(p.hand, k)) return false;
      ny.eier = m.eier; G.bord[mi] = ny; G.siste = [k]; fjern(p.ny, k); p.act = 'La på ' + navnPaa(k); nullstill(); S.snd('place'); return true;
    }
    function byttJoker(pi, k, mi) {
      const p = G.players[pi], m = G.bord[mi], b = R.bytte(m, k); if (!b || !b.meld || !fjern(p.hand, k)) return false;
      b.meld.eier = m.eier; G.bord[mi] = b.meld; p.hand.push(b.joker); p.ny = [b.joker]; G.siste = [k]; p.act = 'Byttet ut en joker'; nullstill(); S.snd('pair'); return true;
    }
    function kast(pi, k) {
      const p = G.players[pi]; if (def.ikkeKastUt && p.hand.length === 1) return false;
      if (!fjern(p.hand, k)) return false; G.bunke.push(k); G.kastAv = pi; G.nTur = (G.nTur | 0) + 1; G.siste = []; p.ny = []; p.act = 'Kastet ' + navnPaa(k); S.snd('place');
      if (!p.hand.length) { slutt(pi); return true; }
      G.turn = (pi + 1) % G.players.length; startTur(); return true;
    }
    // Siste kort kan ikke kastes (ikkeKastUt): passer det ikke på bordet, går turen videre uten kast
    function staaOver(pi) { const p = G.players[pi]; G.siste = []; p.ny = []; p.act = 'Beholdt siste kort'; G.nTur = (G.nTur | 0) + 1; G.turn = (pi + 1) % G.players.length; startTur(); }
    // Etter et trekk som ikke er et kast: er hånden tom, er runden over. I en runde med forstUt er den over når den første har lagt ned
    const ute = pi => !G.players[pi].hand.length || !!rd().forstUt && G.players[pi].nede;
    function etter(pi) { if (ute(pi)) { slutt(pi); return; } M.tegn(); lagre(); }
    function slutt(pi) {
      clearTimeout(KT); G.phase = 'over'; G.ut = pi; nullstill(); const rad = {}; G.players.forEach(p => { rad[S.sete(p)] = R.sum(p.hand, CF); p.ny = []; }); stand.hist.push(rad);
      G.players[pi].act = 'Gikk ut'; if (stand.hist.length >= NR) stand.ferdig = true; M.tegn(); lagre(); setTimeout(visSlutt, 1200);
    }
    const mini = ids => '<span class="ktmini">' + ids.map(k => erJoker(k) ? '<span class="ktjok" role="img" aria-label="joker">★</span>' : '<img src="' + S.deckURI(rank(k), suit(k), 1) + '" alt="' + navnPaa(k) + '">').join('') + '</span>';
    function visSlutt() {
      if (!G || G.phase !== 'over' || S.aktiv !== id) return; const P = G.players, n = stand.hist.length, sist = stand.hist[n - 1], ut = P[G.ut], ferdig = !!stand.ferdig;
      const sum = P.map(p => tot(S.sete(p))), lav = Math.min.apply(null, sum), vinnere = P.filter((p, i) => sum[i] === lav), en = vinnere.length === 1 ? vinnere[0] : null;
      let html = '<p>' + (ut ? '<b>' + S.esc(M.subj(ut)) + ' gikk ut</b> i runde ' + n + ' av ' + NR + '. ' : '') + 'De andre får poeng for kortene de sitter igjen med.</p>';
      html += P.map((p, i) => '<div class="kthand"><b>' + S.esc(p.name) + '</b> <small>' + (p.hand.length ? ant(p.hand.length) + ' igjen: ' + sist[S.sete(p)] + ' poeng' : 'ingen kort igjen: 0 poeng') + '</small>' + (p.hand.length ? '<div>' + mini(ordne(p).filter(x => x != null)) + '</div>' : '') + '</div>').join('');
      html += '<div class="ktrull"><table class="stats kttab"><tbody><tr><th>Runde</th>' + stand.hist.map((r, i) => '<th>' + (i + 1) + '</th>').join('') + '<th>Sum</th></tr>'
        + P.map((p, i) => '<tr><td>' + S.esc(p.name) + '</td>' + stand.hist.map(r => '<td>' + (r[S.sete(p)] || 0) + '</td>').join('') + '<td><b>' + sum[i] + '</b></td></tr>').join('') + '</tbody></table></div>';
      if (ferdig) html += '<p style="margin-top:12px"><b>' + (en ? S.esc(M.subj(en)) + ' vant med ' + lav + ' poeng.' : 'Det ble delt seier: ' + vinnere.map(p => S.esc(p.name)).join(' og ') + ' har ' + lav + ' poeng.') + '</b> Den som har færrest poeng til slutt, vinner.</p>';
      else { const nr = def.runder[n]; html += '<p class="note" style="margin-top:12px">Neste runde: ' + nr.kort + ' kort hver, og ' + kravTekst(nr.krav, ' og ') + ' skal legges ned' + (nr.alt ? ' med alle kortene på en gang' : '') + '. Færrest poeng til slutt vinner.</p>'; }
      const tittel = ferdig ? (en ? (M.erDu(en) ? 'Du vant spillet!' : en.name + ' vant spillet!') : 'Delt seier') : ut ? (M.erDu(ut) ? 'Du gikk ut!' : ut.name + ' gikk ut') : 'Runden er ferdig';
      B.resultat(tittel, [], { html, igjen: ferdig ? 'Nytt spill' : 'Neste runde', lyd: ferdig ? !en || M.erDu(en) || M.menn() > 1 : !!ut && (M.erDu(ut) || M.menn() > 1) });
    }

    /* ---------- hånden: kontrakten letes fram én gang per hånd ---------- */
    function sett(p) {
      const k = G.ri + '/' + G.nJoker + '/' + p.hand.slice().sort((a, b) => a - b).join(); let c = cache[k];
      if (!c) { if (++cacheN > 12) { cache = {}; cacheN = 1; } const r = rd(), m = R.finnKontrakt(p.hand, r.krav, CF, !!r.alt); c = cache[k] = { m, mg: m ? 0 : -1 }; }
      return c;
    }
    const kontrakt = p => p.nede ? null : sett(p).m;
    function mangler(p) { const c = sett(p); if (c.mg < 0) { const r = rd(); c.mg = Math.max(1, R.mangler(p.hand, r.krav, CF, !!r.alt)); } return c.mg; }
    const serieRunde = () => { const k = rd().krav; return !!(k.serie || k.flush); };
    const modus = p => def.sorter && her(p) && HS.modus && HS.modus[S.sete(p)] || 'auto';
    function ordne(p) {
      const mod = modus(p);
      if (mod === 'egen') {                                                // spillerens egen rekkefølge: nye kort kommer bakerst
        if (HS.nr !== G.nr || !HS.rekke) { HS.nr = G.nr; HS.rekke = {}; }
        const k = S.sete(p), o = (HS.rekke[k] || []).filter(x => p.hand.includes(x)); for (const x of p.hand) if (!o.includes(x)) o.push(x);
        HS.rekke[k] = o; return o.slice();
      }
      const e = p.hand.filter(k => !erJoker(k)), j = p.hand.filter(erJoker).sort((a, b) => a - b), ut = [];
      if (!(mod === 'auto' ? serieRunde() : mod === 'serie')) return e.sort((a, b) => rank(a) - rank(b) || SORT[suit(a)] - SORT[suit(b)] || a - b).concat(j);
      e.sort((a, b) => SORT[suit(a)] - SORT[suit(b)] || rank(a) - rank(b) || a - b);
      e.forEach((k, i) => { if (i && suit(k) !== suit(e[i - 1])) ut.push(null); ut.push(k); });
      if (j.length && ut.length) ut.push(null); return ut.concat(j);
    }
    // «Sorter»: annethvert trykk etter verdi (tress) og etter farge (serier)
    function sorter(p) {
      const k = S.sete(p), mod = modus(p), ser = mod === 'auto' ? serieRunde() : mod === 'serie', ny = mod === 'egen' ? (serieRunde() ? 'serie' : 'tress') : ser ? 'tress' : 'serie';
      HS.modus = HS.modus || {}; HS.modus[k] = ny; S.lagre(SKEY, HS); si(ny === 'tress' ? 'Sortert etter verdi, like kort sammen. Dra et kort for å ordne selv.' : 'Sortert etter farge, i rekkefølge. Dra et kort for å ordne selv.');
    }
    // Et kort er dratt og sluppet på hånden: sett det inn ved siden av kortet det ble sluppet på
    function omHaand(p, kid, k) {
      const andre = p.hand.filter(x => x !== kid); let n = -1, bd = 1e9;
      for (const x of andre) { const e = M.els[x], d = Math.hypot(e._x - k.x, e._y - k.y); if (d < bd) { bd = d; n = x; } }
      if (n < 0 || bd > M.els[n]._cw * 1.7) return false;
      const en = M.els[n], ax = { bottom: [1, 0], top: [-1, 0], left: [0, 1], right: [0, -1] }[p.seat], bak = (k.x - en._x) * ax[0] + (k.y - en._y) * ax[1] > 0;
      const key = S.sete(p), o = ordne(p).filter(x => x != null && x !== kid); o.splice(o.indexOf(n) + (bak ? 1 : 0), 0, kid);
      HS.modus = HS.modus || {}; HS.modus[key] = 'egen'; HS.nr = G.nr; HS.rekke = HS.rekke || {}; HS.rekke[key] = o; S.lagre(SKEY, HS); M.tegn(); return true;
    }
    // Kan kortet brukes på meld m: legges på, eller byttes mot en joker som ligger der?
    const paaM = (m, k) => !!(R.kanPaa(m, k, CF) || regler.bytt && R.bytte(m, k)), passer = k => G.bord.some(m => paaM(m, k));

    /* ---------- trykk og knapper ---------- */
    function tilMeld(pi, k, mi) {
      const m = G.bord[mi], ser = m.type === 'serie', hoy = ser ? R.kanPaa(m, k, CF, 'hoy') : R.kanPaa(m, k, CF), lav = ser ? R.kanPaa(m, k, CF, 'lav') : null, by = regler.bytt ? R.bytte(m, k) : null;
      if (!hoy && !lav && !by) { M.nei(k); si((erJoker(k) ? 'Jokeren' : navnPaa(k)[0].toUpperCase() + navnPaa(k).slice(1)) + ' passer ikke der.'); return false; }
      if ((hoy || lav) && by) { valg = [k]; forslag = null; sp = { t: 'valg', k, mi }; M.tegn(); return false; }
      if (by) { byttJoker(pi, k, mi); etter(pi); return true; }
      if (hoy && lav && erJoker(k)) { valg = [k]; forslag = null; sp = { t: 'ende', k, mi }; M.tegn(); return false; }
      paaMeld(pi, k, mi, hoy ? null : 'lav'); etter(pi); return true;
    }
    function proevKast(pi, k) {
      if (def.ikkeKastUt && G.players[pi].hand.length === 1) { si('Du kan ikke avslutte med å kaste. Det siste kortet må legges på en tress eller serie på bordet. Passer det ikke, trykker du «Send turen videre».'); return false; }
      kast(pi, k); return true;
    }
    function trykk(hva, kid) {
      const pi = aktiv(), p = G.players[pi];
      if (hva === 'k') {
        if (p.hand.includes(kid)) { haand(p, kid); return; }
        if (G.deck.includes(kid)) hva = 'deck'; else if (G.bunke.includes(kid)) hva = 'bunke'; else { const mi = G.bord.findIndex(m => m.ids.includes(kid)); if (mi < 0) return; hva = 'm' + mi; }
      }
      if (G.phase === 'rop' || G.phase === 'spor') { si('Svar med knappene.'); return; }
      if (hva === 'deck') { if (G.phase === 'trekk') { trekk(pi, 0); etter(pi); } else si('Du har trukket. Kast et kort for å avslutte turen.'); return; }
      if (hva === 'bunke') {
        if (G.phase === 'spill') { if (valg.length === 1 && !forslag) proevKast(pi, valg[0]); else si(valg.length > 1 ? 'Velg bare ett kort å kaste.' : 'Trykk først på kortet du vil kaste.'); return; }
        if (def.nedeIkkeBunke && p.nede) { si('Du har lagt ned, og da kan du ikke ta fra kastebunken. Trekk fra stokken.'); return; }
        if (G.sperret) { si('Kortet i bunken er ikke ledig nå. Trekk fra stokken.'); return; }
        if (!G.bunke.length) { si('Bunken er tom. Trekk fra stokken.'); return; }
        if (rop || Math.min(CF.maksBunke, G.bunke.length) < 2) { trekk(pi, 1); etter(pi); return; }
        velgB = !velgB; M.tegn(); return;
      }
      if (hva[0] === 'm') {
        const mi = +hva.slice(1); if (!G.bord[mi]) return;
        if (G.phase !== 'spill') { si('Trekk et kort først.'); return; }
        if (!p.nede) { si('Du må legge ned selv før du kan legge kort på bordet.'); return; }
        if (valg.length !== 1) { si('Trykk først på kortet du vil legge på.'); return; }
        tilMeld(pi, valg[0], mi);
      }
    }
    function haand(p, k) {
      if (G.phase === 'trekk') { si(G.sperret ? 'Trekk et kort fra stokken først.' : 'Trekk et kort først.'); return; }
      if (G.phase !== 'spill') return;
      if (forslag || sp) { forslag = null; sp = null; valg = []; }
      // Flere kort kan bare velges når hånden faktisk kan legges ned. Ellers er det ett kort om gangen, og det er kortet som skal kastes:
      // et trykk på et annet kort bytter valget, så spilleren aldri blir stående med flere valgte kort og ingen «Kast»-knapp.
      if (p.nede && regler.nye) { if (!fjern(valg, k)) valg.push(k); }                // etter kontrakten: velg flere kort for å legge ned en ny gruppe
      else if (p.nede || !kontrakt(p)) valg = valg.length === 1 && valg[0] === k ? [] : [k]; else if (!fjern(valg, k)) valg.push(k);
      M.tegn();
    }
    function nedValgte(pi) {
      const p = G.players[pi], r = rd(), kt = kravTekst(r.krav, ' og '), min = 3 * (r.krav.tress | 0) + 4 * ((r.krav.serie | 0) + (r.krav.flush | 0));
      if (r.alt && valg.length !== p.hand.length) { si('I denne runden må alle kortene legges ned på en gang.'); return; }
      if (valg.length < min) { si('Til ' + kt + ' trengs minst ' + min + ' kort. Du har valgt ' + valg.length + '.'); return; }
      const m = R.sjekkValg(valg.slice(), r.krav, CF);
      if (!m) { si('Kortene du har valgt, kan ikke deles i ' + kt + '. Hver gruppe må ha minst to vanlige kort.'); return; }
      leggNed(pi, m); etter(pi);
    }
    function knapp(a) {
      const pi = aktiv(), p = G.players[pi], f = G.phase;
      if (a === 'sort') { if (def.sorter) { sorter(p); M.tegn(); } return; }
      if (f === 'rop') { if (a === 'ja' || a === 'nei') svarRop(a === 'ja'); return; }
      if (f === 'spor') { if (a === 'selv' || a === 'gi') { avgjor(a === 'selv'); etter(pi); } return; }
      if (f === 'trekk') { if (a === 'lukk') { velgB = false; M.tegn(); } else if (/^ta[1-9]$/.test(a) && velgB) { const k = +a[2]; if (k <= Math.min(CF.maksBunke, G.bunke.length)) { trekk(pi, k); etter(pi); } } return; }
      if (f !== 'spill') return;
      if (a === 'pass') { if (def.ikkeKastUt && p.hand.length === 1) staaOver(pi); }
      else if (a === 'angre') { nullstill(); M.tegn(); }
      else if (a === 'ned') { const m = kontrakt(p); if (!m) return; nullstill(); forslag = m; valg = [].concat.apply([], m.map(x => x.ids)); M.tegn(); }
      else if (a === 'ok') { if (forslag && !p.nede) { leggNed(pi, forslag); etter(pi); } }
      else if (a === 'nedv') { if (!p.nede && !forslag) nedValgte(pi); }
      else if (a === 'kast') { if (valg.length === 1 && !forslag) proevKast(pi, valg[0]); }
      else if (a === 'nyg') { const m = p.nede && !forslag ? nyGruppe(valg) : null; if (m) { leggNy(pi, m); etter(pi); } }
      else if (sp && (a === 'paa' || a === 'hoy' || a === 'lav')) { const q = sp; if (paaMeld(pi, q.k, q.mi, a === 'lav' ? 'lav' : a === 'hoy' ? 'hoy' : null)) etter(pi); else { nullstill(); M.tegn(); } }
      else if (sp && a === 'bytt') { const q = sp; if (regler.bytt && byttJoker(pi, q.k, q.mi)) etter(pi); else { nullstill(); M.tegn(); } }
    }
    // Teksten som står over knappene (uten knapper er den tom)
    function etikett(pi) {
      const p = G.players[pi], t = top(G.bunke);
      if (G.phase === 'rop') return (M.menn() > 1 ? p.name + ': vil' : 'Vil') + ' du ha ' + navnPaa(t) + '?';
      if (G.phase === 'spor') return G.players[G.roper].name + ' sier «' + ord + '» på ' + navnPaa(t);
      if (G.phase === 'trekk') return velgB ? 'Hvor mange kort vil du ta fra bunken?' : '';
      if (G.phase !== 'spill') return '';
      if (sp) return sp.t === 'ende' ? 'Hvor i serien skal jokeren ligge?' : 'Legge på, eller bytte ut jokeren?';
      if (forslag) return 'Legger ned: ' + forslag.map(meldTekst).join(' · ');
      return '';
    }
    function knapper(p, pi) {
      const kn = (a, t, go) => '<button type="button" data-a="' + a + '"' + (go ? ' class="go"' : '') + '>' + t + '</button>', e = etikett(pi), over = e ? '<span class="ktsp">' + S.esc(e) + '</span>' : '';
      if (G.phase === 'rop') {
        const brukt = Math.max(0, (Date.now() - G.ropT) / 1000), bar = regler.vent ? '<span class="ktbar"><i style="animation-duration:' + regler.vent + 's;animation-delay:-' + Math.min(regler.vent, brukt).toFixed(2) + 's"></i></span>' : '';
        return '<span class="ktsp">' + S.esc(e) + bar + '</span>' + kn('nei', 'Nei takk') + kn('ja', S.esc(ord), true);
      }
      if (G.phase === 'spor') { const n = S.esc(kort12(G.players[G.roper].name)); return over + kn('selv', 'Ta det selv') + kn('gi', 'La ' + n + ' få det'); }
      const srt = def.sorter ? kn('sort', 'Sorter') : '';
      if (G.phase === 'trekk') {
        if (!velgB) return srt ? '<span class="nm">Din tur</span>' + srt : ''; const mx = Math.min(CF.maksBunke, G.bunke.length), smal = M.L && M.L.W < 640; let h = over;
        for (let k = 1; k <= mx; k++) h += kn('ta' + k, 'Ta ' + k + (k > 1 ? ' (+' + (k - 1) + (smal ? ')' : ' fra stokken)') : ''), k === 1);
        return h + (smal && mx > 2 ? '' : kn('lukk', 'Angre'));
      }
      if (G.phase !== 'spill') return '';
      if (sp) return over + (sp.t === 'ende' ? kn('lav', 'Nederst') + kn('hoy', 'Øverst') : kn('paa', 'Legg på') + kn('bytt', 'Bytt ut jokeren')) + kn('angre', 'Angre');
      if (forslag) return over + kn('angre', 'Angre') + kn('ok', 'Legg ned', true);
      if (def.ikkeKastUt && p.hand.length === 1) return srt + kn('pass', 'Send turen videre', !passer(p.hand[0]));
      if (p.nede) return srt + (valg.length === 1 ? kn('kast', 'Kast', !passer(valg[0])) : valg.length > 1 ? kn('angre', 'Angre') + (nyGruppe(valg) ? kn('nyg', 'Legg ned', true) : '') : '');
      const kan = !!kontrakt(p);
      if (!valg.length) return srt + (kan ? kn('ned', 'Legg ned', true) : '');
      if (valg.length === 1) return srt + kn('kast', 'Kast', !kan) + (kan ? kn('ned', 'Legg ned', true) : '');
      return kn('angre', 'Angre') + kn('nedv', 'Legg ned valgte', true);
    }
    function hint(p) {
      const pi = G.players.indexOf(p), tp = G.players[G.turn], r = rd(), kt = kravTekst(r.krav, ' og '), t = top(G.bunke); if (!p.human) return '';
      const mgl = () => { if (p.nede) return ''; const m = mangler(p); return m === 0 ? (r.alt ? ' Alle kortene dine passer nå.' : ' Du har ' + kt + ' og kan legge ned når du har trukket.') : r.alt ? ' Du er ' + ant(m) + ' unna å kunne legge ned alle kortene.' : ' Du mangler ' + ant(m) + ' til ' + kt + '.'; };
      if (pi !== G.turn) return M.menn() === 1 ? tp.name + ' spiller.' + (G.phase === 'trekk' ? mgl() : '') : '';
      if (G.phase === 'rop') return G.players[G.ekte].name + ' skal trekke. Vil du ha ' + navnPaa(t) + ' først? Da får du også et straffekort fra stokken.';
      if (G.phase === 'spor') { const n = G.players[G.roper].name; return 'Tar du kortet selv, er det ditt trekk. Ellers får ' + n + ' det og et straffekort, og du trekker fra stokken.'; }
      if (G.phase === 'trekk') {
        if (velgB) return 'For hvert kort du tar mer enn ett, må du også trekke ett fra stokken.';
        if (def.nedeIkkeBunke && p.nede) return 'Trekk et kort fra stokken. Du har lagt ned, og da kan du ikke ta fra kastebunken.';
        if (G.sperret || !G.bunke.length) return 'Trekk et kort fra stokken.' + mgl();
        return (rop ? 'Trekk fra stokken, eller ta ' + navnPaa(t) + ' fra bunken.' : 'Trekk fra stokken, eller trykk på bunken for å ta kort derfra.') + mgl();
      }
      if (sp) return sp.t === 'ende' ? 'Jokeren kan ligge i begge ender av serien. Velg hvor.' : 'Kortet kan legges på gruppen, eller ta plassen til jokeren, som du da får på hånden.';
      if (forslag) return 'Kortene som er løftet opp, legges på bordet. Trykk «Legg ned» for å gjøre det, eller «Angre».';
      if (def.ikkeKastUt && p.hand.length === 1) return 'Du har ett kort igjen, og det kan ikke kastes. ' + (passer(p.hand[0]) ? 'Legg det på gruppen med gul kant, så er du ute.' : 'Det passer ikke på bordet nå. Trykk «Send turen videre».');
      if (p.nede) {
        const nyT = regler.nye ? ' Du kan også velge ' + (TYPER.includes('tress') ? 'tre like' : '') + (TYPER.includes('flush') ? ' eller fire i samme farge' : TYPER.includes('serie') ? ' eller fire på rad i samme farge' : '') + ' og legge dem ned som en ny gruppe.' : '';
        if (valg.length > 1) { const m = nyGruppe(valg); return m ? 'Kortene du har valgt, er ' + TNAVN[m.type] + '. Trykk «Legg ned».' : 'Du har valgt ' + valg.length + ' kort. De er ikke en gyldig gruppe ennå. Velg flere, eller trykk «Angre».'; }
        if (valg.length === 1) return (passer(valg[0]) ? 'Trykk på gruppen med gul kant for å legge kortet der, eller trykk «Kast».' : 'Kortet passer ikke på bordet. Trykk «Kast» for å kaste det.') + (regler.nye ? ' Velg flere kort for å lage en ny gruppe.' : '');
        return (p.hand.some(passer) ? 'Kort med gul kant passer på bordet. Trykk på kortet og så på gruppen. Kast ett kort til slutt.' : 'Ingen av kortene passer på bordet. Velg et kort å kaste.') + nyT;
      }
      if (kontrakt(p)) return valg.length > 1 ? 'Trykk «Legg ned valgte» når du har valgt kortene til ' + kt + '.' : 'Du kan legge ned ' + kt + (r.alt ? ' med alle kortene' : '') + '! Trykk «Legg ned». Du kan også vente og bare kaste et kort.';
      const m = mangler(p), s = r.alt ? 'Du er ' + ant(m) + ' unna å kunne legge ned alle kortene.' : 'Du mangler ' + ant(m) + ' til ' + kt + '.';
      return valg.length === 1 ? 'Trykk «Kast» for å kaste ' + navnPaa(valg[0]) + '.' : valg.length > 1 ? 'Du har valgt ' + valg.length + ' kort. Velg ett kort og trykk «Kast».' : s + ' Velg et kort å kaste.';
    }

    /* ---------- midten av bordet ----------
       Stokken og bunken, og alt som er lagt ned, samlet per spiller med navnet over. Kortene i en gruppe ligger tett, så hjørnet på hvert kort synes.
       Størrelsen velges så alt får plass. Hintet får en egen stripe, men viker når kortene ellers ville blitt for små. */
    const steg = cw => S.bigNum() ? cw * .52 : S.fiOf(cw) * 1.1 + cw * .05;
    // samlet: en spiller som ikke får plass på resten av raden, begynner på en ny rad. inne: navnet står foran kortene i stedet for over dem
    // (sparer høyde når det er trangt). → { cw, rader: [[{ mi, pi, x, w, s, lw }]], … } med de største kortene som får plass
    function pakk1(gr, aw, ah, maks, samlet, inne) {
      let sist = null; const lws = gr.map(g => inne ? Math.min(66, 10 + 6.6 * G.players[g.pi].name.length) : 0);
      for (let cw = Math.round(maks); cw >= 14; cw -= 2) {
        const ch = Math.round(cw * 1.4), s0 = steg(cw), gx = Math.max(8, Math.round(cw * .3)), lh = inne ? 0 : 15, rh = lh + ch + 8, rader = [[]]; let x = 0, ok = true;
        const ny = () => { rader.push([]); x = 0; };
        gr.forEach((g, gi) => {
          const lw = lws[gi], ws = g.ms.map(mi => cw + (G.bord[mi].ids.length - 1) * s0), sum = lw + ws.reduce((a, v) => a + v, 0) + gx * (ws.length - 1);
          if (x > 0) { if (samlet && x + gx + sum > aw) ny(); else x += gx; }
          g.ms.forEach((mi, k) => {
            const nk = G.bord[mi].ids.length; let w = ws[k], s = s0, r = top(rader), forst = !r.length || top(r).pi !== g.pi;
            if (x > 0 && x + (forst ? lw : 0) + w > aw) { ny(); r = top(rader); forst = true; }
            const fl = forst ? lw : 0;
            if (fl + w > aw) { s = (aw - fl - cw) / (nk - 1); w = aw - fl; if (s < S.fiOf(cw) * .8) ok = false; }
            r.push({ mi, pi: g.pi, x: x + fl, w, s, lw: fl, forst }); x += fl + w + gx;
          });
        });
        sist = { cw, ch, rader, rh, lh, inne, hoy: rader.length * rh - 8, ok: ok && rader.length * rh - 8 <= ah };
        if (sist.ok) return sist;
      }
      return sist;
    }
    function pakk(gr, aw, ah, maks) {
      let b = null;
      for (const v of [[true, false, 0], [false, false, 2], [true, true, 4], [false, true, 5]]) { const p = pakk1(gr, aw, ah, maks, v[0], v[1]); p.v = p.ok ? p.cw - v[2] : -99; if (!b || p.v > b.v) b = p; if (!v[2] && p.ok && p.cw >= maks) break; }
      return b;
    }
    const kravSmal = () => 'Runde ' + (G.ri + 1) + '/' + NR + ' · ' + kravTekst(rd().krav, ' + ') + (rd().alt ? ', alle kort' : '');
    function oppsett(o) {
      const R0 = o.reg, P = G.players, hi = aktiv(), merk = hi >= 0 && !M.opptatt && !!etikett(hi), hint = B.hint && G.phase !== 'over', vifte = !rop, n = G.bord.length;
      let l = R0.l + 6, r = R0.r - 6, t = R0.t + 4, b = R0.b - 4; const romslig = b - t > 330;
      for (const p of P) if (her(p)) { const v = romslig || merk && P[hi] === p ? (rop && regler.vent ? 42 : 32) : 0; if (p.seat === 'bottom') b -= v; else if (p.seat === 'top') t += v; else if (p.seat === 'left') l += v; else r -= v; }
      const w = r - l, h = b - t, pw = c => 14 + c * (vifte ? 3.2 : 2.3), hh = v => v < 300 ? 134 : v < 460 ? 90 : 64;
      const ut = { melds: [], skilt: [], felt: [], cw: 0, ok: true, krav: o.W < 560 ? kravSmal() : '', kw: w - 8, kl: l + 4 }, kh = ut.krav ? 6 + 17 * Math.ceil(ut.krav.length * 7.3 / (w - 28)) : 0;
      const bunker = (c, x0, cy) => { ut.c = Math.round(c); ut.dx = x0 + 12 + c / 2; ut.px = ut.dx + c * 1.3; ut.cy = cy; ut.off = vifte ? c * .45 : 0; };
      if (!n) {
        let c = klem(44, Math.min(112, o.x * .95, (h - 8 - 2 * kh) / 1.4, w / (vifte ? 3.5 : 2.6)));
        const side = hint && w - pw(c) - 16 >= 240;
        if (hint && !side) c = klem(44, Math.min(c, (h - hh(w) - 12 - 2 * kh) / 1.4));
        ut.ok = o.x <= 46 || h >= c * 1.4 + (hint && !side ? hh(w) : 0) + kh && c >= Math.min(o.x * .6, 60);
        if (side) { const hw = Math.min(400, w - pw(c) - 16), x0 = l + (w - pw(c) - 16 - hw) / 2; bunker(c, x0, t + h / 2); ut.felt.push({ x0: x0 + pw(c) + 12, x1: x0 + pw(c) + 16 + hw, y0: t, y1: b }); }
        else { const cy = t + (h - (hint ? hh(w) : 0)) / 2; bunker(c, l + (w - pw(c)) / 2, cy); ut.felt.push({ x0: l, x1: r, y0: cy + c * .7 + 8, y1: b, bred: 640 }); }
        return ut;
      }
      const gr = []; P.forEach((p, pi) => { const ms = []; G.bord.forEach((m, mi) => { if (m.eier === pi) ms.push(mi); }); if (ms.length) gr.push({ pi, ms }); });
      const kw0 = ut.krav ? Math.min(w - 8, ut.krav.length * 7.3 + 22) : 0, cA = klem(44, Math.min(84, w / (vifte ? 4.6 : 3.6), h * .28 / 1.4)), cB = klem(44, Math.min(84, (h - 24 - kh) / 1.4, w * .09)), kand = [];
      const A = hp => {
        const c = cA, ph = c * 1.4 + 18 + kh, k = { c, cy: t + 12 + kh + c * .7, ax0: l, ax1: r, ay0: t + ph + 6, ay1: b, felt: null, hint: !!hp };
        if (hp === 'side') { if (w - pw(c) - 12 < 240) return; k.x0 = l; k.felt = { x0: l + pw(c) + 10, x1: r, y0: t + (kw0 > pw(c) ? kh : 0), y1: t + ph, bred: 640 }; }
        else { k.x0 = l + (w - pw(c)) / 2; if (hp) { k.ay1 = b - hh(w); k.felt = { x0: l, x1: r, y0: b - hh(w) + 4, y1: b, bred: 640 }; } }
        kand.push(k);
      };
      const Bm = hp => {
        const c = cB; let kol = Math.max(pw(c), kw0) + 10; const k = { c, x0: l, cy: t + h / 2 + kh / 2, ax1: r, ay0: t, ay1: b, felt: null, hint: !!hp };
        if (hp === 'kol') { kol = Math.max(kol, 210); if (h - c * 1.4 - 20 < 92 || w - kol < 220) return; k.cy = t + 12 + kh + c * .7; k.felt = { x0: l, x1: l + kol - 10, y0: t + kh + c * 1.4 + 22, y1: b }; }
        else if (hp === 'hoyre') { const hw = h < 106 ? 350 : klem(250, Math.min(330, w * .36)); if (h < 82 || w - kol - hw < 150) return; k.ax1 = r - hw; k.felt = { x0: r - hw + 8, x1: r, y0: t, y1: b }; }
        else if (hp) { const v = hh(w - kol); k.ay1 = b - v; k.felt = { x0: l + kol, x1: r, y0: b - v + 4, y1: b, bred: 640 }; }
        k.ax0 = l + kol; kand.push(k);
      };
      const liggende = w >= h * 1.25, rekke = liggende ? [Bm, A] : [A, Bm];
      for (const f of rekke) { if (hint) { f(f === A ? 'side' : 'kol'); f('bunn'); if (f === Bm) f('hoyre'); } f(''); }
      let bh = null, bn = null;
      for (const k of kand) { k.p = pakk(gr, k.ax1 - k.ax0, k.ay1 - k.ay0, 64); k.v = k.p.ok ? k.p.v : 0; if (k.hint) { if (!bh || k.v > bh.v) bh = k; } else if (!bn || k.v > bn.v) bn = k; }
      const k = bh && (bh.v >= 30 || bh.v >= bn.v) ? bh : bn, p = k.p, aw = k.ax1 - k.ax0, y0 = k.ay0 + Math.max(0, (k.ay1 - k.ay0 - p.hoy) / 2);
      bunker(k.c, k.x0, k.cy); ut.cw = p.cw; ut.ok = o.x <= 46 || p.ok && p.cw >= Math.min(46, o.x * .5) && (!hint || k.hint || o.x <= 60);
      let ymax = y0;
      p.rader.forEach((rad, ri) => {
        const siste = top(rad), bredde = siste.x + siste.w, xo = k.ax0 + (aw - bredde) / 2, yl = y0 + ri * p.rh, yc = yl + p.lh + p.ch / 2; ymax = yc + p.ch / 2;
        rad.forEach((it, i) => {
          ut.melds[it.mi] = { x: xo + it.x + p.cw / 2, y: yc, s: it.s, cw: p.cw, x0: xo + it.x, x1: xo + it.x + it.w, y0: yc - p.ch / 2, y1: yc + p.ch / 2 };
          if (it.forst) { let j = i; while (j + 1 < rad.length && !rad[j + 1].forst) j++; ut.skilt.push(p.inne ? { pi: it.pi, x: xo + it.x - it.lw, y: yc - 8, w: it.lw - 5, inne: true } : { pi: it.pi, x: xo + it.x, y: yl, w: rad[j].x + rad[j].w - it.x }); }
        });
      });
      if (k.felt) ut.felt.push(k.felt);
      ut.felt.push({ x0: k.ax0, x1: k.ax1, y0: ymax + 8, y1: b, bred: 640 });
      return ut;
    }
    const ny = (c, s, foran) => { const e = document.createElement('div'); e.className = c; if (s) e.dataset.s = s; if (foran) M.stage.insertBefore(e, M.stage.firstChild); else M.stage.appendChild(e); return e; };
    function midt(L, legg) {
      const K = L.kt || oppsett(L), c = K.c, ch = c * 1.4, hi = aktiv(), min = hi >= 0 && !M.opptatt, p = min ? G.players[hi] : null; L.kt = K;
      for (let i = 104; i < M.els.length; i++) M.els[i].style.display = i < 104 + G.nJoker ? '' : 'none';
      G.deck.forEach((k, i) => legg(k, K.dx - Math.min(i, 8) * .5, K.cy - Math.min(i, 8) * .5, 0, c, 20 + Math.min(i, 100), false, ''));
      const nb = G.bunke.length, vis = K.off ? Math.min(3, nb) : 1;
      G.bunke.forEach((k, i) => { const fra = nb - 1 - i, j = Math.max(0, vis - 1 - fra); legg(k, K.px + j * K.off - (K.off ? 0 : Math.min(fra, 3) * c * .04), K.cy, K.off || !fra ? 0 : k * 37 % 9 - 4, c, 140 + i, true, ''); });
      if (!hstokk) { hbunke = ny('gPile', 'bunke'); hstokk = ny('gDeck', 'deck'); tall = ny('gDeckN'); }
      const boks = (e, x, w) => { e.style.cssText = 'left:' + (x - c / 2 - 6) + 'px;top:' + (K.cy - ch / 2 - 6) + 'px;width:' + (w + 12) + 'px;height:' + (ch + 12) + 'px'; };
      boks(hstokk, K.dx, c); boks(hbunke, K.px, c + 2 * K.off);
      const trekker = min && G.phase === 'trekk', lys = B.hint && min;
      hstokk.classList.toggle('ready', lys && trekker); hstokk.classList.toggle('kttom', !G.deck.length); hbunke.dataset.empty = nb ? 0 : 1;
      hbunke.classList.toggle('ktkan', lys && trekker && !G.sperret && nb > 0 && !(def.nedeIkkeBunke && p && p.nede)); hbunke.classList.toggle('ready', lys && (G.phase === 'spill' && valg.length === 1 && !forslag && !sp || G.phase === 'rop' || G.phase === 'spor'));
      tall.hidden = false; tall.textContent = G.deck.length; tall.style.cssText = 'left:' + (K.dx - c / 2 - 10) + 'px;top:' + (K.cy - ch / 2 - 10) + 'px';
      if (!kravE) kravE = ny('ktkrav'); kravE.hidden = !K.krav;
      if (K.krav) { kravE.textContent = K.krav; const mx = (K.dx - c / 2 + K.px + 2 * K.off + c / 2) / 2; kravE.style.cssText = 'left:0;bottom:' + (L.H - (K.cy - ch / 2 - 11)) + 'px;max-width:' + K.kw + 'px'; const bw = kravE.offsetWidth; kravE.style.left = Math.max(K.kl, Math.min(mx - bw / 2, K.kl + K.kw - bw)) + 'px'; }
      const en = p && G.phase === 'spill' && p.nede && valg.length === 1 ? valg[0] : null;
      G.bord.forEach((m, mi) => {
        const q = K.melds[mi]; if (!q) return;
        m.ids.forEach((k, i) => legg(k, q.x + i * q.s, q.y, 0, q.cw, 20 + i, true, 'hd' + (G.siste.includes(k) ? ' fresh' : '')));
        const e = bokser[mi] || (bokser[mi] = ny('ktm', '', true)); e.dataset.s = 'm' + mi; e.hidden = false;
        e.style.cssText = 'left:' + (q.x0 - 4) + 'px;top:' + (q.y0 - 4) + 'px;width:' + (q.x1 - q.x0 + 8) + 'px;height:' + (q.y1 - q.y0 + 8) + 'px';
        e.className = 'ktm' + (en != null && paaM(m, en) ? ' kan' : '') + (sp && sp.mi === mi ? ' valgt' : '');
      });
      for (let i = G.bord.length; i < bokser.length; i++) bokser[i].hidden = true;
      K.skilt.forEach((s, i) => { const e = skilt[i] || (skilt[i] = ny('ktlab')); e.hidden = false; e.textContent = G.players[s.pi].name; e.className = 'ktlab' + (s.inne ? ' inne' : ''); e.style.cssText = 'left:' + s.x + 'px;top:' + s.y + 'px;' + (s.inne ? 'width:' : 'max-width:') + Math.max(s.inne ? 20 : 40, s.w) + 'px'; });
      for (let i = K.skilt.length; i < skilt.length; i++) skilt[i].hidden = true;
      // teksten over knappene skal ikke stikke utenfor skjermen
      const tk = M.stage.querySelector('.ktsp');
      if (tk && hi >= 0) {
        tk.style.marginLeft = ''; const q = tk.getBoundingClientRect(), s = M.stage.getBoundingClientRect(), sete = G.players[hi].seat, langs = sete === 'bottom' || sete === 'top';
        const a0 = langs ? q.left - s.left : q.top - s.top, a1 = langs ? s.right - q.right : s.bottom - q.bottom, d = a0 < 4 ? 4 - a0 : a1 < 4 ? a1 - 4 : 0;
        if (d) tk.style.marginLeft = (sete === 'bottom' || sete === 'left' ? d : -d) + 'px';
      }
      return K.felt;
    }
    function rydd() { if (hstokk) [hstokk, hbunke, tall].forEach(e => { e.style.cssText = 'width:0;height:0;left:-99px'; }); bokser.concat(skilt, kravE ? [kravE] : []).forEach(e => { e.hidden = true; }); }
    // Hvor slippes kortet? Det er fingeren som teller. Kortets midtpunkt brukes bare når fingeren ikke er over noe.
    const iBunke = (K, x, y, m) => x > K.px - K.c / 2 - m && x < K.px + 2 * K.off + K.c / 2 + m && Math.abs(y - K.cy) < K.c * .7 + m;
    const paaBunke = k => { const K = M.L.kt; return !!K && (iBunke(K, k.fx, k.fy, 10) || finger(k) < 0 && iBunke(K, k.x, k.y, K.c * .3)); };
    function iMeld(K, x, y, m) { let b = -1, bd = 1e9; for (let mi = 0; mi < G.bord.length; mi++) { const q = K.melds[mi]; if (!q || x < q.x0 - m || x > q.x1 + m || y < q.y0 - m || y > q.y1 + m) continue; const d = Math.abs(y - (q.y0 + q.y1) / 2) + Math.max(0, q.x0 - x, x - q.x1); if (d < bd) { bd = d; b = mi; } } return b; }
    const finger = k => { const K = M.L.kt; return K ? iMeld(K, k.fx, k.fy, 8) : -1; };
    function underMeld(k) { const K = M.L.kt; if (!K) return -1; const f = finger(k); return f >= 0 || iBunke(K, k.fx, k.fy, 10) ? f : iMeld(K, k.x, k.y, 6); }

    /* ---------- maskinens tur: ett steg om gangen, med pause mellom, så det går an å følge med ---------- */
    function utfor(pi, a) {
      const p = G.players[pi];
      if (a.a === 'ned') { if (p.nede || !a.melds || !a.melds.every(m => m.ids.every(k => p.hand.includes(k)))) return false; leggNed(pi, a.melds); return true; }
      if (!p.nede || !G.bord[a.m] || !p.hand.includes(a.id)) return false;
      if (a.a === 'paa') return paaMeld(pi, a.id, a.m, a.ende);
      if (a.a === 'bytt') return !!regler.bytt && byttJoker(pi, a.id, a.m);
      return false;
    }
    const videre = (pi, ms) => { lagre(); M.pause(ms || 950, () => { if (G.phase !== 'over' && G.turn === pi && !G.players[pi].human) maskin(pi); else M.tegn(); }); };
    function maskin(pi) {
      const p = G.players[pi];
      if (G.phase === 'trekk') {
        if (G.roper >= 0) { avgjor(AI.gi(ctx(pi), top(G.bunke)) === 'selv'); videre(pi, 1300); return; }
        const t = G.sperret || def.nedeIkkeBunke && p.nede ? 'stokk' : AI.trekk(ctx(pi)), k = t === 'stokk' || !t ? 0 : Math.max(1, Math.min(t.bunke | 0, G.bunke.length, CF.maksBunke));
        trekk(pi, G.bunke.length ? k : 0); videre(pi); return;
      }
      if (G.phase !== 'spill') return;
      if (!G.plan) G.plan = AI.tur(ctx(pi));
      while (G.plan.length) { if (utfor(pi, G.plan.shift())) { if (ute(pi)) { slutt(pi); return; } videre(pi, 1100); return; } }
      if (!p.hand.length) { slutt(pi); return; }
      if (regler.nye && p.nede && !rd().alt && (p.lvl > 1 || Math.random() < .6)) for (const t of TYPER) { const kr = {}; kr[t] = 1; const m = R.finnKontrakt(p.hand, kr, CF, false); if (m && m[0]) { leggNy(pi, m[0]); if (!p.hand.length) { slutt(pi); return; } videre(pi, 1100); return; } }
      if (def.ikkeKastUt && p.hand.length === 1) { staaOver(pi); return; }
      kast(pi, AI.kast(ctx(pi)));
    }

    const cfg = {
      id, navn: def.navn, om: def.om, kort: def.kort, spillere: def.spillere || [2, 4], reglerSide: id + '-regler', regelobjekt: R, hjelp: def.hjelp,
      G: () => G, aktiv, antKort: 110, rader: 2, maksKort: 130, tempo: 1300, lagre,
      // hånden må romme alle kortene til det mennesket som har flest
      get minst() { let n = 9; if (G) for (const p of G.players) if (her(p)) n = Math.max(n, Math.ceil((p.hand.length + 1) / 3) * 3); return n; },
      ordne, valgt: k => valg.includes(k),
      klasse(k, p, min) {
        if (min && valg.includes(k)) return 'selc'; if (p.ny && p.ny.includes(k)) return 'ktny';
        return min && B.hint && !M.opptatt && G.phase === 'spill' && p.nede && !valg.length && passer(k) ? 'can' : '';
      },
      teller: p => tot(S.sete(p)) + ' poeng' + (p.nede ? ' · har lagt ned' : '') + (def.maksRop && p.rop ? ' · kjøpt ' + p.rop + ' av ' + def.maksRop : ''),
      merke: () => M.L && M.L.W < 560 ? '' : 'Runde ' + (G.ri + 1) + ' av ' + NR + ' · ' + kravTekst(rd().krav, ' + ') + (rd().alt ? ' · alle kort' : ''),
      turTekst: () => G.phase === 'rop' && G.players[G.ekte] ? (G.players[G.ekte].human ? G.players[G.ekte].name + ' har tur' : G.players[G.ekte].name + ' sin tur') : '',
      plass: o => { o.kt = oppsett(o); return o.kt.ok; },
      midt, hint, knapper, knapp, trykk,
      dra(k) { const p = G.players[aktiv()]; return (G.phase === 'spill' || def.sorter && G.phase === 'trekk') && p.hand.includes(k) ? [k] : null; },
      draStart(ids) { const p = G.players[aktiv()]; if (p.nede) G.bord.forEach((m, mi) => { if (bokser[mi]) bokser[mi].classList.toggle('kan', paaM(m, ids[0])); }); },
      over(k) { const b = paaBunke(k), mi = b ? -1 : underMeld(k); hbunke.classList.toggle('over', b); bokser.forEach((e, i) => e.classList.toggle('over', i === mi)); },
      slipp(ids, k) {
        hbunke.classList.remove('over'); bokser.forEach(e => e.classList.remove('over')); const pi = aktiv(), p = G.players[pi], kid = ids[0];
        if (!p.hand.includes(kid)) return false;
        if (G.phase !== 'spill') return !!def.sorter && G.phase === 'trekk' && omHaand(p, kid, k);
        if (paaBunke(k)) { nullstill(); return proevKast(pi, kid); }
        const mi = underMeld(k); if (mi < 0) return !!def.sorter && omHaand(p, kid, k);
        if (!p.nede) { si('Du må legge ned selv før du kan legge kort på bordet.'); return false; }
        return tilMeld(pi, kid, mi);
      },
      maskin, nyRunde,
      tom() { if (G && G.phase === 'over') G = null; }, rydd,
      nettInn(d, nySlutt) { for (const v of def.innst) if (d.regler && v.k in d.regler) regler[v.k] = d.regler[v.k]; stand = d.stand || {}; G = d.G; nullstill(); cache = {}; if (G.phase === 'rop') { G.ropT = Date.now(); klokke(); } if (nySlutt) visSlutt(); },
      tilbake() { if (G.phase === 'rop') { G.ropT = Date.now(); klokke(); M.tegn(); } }
    };
    M = S.bordmotor(cfg);

    /* ---------- regelsiden ---------- */
    const pre = 'data-kt-' + id;
    S.side(id, {
      id: id + '-regler', regler: true, t: 'Regler', ikon: S.IKON.regler, aapne: tegnRegler,
      sub: () => regler.nJoker + ' jokere' + ('bytt' in regler ? (regler.bytt ? ', joker kan byttes ut' : ', joker kan ikke byttes ut') : ''),
      html: '<p class="note" data-ktnote></p>' + def.innst.map(v => v.valg
        ? '<h3>' + v.t + '</h3>' + (v.s ? '<p class="note" style="margin:0 0 4px">' + v.s + '</p>' : '') + '<div class="seg nw">' + v.valg.map(x => '<label><input type="radio" name="' + id + '-' + v.k + '" ' + pre + '="' + v.k + '" value="' + x[0] + '"><span>' + x[1] + '</span></label>').join('') + '</div>'
        : (v.h ? '<h3>' + v.h + '</h3>' : '') + '<label class="sw"><span>' + v.t + (v.s ? '<small>' + v.s + '</small>' : '') + '</span><input type="checkbox" ' + pre + '="' + v.k + '"></label>').join('')
        + '<h3>Rundene</h3><ol class="ktrunder">' + def.runder.map(r => '<li>' + r.kort + ' kort: ' + kravTekst(r.krav, ' og ') + (r.alt ? ', og alle kortene må med' : '') + (r.ingenKjop ? '. Ingen kjøp, og den første som legger ned, vinner runden' : '') + '</li>').join('') + '</ol>'
    });
    const side = document.getElementById('pg-' + id + '-regler');
    function tegnRegler() {
      side.querySelectorAll('input[' + pre + ']').forEach(i => { const v = regler[i.getAttribute(pre)]; i.checked = i.type === 'radio' ? String(v) === i.value : !!v; });
      side.querySelector('[data-ktnote]').textContent = G && G.phase !== 'over' ? 'Antall jokere gjelder fra neste runde. Resten gjelder med en gang.' : 'Reglene varierer. Velg slik dere pleier å spille.';
    }
    side.addEventListener('change', e => {
      const i = e.target, k = i.getAttribute && i.getAttribute(pre); if (!k) return;
      regler[k] = i.type === 'radio' ? +i.value : i.checked; if (k === 'bytt') sp = null; if (k === 'vent' && G && G.phase === 'rop') { G.ropT = Date.now(); klokke(); }
      lagre(); M.def.render();
    });
    M.def.test = {
      get G() { return G; }, get stand() { return stand; }, get regler() { return regler; }, get valg() { return valg; }, get forslag() { return forslag; }, get sp() { return sp; }, get velgB() { return velgB; }, get opptatt() { return M.opptatt; },
      get lay() { return M.L && M.L.kt; }, kontrakt: p => kontrakt(p), passer, lagre, ctx, cfg: CF, tegn: () => M.tegn(), ordne: p => ordne(p)
    };
    return M;
  };
})();
