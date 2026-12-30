// Idiot – kortspill for 2–4 spillere (mennesker og maskiner) på samme skjerm.
(function () {
  'use strict';
  const K = Spill, $ = K.$;
  Spill.css(`#iDeckN:empty{display:none}
#iBurnN{position:absolute;z-index:500;font-size:13px;opacity:.75;white-space:nowrap;pointer-events:none}
#iBurn{position:absolute;z-index:700;width:10px;height:10px;margin:-5px;border-radius:50%;pointer-events:none;opacity:0}
#iBurn.on{animation:burn .8s ease-out}
@keyframes burn{0%{opacity:1;box-shadow:0 0 0 0 rgba(255,140,40,.9)}100%{opacity:0;box-shadow:0 0 0 120px rgba(255,140,40,0)}}`);
  Spill.html(`<div id="idiot" class="spill bordspill">
  <header class="tbar" id="iTop">
    <div class="ttl">
      <h1>Idiot</h1>
      <span class="chip gold fit" id="iTurn" hidden></span>
      <span class="chip" id="iDeckC" hidden><svg class="ci" viewBox="0 0 24 24"><rect x="6" y="4" width="12" height="16" rx="2"/><path d="M3 7v11a2 2 0 0 0 2 2"/></svg><span class="lb">Kortstokk</span><b id="iDeckV"></b></span>
    </div>
    <nav class="tnav" aria-label="Idiot">
      <button id="iNewB" type="button" aria-label="Ny runde" class="gold"><svg viewBox="0 0 24 24"><rect x="4" y="3" width="11" height="15" rx="2"/><path d="M9 21h9a2 2 0 0 0 2-2V8"/><path d="M9.5 8v5M7 10.5h5"/></svg><span class="lg">Ny runde</span><span class="sm">Ny</span></button>
      <button id="iPlB" type="button" aria-label="Spillere"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2c3 .2 5.5 2.6 5.5 5.8"/></svg><span class="lg">Spillere</span><span class="sm">Spillere</span></button>
      <button id="iRuleB" type="button" aria-label="Hjelp og hint"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 3.9"/><path d="M12 17.2v.3"/></svg><span class="lg">Hjelp og hint</span><span class="sm">Hjelp</span></button>
      <button id="iOptB" type="button" aria-label="Meny"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span class="lg">Meny</span><span class="sm">Meny</span></button>
    </nav>
  </header>
  <div id="iStage" class="gStage"><div id="iPileHit" class="gPile"></div><div id="iDeckHit" class="gDeck" hidden></div><div id="iMsg" class="gMsg"></div><div id="iDeckN" class="gDeckN"></div><div id="iBurnN"></div><div id="iBurn"></div></div>
</div>`, `<div class="modal" id="iVote" data-fast hidden>
  <div class="box" role="dialog" aria-modal="true" aria-labelledby="iVoteT">
    <h2 id="iVoteT">Hvem skal begynne?</h2>
    <p id="iVoteP"></p>
    <div class="stackb" id="iVoteB"></div>
  </div>
</div>`);
  Spill.side('idiot', { id: 'rules', regler: true, t: 'Regler', ikon: `<path d="M6 3h9l4 4v14H6z"/><path d="M9.5 11h6M9.5 15h6"/>`, html: `    <p class="note" id="iRuleNote"></p>
    <label class="sw"><span>Første runde: Bytt om kort<small>Før spillet starter kan alle samtidig bytte kort mellom hånden og kortene på bordet som har forsiden opp</small></span><input type="checkbox" data-r="swap"></label>
    <label class="sw"><span>Fritt opp til 5<small>Etter en 5-er må neste spiller legge 5 eller lavere. 2 og 10 kan alltid legges.</small></span><input type="checkbox" data-r="five"></label>
    <label class="sw"><span>Serie<small>Du kan legge flere kort i stigende rekkefølge på én gang, for eksempel 3, 4 og 5, hvis det første passer. Knappen «Serie» legger den lengste for deg. Med «Fritt opp til 5» kan serien gå forbi 5, men slutter den på 5, må neste legge 5 eller lavere. 2 og 10 kan ikke være med.</small></span><input type="checkbox" data-r="series"></label>
    <label class="sw"><span>Legg på nytt etter en 2-er<small>Den som legger en 2-er, får legge et nytt kort i samme tur</small></span><input type="checkbox" data-r="twoAgain"></label>
    <label class="sw"><span>Fortsett med trukne kort<small>Trekker du kort fra kortstokken med samme tall som du nettopp la (eller neste tall i serien, hvis Serie er på), kan du legge dem på med en gang, igjen og igjen. Med kortene med baksiden opp til slutt kan du snu ett til så lenge det er samme tall eller neste i serien. Passer det ikke, blir det liggende åpent til neste tur, og du tar ikke opp bunken nå.</small></span><input type="checkbox" data-r="chain"></label>
    <label class="sw"><span>Sjansekort<small>På din tur kan du snu øverste kort i kortstokken og legge det rett på bunken i stedet for å legge selv, også når du har kort som passer. Passer det ikke, tar du opp bunken. Gjelder så lenge det er kort igjen i kortstokken.</small></span><input type="checkbox" data-r="chance"></label>
    <label class="sw"><span>Sjansekort når kortstokken er tom<small>Når kortstokken er brukt opp, trekkes sjansekortet tilfeldig fra den utstikkede bunken</small></span><input type="checkbox" data-r="chanceBurned"></label>
    <label class="sw"><span>Snu og velg<small>Til slutt, når du bare har kort med baksiden opp, snur du ett og ser det. Passer det, velger du om du vil legge det eller ta det inn på hånden. Passer det ikke, tar du opp bunken med kortet.</small></span><input type="checkbox" data-r="peek"></label>
    `, sub: () => ruleText(), aapne: () => renderRules() });
  const VAL = id => { const r = id % 13 + 1; return r === 1 ? 14 : r; };
  const top = a => a[a.length - 1];
  const KEY = 'idiot-v1';
  const stage = $('iStage');
  const ORDER = ['bottom', 'left', 'top', 'right'];          // med klokka rundt bordet
  const ROT = { bottom: 0, left: 90, top: 180, right: -90 };
  const DEF_RULES = { five: true, series: false, chain: false, peek: false, chance: true, chanceBurned: false, twoAgain: false, swap: true };

  let setup = { rules: { ...DEF_RULES } };                 // bare Idiot sine valg. Spillerlisten er felles (Spill.bord).
  const B = Spill.bord;
  let G = null, sel = [], busy = false, aiT = 0, L = null, airQ = [];

  /* ---------- kort-elementer ---------- */
  const els = [];
  for (let id = 0; id < 52; id++) {
    const d = document.createElement('div');
    d.className = 'c ic down'; d.dataset.id = id;
    stage.appendChild(d); els.push(d);
  }
  function paintFaces() { K.paint(els); }

  /* ---------- ord ---------- */
  const NAMES = { 11: ['knekt', 'knekter'], 12: ['dame', 'damer'], 13: ['konge', 'konger'], 14: ['ess', 'ess'] };
  function words(v, n) {
    const tall = ['', 'en', 'to', 'tre', 'fire'][n] || n;
    if (NAMES[v]) return (n === 1 ? (v === 14 ? 'et ' : 'en ') : tall + ' ') + NAMES[v][n === 1 ? 0 : 1];
    return n === 1 ? 'en ' + v + '-er' : tall + ' ' + v + '-ere';
  }
  // her: et menneske som sitter ved denne enheten. Ved spill på nett er de andre menneskene «fjern» og tegnes som motspillere.
  const her = p => !!p && p.human && !p.fjern;
  const isYou = p => her(p) && humans() === 1;
  const humans = () => G.players.filter(her).length;
  const subj = p => isYou(p) ? 'Du' : p.name;

  /* ---------- regler ---------- */
  function topV() { return G.pile.length ? VAL(top(G.pile)) : null; }
  function legal(v) {
    if (v === 2 || v === 10) return true;
    const t = topV();
    if (t === null || t === 2) return true;
    if (G.rules.five && t === 5) return v <= 5;
    return v >= t;
  }
  // Serie: kort i stigende rekkefølge (3, 4, 5), gjerne flere av samme verdi (3, 3, 4). Uten 2 og 10.
  // Kortene regnes som lagt ett og ett, laveste først. «Fritt opp til 5» gjelder først for neste spiller, så din egen serie kan gå fra 5 til 6.
  function isSeries(ids) {
    if (!G.rules.series || ids.length < 2) return false;
    const v = [...new Set(ids.map(VAL))].sort((a, b) => a - b);
    return v.length > 1 && v.every((x, i) => x !== 2 && x !== 10 && (!i || x === v[i - 1] + 1));
  }
  function seriesFrom(cards, v0) {            // lengste serie fra v0, med alle kortene av hver verdi
    const out = []; let v = v0;
    while (v !== 2 && v !== 10) {
      const cs = cards.filter(id => VAL(id) === v); if (!cs.length) break;
      out.push(...cs); v++;
    }
    return out;
  }
  const sameVal = ids => ids.every(x => VAL(x) === VAL(ids[0]));
  const nVals = ids => new Set(ids.map(VAL)).size;
  // «Fortsett med trukne kort»: samme tall som øverst på bunken, eller (med Serie) neste tall.
  function fits(v) {
    const t = topV();
    if (v === t + 1 && G.rules.series && t !== 2 && t !== 10 && v !== 10) return true;
    return legal(v) && v === t;
  }
  const chainCards = p => p.hand.filter(id => (G.drawn || []).includes(id) && fits(VAL(id)));
  const blindOK = v => G.cont === 'flip' ? fits(v) : legal(v);
  function need() {
    const t = topV();
    if (t === null || t === 2) return 'hva som helst';
    if (G.rules.five && t === 5) return '5 eller lavere, eller 2 eller 10';
    return (NAMES[t] ? NAMES[t][0] : t) + ' eller høyere, eller 2 eller 10';
  }
  function zoneOf(p) { return p.hand.length ? 'hand' : p.up.length ? 'up' : p.down.length ? 'down' : null; }
  function zoneCards(p, z) { return z === 'hand' ? p.hand : z === 'up' ? p.up : p.down; }
  function hasLegal(p) {
    const z = zoneOf(p); if (z === 'down') return true;
    return zoneCards(p, z).some(id => legal(VAL(id)));
  }
  // Hvert bordkort har fast plass: 0 venstre, 1 midten, 2 høyre. Plassen endres aldri selv om andre kort spilles.
  const slotOf = (p, id, k) => p.slot && p.slot[id] != null ? p.slot[id] : k;
  function setSlots(p) { p.slot = {}; p.down.forEach((id, k) => p.slot[id] = k); p.up.forEach((id, k) => p.slot[id] = k); }
  // Etter siste kort på hånden kan like kort (eller neste i serien) blant de åpne bordkortene legges på i samme tur.
  const tableCards = p => p.hand.length ? [] : p.up.filter(id => fits(VAL(id)));
  /* Ett sted avgjør hva som er lov: okSet(). Trykk, dra, knapper og snarvei bruker alle den. */
  // Kortene spilleren kan legge fra akkurat nå.
  function pool(p) {
    if (G.peek != null || G.cont === 'flip') return [];
    if (G.cont === 'draw') return p.hand.filter(id => (G.drawn || []).includes(id));
    if (G.cont === 'table') return p.up;
    const z = zoneOf(p); return z && z !== 'down' ? zoneCards(p, z) : [];
  }
  const startOK = v => G.cont ? fits(v) : legal(v);           // midt i turen må neste kort være likt eller neste i serien
  const maxV = ids => Math.max(...ids.map(VAL)), minV = ids => Math.min(...ids.map(VAL));
  // Går hele hånden med på én gang, kan like eller høyere kort fra bordet følge etter (de ligger jo etter hånden i rekkefølgen).
  const withUp = (p, ids) => !G.cont && !G.deck.length && p.hand.length > 0 && p.hand.every(x => ids.includes(x));
  function okSet(p, ids) {
    if (!ids.length) return false;
    const P = pool(p), ex = ids.filter(id => !P.includes(id));
    if (ex.length && !(withUp(p, ids) && ex.every(id => p.up.includes(id) && VAL(id) >= maxV(p.hand)))) return false;
    return (sameVal(ids) || isSeries(ids)) && startOK(minV(ids));
  }
  // Valget når id legges til. Mangler det kort imellom (4 og 6), tas de med hvis du har dem. Går det ikke, starter et nytt valg med id.
  function grow(p, ids, id) {
    const s = ids.includes(id) ? ids.slice() : ids.concat(id);
    if (okSet(p, s)) return s;
    if (G.rules.series && s.every(x => VAL(x) !== 2 && VAL(x) !== 10)) {
      const av = pool(p).concat(withUp(p, s) ? p.up : []), r = s.slice(), hi = maxV(s);
      const have = v => r.some(x => VAL(x) === v), add = v => { const c = av.find(x => VAL(x) === v); if (c == null) return false; r.push(c); return true; };
      let ok = s.every(x => av.includes(x));
      for (let v = minV(s) + 1; ok && v < hi; v++) if (!have(v)) ok = add(v);
      while (ok && !startOK(minV(r))) ok = minV(r) > 3 && add(minV(r) - 1);
      if (ok && okSet(p, r)) return r;
    }
    return ids.length ? grow(p, [], id) : null;
  }
  const canPick = (p, id) => !!grow(p, sel, id);
  // Når et kort tas ut av valget: behold resten hvis det fortsatt er lov, ellers den laveste delen av serien.
  function shrink(p, ids, id) {
    let r = ids.filter(x => x !== id);
    if (!withUp(p, r)) { const P = pool(p); r = r.filter(x => P.includes(x)); }
    while (r.length && !okSet(p, r)) { const m = maxV(r); r = r.filter(x => VAL(x) !== m); }
    return r;
  }
  // Lengste serie som kan legges nå (flest ulike tall, så flest kort).
  function bestSeries(p) {
    if (!G.rules.series) return [];
    const P = pool(p); let best = [];
    for (const v of new Set(P.map(VAL))) {
      if (!startOK(v)) continue;
      let r = seriesFrom(P, v);
      if (r.length && withUp(p, r)) { const m = maxV(r); r = r.concat(p.up.filter(id => VAL(id) === m), seriesFrom(p.up, m + 1)); }
      if (nVals(r) > 1 && okSet(p, r) && (nVals(r) > nVals(best) || (nVals(r) === nVals(best) && r.length > best.length))) best = r;
    }
    return best;
  }
  const short = v => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' })[v] || v;
  const serName = r => { const v = r.map(VAL); return 'Serie ' + short(Math.min(...v)) + '–' + short(Math.max(...v)); };
  const isOut = p => !p.hand.length && !p.up.length && !p.down.length;

  /* ---------- nytt spill ---------- */
  function seatsFor(list) {
    // Nr. 1 nederst, nr. 2 øverst, nr. 3 venstre, nr. 4 høyre. Turen går med klokka.
    const pos = ['bottom', 'top', 'left', 'right'];
    return list.map((p, k) => ({ ...p, seat: pos[k] })).sort((a, b) => ORDER.indexOf(a.seat) - ORDER.indexOf(b.seat));
  }
  function shuffle() {
    const d = [...Array(52).keys()], r = new Uint32Array(52); crypto.getRandomValues(r);
    for (let i = 51; i > 0; i--) { const j = r[i] % (i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }
  function newRound() {
    if (K.nett && K.nett.gjest) { K.toast('Det er verten som starter en ny runde.', 1); return; }
    const list = B.liste();
    const ps = seatsFor(list).map(p => ({ ...p, hand: [], up: [], down: [], place: 0 }));
    const d = shuffle();
    for (const p of ps) { p.down = d.splice(0, 3); p.up = d.splice(0, 3); p.hand = d.splice(0, 3); }
    G = { players: ps, deck: d, pile: [], burned: [], turn: 0, phase: 'swap', places: [], msg: '', rules: { ...setup.rules }, last: '' };
    sel = []; busy = false; lifting = null; throwQ = false; airQ = [];        // ingenting fra forrige runde henger igjen
    for (const p of ps) { if (!p.human && p.lvl !== 1) aiSwap(p); setSlots(p); }
    for (const p of ps) p.ready = !p.human;
    swapSel = {}; votes = [];
    hideAll();
    if (!(G.rules.swap && ps.some(p => p.human))) startPlay();
    dealAnim(); save();
  }
  function aiSwap(p) {
    const str = id => { const v = VAL(id); return v === 2 ? 16 : v === 10 ? 15 : v; };
    const all = [...p.hand, ...p.up].sort((a, b) => str(b) - str(a));
    p.up = all.slice(0, 3); p.hand = all.slice(3);
  }
  // Hvem begynner: laveste kort. Likt: den som begynte forrige runde må vente. Fortsatt likt: spillerne stemmer. Fortsatt likt: trekning.
  const rnd = n => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % n; };
  function startPlay() {
    const low = p => Math.min(...p.hand.map(id => { const v = VAL(id); return v === 2 || v === 10 ? 99 : v; }));
    const min = Math.min(...G.players.map(low));
    let tied = G.players.map((p, i) => i).filter(i => low(G.players[i]) === min);
    const lowT = min === 99 ? '' : words(min, 1);
    if (tied.length === 1) { begin(tied[0], 'Har laveste kort' + (lowT ? ' (' + lowT + ')' : '') + ' og begynner'); return; }
    const rest = tied.filter(i => G.players[i].seat !== setup.lastStart);
    if (setup.lastStart && rest.length === 1) { begin(rest[0], 'Likt laveste kort, men begynte ikke sist, og begynner'); return; }
    if (rest.length) tied = rest;
    if (K.nett && K.nett.aktiv) { G.tied = tied; G.lowT = lowT; toss('Likt laveste kort' + (lowT ? ' (' + lowT + ')' : '') + ', og trekningen avgjorde'); return; }   // på nett stemmes det ikke
    G.phase = 'vote'; G.tied = tied; G.lowT = lowT; votes = [];
    showVote();
  }
  function begin(i, why) {
    G.phase = 'play'; G.turn = i; G.tied = null; setup.lastStart = G.players[i].seat;
    const p = G.players[i];
    p.act = why; G.last = p.name + ': ' + why;
  }
  let votes = [], swapSel = {};
  function showVote() {
    const hs = G.players.map((p, i) => i).filter(i => G.players[i].human), who = hs[votes.length];
    const nm = i => isYou(G.players[i]) ? 'Meg' : G.players[i].name;
    $('iVoteT').textContent = 'Hvem skal begynne?';
    $('iVoteP').textContent = 'Det er likt: ' + G.tied.map(i => isYou(G.players[i]) ? 'du' : G.players[i].name).join(' og ').replace(/ og (?=.* og )/g, ', ') + ' har like lavt kort' + (G.lowT ? ' (' + G.lowT + ')' : '') + '.' + (hs.length > 1 ? ' ' + G.players[who].name + ' stemmer nå (' + (votes.length + 1) + ' av ' + hs.length + ').' : ' Velg selv, eller la en trekning avgjøre.');
    const box = $('iVoteB'); box.textContent = '';
    const add = (txt, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = txt; b.onclick = fn; box.appendChild(b); };
    G.tied.forEach(i => add(nm(i), '', () => { votes.push(i); if (votes.length < hs.length) showVote(); else countVotes(); }));
    add('Kast mynt', 'alt', () => toss('Myntkastet avgjorde'));
    $('iVote').hidden = false;
  }
  function countVotes() {
    const c = G.tied.map(i => votes.filter(v => v === i).length), m = Math.max(...c), w = G.tied.filter((i, k) => c[k] === m);
    if (w.length === 1) { done(w[0], 'Ble valgt til å begynne'); return; }
    G.tied = w; toss('Stemmene var like, og trekningen avgjorde');
  }
  function toss(why) { done(G.tied[rnd(G.tied.length)], why + ': begynner'); }
  function done(i, why) { $('iVote').hidden = true; begin(i, why); K.toast((isYou(G.players[i]) ? 'Du' : G.players[i].name) + ' begynner.'); render(); save(); }

  /* ---------- handlinger ---------- */
  function refill(p) { while (p.hand.length < 3 && G.deck.length) { const id = G.deck.pop(); p.hand.push(id); if (showHand(p)) airQ.push(id); } }
  // Stikkes bunken ut? Gir kortene som gjør det: en 10-er, eller fire like på rad. Fire like teller også når serien fortsetter over dem.
  function burnCheck(ids) {
    const ten = ids.filter(id => VAL(id) === 10); if (ten.length) return [ten[ten.length - 1]];
    const P = G.pile, first = P.length - ids.length;
    for (let a = 0, b; a < P.length; a = b) {
      b = a; while (b < P.length && VAL(P[b]) === VAL(P[a])) b++;
      if (b - a >= 4 && b > first) return P.slice(a, b);
    }
    return null;
  }
  function doPlay(pi, ids, how, src) {
    const p = G.players[pi];
    if (!src && !how && ids.some(id => p.hand.includes(id))) src = 'hand';
    // et kort som ble snudd forrige gang og ble liggende, regnes fortsatt som et av de skjulte kortene
    if (!src && !how && (p.shown || []).some(id => ids.includes(id) && p.up.includes(id))) src = 'blind';
    if (p.shown) p.shown = p.shown.filter(id => !ids.includes(id));
    for (const id of ids) for (const z of ['hand', 'up', 'down']) { const a = p[z], k = a.indexOf(id); if (k >= 0) a.splice(k, 1); }
    sel = [];
    ids = ids.slice().sort((a, b) => VAL(a) - VAL(b));
    G.pile.push(...ids); G.fresh = ids.slice();
    if (!p.human && K.anim()) ids.forEach(id => { const e = els[id]; e.classList.add('slow'); setTimeout(() => e.classList.remove('slow'), 1000); });
    const ser = !sameVal(ids), v = VAL(ids[ids.length - 1]);
    const what = ser ? 'en serie: ' + ids.map(id => NAMES[VAL(id)] ? NAMES[VAL(id)][0] : VAL(id)).join(', ') : words(v, ids.length);
    G.last = subj(p) + ' la ' + what + (how ? ' ' + how : '');
    p.act = 'La ' + what + (how ? ' ' + how : '');
    K.snd(v === 10 ? 'found' : 'place');
    const had = p.hand.slice();
    refill(p);
    const got = p.hand.filter(id => !had.includes(id));
    const burn = burnCheck(ids);
    // Kortet blir liggende synlig en stund før bunken stikkes ut, og før en spiller som la sitt siste kort, er ferdig.
    // Stillingen lagres mens det vises (G.venter), så de andre enhetene ser kortet, og så spillet kommer videre om appen lukkes akkurat da.
    if (burn) {
      busy = true; G.venter = { pi, hva: 'brenn' }; render(); save();
      const a = K.anim(), star = burn, g = G;
      setTimeout(() => { if (G !== g) return; if (a) { lifting = star; liftPile(star); } K.snd('pair'); }, a ? 1400 : 1200);
      setTimeout(() => { if (G !== g) return; if (a) throwQ = true; fullfor(); }, a ? 2700 : 1500);
      return;
    }
    if (isOut(p)) {
      busy = true; G.venter = { pi, hva: 'ut' }; G.cont = null; G.peek = null; render(); save();
      const g = G; setTimeout(() => { if (G === g) fullfor(); }, 1700);
      return;
    }
    const again2 = !!G.rules.twoAgain && v === 2 && !ser;
    const fromHand = src === 'hand' || G.cont === 'table';
    G.cont = null; G.peek = null;
    if (!again2 && fromHand && tableCards(p).length) { G.cont = 'table'; render(); save(); return; }
    if (G.rules.chain && !again2 && !isOut(p)) {
      if (src === 'blind') { if (zoneOf(p) === 'down') G.cont = 'flip'; }
      else { G.drawn = (G.drawn || []).concat(got); if (chainCards(p).length) G.cont = 'draw'; }
      if (G.cont) { render(); save(); return; }
    }
    endTurn(pi, again2);
  }
  // Gjør ferdig det som ventet på at kortet skulle vises
  function fullfor() {
    const v = G.venter; if (!v) return; const p = G.players[v.pi]; delete G.venter; lifting = null; busy = false;
    if (v.hva === 'brenn') { G.burned.push(...G.pile); G.pile = []; G.fresh = null; G.last += ' og stakk ut bunken'; p.act += ' og stakk ut bunken'; }
    endTurn(v.pi, v.hva === 'brenn');
  }
  // Snu og velg: legg det snudde kortet, eller ta det inn på hånden.
  function peekPlay(pi) {
    const p = G.players[pi], id = G.peek; G.peek = null;
    p.down.splice(p.down.indexOf(id), 1);
    doPlay(pi, [id], 'fra bordet', 'blind');
  }
  function peekTake(pi) {
    const p = G.players[pi], id = G.peek; G.peek = null;
    p.down.splice(p.down.indexOf(id), 1); p.hand.push(id);
    p.act = 'Tok inn ' + words(VAL(id), 1) + ' fra bordet';
    G.last = subj(p) + ' tok inn ' + words(VAL(id), 1) + ' fra bordet';
    K.snd('flip'); endTurn(pi, false);
  }
  // Snudde ett kort til i samme tur, og det kan ikke legges rett på det forrige: det blir liggende åpent på plassen sin.
  // Bunken blir liggende. Først neste tur må kortet spilles, eller bunken tas opp hvis det fortsatt ikke passer.
  function openCard(p, id) { p.down.splice(p.down.indexOf(id), 1); p.up.push(id); p.shown = (p.shown || []).concat(id); }
  function leaveOpen(pi, id) {
    const p = G.players[pi]; G.peek = null;
    if (p.down.includes(id)) openCard(p, id);
    p.act = 'Snudde ' + words(VAL(id), 1) + ', som blir liggende';
    G.last = subj(p) + ' snudde ' + words(VAL(id), 1) + ', som blir liggende på bordet';
    endTurn(pi, false);
  }
  function peekFail(pi) {
    const p = G.players[pi], id = G.peek; G.peek = null;
    p.down.splice(p.down.indexOf(id), 1); G.pile.push(id);
    pickUp(pi, (isYou(p) ? 'Du' : p.name) + ' snudde ' + words(VAL(id), 1), 'Snudde ' + words(VAL(id), 1));
  }
  function pickUp(pi, extra, actX) {
    const p = G.players[pi], n = G.pile.length;
    p.act = (actX ? actX + ', og tok' : 'Tok') + ' opp bunken (' + n + ' kort)';
    p.seen = (p.seen || []).filter(id => p.hand.includes(id)).concat(G.pile);   // alle har sett disse, så den vanskelige maskinen kan huske dem
    p.hand.push(...G.pile); G.pile = [];
    const who = isYou(p) ? 'du' : p.name;
    G.last = extra ? extra + ', så ' + who + ' tok opp bunken (' + n + ' kort)' : subj(p) + ' tok opp bunken (' + n + ' kort)';
    K.snd('flip');
    endTurn(pi, false);
  }
  // Sjansekort: fra kortstokken. Med innstillingen «chanceBurned» også fra den utstikkede bunken når stokken er tom.
  const canChance = () => G.rules.chance && (G.deck.length > 0 || (G.rules.chanceBurned && G.burned.length > 0));
  function chanceFix(pi) {
    let c;
    if (G.deck.length) c = G.deck.pop();
    else {
      const r = new Uint32Array(1); crypto.getRandomValues(r);
      c = G.burned.splice(r[0] % G.burned.length, 1)[0];
    }
    const ok = legal(VAL(c)), g = G;
    G.pile.push(c); busy = true; airQ.push(c); render();
    setTimeout(() => {
      if (G !== g) return;
      busy = false; G.pile.pop();
      if (ok) doPlay(pi, [c], 'fra sjansekortet');
      else { G.pile.push(c); pickUp(pi, 'Sjansekortet var ' + words(VAL(c), 1), 'Prøvde sjansekort (' + words(VAL(c), 1) + ')'); }
    }, 1000);
  }
  function blind(pi, id) {
    const p = G.players[pi], ok = blindOK(VAL(id)), g = G;
    if (!ok && G.cont === 'flip') {
      openCard(p, id); busy = true; airQ.push(id); render(); K.snd('flip');
      setTimeout(() => { if (G !== g) return; busy = false; leaveOpen(pi, id); }, 950); return;
    }
    p.down.splice(p.down.indexOf(id), 1);
    G.pile.push(id); busy = true; airQ.push(id); render(); K.snd('flip');
    setTimeout(() => {
      if (G !== g) return;
      busy = false; G.pile.pop();
      if (ok) doPlay(pi, [id], 'fra bordet', 'blind');
      else { G.pile.push(id); pickUp(pi, (isYou(p) ? 'Du' : p.name) + ' snudde ' + words(VAL(id), 1), 'Snudde ' + words(VAL(id), 1)); }
    }, 950);
  }
  function endTurn(pi, again) {
    sel = []; G.cont = null; G.peek = null; G.drawn = []; G.tn = (G.tn || 0) + 1;
    const p = G.players[pi];
    if (!p.place && isOut(p)) {
      G.places.push(pi); p.place = G.places.length;
      G.last += isYou(p) ? ' – du er ferdig!' : ' – ' + p.name + ' er ferdig!';
      p.act = (p.act || '') + ' – ferdig!';
      again = false;
    }
    const left = G.players.filter(q => !q.place);
    if (left.length <= 1) {
      if (left.length) { const i = G.players.indexOf(left[0]); left[0].place = G.players.length; G.places.push(i); }
      G.phase = 'over'; render(); save();
      setTimeout(showEnd, 900); return;
    }
    if (!again || p.place) {
      let i = pi;
      do { i = (i + 1) % G.players.length; } while (G.players[i].place);
      G.turn = i;
    }
    render(); save();
  }

  /* ---------- maskinspiller: p.lvl 1 lett, 2 vanlig, 3 vanskelig ---------- */
  // Lett: velger ofte på måfå, sparer ikke på 2 og 10, legger ofte bare ett av flere like og glemmer å fortsette.
  function aiEasy(pi, p) {
    if (G.cont === 'draw' || G.cont === 'table') {
      const c = G.cont === 'draw' ? chainCards(p) : tableCards(p);
      if (!c.length || Math.random() < .5) endTurn(pi, false); else doPlay(pi, [c[0]]);
      return true;
    }
    const z = zoneOf(p); if (z === 'down' || G.cont) return false;
    const cards = zoneCards(p, z).filter(id => legal(VAL(id))); if (!cards.length) return false;
    const id = Math.random() < .5 ? cards[Math.floor(Math.random() * cards.length)] : cards.reduce((a, b) => VAL(b) < VAL(a) ? b : a);
    const g = cards.filter(x => VAL(x) === VAL(id));
    doPlay(pi, VAL(id) > 2 && VAL(id) !== 10 && Math.random() < .6 ? g : [id]); return true;
  }
  // Vanskelig: prøvespiller alle lovlige valg (ai.js) og tar det som oftest går best. Kjenner bare kort som alle har sett.
  function aiHard(pi, p) {
    if (!window.IdiotAI || G.cont === 'flip') return false;
    const go = (cands, from) => {
      const c = window.IdiotAI(G, pi, cands, VAL, Spill.MS);
      if (c.end) endTurn(pi, false); else if (c.chance) chanceFix(pi); else if (!c.vals) pickUp(pi);
      else { const left = from.slice(); doPlay(pi, c.vals.map(v => left.splice(left.findIndex(id => VAL(id) === v), 1)[0])); }
      return true;
    };
    if (G.cont) {
      const c = G.cont === 'draw' ? chainCards(p) : tableCards(p); if (!c.length) return false;
      const cs = [...new Set(c.map(VAL))].map(v => ({ cont: 1, vals: c.map(VAL).filter(x => x === v) }));
      return go(cs.concat({ end: 1 }), c);
    }
    const z = zoneOf(p); if (z === 'down') return false;
    const cards = zoneCards(p, z), cs = [], ch = canChance() && G.deck.length > 0;
    for (const v of new Set(cards.map(VAL))) {
      if (!legal(v)) continue; const n = cards.filter(id => VAL(id) === v).length;
      cs.push({ vals: [v] }); if (n > 1) cs.push({ vals: Array(n).fill(v) });
      if (G.rules.series) { const s = seriesFrom(cards, v).map(VAL); if (new Set(s).size > 1) cs.push({ vals: s }); }
    }
    if (!cs.length && !ch) return false;
    if (!cs.length) cs.push({}); if (ch) cs.push({ chance: 1 });
    return go(cs, cards);
  }
  function aiMove() {
    if (!G || G.phase !== 'play' || busy || K.aktiv !== 'idiot') return;
    const pi = G.turn, p = G.players[pi];
    if (p.human) return;
    // Drar runden svært lenge ut, kan maskinene gå i ring. Da gjør de noe uventet av og til, så runden blir ferdig.
    if ((p.lvl === 1 || (G.tn > 250 && Math.random() < .3)) ? aiEasy(pi, p) : p.lvl === 3 && aiHard(pi, p)) return;
    if (G.cont === 'draw' || G.cont === 'table') {
      const c = G.cont === 'draw' ? chainCards(p) : tableCards(p);
      if (!c.length) { endTurn(pi, false); return; }
      const v0 = Math.min(...c.map(VAL)); doPlay(pi, c.filter(id => VAL(id) === v0)); return;
    }
    if (G.cont === 'flip') {
      if (p.down.length) blind(pi, p.down[Math.floor(Math.random() * p.down.length)]); else endTurn(pi, false);
      return;
    }
    const z = zoneOf(p);
    if (z === 'down') { blind(pi, p.down[Math.floor(Math.random() * p.down.length)]); return; }
    const cards = zoneCards(p, z), groups = {};
    for (const id of cards) (groups[VAL(id)] = groups[VAL(id)] || []).push(id);
    const vals = Object.keys(groups).map(Number).filter(v => legal(v));
    const normal = vals.filter(v => v !== 2 && v !== 10).sort((a, b) => a - b);
    if (normal.length) {
      const v0 = normal[0], run = G.rules.series ? seriesFrom(cards, v0) : [];
      doPlay(pi, nVals(run) > 1 ? run : groups[v0]); return;
    }
    if (vals.includes(10) && (G.pile.length >= 4 || !vals.includes(2))) { doPlay(pi, [groups[10][0]]); return; }
    if (vals.includes(2)) { doPlay(pi, [groups[2][0]]); return; }
    if (vals.includes(10)) { doPlay(pi, [groups[10][0]]); return; }
    if (canChance()) chanceFix(pi); else pickUp(pi);
  }
  function schedule() {
    clearTimeout(aiT);
    if (!G || G.phase !== 'play' || busy || K.aktiv !== 'idiot' || K.nett && K.nett.gjest) return;   // på nett er det verten som kjører maskinene
    if (!G.players[G.turn].human) aiT = setTimeout(aiMove, K.anim() ? 2000 : 900);
  }

  /* ---------- menneskelig spiller ---------- */
  function activeHuman() {
    if (!G) return -1;
    if (G.phase === 'play' && her(G.players[G.turn])) return G.turn;
    return -1;
  }
  function swapCards(p, a, b) {                 // bytt et håndkort med et åpent bordkort
    if (zoneOfId(p, a) === zoneOfId(p, b) || p.down.includes(a) || p.down.includes(b)) return false;
    const h = p.hand.includes(a) ? a : b, u = h === a ? b : a, k = slotOf(p, u, p.up.indexOf(u));
    p.hand[p.hand.indexOf(h)] = u; p.up[p.up.indexOf(u)] = h;
    if (p.slot) { delete p.slot[u]; p.slot[h] = k; }
    K.snd('flip'); return true;
  }
  const ownerOf = id => G.players.findIndex(p => p.hand.includes(id) || p.up.includes(id) || p.down.includes(id));
  function onCard(id) {
    if (busy || !G) return;
    const oi = ownerOf(id);
    if (G.phase === 'swap') {
      const p = G.players[oi]; if (!her(p) || p.ready || p.down.includes(id)) return;
      K.audio();
      const s = swapSel[oi];
      if (s != null && s !== id && swapCards(p, s, id)) delete swapSel[oi];
      else if (s === id) delete swapSel[oi]; else swapSel[oi] = id;
      render(); save(); return;
    }
    const hi = activeHuman(); if (hi < 0) return;
    const p = G.players[hi];
    if (oi < 0) { if (G.pile.includes(id) && sel.length) playSel(); return; }
    if (oi !== hi) return;
    K.audio();
    const z = zoneOfId(p, id), az = zoneOf(p);
    if (z !== az && !(z === 'up' && G.cont !== 'flip' && (sel.includes(id) || canPick(p, id)))) { K.toast(az === 'hand' ? 'Spill fra hånden først.' : 'Spill kortene med forsiden opp først.'); return; }
    if (z === 'down') { flipDown(hi, id); return; }
    // Trykk på et valgt kort: fjern valget. Trykk på et annet: legg til hvis de kan legges sammen, ellers bytt valg.
    if (sel.includes(id)) { sel = shrink(p, sel, id); render(); return; }
    const g = grow(p, sel, id);
    if (!g) { nope(id); K.toast(whyNot()); return; }
    sel = g; render();
  }
  const whyNot = () => G.cont ? 'Nå kan du bare legge kort med samme tall' + (G.rules.series ? ' eller neste i serien.' : '.') : 'Du må legge ' + need() + '.';
  // Det snudde kortet passer ikke: vis det litt, og gå videre av seg selv (også hvis appen ble lukket midt i).
  function peekWait() {
    if (!G || G.phase !== 'play' || G.peek == null || busy || blindOK(VAL(G.peek))) return;
    const g = G, pi = G.turn, id = G.peek; busy = true;
    setTimeout(() => { if (G !== g) return; busy = false; if (G.cont === 'flip') leaveOpen(pi, id); else peekFail(pi); }, 1400);
  }
  function flipDown(hi, id) {
    if (G.peek != null) { if (id !== G.peek) K.toast('Bruk knappene for kortet du har snudd først.'); return; }
    if (G.rules.peek) {
      G.peek = id; K.snd('flip'); render(); save();
      peekWait();
      return;
    }
    blind(hi, id);
  }
  const zoneOfId = (p, id) => p.hand.includes(id) ? 'hand' : p.up.includes(id) ? 'up' : 'down';
  function playSel() {
    const hi = activeHuman(); if (hi < 0 || !sel.length || G.phase !== 'play') return;
    if (!okSet(G.players[hi], sel)) { sel = []; render(); K.toast(whyNot()); return; }
    doPlay(hi, sel.slice());
  }
  function nope(id) { if (!K.anim()) return; const e = els[id]; e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); setTimeout(() => e.classList.remove('nope'), 400); K.snd('nope'); }
  /* ---------- dra og slipp: hver finger har sitt eget kort, så flere kan bytte samtidig ---------- */
  const drags = {};
  let eatClick = 0;
  const now = () => Date.now();
  function dragSet(oi, id) {                    // hvilke kort følger med når dette kortet dras?
    const p = G.players[oi], z = zoneOfId(p, id);
    if (G.phase === 'swap') return her(p) && !p.ready && z !== 'down' ? [id] : null;
    if (G.phase !== 'play' || oi !== activeHuman() || G.peek != null) return null;
    if (z === 'down') return zoneOf(p) === 'down' ? [id] : null;
    if (sel.includes(id)) return sel.slice();
    const g = grow(p, sel, id);
    if (z !== zoneOf(p) && !g) return null;
    return !g || okSet(p, [id]) ? [id] : g;
  }
  function dragStart(e) {
    if (busy || !G || (e.button != null && e.button > 0)) return;
    const c = e.target.closest && e.target.closest('.ic'); if (!c) return;
    const id = +c.dataset.id, oi = ownerOf(id); if (oi < 0) return;
    if (Object.keys(drags).some(k => drags[k].ids.includes(id))) return;
    const ids = dragSet(oi, id); if (!ids) return;
    drags[e.pointerId] = { id, oi, ids, x: e.clientX, y: e.clientY, on: false };
  }
  function dragMove(e) {
    const d = drags[e.pointerId]; if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) { if (dx * dx + dy * dy < 100) return; d.on = true; d.rot = els[d.id]._rot || 0; }
    d.ids.forEach((id, k) => {
      const el = els[id]; el.classList.add('held'); el.style.zIndex = 1500 + (id === d.id ? 50 : k);
      el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(' + (el._rot || 0) + 'deg) scale(1.06)';
    });
    if (G.phase === 'swap') markDrop(d, swapTarget(d, e));
    const st = stage.getBoundingClientRect();
    $('iPileHit').classList.toggle('over', G.phase === 'play' && inMiddle(e.clientX - st.left, e.clientY - st.top));
  }
  // Bytte: hvilket kort slippes det på? Kortet du drar teller, ikke hvor på kortet du holder. Er det nær nok, holder også fingeren.
  function swapTarget(d, e) {
    const p = G.players[d.oi], other = zoneOfId(p, d.id) === 'hand' ? p.up : p.hand, a = els[d.id].getBoundingClientRect();
    let best = null, bs = 0;
    for (const o of other) {
      const b = els[o].getBoundingClientRect(), w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      let s = w > 0 && h > 0 ? w * h / Math.min(a.width * a.height, b.width * b.height) : 0;
      if (e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom) s += .15;
      if (s > .12 && s > bs) { bs = s; best = o; }
    }
    return best;
  }
  function markDrop(d, id) {
    if (d.to === id) return;
    if (d.to != null) els[d.to].classList.remove('drop');
    d.to = id; if (id != null) els[id].classList.add('drop');
  }
  const inMiddle = (x, y) => {
    const R = L.reg, m = 14; if (x > R.l - m && x < R.r + m && y > R.t - m && y < R.b + m) return true;
    return Math.abs(x - L.px) < L.pw && Math.abs(y - L.cy) < L.pw * 1.2;
  };
  function dragEnd(e, cancel) {
    const d = drags[e.pointerId]; if (!d) return;
    delete drags[e.pointerId]; $('iPileHit').classList.remove('over');
    if (!d.on) return;
    eatClick = now();
    d.ids.forEach(id => els[id].classList.remove('held'));
    if (cancel || busy) { markDrop(d, null); render(); return; }
    const st = stage.getBoundingClientRect(), x = e.clientX - st.left, y = e.clientY - st.top, p = G.players[d.oi];
    if (!p || ownerOf(d.id) !== d.oi) { markDrop(d, null); render(); return; }          // ny runde eller nytt trekk mens kortet ble holdt
    if (G.phase === 'swap') {
      const best = swapTarget(d, e);
      markDrop(d, null);
      if (best != null) { swapCards(p, d.id, best); delete swapSel[d.oi]; }
      render(); save(); return;
    }
    if (d.oi !== activeHuman() || G.phase !== 'play' || !inMiddle(x, y)) { render(); return; }
    if (p.down.includes(d.id)) { render(); flipDown(d.oi, d.id); return; }
    if (!okSet(p, d.ids)) { render(); nope(d.id); K.toast(whyNot()); return; }
    doPlay(d.oi, d.ids);
  }
  if (window.PointerEvent) {
    stage.addEventListener('pointerdown', dragStart);
    window.addEventListener('pointermove', dragMove);
    window.addEventListener('pointerup', e => dragEnd(e, false));
    window.addEventListener('pointercancel', e => dragEnd(e, true));
  } else {
    const each = (e, f) => { for (const q of e.changedTouches) f({ target: q.target, pointerId: q.identifier, clientX: q.clientX, clientY: q.clientY }); };
    stage.addEventListener('touchstart', e => each(e, dragStart), { passive: true });
    stage.addEventListener('touchmove', e => { if (Object.keys(drags).length) e.preventDefault(); each(e, dragMove); }, { passive: false });
    stage.addEventListener('touchend', e => each(e, q => dragEnd(q, false)));
    stage.addEventListener('touchcancel', e => each(e, q => dragEnd(q, true)));
  }
  stage.addEventListener('dragstart', e => e.preventDefault());
  stage.addEventListener('click', e => { if (now() - eatClick < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  stage.addEventListener('click', e => {
    const c = e.target.closest('.ic'); if (c) { onCard(+c.dataset.id); return; }
    const b = e.target.closest('button[data-a]'); if (!b || busy) return;
    const hi = activeHuman(); const a = b.dataset.a;
    if (a === 'ready') { const k = +b.dataset.p, p = G.players[k]; p.ready = !p.ready; delete swapSel[k]; if (G.players.every(q => q.ready) && !(K.nett && K.nett.gjest)) startPlay(); render(); save(); }      // på nett er det verten som starter spillet
    else if (hi < 0) return;
    else if (a === 'play') playSel();
    else if (a === 'take') pickUp(hi);
    else if (a === 'chance') { sel = []; chanceFix(hi); }
    else if (a === 'series') { const r = bestSeries(G.players[hi]); if (r.length) doPlay(hi, r); }
    else if (a === 'done') endTurn(hi, false);
    else if (a === 'pplay' && G.peek != null) peekPlay(hi);
    else if (a === 'ptake' && G.peek != null) { if (G.cont === 'flip') leaveOpen(hi, G.peek); else peekTake(hi); }
    else if (a === 'all') { const v = VAL(sel[0]), p = G.players[hi]; sel = pool(p).filter(id => VAL(id) === v); render(); }
  });
  // Bunken: med valgte kort legges de ut, uten valgte kort tas bunken opp (bare når ingen kort passer).
  $('iPileHit').addEventListener('click', () => {
    if (busy || !G || G.phase !== 'play') return;
    if (sel.length) { playSel(); return; }
    if (G.cont || G.peek != null) { K.toast(G.peek != null ? 'Bruk knappene for kortet du har snudd.' : 'Trykk «Ferdig» for å avslutte turen.'); return; }
    const hi = activeHuman(); if (hi < 0 || !G.pile.length) return;
    const p = G.players[hi];
    if (zoneOf(p) === 'down') { K.toast('Snu et av kortene dine på bordet.'); return; }
    if (hasLegal(p) && now() - taLikevel > 5000) { taLikevel = now(); K.toast('Du har kort som passer. Trykk på bunken en gang til hvis du vil ta den opp likevel.'); return; }   // et uhell skal ikke koste en hel bunke
    taLikevel = 0; pickUp(hi);
  });
  // Kortstokken er sjansekortet.
  $('iDeckHit').addEventListener('click', () => {
    if (busy || !G || G.phase !== 'play') return;
    const hi = activeHuman(); if (hi < 0 || !canChance() || G.cont || G.peek != null) return;
    sel = []; chanceFix(hi);
  });

  /* ---------- oppsett av bordet ---------- */
  const SMALL = 0.62;                                 // bordkort i forhold til håndkort
  function geo() {
    const W = stage.clientWidth, H = stage.clientHeight, P = G.players;
    const has = s => P.some(p => p.seat === s), hum = s => P.some(p => p.seat === s && her(p));
    const side = s => s === 'left' || s === 'right';
    const swap = G.phase === 'swap';
    const cwOf = (s, sc) => hum(s) ? sc : Math.round(sc * .6);
    // tykkelse (fra kanten og inn) for hvert sete
    const Thum = cw => { const ch = cw * 1.4; return 8 + ch * 1.16 + 8 + (swap ? ch : ch * SMALL) * 1.12 + 30; };
    const Tcpu = (s, cw) => side(s) ? Math.max(cw * 1.5 + 14, 104) : 8 + cw * 1.4 * 1.14 + 38;
    const T = (s, sc) => !has(s) ? 0 : hum(s) ? Thum(cwOf(s, sc)) : Tcpu(s, cwOf(s, sc));
    // lengde langs kanten som setet trenger
    const need = (s, sc) => {
      const cw = cwOf(s, sc), ch = cw * 1.4;
      if (hum(s)) return cw * 3.45;
      return side(s) ? 76 + ch * 4.35 : cw * 5.3;
    };
    let sc = 26;
    for (let x = 190; x >= 26; x -= 2) {
      const cwP = x * .72, chP = cwP * 1.4;
      const tb = T('bottom', x), tt = T('top', x), tl = T('left', x), tr = T('right', x);
      if (tb + tt + chP * 1.7 > H) continue;
      if (tl + tr + cwP * 3.2 > W) continue;
      const spanTB = W - tl - tr - 16;
      if (has('top') && need('top', x) > spanTB) continue;
      if (has('bottom') && need('bottom', x) > spanTB) continue;
      if (has('left') && need('left', x) > H - 12) continue;
      if (has('right') && need('right', x) > H - 12) continue;
      sc = x; break;
    }
    const o = { W, H, sc, seats: {} };
    const tb = T('bottom', sc), tt = T('top', sc), tl = T('left', sc), tr = T('right', sc);
    for (const p of P) {
      const s = p.seat, cw = cwOf(s, sc), tcw = Math.round(cw * SMALL);
      o.seats[s] = { cw, ch: Math.round(cw * 1.4), tcw, tch: Math.round(tcw * 1.4), T: T(s, sc), side: side(s),
        span: side(s) ? H - 8 : W - tl - tr - 16, human: her(p) };
    }
    o.cx = tl + (W - tl - tr) / 2; o.cy = tt + (H - tt - tb) / 2; const pad = s => hum(s) ? 20 : 0;                      // knappene stikker litt ut over kantlinjen
    o.reg = { t: tt + pad('top'), b: H - tb - pad('bottom'), l: tl + pad('left'), r: W - tr - pad('right') };
    o.cwP = Math.round(sc * .72); o.chP = Math.round(o.cwP * 1.4);
    return o;
  }
  function toG(seat, lx, ly) {
    const W = L.W, H = L.H;
    if (seat === 'bottom') return [L.cx + lx, H - ly];
    if (seat === 'top') return [L.cx - lx, ly];
    if (seat === 'left') return [ly, H / 2 + lx];
    return [W - ly, H / 2 - lx];
  }
  function place(id, x, y, rot, cw, z, up, cls) {
    const e = els[id], ch = Math.round(cw * 1.4), fi = K.fiOf(cw);
    const band = Math.round(Math.max(ch * .3, (fi * 1.12 + cw * .07) * 1.2));
    if (e._cw !== cw || e._fi !== fi) {
      e._cw = cw; e._fi = fi;
      e.style.cssText += ';width:' + cw + 'px;height:' + ch + 'px;--cw:' + cw + 'px;--ch:' + ch + 'px;--fi:' + fi + 'px;--r:' + Math.round(cw * .09) + 'px;--band:' + band + 'px';
    }
    K.skyv(e, Math.round(x - cw / 2), Math.round(y - ch / 2));
    e._r0 = e._rot == null ? 0 : e._rot; e._rot = rot;
    e.style.transform = 'rotate(' + rot + 'deg)'; e.style.zIndex = z; e.style.opacity = '';
    if (airQ.includes(id)) { e._upT = up; e._zT = z; } else if (!e._fly) e.classList.toggle('down', !up);
    e.className = e.className.replace(/\b(can|dim|selc|gone)\b/g, '').replace(/\s+/g, ' ') + (cls ? ' ' + cls : '');
  }
  function seatRect(seat) { const s = L.seats[seat]; return s; }
  const showHand = p => her(p) && (!B.skjul || humans() === 1 || G.phase === 'over' || G.phase === 'swap' || G.phase === 'vote' || G.players.indexOf(p) === activeHuman());

  // Menneske: hånden midtstilt helt nederst (mot kanten), bordkortene i en mindre rad over.
  // I byttefasen er bordkortene like store som håndkortene. Når hånden er tom, flytter bordkortene ned og blir store.
  function layHuman(p, s, rot, bar, o) {
    const { z, myTurn, vis, hand, n, cw, ch } = o;
    const swap = G.phase === 'swap', tableBig = swap || !n;
    const tw = tableBig ? cw : s.tcw, th = Math.round(tw * 1.4);
    const handY = 8 + ch * .58;
    const tabY = n ? 8 + ch * 1.16 + 8 + th * .56 : handY;
    const step = tw * 1.1, tx = k => (k - 1) * step;
    const playT = G.phase === 'play' && myTurn;
    p.down.forEach((id, k) => {
      const pk = G.peek === id, [gx, gy] = toG(p.seat, tx(slotOf(p, id, k)), tabY - th * .07 + (pk ? th * .22 : 0));
      place(id, gx, gy, rot, tw, pk ? 30 : 10 + k, pk, pk ? 'selc' : B.hint && playT && z === 'down' && G.peek == null ? 'can' : '');
    });
    p.up.forEach((id, k) => {
      const on = sel.includes(id) || swapSel[o.pi] === id, lift = on ? th * .16 : 0;
      const [gx, gy] = toG(p.seat, tx(slotOf(p, id, k)), tabY + th * .04 + lift);
      let cls = on ? 'selc' : '';
      if (B.hint && playT && z === 'up') cls += canPick(p, id) ? ' can' : ' dim';
      else if (B.hint && playT && canPick(p, id)) cls += ' can';
      if (swap && !p.ready) cls += ' can';
      place(id, gx, gy, rot, tw, 20 + k, true, cls);
    });
    const room = s.span - 16;
    const hstep = n > 1 ? Math.min(cw * .9, (room - cw) / (n - 1)) : 0;
    const spread = n > 1 ? Math.min(26, 8 * (n - 1)) : 0;
    hand.forEach((id, k) => {
      const u = n > 1 ? k / (n - 1) * 2 - 1 : 0, ang = u * spread / 2;
      const on = sel.includes(id) || swapSel[o.pi] === id, lift = on ? ch * .2 : 0, drop = u * u * ch * .07;
      const [gx, gy] = toG(p.seat, (k - (n - 1) / 2) * hstep, handY + ch * .06 + lift - drop);
      let cls = on ? 'selc' : '';
      if (B.hint && myTurn && vis && G.phase === 'play' && z === 'hand') cls += canPick(p, id) ? ' can' : ' dim';
      if (swap && !p.ready) cls += ' can';
      place(id, gx, gy, rot + ang, cw, 40 + k, vis, cls);
    });
    // oppå øvre kantlinje, ca. 75 % mot høyre, men alltid innenfor området
    const bw = bar.offsetWidth, off = Math.max(0, Math.min(s.span * .25, s.span / 2 - bw / 2 - 10));
    const [x, y] = toG(p.seat, off, s.T - 4);
    bar.style.left = (x - bar.offsetWidth / 2) + 'px'; bar.style.top = (y - bar.offsetHeight / 2) + 'px';
    bar.style.transform = 'rotate(' + rot + 'deg)';
  }
  // Maskin: kortene vises rett vei for deg, uansett hvor maskinen sitter.
  function layCpu(p, s, bar, o) {
    const { hand, n, cw, ch } = o, seat = p.seat;
    const hn = Math.min(n, 8), fan = cw * .09;
    if (s.side) {
      // loddrett stripe: navn øverst, så hånden, så bordkortene nedover
      const x = seat === 'left' ? s.T / 2 : L.W - s.T / 2;
      const bh = bar.offsetHeight, total = bh + 10 + ch + 12 + ch * 3.25;
      let y = Math.max(6, L.H / 2 - total / 2);
      bar.style.left = (x - bar.offsetWidth / 2) + 'px'; bar.style.top = y + 'px'; bar.style.transform = 'none';
      y += bh + 10 + ch / 2;
      hand.forEach((id, k) => { const kk = Math.min(k, hn - 1); place(id, x + (kk - (hn - 1) / 2) * fan, y, 0, cw, 2 + k, false, ''); });
      y += ch / 2 + 12 + ch / 2;
      const yy = (id, i) => y + slotOf(p, id, i) * ch * 1.09;
      p.down.forEach((id, i) => place(id, x + cw * .08, yy(id, i) + ch * .05, 0, cw, 10 + i, false, ''));
      p.up.forEach((id, i) => place(id, x, yy(id, i), 0, cw, 20 + i, true, ''));
      return;
    }
    // vannrett: hånden til venstre, bordkortene ved siden av, navnet under (mot midten)
    const top = seat === 'top', rowY = top ? 8 + ch * .57 : L.H - (8 + ch * .57);
    const handW = cw + (hn - 1) * fan, gap = cw * .35, tabW = cw * 3.2;
    const x0 = L.cx - (handW + gap + tabW) / 2;
    hand.forEach((id, k) => { const kk = Math.min(k, hn - 1); place(id, x0 + cw / 2 + kk * fan, rowY, 0, cw, 2 + k, false, ''); });
    const tx0 = x0 + handW + gap + cw / 2;
    const xx = (id, i) => tx0 + slotOf(p, id, i) * cw * 1.1;
    p.down.forEach((id, i) => place(id, xx(id, i) + cw * .06, rowY + ch * .05 * (top ? 1 : -1), 0, cw, 10 + i, false, ''));
    p.up.forEach((id, i) => place(id, xx(id, i), rowY, 0, cw, 20 + i, true, ''));
    bar.style.maxWidth = (s.span - 12) + 'px';
    const by = top ? s.T - 19 : L.H - (s.T - 19);
    bar.style.left = (L.cx - bar.offsetWidth / 2) + 'px'; bar.style.top = (by - bar.offsetHeight / 2) + 'px'; bar.style.transform = 'none';
  }
  function render() {
    if (!G) return;
    L = geo();
    const hi = activeHuman();
    const P = G.players;
    // sete-bakgrunner og navnelister
    for (const el of stage.querySelectorAll('.seat,.seatbg')) el.remove();
    P.forEach((p, pi) => {
      const s = L.seats[p.seat], rot = ROT[p.seat], on = (G.phase === 'play' && G.turn === pi) || (G.phase === 'swap' && her(p) && !p.ready);
      // bakgrunn
      const bg = document.createElement('div'); bg.className = 'seatbg' + (on ? ' on' : '');
      const [bx, by] = toG(p.seat, 0, s.T / 2);
      bg.style.cssText = 'width:' + s.span + 'px;height:' + (s.T - 6) + 'px;left:' + (bx - s.span / 2) + 'px;top:' + (by - (s.T - 6) / 2) + 'px;transform:rotate(' + rot + 'deg)';
      stage.appendChild(bg);
      const bar = document.createElement('div'); bar.className = 'seat' + (on ? ' on' : '') + (her(p) ? ' hum' : ' cpu') + (!her(p) && s.side ? ' col' : '');
      bar.innerHTML = seatHTML(p, pi, on);
      if (!her(p) && s.side) bar.style.width = (s.T - 12) + 'px';
      stage.appendChild(bar);
      const z = zoneOf(p), myTurn = pi === hi, vis = showHand(p);
      const hand = p.hand.slice().sort((a, b) => VAL(a) - VAL(b) || a - b), n = hand.length;
      const cw = s.cw, ch = s.ch;
      if (her(p)) layHuman(p, s, rot, bar, { pi, z, myTurn, vis, hand, n, cw, ch });
      else layCpu(p, s, bar, { z, hand, n, cw, ch });
    });
    // midten: kortstokk, bunke, brente kort
    const cwP = L.cwP, chP = L.chP, RG = L.reg;
    let dx = L.cx - cwP * 1.45, px = L.cx, bxp = L.cx + cwP * 1.45, pw = cwP;
    if (B.hint && RG.r - (bxp + cwP * .7) < 170) { dx = RG.l + 8 + cwP / 2 + 16; px = dx + cwP * 1.4; bxp = px + cwP * 1.4; }  // lag plass til hint til høyre
    if (!B.hint) {
      const rh = RG.b - RG.t, half = Math.min(L.W / 2 - RG.l, RG.r - L.W / 2);
      px = L.W / 2;
      pw = Math.round(Math.max(cwP, Math.min((rh - 20) / 1.45, (half - cwP - 26) / .62, L.sc * 1.15)));
      L.cy = Math.max(RG.t + pw * .7 + 8, Math.min(RG.b - pw * .7 - 8, L.H / 2));
      const off = Math.min(pw * .62 + cwP * .5 + 18, half - cwP * .5 - 8);
      dx = px - off; bxp = px + off;
    }
    L.px = px; L.dx = dx; L.bx = bxp; L.pw = pw;
    G.deck.forEach((id, k) => place(id, dx - Math.min(k, 8) * .6, L.cy - Math.min(k, 8) * .6, 0, cwP, 100 + k, false, ''));
    const n = G.pile.length;
    if (lifting) liftPile(lifting); else G.pile.forEach((id, k) => {
      const back = n - 1 - k, show = back < 4, jit = (id * 37 % 11 - 5), st = B.hint ? .16 : .05;
      place(id, px - (show ? back : 3) * pw * st, L.cy, jit, pw, 200 + k, true, G.fresh && G.fresh.includes(id) && !her(G.players[G.turn]) ? 'fresh' : '');
    });
    // utstikket bunke til høyre: med baksiden opp og litt rotete
    const thrown = throwQ; throwQ = false;
    G.burned.forEach((id, k) => {
      const j = (id * 53 + k * 17) % 23 - 11, jy = (id * 29 + k * 7) % 13 - 6;
      const e = els[id];
      if (thrown && !e._thrown) { e.classList.add('throw'); e.style.transitionDelay = Math.min(k % 14, 13) * 45 + 'ms'; setTimeout(() => e.classList.remove('throw'), 1700); }
      place(id, bxp + j * cwP * .012, L.cy + jy * chP * .012, j * 2.2, cwP, 60 + k, false, '');
      if (thrown && !e._thrown) { e._thrown = 1; e.classList.remove('down'); setTimeout(() => { e.classList.add('down'); }, 420 + Math.min(k % 14, 13) * 45); }
      e.style.pointerEvents = 'none';
    });
    if (thrown) setTimeout(() => G && G.burned.forEach(id => els[id].style.transitionDelay = ''), 1700);
    els.forEach((e, id) => { if (!G.burned.includes(id)) { e.style.pointerEvents = ''; e._thrown = 0; } });
    // treffområde for bunken
    const hit = $('iPileHit');
    hit.style.cssText = 'left:' + (px - pw * .5 - 6) + 'px;top:' + (L.cy - pw * .7 - 6) + 'px;width:' + (pw + 12) + 'px;height:' + (pw * 1.4 + 12) + 'px';
    hit.classList.toggle('ready', sel.length > 0 && G.phase === 'play');
    hit.dataset.empty = n ? '' : '1';
    const hm = activeHuman(), dh = $('iDeckHit'), onDeck = G.deck.length > 0;
    const dxx = onDeck ? dx : L.bx;
    dh.style.cssText = 'left:' + (dxx - cwP * .5 - 6) + 'px;top:' + (L.cy - chP / 2 - 6) + 'px;width:' + (cwP + 12) + 'px;height:' + (chP + 12) + 'px';
    const canD = G.phase === 'play' && hm >= 0 && !busy && canChance() && !G.cont && G.peek == null;
    dh.hidden = !canD; dh.classList.toggle('ready', canD && B.hint);
    dh.classList.toggle('urge', canD && B.hint && zoneOf(G.players[hm]) !== 'down' && !hasLegal(G.players[hm]));
    hit.classList.toggle('take', G.phase === 'play' && hm >= 0 && !busy && !G.cont && G.peek == null && n > 0 && !sel.length && zoneOf(G.players[hm]) !== 'down' && !hasLegal(G.players[hm]) && B.hint);
    // beskjed i midten, vendt mot den som har tur
    const msg = $('iMsg');
    const ap = G.phase === 'swap' ? G.players.find(her) : G.phase === 'play' ? G.players[G.turn] : null;
    const reader = her(ap) ? ap : (G.players.find(her) || G.players[0]);
    const seat = reader.seat, rr = ROT[seat], vert = rr === 90 || rr === -90;
    msg.innerHTML = '<span class="l1"></span>';
    msg.querySelector('.l1').textContent = hintText(ap);
    const R = L.reg, pileR = L.bx + cwP * .75, deckL = dx - cwP * .62;
    const cands = [
      { x0: pileR, x1: R.r - 8, y0: R.t + 8, y1: R.b - 8 },
      { x0: R.l + 8, x1: deckL, y0: R.t + 8, y1: R.b - 8 },
      { x0: R.l + 8, x1: R.r - 8, y0: L.cy + chP / 2 + 10, y1: R.b - 8 },
      { x0: R.l + 8, x1: R.r - 8, y0: R.t + 8, y1: L.cy - chP / 2 - 10 }];
    let best = null, bestS = -1, bestMW = 0;
    msg.hidden = false; msg.style.transform = 'none';
    for (const c of cands) {
      const w = c.x1 - c.x0, h = c.y1 - c.y0, along = vert ? h : w, across = vert ? w : h;
      if (along < 110 || across < 34) continue;
      const mw = Math.min(380, along - 8);
      msg.style.maxWidth = mw + 'px';
      const mh = msg.offsetHeight, mwid = msg.offsetWidth;
      if (mh > across - 6 || mwid > along) continue;
      const sc = Math.min(along, 380) * Math.min(across, 110);
      if (sc > bestS) { bestS = sc; best = c; bestMW = mw; }
    }
    const b = best || cands[2];
    const fits = !!best;
    msg.style.maxWidth = (bestMW || 200) + 'px';
    msg.style.left = '0'; msg.style.top = '0';
    msg.style.transform = 'translate(-50%,-50%) translate(' + ((b.x0 + b.x1) / 2) + 'px,' + ((b.y0 + b.y1) / 2) + 'px) rotate(' + rr + 'deg)';
    msg.hidden = !msg.textContent || !fits;
    // tellere i topplinjen
    $('iTurn').hidden = !ap && G.phase !== 'over';
    stage.classList.toggle('many', humans() > 1);          // flere drar samtidig: to fingre på kort er da ikke knip
    $('iTurn').textContent = G.phase === 'over' ? 'Ferdig' : G.phase === 'swap' ? 'Bytt kort' : G.phase === 'vote' ? 'Hvem begynner?' : ap ? turnText(ap) : '';
    $('iDeckC').hidden = false;
    $('iDeckV').textContent = G.deck.length;
    $('iDeckC').setAttribute('aria-label', 'Kortstokk ' + G.deck.length + (G.burned.length ? ', brent ' + G.burned.length : ''));
    $('iDeckN').textContent = G.deck.length ? G.deck.length : '';
    $('iDeckN').style.cssText = 'left:' + (dx - cwP / 2 - 10) + 'px;top:' + (L.cy - chP / 2 - 10) + 'px';
    $('iDeckN').hidden = !G.deck.length;
    $('iBurnN').textContent = '';
    $('iBurnN').style.cssText = 'left:' + (px + cwP * .62) + 'px;top:' + (L.cy - chP / 2) + 'px';
    document.body.classList.toggle('noanim', !K.anim());
    const q = airQ; airQ = [];
    q.forEach((id, k) => fly(els[id], k * 110));
    schedule();
  }
  function hintText(ap) {
    if (!B.hint || !ap || busy) return ''; if (ap.fjern) return 'Venter på ' + ap.name + '.'; if (!ap.human) return '';
    if (G.phase === 'swap') return (humans() > 1 ? 'Alle bytter samtidig: dra' : 'Dra') + ' et kort fra hånden til et kort på bordet, eller trykk på begge. Trykk «Klar» når du er ferdig.';
    if (G.phase !== 'play') return '';
    if (G.peek != null) return blindOK(VAL(G.peek)) ? (G.cont === 'flip' ? 'Kortet passer. Legg det på bunken, eller la det ligge åpent til neste tur.' : 'Kortet passer. Legg det på bunken, eller ta det inn på hånden.') : G.cont === 'flip' ? 'Kortet passer ikke, så det blir liggende til neste tur.' : 'Kortet passer ikke, så du tar opp bunken.';
    if (G.cont === 'draw') return 'Du trakk kort som passer (samme tall' + (G.rules.series ? ' eller neste i serien' : '') + '). Legg dem på, eller trykk «Ferdig».';
    if (G.cont === 'table') return 'Du har kort på bordet som passer (samme tall' + (G.rules.series ? ' eller neste i serien' : '') + '). Legg dem på, eller trykk «Ferdig».';
    if (G.cont === 'flip') return 'Du kan snu ett kort til. Passer det (samme tall' + (G.rules.series ? ' eller neste i serien' : '') + '), legger du det. Ellers blir det liggende åpent til neste tur. Eller trykk «Ferdig».';
    const z = zoneOf(ap), ch = canChance();
    if (z === 'down') return 'Trykk et av kortene med baksiden opp' + (ch ? ', eller trykk på kortstokken for sjansekort' : '') + '. Passer det ikke, tar du opp bunken.';
    if (!hasLegal(ap)) return 'Ingen kort passer (du trenger ' + need() + '). Trykk på bunken for å ta den opp' + (ch ? ', eller på kortstokken for sjansekort.' : '.');
    const bs = bestSeries(ap), canSer = bs.length ? bs : null;
    return 'Legg ' + need() + '.' + (canSer ? ' Trykk «' + serName(canSer) + '» for å legge hele serien.' : '') + (ch ? ' Eller trykk på kortstokken for sjansekort.' : '');
  }
  function turnText(p) {
    if (!her(p)) return p.name + ' sin tur';
    const nm = isYou(p) ? '' : ', ' + p.name;
    return 'Din tur' + nm;
  }
  function seatHTML(p, pi, on) {
    const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const cnt = p.hand.length + ' på hånden';
    let h = '<span class="nm">' + esc(p.name) + (p.place ? ' · ' + (p.place === G.players.length ? 'Idiot' : p.place + '. plass') : '') + '</span>';
    const act = B.aktivitet && p.act ? '<span class="act">' + esc(p.act) + '</span>' : '';
    if (!her(p)) return h + '<span class="ct">' + (on && G.phase === 'play' ? (p.fjern ? 'har tur …' : 'tenker …') : p.fjern && G.phase === 'swap' ? (p.ready ? 'er klar' : 'bytter kort …') : cnt) + '</span>' + act;
    // Mennesker: én knapp på kantlinjen. Den viser turen, og blir til handlingen når du har valgt noe.
    const many = humans() > 1, btn = (a, txt, go, extra) => '<button type="button" data-a="' + a + '"' + (go ? ' class="go"' : '') + (extra || '') + '>' + txt + '</button>';
    const rd = ' data-p="' + pi + '"';
    if (G.phase === 'swap') return p.ready ? btn('ready', (many ? esc(p.name) + ': ' : '') + 'Bytt mer', false, rd) : btn('ready', 'Klar' + (many ? ', ' + esc(p.name) : ''), true, rd);
    if (G.phase !== 'play' || !on || busy) return act + h;
    const turn = '<span class="nm">Din tur' + (many && p.name !== 'Du' ? ', ' + esc(p.name) : '') + '</span>';
    if (G.peek != null) return blindOK(VAL(G.peek)) ? btn('ptake', G.cont === 'flip' ? 'La det ligge' : 'Ta det inn') + btn('pplay', 'Legg det', true) : '<span class="nm">Passer ikke</span>';
    const ser = bestSeries(p), sb = ser.length && ser.length > sel.length ? btn('series', serName(ser)) : '';
    if (G.cont && !sel.length) return sb + btn('done', 'Ferdig', true);
    if (sel.length) {
      const same = !sb && sameVal(sel) ? pool(p).filter(id => VAL(id) === VAL(sel[0])).length : 0;
      return sb + (same > sel.length ? btn('all', 'Velg alle ' + same) : '') + btn('play', 'Legg ut' + (sel.length > 1 ? ' ' + sel.length + ' kort' : ''), true);
    }
    return sb + turn;
  }
  // Kortet løftes ut av stokken, snus i luften og lander.
  function fly(e, delay) {
    if (!K.anim() || !e.animate) { e.classList.toggle('down', !e._upT); return; }
    e._fly = 1; e.classList.add('slow');
    const r0 = e._r0 || 0, r1 = e._rot || 0, mid = (r0 + r1) / 2;
    setTimeout(() => {
      e.style.zIndex = 900;
      const a = e.animate([
        { transform: 'perspective(700px) rotate(' + r0 + 'deg) translateY(0) scale(1) rotateY(0deg)', filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))' },
        { transform: 'perspective(700px) rotate(' + mid + 'deg) translateY(-38%) scale(1.24) rotateY(90deg)', filter: 'drop-shadow(0 16px 12px rgba(0,0,0,.35))', offset: .45 },
        { transform: 'perspective(700px) rotate(' + r1 + 'deg) translateY(-12%) scale(1.1) rotateY(0deg)', filter: 'drop-shadow(0 10px 8px rgba(0,0,0,.3))', offset: .75 },
        { transform: 'perspective(700px) rotate(' + r1 + 'deg) translateY(0) scale(1) rotateY(0deg)', filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))' }], { duration: 640, easing: 'ease-in-out' });
      setTimeout(() => e.classList.toggle('down', !e._upT), 290);
      const end = () => { e._fly = 0; e.classList.remove('slow'); e.style.zIndex = e._zT; e.classList.toggle('down', !e._upT); };
      a.onfinish = end; a.oncancel = end;
    }, delay);
  }
  // Stikk: løft bunken, med 10-eren (eller de fire like) øverst.
  function liftPile(star) {
    const cwP = L.pw, chP = cwP * 1.4, px = L.px, lift = chP * .3, rest = G.pile.filter(id => !star.includes(id));
    const room = Math.max(cwP * 2.6, Math.min(L.reg.r - L.reg.l - 16, cwP * 3.4));
    rest.forEach((id, k) => place(id, px + ((k % 5) - 2) * cwP * .05, L.cy - lift * .5, (id * 37 % 13) - 6, cwP, 200 + k, true, ''));
    if (star.length === 1) place(star[0], px, L.cy - lift, 0, Math.round(cwP * 1.3), 400, true, 'star');
    else star.forEach((id, k) => place(id, px + (k - 1.5) * room / 4, L.cy - lift, (k - 1.5) * 4, Math.round(cwP * 1.15), 400 + k, true, 'star'));
    if (!liftPile.fx) { liftPile.fx = 1; burnFx(); setTimeout(() => liftPile.fx = 0, 1500); }
  }
  let throwQ = false, lifting = null, taLikevel = 0;
  function burnFx() {
    if (!K.anim()) return;
    const f = $('iBurn'); f.style.left = (L.px || L.cx + L.cwP * .55) + 'px'; f.style.top = L.cy + 'px';
    f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  }
  function dealAnim() {
    if (!K.anim()) { render(); return; }
    const W = stage.clientWidth, H = stage.clientHeight;
    stage.classList.add('nt');
    els.forEach(e => { K.skyv(e, Math.round(W / 2 - 30), Math.round(H / 2 - 42)); e.style.transform = 'rotate(0deg)'; e.classList.add('down'); });
    void stage.offsetWidth; stage.classList.remove('nt');
    els.forEach((e, id) => e.style.transitionDelay = (id % 27) * 18 + 'ms');
    render();
    setTimeout(() => els.forEach(e => e.style.transitionDelay = ''), 1200);
  }
  function hideAll() { B.lukk(); $('iVote').hidden = true; }

  /* ---------- slutt ---------- */
  function showEnd() {
    if (!G || G.phase !== 'over' || K.aktiv !== 'idiot') return;
    const P = G.players, esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const idiot = P.find(p => p.place === P.length);
    B.resultat(idiot ? (isYou(idiot) ? 'Du ble Idiot!' : idiot.name + ' ble Idiot!') : 'Spillet er over',
      P.slice().sort((a, b) => a.place - b.place).map(p => [p.place === P.length ? 'Idiot' : p.place + '.', p.name]));
  }

  /* ---------- oppsettskjerm ---------- */
  const mine = () => !!G && (G.phase === 'play' || G.phase === 'swap');
  function renderRules() {
    document.querySelectorAll('#pg-rules input[data-r]').forEach(i => i.checked = !!setup.rules[i.dataset.r]);
    const cb = document.querySelector('#pg-rules input[data-r=chanceBurned]'); cb.disabled = !setup.rules.chance; cb.parentNode.style.opacity = cb.disabled ? .45 : '';
    $('iRuleNote').textContent = 'I den rekkefølgen de kommer inn i spillet.' + (mine() ? ' Endringer gjelder med en gang, bortsett fra «Bytt om kort», som gjelder fra neste runde.' : '');
  }
  const ruleText = () => ['swap', 'five', 'series', 'twoAgain', 'chain', 'chance', 'chanceBurned', 'peek'].filter(r => setup.rules[r]).length + ' av 8 valgfrie regler er på';
  $('pg-rules').addEventListener('change', e => {
    const i = e.target; if (!i.dataset.r) return;
    setup.rules[i.dataset.r] = i.checked;
    if (mine()) { G.rules[i.dataset.r] = i.checked; sel = []; if (!busy) render(); }
    renderRules(); save();
  });
  $('iNewB').onclick = () => { if (G && G.phase === 'play') B.spor(); else if (G) { hideAll(); newRound(); } else B.aapne(); };
  $('iPlB').onclick = () => B.aapne();
  $('iRuleB').onclick = () => B.hjelp();
  $('iOptB').onclick = () => Spill.meny();
  function save() { const v = { setup, G }; if (K.nett && K.nett.lagre(KEY, v)) return; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) { } }
  function saveSetup() { save(); }
  function load() {
    try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.setup) { for (const r in DEF_RULES) if (d.setup.rules && r in d.setup.rules) setup.rules[r] = d.setup.rules[r]; setup.lastStart = d.setup.lastStart; } if (d && d.G && d.G.players) G = d.G; } catch (_) { }
  }

  /* ---------- inn og ut ---------- */
  let ro = null;
  Spill.reg({
    id: 'idiot', navn: 'Idiot', om: '2–4 spillere, mennesker og maskiner', kort: '11-3', type: 'bord', rot: 'idiot', topp: 'iTop', spillere: [2, 4],
    hjelp: `    <h3>Slik spiller du Idiot</h3>
    <p>Målet er å bli kvitt alle kortene sine. Den som sitter igjen med kort til slutt, er Idiot.</p>
    <p>Alle får tre kort med baksiden opp og tre med forsiden opp på bordet, og tre kort på hånden. Før start kan du bytte kort mellom hånden og kortene med forsiden opp.</p>
    <p>Den med laveste kort begynner (2 og 10 teller ikke). Er det likt, må den som begynte forrige runde vente. Er det fortsatt likt, stemmer dere eller kaster mynt, og blir stemmene like, avgjør en tilfeldig trekning.</p>
    <p><b>Slik legger du kort:</b> dra kortet til bunken, eller trykk på det og så på bunken eller «Legg ut». Trykk på nytt på et valgt kort for å fjerne valget. Legger du de siste kortene på hånden og har samme tall (eller neste i serien) med forsiden opp på bordet, kan du legge dem på i samme tur.</p>
    <p>Legg ett kort, eller flere like, som er like høyt eller høyere enn det øverste i bunken. Ess er høyest. Så lenge kortstokken varer, trekker du opp til tre kort på hånden.</p>
    <p><b>2</b> kan alltid legges, og etter en 2-er kan neste legge hva som helst. <b>10</b> kan alltid legges og brenner bunken. <b>Fire like</b> på rad brenner også bunken, selv om de er en del av en serie. Når bunken brennes, legger samme spiller igjen.</p>
    <p><b>Fritt opp til 5</b> (hvis regelen er på): etter en 5-er må neste legge 5 eller lavere, eller en 2-er eller 10-er.</p>
    <p><b>Sjansekort</b> (hvis regelen er på): så lenge det er kort igjen i kortstokken, kan du på din tur trykke på kortstokken for å snu øverste kort i stedet for å legge selv, også når du har kort som passer. Kortet legges rett på bunken, og du beholder kortene på hånden. Passer det ikke, må du ta opp hele bunken. Med innstillingen «Sjansekort når kortstokken er tom» kan du fortsette å trekke fra den utstikkede bunken.</p>
    <p><b>Serie</b> (hvis regelen er på): har du kort i stigende rekkefølge, for eksempel 3, 4 og 5, kan du legge alle på én gang så lenge det første kortet passer. Trykk på kortene du vil legge, i hvilken som helst rekkefølge. Trykker du på 4 og 6 og har en 5-er, blir den med. Knappen «Serie» legger den lengste serien for deg. «Fritt opp til 5» gjelder bare neste spiller: Du kan gå forbi 5 i din egen serie, men slutter den på 5, må neste legge 5 eller lavere.</p>
    <p><b>Fortsett med trukne kort</b> (hvis regelen er på): trekker du kort med samme tall som du nettopp la, eller neste tall i serien, kan du legge dem på i samme tur, for eksempel 5, 6 og 7 eller knekt, knekt og dame. Trykk «Ferdig» når du vil stoppe. Til slutt, med kortene med baksiden opp, kan du snu ett til etter at du har lagt et. Du får bare legge det hvis det er samme tall eller neste i serien. Ellers blir det liggende åpent på bordet, og turen er over. Neste gang må du spille det kortet, og først da tar du opp bunken hvis det ikke passer. Den som tar opp bunken, legger ikke noe i samme tur.</p>
    <p><b>Snu og velg</b> (hvis regelen er på): når du bare har kort med baksiden opp, snur du ett og ser det. Passer det, velger du «Legg det» eller «Ta det inn». Passer det ikke, tar du opp bunken med kortet.</p>
    <p><b>2-er:</b> nullstiller bunken, så alle kort kan legges på den. Med innstillingen «Legg på nytt etter en 2-er» får du legge et nytt kort i samme tur.</p>
    <p><b>Ta opp bunken likevel:</b> du kan ta opp bunken selv om du har kort som passer. Trykk på bunken to ganger. Det første trykket spør om du er sikker.</p>
    <p>Når hånden og kortstokken er tom, spiller du kortene med forsiden opp, og til slutt de med baksiden opp, uten å se dem først. Passer et slikt kort ikke, tar du opp bunken.</p>
`,
    enter() {
      paintFaces();
      if (!ro && window.ResizeObserver) { ro = new ResizeObserver(() => { if (G && stage.clientWidth) { stage.classList.add('nt'); render(); requestAnimationFrame(() => stage.classList.remove('nt')); } }); ro.observe(stage); }
      if (G && G.phase !== 'over') { busy = false; if (G.venter) fullfor(); if (G.phase === 'swap') G.players.forEach(p => { if (p.ready == null) p.ready = !p.human; }); if (G.phase === 'vote') { votes = []; showVote(); } stage.classList.add('nt'); render(); peekWait(); requestAnimationFrame(() => stage.classList.remove('nt')); }
      else { G = null; $('iTurn').hidden = true; $('iDeckC').hidden = true; for (const el of stage.querySelectorAll('.seat,.seatbg')) el.remove(); els.forEach(e => e.style.opacity = '0'); B.aapne(); }
    },
    leave() { clearTimeout(aiT); hideAll(); },
    live: mine, has: () => !!G, newRound, render() { if (G) render(); }, regler: 'rules',
    /* Spill på nett. Byttingen før start gjør alle samtidig: da sender hver enhet bare sine egne kort (nettEgen), og verten setter dem inn (nettGjor).
       Under spillet er det den som har tur, som sender stillingen. */
    stilling: () => G, nettTur: () => G && G.phase === 'play' ? G.turn : -1,
    nettEgen() { if (!G || G.phase !== 'swap') return null; const p = G.players.find(her); return p ? { bytt: { hand: p.hand.slice(), up: p.up.slice(), slot: p.slot, ready: !!p.ready } } : null; },
    nettGjor(hvem, a) {
      const p = G && G.players[hvem], b = a && a.bytt; if (!p || !b || G.phase !== 'swap' || !Array.isArray(b.hand) || !Array.isArray(b.up) || b.up.length !== 3) return;
      const sort = l => l.slice().sort((x, y) => x - y).join(); if (sort(b.hand.concat(b.up)) !== sort(p.hand.concat(p.up))) return;       // bare spillerens egne kort, i ny rekkefølge
      p.hand = b.hand.slice(); p.up = b.up.slice(); if (b.slot && typeof b.slot === 'object') p.slot = b.slot; p.ready = !!b.ready;
      if (G.players.every(q => q.ready)) startPlay(); render(); save();
    },
    nettInn(d, nySlutt) {
      clearTimeout(aiT); busy = false; sel = []; lifting = null; throwQ = false; airQ = []; votes = []; $('iVote').hidden = true;
      const brent = !!G && G.pile.length > 0 && !d.G.pile.length && d.G.burned.length > G.burned.length;
      if (d.setup) setup.lastStart = d.setup.lastStart; G = d.G; if (brent && K.anim()) throwQ = true;
      // Et kort som vises før bunken stikkes ut, eller før noen er ferdig: den som la det, gjør det ferdig. Andre enheter bare viser det.
      if (G.venter) { const q = G.players[G.venter.pi]; if (her(q) || !q.human && !(K.nett && K.nett.gjest)) { fullfor(); return; } }
      if (G.phase === 'swap') G.players.forEach(p => { if (p.ready == null) p.ready = !p.human; });
      stage.classList.add('nt'); render(); requestAnimationFrame(() => stage.classList.remove('nt')); schedule(); if (nySlutt) showEnd();
    },
    rename(seat, name, human) { const q = mine() && G.players.find(p => p.seat === seat); if (q && q.human === human) { q.name = name; if (!busy) render(); save(); } },
    level(seat, v) { const q = mine() && G.players.find(p => p.seat === seat); if (q) { q.lvl = v; save(); } },
    repaint() { paintFaces(); els.forEach(e => e._cw = 0); if (G && Spill.aktiv === 'idiot') render(); }
  });
  load();
})();
