// Olsen (vri åtter) – kortspill for 2–4 spillere (mennesker og maskiner) på samme skjerm.
// Deler spillerliste, hint og «skjul hånden» med Idiot, og samme meny og kortutseende som resten av appen.
(function () {
  'use strict';
  const K = Spill, $ = K.$, B = Spill.bord;
  Spill.css(`.oWish{position:absolute;z-index:420;border-radius:50%;background:#fff;display:grid;place-items:center;pointer-events:none;box-shadow:0 0 0 4px var(--gold),0 6px 18px rgba(0,0,0,.5)}.oWish[hidden]{display:none}
.oWish .sv{width:64%;height:64%}.oWish.r,.oPick .r,.oS.r{color:var(--red)}.oWish.k,.oPick .k,.oS.k{color:var(--black)}
.oPick{position:absolute;z-index:900;background:var(--paper);color:var(--on-paper);border-radius:22px;padding:14px 16px 16px;text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.5);width:max-content}.oPick[hidden]{display:none}
.oPick b{display:block;font-size:20px;margin-bottom:8px}.oPick div{display:flex;gap:10px}.oPick button{width:var(--bs);height:var(--bs);min-height:0;padding:0;border-radius:16px;background:#fff;border:2px solid #ddd5c4;display:grid;place-items:center}
.oPick .sv{width:calc(var(--bs)*.64);height:calc(var(--bs)*.64)}
.oS{display:inline-grid;place-items:center;width:1.5em;height:1.5em;border-radius:50%;background:#fff}.oS .sv{width:1.05em;height:1.05em}
/* i Olsen må fargen synes på kort som ligger under andre: symbolet står under tallet */
#oStage .hd .f.num .cr{flex-direction:column;align-items:flex-start;justify-content:flex-start;font-size:calc(var(--cw)*.44)}#oStage .hd .f.num .cr .sv{width:calc(var(--cw)*.27);height:calc(var(--cw)*.27)}
#oStage .seat.hum .act{max-width:17em}`);
  Spill.html(`<div id="olsen" class="spill bordspill">
  <header class="tbar" id="oTop">
    <div class="ttl">
      <h1>Olsen</h1>
      <span class="chip gold fit" id="oTurn" hidden></span>
      <span class="chip" id="oSuitC" hidden></span>
    </div>
    <nav class="tnav" aria-label="Olsen">
      <button id="oNewB" type="button" aria-label="Ny runde" class="gold"><svg viewBox="0 0 24 24"><rect x="4" y="3" width="11" height="15" rx="2"/><path d="M9 21h9a2 2 0 0 0 2-2V8"/><path d="M9.5 8v5M7 10.5h5"/></svg><span class="lg">Ny runde</span><span class="sm">Ny</span></button>
      <button id="oPlB" type="button" aria-label="Spillere"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2c3 .2 5.5 2.6 5.5 5.8"/></svg><span class="lg">Spillere</span><span class="sm">Spillere</span></button>
      <button id="oRuleB" type="button" aria-label="Hjelp og hint"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 3.9"/><path d="M12 17.2v.3"/></svg><span class="lg">Hjelp og hint</span><span class="sm">Hjelp</span></button>
      <button id="oOptB" type="button" aria-label="Meny"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span class="lg">Meny</span><span class="sm">Meny</span></button>
    </nav>
  </header>
  <div id="oStage" class="gStage"><div id="oPileHit" class="gPile"></div><div id="oDeckHit" class="gDeck" hidden></div><div id="oMsg" class="gMsg" hidden></div><div id="oDeckN" class="gDeckN" hidden></div><div id="oWish" class="oWish" hidden></div><div id="oPick" class="oPick" role="dialog" aria-label="Velg farge" hidden></div></div>
</div>`);
  Spill.side('olsen', { id: 'orules', regler: true, t: 'Regler', ikon: `<path d="M6 3h9l4 4v14H6z"/><path d="M9.5 11h6M9.5 15h6"/>`, html: `    <p class="note" id="oRuleNote"></p>
    <h3>Kort hver ved start</h3>
    <div class="seg nw"><label><input type="radio" name="o-deal" data-o="deal" value="5"><span>5</span></label><label><input type="radio" name="o-deal" data-o="deal" value="6"><span>6</span></label><label><input type="radio" name="o-deal" data-o="deal" value="7"><span>7</span></label><label><input type="radio" name="o-deal" data-o="deal" value="8"><span>8</span></label></div>
    <h3>Når ingen kort passer</h3>
    <div class="seg nw"><label><input type="radio" name="o-draws" data-o="draws" value="1"><span>Trekk 1 kort</span></label><label><input type="radio" name="o-draws" data-o="draws" value="3"><span>Trekk opptil 3</span></label></div>
    <label class="sw"><span>Trekk selv om du kan legge<small>Av: du må legge hvis du har et kort som passer</small></span><input type="checkbox" data-o="free"></label>
    <h3>Slik legger du</h3>
    <label class="sw"><span>Flere like samtidig<small>Har du flere med samme tall, kan du legge dem på én gang hvis ett av dem passer. Det du velger sist, havner øverst.</small></span><input type="checkbox" data-o="multi"></label>
    <label class="sw"><span>Ingen 8-ere i første runde<small>8-ere kan først legges når alle har hatt én tur</small></span><input type="checkbox" data-o="first8"></label>
    <label class="sw"><span>2-er: neste trekker to<small>Neste må trekke to kort og stå over, eller legge en 2-er selv. Da må spilleren etter trekke fire.</small></span><input type="checkbox" data-o="two"></label>
    <h3>Mot slutten</h3>
    <label class="sw"><span>Si «Olsen!»<small>Med ett kort igjen må du trykke «Si Olsen!» før neste spiller gjør noe. Glemmer du det, trekker du tre kort.</small></span><input type="checkbox" data-o="say"></label>
    <label class="sw"><span>Stopp når første er ferdig<small>Av: de andre spiller videre til bare én har kort igjen</small></span><input type="checkbox" data-o="stop"></label>
    `, sub: () => rules.deal + ' kort hver, trekk opptil ' + rules.draws, aapne: () => renderRules() });
  const KEY = 'olsen-v1', stage = $('oStage');
  const ORDER = ['bottom', 'left', 'top', 'right'], SEATS = ['bottom', 'top', 'left', 'right'];
  const ROT = { bottom: 0, left: 90, top: 180, right: -90 };
  const suit = id => Math.floor(id / 13), rank = id => id % 13 + 1, top = a => a[a.length - 1];
  const SUITS = ['spar', 'hjerter', 'ruter', 'kløver'], SORT = [0, 1, 3, 2];
  const DEF = { deal: 7, draws: 3, multi: true, free: false, first8: false, say: true, two: false, stop: false };
  let rules = { ...DEF }, G = null, sel = [], busy = false, aiT = 0, L = null, airQ = [];
  const esc = K.esc;

  /* ---------- kort-elementer (lages først når spillet åpnes) ---------- */
  const els = [];
  function build() {
    if (els.length) return;
    for (let id = 0; id < 52; id++) { const d = document.createElement('div'); d.className = 'c ic down'; d.dataset.id = id; stage.appendChild(d); els.push(d); }
  }
  function paintFaces() { K.paint(els); }

  /* ---------- ord ---------- */
  const NAMES = { 1: ['et ess', 'ess'], 11: ['en knekt', 'knekter'], 12: ['en dame', 'damer'], 13: ['en konge', 'konger'] };
  const cardName = id => { const r = rank(id), n = { 1: 'ess', 11: 'knekt', 12: 'dame', 13: 'konge' }[r] || r; return SUITS[suit(id)] + ' ' + n; };
  const words = ids => ids.length === 1 ? cardName(ids[0]) : ['', '', 'to', 'tre', 'fire'][ids.length] + ' ' + (NAMES[rank(ids[0])] ? NAMES[rank(ids[0])][1] : rank(ids[0]) + '-ere');
  const plural = r => NAMES[r] ? NAMES[r][1] : r + '-ere';
  const nCards = n => n === 1 ? 'ett kort' : n + ' kort';
  // her: et menneske som sitter ved denne enheten. Ved spill på nett er de andre menneskene «fjern» og tegnes som motspillere.
  const her = p => !!p && p.human && !p.fjern;
  const humans = () => G.players.filter(her).length;
  const isYou = p => her(p) && humans() === 1;
  const subj = p => isYou(p) ? 'Du' : p.name;

  /* ---------- regler ---------- */
  const suitNow = () => G.wish != null ? G.wish : suit(top(G.pile));
  // Kan akkurat dette kortet legges på bunken?
  function matches(id) {
    if (G.more) return rank(id) === G.more.r;                              // har nettopp lagt, og kan legge flere av samme slag
    if (G.due) return rank(id) === 2;                                      // må svare med en 2-er, eller trekke
    if (rank(id) === 8) return !(rules.first8 && G.turns < G.players.length);
    return suit(id) === suitNow() || (G.wish == null && rank(id) === rank(top(G.pile)));
  }
  const same = ids => ids.every(id => rank(id) === rank(ids[0]));
  const okSet = ids => ids.length > 0 && same(ids) && (ids.length === 1 || rules.multi) && ids.some(matches);
  // Kortet som passer må ligge underst. Det du valgte sist, havner øverst og bestemmer fargen.
  const order = ids => ids.every(matches) ? ids.slice() : ids.filter(matches).concat(ids.filter(id => !matches(id)));
  function grow(p, ids, id) {
    const s = ids.includes(id) ? ids.slice() : ids.concat(id);
    if (okSet(s)) return s;
    if (rules.multi) { const m = p.hand.find(x => x !== id && rank(x) === rank(id) && matches(x)); if (m != null) return [m, id]; }
    return ids.length ? grow(p, [], id) : null;
  }
  const hasLegal = p => p.hand.some(matches);
  const stockLeft = () => G.deck.length > 0 || G.pile.length > 1;
  const canDraw = p => !G.more && !G.due && !G.pick && G.drawn < rules.draws && stockLeft() && (rules.free || !hasLegal(p));
  const canPass = p => !G.more && !G.due && !G.pick && (G.drawn > 0 || !hasLegal(p)) && !(canDraw(p) && !hasLegal(p));

  /* ---------- ny runde ---------- */
  const rnd = n => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % n; };
  function shuffled(a) { const d = a.slice(); for (let i = d.length - 1; i > 0; i--) { const j = rnd(i + 1); [d[i], d[j]] = [d[j], d[i]]; } return d; }
  function newRound() {
    if (K.nett && K.nett.gjest) { K.toast('Det er verten som starter en ny runde.', 1); return; }
    const ps = B.liste().map((p, k) => ({ ...p, seat: SEATS[k], hand: [], place: 0, act: '' }))
      .sort((a, b) => ORDER.indexOf(a.seat) - ORDER.indexOf(b.seat));
    const d = shuffled([...Array(52).keys()]);
    for (const p of ps) p.hand = d.splice(0, rules.deal);
    // Første kort i bunken skal ikke være en åtter.
    const k = d.findIndex(id => rank(id) !== 8), first = d.splice(k, 1)[0];
    // Den som begynner, går på rundgang fra runde til runde. Første gang trekkes det.
    const last = ps.findIndex(p => p.seat === lastStart), t = last < 0 ? rnd(ps.length) : (last + 1) % ps.length;
    lastStart = ps[t].seat; ps[t].act = 'Begynner';
    G = { players: ps, deck: d, pile: [first], turn: t, turns: 0, phase: 'play', wish: null, pick: false, drawn: 0, due: 0, call: null, idle: 0, fresh: null };
    sel = []; busy = false; hideAll(); dealAnim(); save();
  }
  let lastStart = '';

  /* ---------- handlinger ---------- */
  function drawTo(p, n) {
    let k = 0;
    for (; k < n; k++) {
      if (!G.deck.length) {                                                // tom kortstokk: bunken stokkes på nytt, øverste kort blir liggende
        if (G.pile.length < 2) break;
        const t = G.pile.pop(); G.deck = shuffled(G.pile); G.pile = [t]; K.toast('Bunken er stokket og ble ny kortstokk.');
      }
      const id = G.deck.pop(); p.hand.push(id); if (showHand(p)) airQ.push(id);
    }
    if (k) K.snd('flip');
    return k;
  }
  // Glemte spilleren å si «Olsen» før neste gjorde noe?
  function settleCall(pi) {
    const c = G.call; if (!c || c.pi === pi) return;
    G.call = null; const p = G.players[c.pi];
    if (p.place || p.hand.length !== 1) return;
    if (Date.now() - c.t < 3000) return;                                   // neste var så rask at det ikke var tid til å si det
    const n = drawTo(p, 3);
    p.act = 'Glemte å si «Olsen» og trakk ' + nCards(n);
    K.toast(subj(p) + ' glemte å si «Olsen» og trakk ' + nCards(n) + '.');
  }
  function sayOlsen() {
    const c = G.call; if (!c) return;
    const p = G.players[c.pi]; G.call = null; p.act = 'Sa «Olsen!»'; K.snd('pair'); render(); save();
  }
  function doPlay(pi, ids, to) {
    const p = G.players[pi], mer = G.more && G.more.pi === pi ? G.more : null; if (!mer) settleCall(pi);
    ids = order(ids); sel = [];
    p.hand = p.hand.filter(id => !ids.includes(id));
    G.pile.push(...ids); G.fresh = (mer ? mer.ids : []).concat(ids); G.wish = null; G.idle = 0;
    if (rules.two && rank(ids[0]) === 2) G.due += 2 * ids.length;
    if (!p.human && K.anim()) ids.forEach(id => { const e = els[id]; e.classList.add('slow'); setTimeout(() => e.classList.remove('slow'), 1000); });
    p.act = (G.drawn ? 'Trakk ' + nCards(G.drawn) + ' og la ' : 'La ') + words(G.fresh);
    K.snd('place'); if (mer && G.call && G.call.pi === pi) G.call = null;
    if (p.hand.length === 1 && rules.say) { if (p.human) G.call = { pi, t: Date.now() }; else if (p.lvl === 1 && Math.random() < .35) G.call = { pi, t: 0 }; else p.act += ' og sa «Olsen!»'; }
    if (rank(ids[0]) === 8) {
      if (p.human) { G.pick = true; render(); save(); return; }
      wish(pi, to != null ? to : p.lvl === 1 ? rnd(4) : bestSuit(p.hand)); return;
    }
    // Har spilleren flere kort av samme slag, går ikke turen videre med en gang: de kan legges på ett og ett.
    if (p.human && rules.multi && p.hand.some(x => rank(x) === rank(ids[0]))) { G.more = { pi, r: rank(ids[0]), ids: G.fresh.slice() }; moreWait(); render(); save(); return; }
    endTurn(pi);
  }
  const MORE_MS = 7000; let moreT = 0;
  function moreWait() { clearTimeout(moreT); const g = G, m = G.more; moreT = setTimeout(() => { if (G === g && G.more === m && K.aktiv === 'olsen') doneMore(m.pi); }, MORE_MS); }
  function doneMore(pi) { if (!G.more || G.more.pi !== pi) return; if (G.call && G.call.pi === pi) G.call.t = Date.now(); endTurn(pi); }
  function wish(pi, s) {
    const p = G.players[pi]; G.pick = false; G.wish = s; p.act += ' og vridde til ' + SUITS[s];
    if (G.call && p.human) G.call.t = Date.now();
    endTurn(pi);
  }
  function drawOne(pi) {
    const p = G.players[pi]; if (G.more) return; settleCall(pi); sel = [];
    if (G.due) { const n = drawTo(p, G.due); G.due = 0; G.idle = 0; p.act = 'Trakk ' + nCards(n) + ' og står over'; pause(() => endTurn(pi)); return; }
    if (!canDraw(p)) return;
    drawTo(p, 1); G.drawn++; G.idle = 0; p.act = 'Trakk ' + nCards(G.drawn);
    if (!hasLegal(p) && !canDraw(p)) { p.act += ' og står over'; pause(() => endTurn(pi)); return; }
    render(); save();
  }
  function pause(f) { const g = G; busy = true; render(); setTimeout(() => { if (G !== g) return; busy = false; f(); }, K.anim() ? 1200 : 500); }
  function pass(pi) {
    const p = G.players[pi]; settleCall(pi);
    if (!G.drawn) G.idle++;
    p.act = G.drawn ? 'Trakk ' + nCards(G.drawn) + ' og står over' : 'Står over';
    endTurn(pi);
  }
  function endTurn(pi) {
    sel = []; G.drawn = 0; G.turns++; G.more = null; clearTimeout(moreT);
    const p = G.players[pi];
    if (!p.hand.length && !p.place) { p.place = 1 + G.players.filter(q => q.place).length; p.act += ' – ferdig!'; }
    const left = G.players.filter(q => !q.place);
    // Runden er over når én sitter igjen (eller når første er ferdig), eller hvis alt har låst seg.
    if (left.length < 2 || (rules.stop && left.length < G.players.length) || G.idle >= left.length * 2) {
      const done = G.players.length - left.length;
      left.forEach(q => { q.place = done + 1 + left.filter(x => x.hand.length < q.hand.length).length; });
      G.phase = 'over'; G.call = null; render(); save(); setTimeout(showEnd, 900); return;
    }
    let i = pi; do { i = (i + 1) % G.players.length; } while (G.players[i].place);
    G.turn = i; render(); save();
  }

  /* ---------- maskinspiller ---------- */
  function bestSuit(hand) {
    const c = [0, 0, 0, 0]; hand.forEach(id => { if (rank(id) !== 8) c[suit(id)]++; });
    const m = Math.max(...c), w = [0, 1, 2, 3].filter(s => c[s] === m); return w[rnd(w.length)];
  }
  // Lett: legger et tilfeldig kort som passer, også 8-ere, og glemmer av og til å legge flere like eller å si «Olsen».
  function aiEasy(pi, p) {
    const c = p.hand.filter(matches); if (!c.length) return false;
    const id = c[rnd(c.length)], m = rules.multi && Math.random() < .35 ? p.hand.filter(x => x !== id && rank(x) === rank(id)) : [];
    doPlay(pi, rank(id) === 8 ? [id] : [id].concat(m)); return true;
  }
  // Vanskelig: prøvespiller alle lovlige valg (ai.js) og tar det som oftest går best.
  function aiHard(pi, p) {
    if (!window.OlsenAI) return false;
    const c = p.hand.filter(matches), cs = []; if (!c.length) return false;
    for (const r of new Set(c.map(rank))) {
      const ok = c.filter(id => rank(id) === r), g = rules.multi ? p.hand.filter(id => rank(id) === r) : [];
      if (r === 8) { const s = [...new Set(p.hand.filter(id => rank(id) !== 8).map(suit))]; for (const w of s.length ? s : [0]) { cs.push({ ids: [ok[0]], wish: w }); if (g.length > 1 && g.length === p.hand.length) cs.push({ ids: g, wish: w }); } continue; }
      ok.forEach(id => cs.push({ ids: [id] }));
      if (g.length > 1) for (const tp of g) { const ids = order(g.filter(x => x !== tp).concat(tp)); if (top(ids) === tp) cs.push({ ids }); }
    }
    if (G.drawn && !G.due) cs.push({ pass: 1 }); if (canDraw(p)) cs.push({ draw: 1 });
    const b = window.OlsenAI(G, pi, cs, rules, Spill.MS);
    if (b.pass) pass(pi); else if (b.draw) drawOne(pi); else doPlay(pi, b.ids, b.wish); return true;
  }
  function aiMove() {
    if (!G || G.phase !== 'play' || busy) return;
    const pi = G.turn, p = G.players[pi]; if (p.human) return;
    if (p.lvl === 1 ? aiEasy(pi, p) : p.lvl === 3 && aiHard(pi, p)) return;
    let best = null, bs = -1;
    for (const a of p.hand.filter(id => matches(id) && rank(id) !== 8)) {
      const mates = rules.multi ? p.hand.filter(x => x !== a && rank(x) === rank(a)) : [], rest = p.hand.filter(x => rank(x) !== rank(a) || !rules.multi && x !== a);
      const inSuit = id => rest.filter(x => suit(x) === suit(id) && rank(x) !== 8).length;
      const free = mates.slice().sort((x, y) => inSuit(x) - inSuit(y));       // flest av samme farge på hånden skal ligge øverst
      const ids = order([a].concat(free)), sc = ids.length * 3 + inSuit(top(ids)) + (rules.two && rank(a) === 2 ? 1 : 0);
      if (sc > bs) { bs = sc; best = ids; }
    }
    if (best) { doPlay(pi, best); return; }
    const e = p.hand.filter(id => rank(id) === 8 && matches(id));
    if (e.length) { doPlay(pi, rules.multi && e.length === p.hand.length ? e : [e[0]]); return; }
    if (G.due || canDraw(p)) drawOne(pi); else pass(pi);
  }
  function schedule() {
    clearTimeout(aiT);
    if (!G || G.phase !== 'play' || busy || Spill.aktiv !== 'olsen' || K.nett && K.nett.gjest) return;   // på nett er det verten som kjører maskinene
    // Venter litt ekstra når et menneske skal rekke å si «Olsen».
    if (!G.players[G.turn].human) aiT = setTimeout(aiMove, G.call && G.players[G.call.pi].human ? 5000 : K.anim() ? (G.drawn ? 1100 : 1900) : 800);
  }

  /* ---------- menneskelig spiller ---------- */
  const activeHuman = () => G && G.phase === 'play' && her(G.players[G.turn]) ? G.turn : -1;
  const showHand = p => her(p) && (!B.skjul || humans() === 1 || G.phase === 'over' || G.players.indexOf(p) === activeHuman());
  const ownerOf = id => G.players.findIndex(p => p.hand.includes(id));
  function need() {
    if (G.due) return 'en 2-er';
    const t = top(G.pile), r = rank(t), v = { 1: 'ess', 11: 'knekt', 12: 'dame', 13: 'konge' }[r] || (r + '-er');
    return SUITS[suitNow()] + (G.wish == null ? ', ' + v : '') + (rules.first8 && G.turns < G.players.length ? '' : ' eller en 8-er');
  }
  function onCard(id) {
    if (busy || !G || G.pick) return;
    const hi = activeHuman(), oi = ownerOf(id); if (hi < 0) return;
    if (oi < 0) { if (G.pile.includes(id)) onPile(); else if (G.deck.includes(id)) onDeck(); return; }
    if (oi !== hi) return;
    K.audio();
    if (G.more) { if (rank(id) === G.more.r) doPlay(hi, [id]); else { nope(id); K.toast('Nå kan du bare legge flere ' + plural(G.more.r) + '. Trykk «Ferdig» når du ikke vil legge flere.'); } return; }
    if (sel.includes(id)) { sel = sel.filter(x => x !== id); if (!okSet(sel)) sel = []; render(); return; }
    const g = grow(G.players[hi], sel, id);
    if (!g) { nope(id); K.toast('Du må legge ' + need() + '.'); return; }
    sel = g; render();
  }
  function playSel() { const hi = activeHuman(); if (hi >= 0 && okSet(sel)) doPlay(hi, sel.slice()); else { sel = []; render(); } }
  function onPile() { if (busy || !G || G.pick || activeHuman() < 0) return; if (sel.length) playSel(); }
  function onDeck() {
    const hi = activeHuman(); if (busy || !G || G.pick || hi < 0) return;
    const p = G.players[hi]; K.audio();
    if (G.due || canDraw(p)) { drawOne(hi); return; }
    K.toast(hasLegal(p) ? (G.drawn ? 'Kortet du trakk passer. Legg det, eller stå over.' : 'Du har kort som passer. Legg ' + need() + '.') : 'Du kan ikke trekke flere kort. Trykk «Stå over».');
  }
  function nope(id) { if (!K.anim()) return; const e = els[id]; e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); setTimeout(() => e.classList.remove('nope'), 400); K.snd('nope'); }

  /* ---------- dra og slipp ---------- */
  let drag = null, eatClick = 0;
  function dragStart(e) {
    if (busy || !G || drag || G.pick || (e.button != null && e.button > 0)) return;
    const c = e.target.closest && e.target.closest('.ic'); if (!c) return;
    const id = +c.dataset.id, hi = activeHuman(); if (hi < 0 || ownerOf(id) !== hi) return;
    const g = grow(G.players[hi], sel, id);
    drag = { pid: e.pointerId, id, ids: sel.includes(id) ? sel.slice() : g && !okSet([id]) ? g : [id], x: e.clientX, y: e.clientY, on: false };
  }
  function overPile(e) {
    const st = stage.getBoundingClientRect(), x = e.clientX - st.left, y = e.clientY - st.top, R = L.reg, m = 14;
    return x > R.l - m && x < R.r + m && y > R.t - m && y < R.b + m;
  }
  function dragMove(e) {
    const d = drag; if (!d || e.pointerId !== d.pid) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) { if (dx * dx + dy * dy < 100) return; d.on = true; }
    d.ids.forEach((id, k) => { const el = els[id]; el.classList.add('held'); el.style.zIndex = 1500 + k; el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(' + (el._rot || 0) + 'deg) scale(1.06)'; });
    $('oPileHit').classList.toggle('over', overPile(e));
  }
  function dragEnd(e, cancel) {
    const d = drag; if (!d || e.pointerId !== d.pid) return;
    drag = null; $('oPileHit').classList.remove('over'); if (!d.on) return;
    eatClick = Date.now(); d.ids.forEach(id => els[id].classList.remove('held'));
    const hi = activeHuman();
    if (cancel || busy || hi < 0 || !overPile(e) || !d.ids.every(id => G.players[hi].hand.includes(id))) { render(); return; }
    if (!okSet(d.ids)) { render(); nope(d.id); K.toast('Du må legge ' + need() + '.'); return; }
    doPlay(hi, d.ids);
  }
  if (window.PointerEvent) {
    stage.addEventListener('pointerdown', dragStart); window.addEventListener('pointermove', dragMove);
    window.addEventListener('pointerup', e => dragEnd(e, false)); window.addEventListener('pointercancel', e => dragEnd(e, true));
  } else {
    const each = (e, f) => { for (const q of e.changedTouches) f({ target: q.target, pointerId: q.identifier, clientX: q.clientX, clientY: q.clientY }); };
    stage.addEventListener('touchstart', e => each(e, dragStart), { passive: true });
    stage.addEventListener('touchmove', e => { if (drag) e.preventDefault(); each(e, dragMove); }, { passive: false });
    stage.addEventListener('touchend', e => each(e, q => dragEnd(q, false))); stage.addEventListener('touchcancel', e => each(e, q => dragEnd(q, true)));
  }
  stage.addEventListener('dragstart', e => e.preventDefault());
  stage.addEventListener('click', e => { if (Date.now() - eatClick < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  stage.addEventListener('click', e => {
    const c = e.target.closest('.ic'); if (c) { onCard(+c.dataset.id); return; }
    const b = e.target.closest('button[data-a]'); if (!b || !G) return;
    const a = b.dataset.a; if (a === 'say') { if (K.nett && K.nett.gjest) K.nett.gjor('say'); else sayOlsen(); return; }     // på nett sier verten fra til alle
    const hi = activeHuman(); if (busy || hi < 0) return;
    if (a === 'suit') { if (G.pick) wish(hi, +b.dataset.s); }
    else if (G.pick) return;
    else if (a === 'done') doneMore(hi);
    else if (a === 'play') playSel();
    else if (a === 'draw') drawOne(hi);
    else if (a === 'pass') { if (canPass(G.players[hi])) pass(hi); }
    else if (a === 'all') { const r = rank(sel[0]); sel = sel.concat(G.players[hi].hand.filter(id => rank(id) === r && !sel.includes(id))); render(); }
  });
  $('oPileHit').addEventListener('click', onPile);
  $('oDeckHit').addEventListener('click', onDeck);

  /* ---------- oppsett av bordet ---------- */
  const ROW = .52;                                                          // hvor mye av raden bak som synes
  function rowsFor(cw, n, span) {
    const step = K.bigNum() ? cw * .52 : K.fiOf(cw) * 1.1 + cw * .05, cap = Math.max(1, Math.floor((span - 16 - cw) / step) + 1);
    return Math.ceil(n / cap);
  }
  function geo() {
    const W = stage.clientWidth, H = stage.clientHeight, P = G.players, at = s => P.find(p => p.seat === s);
    const side = s => s === 'left' || s === 'right';
    const cpuW = sc => Math.round(Math.min(62, Math.max(30, sc * .5)));
    // Er sidene maskiner, får topp og bunn hele bredden, og sidene står mellom dem.
    const wide = !P.some(p => side(p.seat) && her(p)) && P.some(p => side(p.seat)), hints = B.hint;
    let o = null;
    for (let x = 180; x >= 24; x -= 2) {
      const cc = cpuW(x), cwP = Math.round(Math.max(Math.min(x * .8, 120), 44)), rows = {};
      const Tcpu = s => side(s) ? Math.max(cc * 1.9, 92) : 8 + cc * 1.4 + 40;
      const Th = r => 10 + x * 1.4 * (1.08 + (r - 1) * ROW) + 34;
      // sidene først (de tar hele høyden), så topp og bunn med det som er igjen av bredden
      const T = { left: 0, right: 0, top: 0, bottom: 0 }; let ok = true;
      for (const s of ['left', 'right', 'top', 'bottom']) {
        const p = at(s); if (!p) continue;
        if (!her(p)) { T[s] = Tcpu(s); continue; }
        const span = side(s) ? H - 8 : W - (wide ? 0 : T.left + T.right) - 16, r = rowsFor(x, Math.max(p.hand.length, 5), span);
        if (r > 3 && x > 24) { ok = false; break; }
        rows[s] = Math.min(r, 3); T[s] = Th(rows[s]);
      }
      const pads = (her(at('top')) ? 20 : 0) + (her(at('bottom')) ? 20 : 0);
      const midW = W - T.left - T.right, midH = H - T.top - T.bottom - pads, beside = midW > cwP * 2.8 + 200;   // plass til hint ved siden av bunken?
      if (x > 24 && (!ok || midH < cwP * 1.4 + (hints && !beside ? 92 : 28) || midW < cwP * 2.9 || (wide && midH < cc * 1.4 + 130))) continue;
      o = { W, H, sc: x, cwP, chP: Math.round(cwP * 1.4), seats: {} };
      for (const p of P) o.seats[p.seat] = { cw: her(p) ? x : cc, ch: Math.round((her(p) ? x : cc) * 1.4), T: T[p.seat], rows: rows[p.seat] || 1, side: side(p.seat), span: side(p.seat) ? (wide ? H - T.top - T.bottom - 6 : H - 8) : W - (wide ? 0 : T.left + T.right) - 16 };
      o.cx = T.left + midW / 2; o.cy = T.top + (H - T.top - T.bottom) / 2; o.sy = wide ? o.cy : H / 2; o.hx = wide ? W / 2 : o.cx;
      const pad = s => her(at(s)) ? 20 : 0;
      o.reg = { t: T.top + pad('top'), b: H - T.bottom - pad('bottom'), l: T.left + pad('left'), r: W - T.right - pad('right') };
      // hint under kortene på smale skjermer
      if (hints && !beside) { const f = o.reg.b - o.reg.t - o.chP, up = !(her(at('bottom'))); o.cy = up ? o.reg.b - 10 - o.chP / 2 : o.reg.t + Math.min(f / 2, Math.max(12, f - 84)) + o.chP / 2; }
      break;
    }
    return o;
  }
  function toG(seat, lx, ly) {
    const W = L.W, H = L.H;
    if (seat === 'bottom') return [L.hx + lx, H - ly];
    if (seat === 'top') return [L.hx - lx, ly];
    if (seat === 'left') return [ly, L.sy + lx];
    return [W - ly, L.sy - lx];
  }
  function place(id, x, y, rot, cw, z, up, cls) {
    const e = els[id], ch = Math.round(cw * 1.4), fi = K.fiOf(cw);
    if (e._cw !== cw || e._fi !== fi) {
      e._cw = cw; e._fi = fi;
      e.style.cssText += ';width:' + cw + 'px;height:' + ch + 'px;--cw:' + cw + 'px;--ch:' + ch + 'px;--fi:' + fi + 'px;--r:' + Math.round(cw * .09) + 'px;--band:' + Math.round(ch * .3) + 'px';
    }
    K.skyv(e, Math.round(x - cw / 2), Math.round(y - ch / 2));
    e._r0 = e._rot == null ? 0 : e._rot; e._rot = rot;
    e.style.transform = 'rotate(' + rot + 'deg)'; e.style.zIndex = z; e.style.opacity = '';
    if (airQ.includes(id)) { e._upT = up; e._zT = z; } else if (!e._fly) e.classList.toggle('down', !up);
    e.className = e.className.replace(/\b(can|dim|selc|fresh|hd)\b/g, '').replace(/\s+/g, ' ') + (cls ? ' ' + cls : '');
  }
  // Hånden sorteres etter farge (svart og rød annenhver), åtterne til slutt.
  const sorted = h => h.slice().sort((a, b) => (rank(a) === 8) - (rank(b) === 8) || SORT[suit(a)] - SORT[suit(b)] || rank(a) - rank(b));
  function layHuman(p, s, rot, bar, my, vis) {
    const h = sorted(p.hand), n = h.length, per = Math.ceil(n / s.rows), { cw, ch } = s, hints = B.hint;
    for (let r = 0; r < s.rows; r++) {
      const row = h.slice(r * per, (r + 1) * per), m = row.length;
      const fan = s.rows === 1 && m > 1 ? Math.min(20, 5 * (m - 1)) : 0, step = m > 1 ? Math.min(cw * .9, (s.span - 16 - cw - (fan ? ch * .2 : 0)) / (per - 1)) : 0;
      row.forEach((id, k) => {
        const u = m > 1 ? k / (m - 1) * 2 - 1 : 0, on = sel.includes(id);
        const y = 10 + ch * .55 + (s.rows - 1 - r) * ch * ROW + (on ? ch * .16 : 0) - (fan ? u * u * ch * .05 : 0);
        const [gx, gy] = toG(p.seat, (k - (m - 1) / 2) * step, y);
        place(id, gx, gy, rot + u * fan / 2, cw, 40 + r * 30 + k, vis, 'hd ' + (on ? 'selc' : hints && my && vis && !G.pick && !busy ? (grow(p, sel, id) ? 'can' : 'dim') : ''));
      });
    }
    const bw = bar.offsetWidth, off = Math.max(0, Math.min(s.span * .25, s.span / 2 - bw / 2 - 10)), [x, y] = toG(p.seat, off, s.T - 4);
    bar.style.left = (x - bw / 2) + 'px'; bar.style.top = (y - bar.offsetHeight / 2) + 'px'; bar.style.transform = 'rotate(' + rot + 'deg)';
  }
  function layCpu(p, s, bar) {
    const h = p.hand, n = h.length, hn = Math.min(n, 12), { cw, ch } = s, end = G.phase === 'over';
    if (s.side) {
      const x = p.seat === 'left' ? s.T / 2 : L.W - s.T / 2, bh = bar.offsetHeight, step = Math.min(ch * .3, (s.span - bh - ch - 26) / Math.max(1, hn - 1));
      const tot = bh + 10 + ch + (hn - 1) * step; let y = L.sy - tot / 2;
      bar.style.left = (x - bar.offsetWidth / 2) + 'px'; bar.style.top = y + 'px'; y += bh + 10 + ch / 2;
      h.forEach((id, k) => place(id, x, y + Math.min(k, hn - 1) * step, 0, cw, 2 + k, end, '')); return;
    }
    const step = Math.min(cw * .5, (s.span - 20 - cw) / Math.max(1, hn - 1)), rowY = 8 + ch * .5, tp = p.seat === 'top';
    h.forEach((id, k) => place(id, L.hx + (Math.min(k, hn - 1) - (hn - 1) / 2) * step, tp ? rowY : L.H - rowY, 0, cw, 2 + k, end, ''));
    bar.style.maxWidth = (s.span - 12) + 'px';
    const by = tp ? s.T - 20 : L.H - (s.T - 20);
    bar.style.left = (L.hx - bar.offsetWidth / 2) + 'px'; bar.style.top = (by - bar.offsetHeight / 2) + 'px';
  }
  function render() {
    if (!G || Spill.aktiv !== 'olsen' || !stage.clientWidth) return;
    L = geo();
    const hi = activeHuman(), hints = B.hint;
    for (const el of stage.querySelectorAll('.seat,.seatbg')) el.remove();
    G.players.forEach((p, pi) => {
      const s = L.seats[p.seat], rot = ROT[p.seat], on = G.phase === 'play' && G.turn === pi;
      const bg = document.createElement('div'); bg.className = 'seatbg' + (on ? ' on' : '');
      const [bx, by] = toG(p.seat, 0, s.T / 2);
      bg.style.cssText = 'width:' + s.span + 'px;height:' + (s.T - 6) + 'px;left:' + (bx - s.span / 2) + 'px;top:' + (by - (s.T - 6) / 2) + 'px;transform:rotate(' + rot + 'deg)';
      stage.appendChild(bg);
      const bar = document.createElement('div'); bar.className = 'seat' + (on ? ' on' : '') + (her(p) ? ' hum' : ' cpu') + (!her(p) && s.side ? ' col' : '');
      bar.innerHTML = seatHTML(p, pi, on); if (!her(p) && s.side) bar.style.width = (s.T - 12) + 'px';
      if (her(p)) bar.style.maxWidth = (s.span - 16) + 'px';
      stage.appendChild(bar);
      if (her(p)) layHuman(p, s, rot, bar, pi === hi, showHand(p)); else layCpu(p, s, bar);
    });
    // midten: kortstokk og bunke
    const { cwP, chP, reg: R } = L; let dx = L.cx - cwP * .68, px = L.cx + cwP * .68;
    if (hints && !G.pick && R.r - (px + cwP * .8) < 190 && R.r - R.l > cwP * 2.6 + 190) { dx = R.l + 14 + cwP / 2; px = dx + cwP * 1.36; }
    G.deck.forEach((id, k) => place(id, dx - Math.min(k, 8) * .6, L.cy - Math.min(k, 8) * .6, 0, cwP, 100 + k, false, ''));
    const n = G.pile.length;
    G.pile.forEach((id, k) => { const b = n - 1 - k; place(id, px - Math.min(b, 3) * cwP * .05, L.cy, b ? (id * 37 % 13 - 6) : 0, cwP, 200 + k, true, G.fresh && G.fresh.includes(id) && G.phase === 'play' && !b ? 'fresh' : ''); });
    const box = (e, x) => e.style.cssText = 'left:' + (x - cwP / 2 - 6) + 'px;top:' + (L.cy - chP / 2 - 6) + 'px;width:' + (cwP + 12) + 'px;height:' + (chP + 12) + 'px';
    const hit = $('oPileHit'), dh = $('oDeckHit'); box(hit, px); box(dh, dx);
    hit.classList.toggle('ready', sel.length > 0);
    const p = hi >= 0 ? G.players[hi] : null, dr = !!p && !busy && !G.pick && (G.due > 0 || canDraw(p));
    dh.hidden = !p; dh.classList.toggle('ready', dr && hints); dh.classList.toggle('urge', dr && hints && !hasLegal(p));
    $('oDeckN').textContent = G.deck.length; $('oDeckN').hidden = !G.deck.length;
    $('oDeckN').style.cssText = 'left:' + (dx - cwP / 2 - 10) + 'px;top:' + (L.cy - chP / 2 - 10) + 'px';
    // valgt farge etter en åtter: stort merke på bunken, vendt mot den som har tur
    const reader = G.phase === 'play' && her(G.players[G.turn]) ? G.players[G.turn] : G.players.find(her) || G.players[0], rr = ROT[reader.seat], vert = rr === 90 || rr === -90;
    const w = $('oWish'), ws = Math.max(52, Math.round(cwP * .62)); w.hidden = G.wish == null;
    if (G.wish != null) {
      w.className = 'oWish ' + (G.wish === 1 || G.wish === 2 ? 'r' : 'k'); w.innerHTML = K.svgS(G.wish); w.setAttribute('aria-label', 'Fargen er ' + SUITS[G.wish]);
      w.style.cssText = 'width:' + ws + 'px;height:' + ws + 'px;left:' + (px - ws / 2) + 'px;top:' + (L.cy - ws / 2) + 'px;transform:rotate(' + rr + 'deg)';
    }
    // velg farge
    const pk = $('oPick'); pk.hidden = !(G.pick && p);
    if (!pk.hidden) {
      pk.innerHTML = '<b>Velg farge</b><div>' + [0, 1, 3, 2].map(s => '<button type="button" data-a="suit" data-s="' + s + '" class="' + (s === 1 || s === 2 ? 'r' : 'k') + '" aria-label="' + SUITS[s] + '">' + K.svgS(s) + '</button>').join('') + '</div>';
      const room = (vert ? R.b - R.t : R.r - R.l) - 24, bs = Math.round(Math.max(48, Math.min(84, (room - 62) / 4)));
      pk.style.cssText = '--bs:' + bs + 'px;left:' + ((R.l + R.r) / 2) + 'px;top:' + L.cy + 'px;transform:translate(-50%,-50%) rotate(' + rr + 'deg)';
    }
    layMsg(dx, px, rr, vert, reader);
    // topplinjen
    $('oTurn').hidden = false; stage.classList.toggle('many', humans() > 1);
    const ap = G.players[G.turn];
    $('oTurn').textContent = G.phase === 'over' ? 'Ferdig' : her(ap) ? 'Din tur' + (isYou(ap) || ap.name === 'Du' ? '' : ', ' + ap.name) : ap.name + ' sin tur';
    const nowS = suitNow(), c = $('oSuitC'); c.hidden = false; c.innerHTML = '<span class="lb">Farge</span><span class="oS ' + (nowS === 1 || nowS === 2 ? 'r' : 'k') + '">' + K.svgS(nowS) + '</span>'; c.setAttribute('aria-label', 'Fargen er ' + SUITS[nowS]);
    document.body.classList.toggle('noanim', !K.anim());
    const q = airQ; airQ = []; q.forEach((id, k) => fly(els[id], k * 140));
    schedule();
  }
  function layMsg(dx, px, rr, vert, reader) {
    const msg = $('oMsg'), { cwP, chP, reg: R } = L, t = hintText(reader);
    msg.innerHTML = '<span class="l1"></span>'; msg.firstChild.textContent = t; msg.hidden = false; msg.style.transform = 'none'; msg.style.left = msg.style.top = '0';
    const c = [{ x0: px + cwP * .62, x1: R.r - 8, y0: R.t + 8, y1: R.b - 8 }, { x0: R.l + 8, x1: dx - cwP * .7, y0: R.t + 8, y1: R.b - 8 },
      { x0: R.l + 8, x1: R.r - 8, y0: L.cy + chP / 2 + 10, y1: R.b - 6 }, { x0: R.l + 8, x1: R.r - 8, y0: R.t + 6, y1: L.cy - chP / 2 - 10 }];
    let best = null, bs = -1, mw0 = 0;
    for (const a of c) {
      const w = a.x1 - a.x0, h = a.y1 - a.y0, along = vert ? h : w, across = vert ? w : h; if (along < 110 || across < 34) continue;
      const mw = Math.min(380, along - 8); msg.style.maxWidth = mw + 'px';
      if (msg.offsetHeight > across - 4 || msg.offsetWidth > along) continue;
      const sc = Math.min(along, 380) * Math.min(across, 110); if (sc > bs) { bs = sc; best = a; mw0 = mw; }
    }
    msg.hidden = !t || !best; if (msg.hidden) return;
    msg.style.maxWidth = mw0 + 'px';
    msg.style.transform = 'translate(-50%,-50%) translate(' + ((best.x0 + best.x1) / 2) + 'px,' + ((best.y0 + best.y1) / 2) + 'px) rotate(' + rr + 'deg)';
  }
  function hintText(p) {
    if (!B.hint || G.phase !== 'play' || busy || G.pick) return '';
    if (G.call && her(G.players[G.call.pi])) return (isYou(G.players[G.call.pi]) ? 'Du' : G.players[G.call.pi].name) + ' har ett kort igjen. Trykk «Si Olsen!»' + (G.players[G.turn].human ? ' før neste legger.' : ' før maskinen legger.');
    if (G.players[G.turn].fjern) return 'Venter på ' + G.players[G.turn].name + '.';
    if (!G.players[G.turn].human) return '';
    if (G.more) return 'Du har flere ' + plural(G.more.r) + '. Legg dem på bunken nå, eller trykk «Ferdig». Ellers går turen videre om litt.';
    if (sel.length > 1) return cardName(top(order(sel))).replace(/^./, c => c.toUpperCase()) + ' havner øverst. Kortet du velger sist, bestemmer fargen.';
    if (G.due) return 'Legg en 2-er, eller trekk ' + G.due + ' kort og stå over.';
    if (hasLegal(p)) return G.drawn ? 'Du kan legge ' + need() + ', eller stå over.' : 'Legg ' + need() + '.' + (canDraw(p) ? ' Eller trekk fra kortstokken.' : '');
    return canDraw(p) ? 'Ingen kort passer. Trekk et kort fra kortstokken (' + (G.drawn + 1) + ' av ' + rules.draws + ').' : 'Ingen kort passer, og det er ingen kort å trekke. Stå over.';
  }
  function seatHTML(p, pi, on) {
    const pl = p.place && G.phase === 'over' ? ' · ' + p.place + '. plass' : p.place ? ' · ferdig' : '', nm = '<span class="nm">' + esc(p.name) + pl + '</span>';
    const act = B.aktivitet && p.act ? '<span class="act">' + esc(p.act) + '</span>' : '';
    if (!her(p)) return nm + (p.place ? '' : '<span class="ct">' + (on ? (p.fjern ? 'har tur …' : 'tenker …') : p.hand.length === 1 ? '1 kort igjen' : p.hand.length + ' kort') + '</span>') + act;
    const btn = (a, t, go) => '<button type="button" data-a="' + a + '"' + (go ? ' class="go"' : '') + '>' + t + '</button>';
    const say = G.call && G.call.pi === pi && G.phase === 'play' ? btn('say', 'Si «Olsen!»', true) : '';
    if (!on || busy) return say || act + nm;
    if (G.pick) return say || '<span class="nm">Velg farge</span>';
    const turn = '<span class="nm">Din tur' + (humans() > 1 && p.name !== 'Du' ? ', ' + esc(p.name) : '') + '</span>';
    if (G.more && G.more.pi === pi) return say + '<span class="nm">Flere ' + plural(G.more.r) + '?</span>' + btn('done', 'Ferdig', true);
    if (sel.length) {
      const all = rules.multi ? p.hand.filter(id => rank(id) === rank(sel[0])).length : 1;
      return (all > sel.length ? btn('all', 'Velg alle ' + all) : '') + btn('play', 'Legg ut' + (sel.length > 1 ? ' ' + sel.length + ' kort' : ''), true);
    }
    if (G.due) return turn + btn('draw', 'Trekk ' + G.due + ' kort', !hasLegal(p));
    if (canPass(p)) return turn + btn('pass', 'Stå over', !hasLegal(p));
    if (!hasLegal(p)) return btn('draw', 'Trekk kort (' + (G.drawn + 1) + ' av ' + rules.draws + ')', true);
    return turn;
  }
  function fly(e, delay) {
    if (!K.anim() || !e.animate) { e.classList.toggle('down', !e._upT); return; }
    e._fly = 1; e.classList.add('slow'); const r0 = e._r0 || 0, r1 = e._rot || 0, P = 'perspective(700px) rotate(';
    setTimeout(() => {
      e.style.zIndex = 900;
      const a = e.animate([{ transform: P + r0 + 'deg) translateY(0) scale(1) rotateY(0deg)' }, { transform: P + (r0 + r1) / 2 + 'deg) translateY(-30%) scale(1.2) rotateY(90deg)', offset: .45 }, { transform: P + r1 + 'deg) translateY(0) scale(1) rotateY(0deg)' }], { duration: 600, easing: 'ease-in-out' });
      setTimeout(() => e.classList.toggle('down', !e._upT), 270);
      const end = () => { e._fly = 0; e.classList.remove('slow'); e.style.zIndex = e._zT; e.classList.toggle('down', !e._upT); };
      a.onfinish = end; a.oncancel = end;
    }, delay);
  }
  function dealAnim() {
    if (!K.anim()) { render(); return; }
    const W = stage.clientWidth, H = stage.clientHeight; stage.classList.add('nt');
    els.forEach(e => { K.skyv(e, Math.round(W / 2 - 30), Math.round(H / 2 - 42)); e.style.transform = 'rotate(0deg)'; e.classList.add('down'); });
    void stage.offsetWidth; stage.classList.remove('nt');
    els.forEach((e, id) => e.style.transitionDelay = (id % 27) * 18 + 'ms'); render();
    setTimeout(() => els.forEach(e => e.style.transitionDelay = ''), 1200);
  }
  function hideAll() { B.lukk(); }
  function showEnd() {
    if (!G || G.phase !== 'over' || Spill.aktiv !== 'olsen') return;
    const P = G.players.slice().sort((a, b) => a.place - b.place), w = P[0], out = w.hand.length === 0;
    B.resultat(out ? (isYou(w) ? 'Du vant!' : w.name + ' vant!') : 'Runden låste seg', P.map(p => [p.place + '.', p.name, p.hand.length ? nCards(p.hand.length) + ' igjen' : '']));
  }

  /* ---------- regelside i menyen ---------- */
  const page = $('pg-orules');
  function renderRules() {
    page.querySelectorAll('input[data-o]').forEach(i => { const v = rules[i.dataset.o]; i.checked = i.type === 'radio' ? +i.value === v : !!v; });
    $('oRuleNote').textContent = live() ? 'Endringer gjelder med en gang, bortsett fra antall kort ved utdeling, som gjelder fra neste runde.' : 'Reglene varierer fra bord til bord. Velg slik dere pleier å spille.';
  }
  page.addEventListener('change', e => {
    const i = e.target; if (!i.dataset.o) return;
    rules[i.dataset.o] = i.type === 'radio' ? +i.value : i.checked;
    if (G) { sel = []; if (!rules.two) G.due = 0; if (!rules.say) G.call = null; if (!busy) render(); }
    save();
  });
  const live = () => !!G && G.phase === 'play';

  /* ---------- knapper, lagring, inn og ut ---------- */
  $('oNewB').onclick = () => { if (live()) B.spor(); else if (G) newRound(); else B.aapne(); };
  $('oPlB').onclick = () => B.aapne();
  $('oRuleB').onclick = () => B.hjelp();
  $('oOptB').onclick = () => Spill.meny();
  function save() { const v = { rules, lastStart, G }; if (K.nett && K.nett.lagre(KEY, v)) return; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) { } }
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) { rules = { ...DEF, ...d.rules }; lastStart = d.lastStart || ''; if (d.G && d.G.players && d.G.pile.length) G = d.G; } } catch (_) { }
  const still = f => { stage.classList.add('nt'); f(); requestAnimationFrame(() => stage.classList.remove('nt')); };
  let ro = null;
  Spill.reg({
    id: 'olsen', navn: 'Olsen', om: 'Vri åtter for 2–4 spillere', kort: '8-1', type: 'bord', rot: 'olsen', topp: 'oTop', spillere: [2, 4], regler: 'orules',
    hjelp: `    <h3>Slik spiller du Olsen</h3>
    <p>Olsen kalles også vri åtter. Målet er å bli kvitt alle kortene på hånden først.</p>
    <p>Alle får like mange kort (vanligvis 7). Ett kort snus og blir starten på bunken. Resten er kortstokken. Den som begynner, går på rundgang.</p>
    <p><b>Slik legger du kort:</b> legg et kort med samme farge (spar, hjerter, ruter eller kløver) eller samme tall som det øverste i bunken. Trykk på kortet og så på bunken eller «Legg ut», eller dra det dit.</p>
    <p><b>8-er:</b> kan legges på alt. Den som legger den, velger hvilken farge neste må legge. Fargen vises stort på bunken.</p>
    <p><b>Flere like</b> (hvis regelen er på): har du flere kort med samme tall, kan du legge dem samtidig så lenge ett av dem passer. Kortet du velger sist, havner øverst og bestemmer fargen. Du trenger ikke velge alle først: legg ett kort, så venter spillet noen sekunder mens du legger de andre oppå, ett og ett. Trykk «Ferdig» hvis du vil beholde resten.</p>
    <p><b>Ingen kort passer?</b> Trekk fra kortstokken, opptil tre kort. Får du et som passer, kan du legge det med en gang. Hvis ikke, står du over. Når kortstokken er tom, stokkes bunken på nytt, men det øverste kortet blir liggende.</p>
    <p><b>Si «Olsen!»</b> (hvis regelen er på): når du har ett kort igjen, må du trykke «Si Olsen!» før neste spiller gjør noe. Glemmer du det, trekker du tre kort.</p>
    <p><b>2-er</b> (hvis regelen er på): neste må trekke to kort og stå over, eller legge en 2-er selv. Da må spilleren etter trekke fire, og så videre.</p>
    <p>Runden varer til bare én sitter igjen med kort, eller til første er ferdig hvis dere velger det.</p>
`,
    enter() {
      build(); paintFaces(); els.forEach(e => e._cw = 0);
      if (!ro && window.ResizeObserver) { ro = new ResizeObserver(() => { if (G) still(render); }); ro.observe(stage); }
      if (live()) {
        busy = false; if (G.call) G.call.t = Date.now(); still(render);
        // appen ble lukket mens «står over» ble vist
        const p = G.players[G.turn]; if (her(p) && G.drawn >= rules.draws && !hasLegal(p) && !G.pick) pass(G.turn);
      } else {
        G = null; for (const el of stage.querySelectorAll('.seat,.seatbg')) el.remove(); els.forEach(e => e.style.opacity = '0');
        ['oTurn', 'oSuitC', 'oWish', 'oPick', 'oMsg', 'oDeckN', 'oDeckHit'].forEach(i => $(i).hidden = true); B.aapne();
      }
    },
    leave() { clearTimeout(aiT); hideAll(); },
    live, newRound, render() { if (G) render(); },
    // Spill på nett: stillingen kom fra en annen enhet
    stilling: () => G,
    nettInn(d, nySlutt) {
      clearTimeout(aiT); clearTimeout(moreT); busy = false; sel = []; rules = { ...DEF, ...d.rules }; lastStart = d.lastStart || ''; G = d.G;
      if (G.call && G.call.t) G.call.t = Date.now();                        // klokkene på enhetene går ikke likt
      if (G.more && her(G.players[G.more.pi])) moreWait();
      build(); render(); schedule(); if (nySlutt) showEnd();
    },
    nettGjor(hvem, a) { if (a === 'say' && G && G.call && G.call.pi === hvem) sayOlsen(); },
    has: () => !!G,
    level(seat, v) { const q = live() && G.players.find(p => p.seat === seat); if (q) { q.lvl = v; save(); } },
    rename(seat, name, human) { const q = live() && G.players.find(p => p.seat === seat); if (q && q.human === human) { q.name = name; if (!busy) render(); save(); } },
    repaint() { if (!els.length) return; paintFaces(); els.forEach(e => e._cw = 0); if (G) render(); }
  });
})();
