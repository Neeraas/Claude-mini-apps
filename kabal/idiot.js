// Idiot – kortspill for 2–4 spillere (mennesker og maskiner) på samme skjerm.
(function () {
  'use strict';
  const K = window.KabalCards;
  const $ = i => document.getElementById(i);
  const VAL = id => { const r = id % 13 + 1; return r === 1 ? 14 : r; };
  const top = a => a[a.length - 1];
  const KEY = 'idiot-v1';
  const stage = $('iStage');
  const ORDER = ['bottom', 'left', 'top', 'right'];          // med klokka rundt bordet
  const ROT = { bottom: 0, left: 90, top: 180, right: -90 };
  const DEF_RULES = { five: true, chance: true, swap: true, hide: true };

  let setup = { n: 2, players: [{ name: 'Du', human: true }, { name: 'Maskin 1', human: false }, { name: 'Maskin 2', human: false }, { name: 'Maskin 3', human: false }], rules: { ...DEF_RULES }, hints: true, act: true };
  let G = null, sel = [], busy = false, aiT = 0, L = null, airQ = [];

  /* ---------- kort-elementer ---------- */
  const els = [];
  for (let id = 0; id < 52; id++) {
    const d = document.createElement('div');
    d.className = 'c ic down'; d.dataset.id = id;
    stage.appendChild(d); els.push(d);
  }
  function paintFaces() { els.forEach((e, id) => e.innerHTML = K.faceHTML(id)); }

  /* ---------- ord ---------- */
  const NAMES = { 11: ['knekt', 'knekter'], 12: ['dame', 'damer'], 13: ['konge', 'konger'], 14: ['ess', 'ess'] };
  function words(v, n) {
    const tall = ['', 'en', 'to', 'tre', 'fire'][n] || n;
    if (NAMES[v]) return (n === 1 ? (v === 14 ? 'et ' : 'en ') : tall + ' ') + NAMES[v][n === 1 ? 0 : 1];
    return n === 1 ? 'en ' + v + '-er' : tall + ' ' + v + '-ere';
  }
  const isYou = p => p.human && humans() === 1;
  const humans = () => G.players.filter(p => p.human).length;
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
  const isOut = p => !p.hand.length && !p.up.length && !p.down.length;

  /* ---------- nytt spill ---------- */
  function seatsFor(list) {
    const n = list.length;
    const pos = n === 2 ? ['bottom', 'top'] : n === 3 ? ['bottom', 'left', 'top'] : ['bottom', 'left', 'top', 'right'];
    const pri = ['bottom', 'top', 'left', 'right'].filter(s => pos.includes(s));
    const hs = list.filter(p => p.human), cs = list.filter(p => !p.human);
    const out = [];
    for (const s of pri) { const p = hs.length ? hs.shift() : cs.shift(); out.push({ ...p, seat: s }); }
    return out.sort((a, b) => ORDER.indexOf(a.seat) - ORDER.indexOf(b.seat));
  }
  function shuffle() {
    const d = [...Array(52).keys()], r = new Uint32Array(52); crypto.getRandomValues(r);
    for (let i = 51; i > 0; i--) { const j = r[i] % (i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }
  function newRound() {
    const list = setup.players.slice(0, setup.n).map(p => ({ name: p.name.trim() || (p.human ? 'Spiller' : 'Maskin'), human: p.human }));
    const ps = seatsFor(list).map(p => ({ ...p, hand: [], up: [], down: [], place: 0 }));
    const d = shuffle();
    for (const p of ps) { p.down = d.splice(0, 3); p.up = d.splice(0, 3); p.hand = d.splice(0, 3); }
    G = { players: ps, deck: d, pile: [], burned: [], turn: 0, phase: 'swap', swapper: -1, places: [], msg: '', rules: { ...setup.rules }, last: '' };
    sel = []; busy = false;
    for (const p of ps) if (!p.human) aiSwap(p);
    if (G.rules.swap && ps.some(p => p.human)) { G.swapper = ps.findIndex(p => p.human); G.msg = 'Bytt kort før start'; }
    else startPlay();
    hideAll(); dealAnim(); save();
  }
  function aiSwap(p) {
    const str = id => { const v = VAL(id); return v === 2 ? 16 : v === 10 ? 15 : v; };
    const all = [...p.hand, ...p.up].sort((a, b) => str(b) - str(a));
    p.up = all.slice(0, 3); p.hand = all.slice(3);
  }
  function startPlay() {
    G.phase = 'play'; G.swapper = -1;
    const low = p => Math.min(...p.hand.map(id => { const v = VAL(id); return v === 2 || v === 10 ? 99 : v; }));
    let best = 0;
    G.players.forEach((p, i) => { if (low(p) < low(G.players[best])) best = i; });
    G.turn = best;
    const p = G.players[best];
    G.last = subj(p) + (isYou(p) ? ' har' : ' har') + ' laveste kort og begynner';
    p.act = 'Har laveste kort og begynner';
  }

  /* ---------- handlinger ---------- */
  function refill(p) { while (p.hand.length < 3 && G.deck.length) { const id = G.deck.pop(); p.hand.push(id); if (showHand(p)) airQ.push(id); } }
  function burnCheck(ids) {
    if (ids.some(id => VAL(id) === 10)) return true;
    let n = 0; const v = topV();
    for (let i = G.pile.length - 1; i >= 0 && VAL(G.pile[i]) === v; i--) n++;
    return n >= 4;
  }
  function doPlay(pi, ids, how) {
    const p = G.players[pi];
    for (const id of ids) for (const z of ['hand', 'up', 'down']) { const a = p[z], k = a.indexOf(id); if (k >= 0) a.splice(k, 1); }
    G.pile.push(...ids);
    const v = VAL(ids[0]);
    G.last = subj(p) + ' la ' + words(v, ids.length) + (how ? ' ' + how : '');
    p.act = 'La ' + words(v, ids.length) + (how ? ' ' + how : '');
    K.snd(v === 10 ? 'found' : 'place');
    refill(p);
    const burn = burnCheck(ids);
    if (burn) {
      busy = true; render();
      setTimeout(() => {
        G.burned.push(...G.pile); G.pile = [];
        G.last += ' og brant bunken'; p.act += ' og brant bunken';
        K.snd('pair'); burnFx();
        busy = false; endTurn(pi, true);
      }, 650);
      return;
    }
    endTurn(pi, false);
  }
  function pickUp(pi, extra, actX) {
    const p = G.players[pi], n = G.pile.length;
    p.act = (actX ? actX + ', og tok' : 'Tok') + ' opp bunken (' + n + ' kort)';
    p.hand.push(...G.pile); G.pile = [];
    const who = isYou(p) ? 'du' : p.name;
    G.last = extra ? extra + ', så ' + who + ' tok opp bunken (' + n + ' kort)' : subj(p) + ' tok opp bunken (' + n + ' kort)';
    K.snd('flip');
    endTurn(pi, false);
  }
  function chanceFix(pi) {
    const c = G.deck.pop(), ok = legal(VAL(c));
    G.pile.push(c); busy = true; airQ.push(c); render();
    setTimeout(() => {
      busy = false; G.pile.pop();
      if (ok) doPlay(pi, [c], 'fra sjansekortet');
      else { G.pile.push(c); pickUp(pi, 'Sjansekortet var ' + words(VAL(c), 1), 'Prøvde sjansekort (' + words(VAL(c), 1) + ')'); }
    }, 1000);
  }
  function blind(pi, id) {
    const p = G.players[pi], ok = legal(VAL(id));
    p.down.splice(p.down.indexOf(id), 1);
    G.pile.push(id); busy = true; airQ.push(id); render(); K.snd('flip');
    setTimeout(() => {
      busy = false; G.pile.pop();
      if (ok) doPlay(pi, [id], 'fra bordet');
      else { G.pile.push(id); pickUp(pi, (isYou(p) ? 'Du' : p.name) + ' snudde ' + words(VAL(id), 1), 'Snudde ' + words(VAL(id), 1)); }
    }, 950);
  }
  function endTurn(pi, again) {
    sel = [];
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

  /* ---------- maskinspiller ---------- */
  function aiMove() {
    if (!G || G.phase !== 'play' || busy) return;
    const pi = G.turn, p = G.players[pi];
    if (p.human) return;
    const z = zoneOf(p);
    if (z === 'down') { blind(pi, p.down[Math.floor(Math.random() * p.down.length)]); return; }
    const cards = zoneCards(p, z), groups = {};
    for (const id of cards) (groups[VAL(id)] = groups[VAL(id)] || []).push(id);
    const vals = Object.keys(groups).map(Number).filter(v => legal(v));
    const normal = vals.filter(v => v !== 2 && v !== 10).sort((a, b) => a - b);
    if (normal.length) { doPlay(pi, groups[normal[0]]); return; }
    if (vals.includes(10) && (G.pile.length >= 4 || !vals.includes(2))) { doPlay(pi, [groups[10][0]]); return; }
    if (vals.includes(2)) { doPlay(pi, [groups[2][0]]); return; }
    if (vals.includes(10)) { doPlay(pi, [groups[10][0]]); return; }
    if (G.rules.chance && G.deck.length) chanceFix(pi); else pickUp(pi);
  }
  function schedule() {
    clearTimeout(aiT);
    if (!G || G.phase !== 'play' || busy) return;
    if (!G.players[G.turn].human) aiT = setTimeout(aiMove, K.anim() ? 1100 : 450);
  }

  /* ---------- menneskelig spiller ---------- */
  function activeHuman() {
    if (!G) return -1;
    if (G.phase === 'swap') return G.swapper;
    if (G.phase === 'play' && G.players[G.turn].human) return G.turn;
    return -1;
  }
  function onCard(id) {
    if (busy || !G) return;
    const hi = activeHuman(); if (hi < 0) return;
    const p = G.players[hi];
    const z = p.hand.includes(id) ? 'hand' : p.up.includes(id) ? 'up' : p.down.includes(id) ? 'down' : null;
    if (!z) { if (G.pile.includes(id) && sel.length) playSel(); return; }
    K.audio();
    if (G.phase === 'swap') {
      if (z === 'down') return;
      if (sel.length && zoneOfId(p, sel[0]) !== z) {
        const a = sel[0], A = p[zoneOfId(p, a)], B = p[z];
        A[A.indexOf(a)] = id; B[B.indexOf(id)] = a; sel = []; K.snd('flip');
      } else sel = sel[0] === id ? [] : [id];
      render(); save(); return;
    }
    const az = zoneOf(p);
    if (z !== az) { K.toast(az === 'hand' ? 'Spill fra hånden først.' : 'Spill kortene med forsiden opp først.'); return; }
    if (z === 'down') { blind(hi, id); return; }
    const v = VAL(id);
    if (!legal(v)) { nope(id); K.toast('Du må legge ' + need() + '.'); return; }
    if (sel.includes(id)) {
      if (sel.length === 1) { playSel(); return; }
      sel = sel.filter(x => x !== id);
    } else if (sel.length && VAL(sel[0]) === v) sel.push(id);
    else sel = [id];
    render();
  }
  const zoneOfId = (p, id) => p.hand.includes(id) ? 'hand' : p.up.includes(id) ? 'up' : 'down';
  function playSel() {
    const hi = activeHuman(); if (hi < 0 || !sel.length || G.phase !== 'play') return;
    doPlay(hi, sel.slice());
  }
  function nope(id) { if (!K.anim()) return; const e = els[id]; e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); setTimeout(() => e.classList.remove('nope'), 400); K.snd('nope'); }
  stage.addEventListener('click', e => {
    const c = e.target.closest('.ic'); if (c) { onCard(+c.dataset.id); return; }
    const b = e.target.closest('button[data-a]'); if (!b || busy) return;
    const hi = activeHuman(); const a = b.dataset.a;
    if (a === 'ready') { sel = []; let n = G.swapper + 1; while (n < G.players.length && !G.players[n].human) n++; if (n < G.players.length) { G.swapper = n; } else startPlay(); render(); save(); }
    else if (hi < 0) return;
    else if (a === 'play') playSel();
    else if (a === 'take') pickUp(hi);
    else if (a === 'chance') { sel = []; chanceFix(hi); }
    else if (a === 'all') { const v = VAL(sel[0]), p = G.players[hi]; sel = zoneCards(p, zoneOf(p)).filter(id => VAL(id) === v); render(); }
  });
  $('iPileHit').addEventListener('click', () => { if (sel.length) playSel(); });

  /* ---------- oppsett av bordet ---------- */
  function geo() {
    const W = stage.clientWidth, H = stage.clientHeight, P = G.players;
    const has = s => P.some(p => p.seat === s), hum = s => P.some(p => p.seat === s && p.human);
    const wide = W > H * 1.15;
    const TB = 0.74, CT = 0.85;                       // bordkort i forhold til håndkort (menneske / maskin)
    const ThS = cw => 8 + 1.1 * TB * cw * 1.4 + 10 + 1.32 * cw * 1.4 + 62;   // stablet: bord, hånd, knapper
    const ThW = cw => 8 + 1.32 * cw * 1.4 + 60;                               // én rad: bord og hånd side om side
    const TcS = cw => 8 + 1.1 * CT * cw * 1.4 + .5 * cw * 1.4 + 34;   // maskin: hånden ligger halvt under bordkortene
    const TcW = cw => 8 + 1.14 * cw * 1.4 + 34;
    const isRow = s => wide && (s === 'top' || s === 'bottom');
    const Tseat = (s, cw, hu) => hu ? (isRow(s) ? ThW(cw) : ThS(cw)) : (isRow(s) ? TcW(cw) : TcS(cw));
    const cwOf = (s, sc) => hum(s) ? sc : Math.round(sc * .58);
    const T = (s, sc) => has(s) ? Tseat(s, cwOf(s, sc), hum(s)) : 0;
    let sc = 26;
    for (let x = 170; x >= 26; x -= 2) {
      const cwP = x * .78, chP = cwP * 1.4;
      const tb = T('bottom', x), tt = T('top', x), tl = T('left', x), tr = T('right', x);
      if (tb + tt + (wide ? chP + 56 : chP * 1.8) > H) continue;
      if (tl + tr + cwP * 3.2 > W) continue;
      const spanTB = W - tl - tr - 16;
      const needW = c => wide ? c * 6.3 : c * 2.9;
      if (has('top') && needW(cwOf('top', x)) > spanTB) continue;
      if (needW(cwOf('bottom', x)) > spanTB) continue;
      if (has('left') && cwOf('left', x) * 3.3 > H - 120) continue;
      sc = x; break;
    }
    const o = { W, H, sc, seats: {}, wide };
    const tb = T('bottom', sc), tt = T('top', sc), tl = T('left', sc), tr = T('right', sc);
    for (const p of P) {
      const s = p.seat, cw = cwOf(s, sc);
      const corner = 0;
      const tcw = Math.round(cw * (p.human ? TB : CT));
      o.seats[s] = { cw, tcw, tch: Math.round(tcw * 1.4), wide: isRow(s), ch: Math.round(cw * 1.4), T: T(s, sc), span: s === 'top' || s === 'bottom' ? W - tl - tr - 16 - corner : H - 120, human: p.human };
    }
    o.cx = tl + (W - tl - tr) / 2; o.cy = tt + (H - tt - tb) / 2; o.reg = { t: tt, b: H - tb, l: tl, r: W - tr };
    o.cwP = Math.round(sc * .78); o.chP = Math.round(o.cwP * 1.4);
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
    e.style.left = Math.round(x - cw / 2) + 'px'; e.style.top = Math.round(y - ch / 2) + 'px';
    e._r0 = e._rot == null ? 0 : e._rot; e._rot = rot;
    e.style.transform = 'rotate(' + rot + 'deg)'; e.style.zIndex = z; e.style.opacity = '';
    if (airQ.includes(id)) { e._upT = up; e._zT = z; } else if (!e._fly) e.classList.toggle('down', !up);
    e.className = e.className.replace(/\b(can|dim|selc|gone)\b/g, '').replace(/\s+/g, ' ') + (cls ? ' ' + cls : '');
  }
  function seatRect(seat) { const s = L.seats[seat]; return s; }
  const showHand = p => p.human && (!G.rules.hide || humans() === 1 || G.phase === 'over' || G.players.indexOf(p) === activeHuman());

  function render() {
    if (!G) return;
    L = geo();
    const hi = activeHuman();
    const P = G.players;
    // sete-bakgrunner og navnelister
    for (const el of stage.querySelectorAll('.seat,.seatbg')) el.remove();
    P.forEach((p, pi) => {
      const s = L.seats[p.seat], rot = ROT[p.seat], on = (G.phase === 'play' && G.turn === pi) || (G.phase === 'swap' && G.swapper === pi);
      // bakgrunn
      const bg = document.createElement('div'); bg.className = 'seatbg' + (on ? ' on' : '');
      const [bx, by] = toG(p.seat, 0, s.T / 2);
      const bw = Math.min(s.span, p.seat === 'top' || p.seat === 'bottom' ? s.span : s.span);
      bg.style.cssText = 'width:' + bw + 'px;height:' + (s.T - 6) + 'px;left:' + (bx - bw / 2) + 'px;top:' + (by - (s.T - 6) / 2) + 'px;transform:rotate(' + rot + 'deg)';
      stage.appendChild(bg);
      // navn og knapper, mellom hånden og midten
      const bar = document.createElement('div'); bar.className = 'seat' + (on ? ' on' : '') + (p.human ? ' hum' : ' cpu');
      bar.innerHTML = seatHTML(p, pi, on);
      stage.appendChild(bar);
      const [x, y] = toG(p.seat, 0, s.T - (p.human ? 34 : 17));
      bar.style.left = (x - bar.offsetWidth / 2) + 'px'; bar.style.top = (y - bar.offsetHeight / 2) + 'px';
      bar.style.transform = 'rotate(' + rot + 'deg)';
      // kort: bordkortene nærmest kanten, hånden (større) innenfor
      const cw = s.cw, ch = s.ch, tcw = s.tcw, tch = s.tch;
      const z = zoneOf(p), myTurn = pi === hi, vis = showHand(p);
      const hand = p.hand.slice().sort((a, b) => VAL(a) - VAL(b) || a - b), n = hand.length;
      const tabStep = tcw * 1.1;
      const lyU = 8 + tch / 2, lyD = lyU + tch * .1;
      let tabX, handC, handW, lyH;
      if (s.wide) {
        const left = -s.span / 2 + tcw / 2 + 6;
        tabX = k => left + k * tabStep;
        const hs = left + 2 * tabStep + tcw / 2 + cw * .45, he = s.span / 2 - 6;
        handC = (hs + he) / 2; handW = he - hs; lyH = 8 + ch / 2;
      } else {
        tabX = k => (k - 1) * tabStep; handC = 0; handW = s.span - 10;
        lyH = p.human ? 8 + tch * 1.1 + 10 + ch / 2 : 8 + tch * 1.1 - ch * .05;
      }
      p.down.forEach((id, k) => { const [gx, gy] = toG(p.seat, tabX(k), lyD); place(id, gx, gy, rot, tcw, 10 + k, false, setup.hints && myTurn && z === 'down' && G.phase === 'play' ? 'can' : ''); });
      p.up.forEach((id, k) => {
        const lift = sel.includes(id) ? tch * .16 : 0;
        const [gx, gy] = toG(p.seat, tabX(k), lyU + lift);
        let cls = sel.includes(id) ? 'selc' : '';
        if (setup.hints && myTurn && G.phase === 'play' && z === 'up') cls += legal(VAL(id)) ? ' can' : ' dim';
        if (myTurn && G.phase === 'swap') cls += ' can';
        place(id, gx, gy, rot, tcw, 20 + k, true, cls);
      });
      const step = n > 1 ? Math.min(p.human ? cw * .9 : cw * .3, (handW - cw) / (n - 1)) : 0;
      const spread = n > 1 ? Math.min(p.human ? 26 : 16, (p.human ? 8 : 3) * (n - 1)) : 0;   // vifte: total vinkel
      hand.forEach((id, k) => {
        const u = n > 1 ? k / (n - 1) * 2 - 1 : 0, ang = u * spread / 2;
        const lift = sel.includes(id) ? ch * .2 : 0, drop = u * u * ch * (p.human ? .07 : .05);
        const [gx, gy] = toG(p.seat, handC + (k - (n - 1) / 2) * step, lyH + (p.human ? ch * .1 : ch * .05) + lift - drop);
        let cls = sel.includes(id) ? 'selc' : '';
        if (setup.hints && myTurn && vis && G.phase === 'play' && z === 'hand') cls += legal(VAL(id)) ? ' can' : ' dim';
        if (myTurn && vis && G.phase === 'swap') cls += ' can';
        place(id, gx, gy, rot + ang, cw, (p.human ? 40 : s.wide ? 30 : 2) + k, vis, cls);
      });
    });
    // midten: kortstokk, bunke, brente kort
    const cwP = L.cwP, chP = L.chP;
    let dx = L.cx - cwP * .9, px = L.cx + cwP * .55;
    if (setup.hints && L.reg.r - (px + cwP * .62) < 170) { dx = L.reg.l + 8 + cwP / 2 + 16; px = dx + cwP * 1.45; }  // lag plass til hint til høyre
    L.px = px; L.dx = dx;
    G.deck.forEach((id, k) => place(id, dx - Math.min(k, 8) * .6, L.cy - Math.min(k, 8) * .6, 0, cwP, 100 + k, false, ''));
    const n = G.pile.length;
    G.pile.forEach((id, k) => {
      const back = n - 1 - k, show = back < 4, jit = (id * 37 % 11 - 5);
      place(id, px + (show ? -back * cwP * .16 : -cwP * .48), L.cy + (show ? 0 : 0), show ? jit : jit, cwP, 200 + k, true, '');
    });
    G.burned.forEach(id => { const e = els[id]; e.style.opacity = '0'; e.style.zIndex = 1; e.style.pointerEvents = 'none'; });
    els.forEach((e, id) => { if (!G.burned.includes(id)) e.style.pointerEvents = ''; });
    // treffområde for bunken
    const hit = $('iPileHit');
    hit.style.cssText = 'left:' + (px - cwP * .5 - 6) + 'px;top:' + (L.cy - chP / 2 - 6) + 'px;width:' + (cwP + 12) + 'px;height:' + (chP + 12) + 'px';
    hit.classList.toggle('ready', sel.length > 0 && G.phase === 'play');
    hit.dataset.empty = n ? '' : '1';
    // beskjed i midten, vendt mot den som har tur
    const msg = $('iMsg');
    const ap = G.phase === 'swap' ? G.players[G.swapper] : G.phase === 'play' ? G.players[G.turn] : null;
    const reader = ap && ap.human ? ap : (G.players.find(p => p.human) || G.players[0]);
    const seat = reader.seat, rr = ROT[seat], vert = rr === 90 || rr === -90;
    msg.innerHTML = '<span class="l1"></span>';
    msg.querySelector('.l1').textContent = hintText(ap);
    const R = L.reg, pileR = px + cwP * .62, deckL = dx - cwP * .62;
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
    $('iTurn').textContent = G.phase === 'over' ? 'Runden er ferdig' : G.phase === 'swap' ? ap.name + ': bytt kort, trykk Klar' : ap ? turnText(ap) : '';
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
    if (!setup.hints || !ap || !ap.human || busy) return '';
    if (G.phase === 'swap') return 'Bytt kort: trykk et kort på hånden og så et kort på bordet. Trykk «Klar» når du er ferdig.';
    if (G.phase !== 'play') return '';
    const z = zoneOf(ap), ch = G.rules.chance && G.deck.length && z !== 'down';
    if (z === 'down') return 'Trykk et av kortene med baksiden opp. Passer det ikke, tar du opp bunken.';
    if (!hasLegal(ap)) return 'Ingen kort passer (du trenger ' + need() + '). Ta opp bunken' + (ch ? ' eller prøv sjansekort.' : '.');
    return 'Legg ' + need() + '.' + (ch ? ' Eller prøv sjansekort.' : '');
  }
  function turnText(p) {
    if (!p.human) return p.name + ' sin tur';
    const nm = isYou(p) ? '' : ', ' + p.name;
    if (G.phase === 'swap') return 'Din tur til å bytte' + nm;
    return 'Din tur' + nm;
  }
  function seatHTML(p, pi, on) {
    const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const cnt = p.hand.length + ' på hånden';
    let h = '<span class="nm">' + esc(p.name) + (p.place ? ' · ' + (p.place === G.players.length ? 'Idiot' : p.place + '. plass') : '') + '</span>';
    const act = setup.act && p.act ? '<span class="act">' + esc(p.act) + '</span>' : '';
    if (!p.human) return h + '<span class="ct">' + (on && G.phase === 'play' ? 'tenker …' : cnt) + '</span>' + act;
    if (G.phase === 'swap' && on) return h + '<button type="button" data-a="ready" class="go">Klar</button>';
    if (G.phase !== 'play' || !on || busy) return h + (p.place ? '' : '<span class="ct">' + (showHand(p) ? '' : cnt) + '</span>') + act;
    const z = zoneOf(p);
    if (sel.length) {
      const same = zoneCards(p, z).filter(id => VAL(id) === VAL(sel[0])).length;
      return h + (same > sel.length ? '<button type="button" data-a="all">Velg alle ' + same + '</button>' : '') + '<button type="button" data-a="play" class="go">Legg ut ' + (sel.length > 1 ? sel.length + ' kort' : 'kortet') + '</button>';
    }
    const chance = G.rules.chance && G.deck.length && z !== 'down';
    if (z !== 'down' && !hasLegal(p)) return h + (chance ? '<button type="button" data-a="chance" class="go">Prøv sjansekort</button>' : '') + '<button type="button" data-a="take">Ta opp bunken</button>';
    return h + (chance ? '<button type="button" data-a="chance">Sjansekort</button>' : '<span class="ct">' + (z === 'down' ? 'Trykk et kort på bordet' : 'Velg kort å legge') + '</span>');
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
  function burnFx() {
    if (!K.anim()) return;
    const f = $('iBurn'); f.style.left = (L.px || L.cx + L.cwP * .55) + 'px'; f.style.top = L.cy + 'px';
    f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  }
  function dealAnim() {
    if (!K.anim()) { render(); return; }
    const W = stage.clientWidth, H = stage.clientHeight;
    stage.classList.add('nt');
    els.forEach(e => { e.style.left = (W / 2 - 30) + 'px'; e.style.top = (H / 2 - 42) + 'px'; e.style.transform = 'rotate(0deg)'; e.classList.add('down'); });
    void stage.offsetWidth; stage.classList.remove('nt');
    els.forEach((e, id) => e.style.transitionDelay = (id % 27) * 18 + 'ms');
    render();
    setTimeout(() => els.forEach(e => e.style.transitionDelay = ''), 1200);
  }
  function hideAll() { ['iSetup', 'iEnd', 'iAsk', 'iRules'].forEach(i => $(i).hidden = true); }

  /* ---------- slutt ---------- */
  function showEnd() {
    const P = G.players, esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const idiot = P.find(p => p.place === P.length);
    $('iEndT').textContent = idiot ? (isYou(idiot) ? 'Du ble Idiot!' : idiot.name + ' ble Idiot!') : 'Spillet er over';
    $('iEndList').innerHTML = P.slice().sort((a, b) => a.place - b.place).map(p => '<li><b>' + (p.place === P.length ? 'Idiot' : p.place + '.') + '</b> ' + esc(p.name) + '</li>').join('');
    $('iEnd').hidden = false; K.snd('win');
  }

  /* ---------- oppsettskjerm ---------- */
  function renderSetup() {
    const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    document.querySelectorAll('#iSetup input[name=in]').forEach(i => i.checked = +i.value === setup.n);
    $('iPl').innerHTML = setup.players.slice(0, setup.n).map((p, i) =>
      '<div class="prow"><input type="text" id="pn' + i + '" value="' + esc(p.name) + '" maxlength="16" aria-label="Navn på spiller ' + (i + 1) + '">' +
      '<div class="seg sm"><label><input type="radio" name="pt' + i + '" value="h"' + (p.human ? ' checked' : '') + '><span>Menneske</span></label><label><input type="radio" name="pt' + i + '" value="c"' + (p.human ? '' : ' checked') + '><span>Maskin</span></label></div></div>').join('');
    document.querySelectorAll('#iSetup input[data-r]').forEach(i => i.checked = !!setup.rules[i.dataset.r]);
    const h = setup.players.slice(0, setup.n).filter(p => p.human).length;
    $('iSetNote').textContent = h === 0 ? 'Minst én spiller må være et menneske.' : h > 1 ? 'Menneskene sitter på hver sin kant av skjermen. Legg iPaden flatt på bordet.' : '';
    $('iStart').disabled = h === 0;
  }
  $('iSetup').addEventListener('change', e => {
    const i = e.target;
    if (i.type === 'text') return;
    if (i.name === 'in') setup.n = +i.value;
    else if (/^pt\d$/.test(i.name)) {
      const k = +i.name.slice(2), p = setup.players[k]; p.human = i.value === 'h';
      if (p.human && /^Maskin/.test(p.name)) p.name = 'Spiller ' + (k + 1);
      if (!p.human && (/^Spiller/.test(p.name) || p.name === 'Du')) p.name = 'Maskin ' + k;
    }
    else if (i.dataset.r) setup.rules[i.dataset.r] = i.checked;
    renderSetup(); saveSetup();
  });
  $('iSetup').addEventListener('input', e => { const m = /^pn(\d)$/.exec(e.target.id); if (m) { setup.players[+m[1]].name = e.target.value; saveSetup(); } });
  $('iStart').onclick = () => { if (!setup.players.slice(0, setup.n).some(p => p.human)) return; $('iSetup').hidden = true; newRound(); };

  /* ---------- meny ---------- */
  $('iNewB').onclick = () => { if (G && G.phase === 'play') $('iAsk').hidden = false; else { hideAll(); renderSetup(); if (G) newRound(); else $('iSetup').hidden = false; } };
  $('iAskYes').onclick = () => { $('iAsk').hidden = true; newRound(); };
  $('iAskNo').onclick = () => { $('iAsk').hidden = true; };
  $('iPlB').onclick = () => { renderSetup(); $('iSetup').hidden = false; };
  $('iRuleB').onclick = () => { $('iHints').checked = !!setup.hints; $('iAct').checked = !!setup.act; $('iRules').hidden = false; };
  $('iHints').onchange = e => { setup.hints = e.target.checked; save(); if (G) render(); };
  $('iAct').onchange = e => { setup.act = e.target.checked; save(); if (G) render(); };
  $('iRulesClose').onclick = () => { $('iRules').hidden = true; };
  $('iOptB').onclick = () => window.openSettings();
  $('iGameBtn').onclick = () => window.showGames();
  $('iAgain').onclick = () => { $('iEnd').hidden = true; newRound(); };
  $('iChange').onclick = () => { $('iEnd').hidden = true; renderSetup(); $('iSetup').hidden = false; };
  $('iSetupClose').onclick = () => { $('iSetup').hidden = true; if (!G) window.switchGame('kabal'); };

  /* ---------- lagring ---------- */
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ setup, G })); } catch (_) { } }
  function saveSetup() { save(); }
  function load() {
    try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.setup) { setup = { ...setup, hints: true, act: true, ...d.setup, rules: { ...DEF_RULES, ...d.setup.rules } }; } if (d && d.G && d.G.players) G = d.G; } catch (_) { }
  }

  /* ---------- inn og ut ---------- */
  let ro = null;
  window.Idiot = {
    enter() {
      paintFaces();
      if (!ro && window.ResizeObserver) { ro = new ResizeObserver(() => { if (G) { stage.classList.add('nt'); render(); requestAnimationFrame(() => stage.classList.remove('nt')); } }); ro.observe(stage); }
      if (G && G.phase !== 'over') { busy = false; stage.classList.add('nt'); render(); requestAnimationFrame(() => stage.classList.remove('nt')); }
      else { G = null; $('iTurn').hidden = true; $('iDeckC').hidden = true; for (const el of stage.querySelectorAll('.seat,.seatbg')) el.remove(); els.forEach(e => e.style.opacity = '0'); renderSetup(); $('iSetup').hidden = false; }
    },
    leave() { clearTimeout(aiT); },
    repaint() { paintFaces(); els.forEach(e => e._cw = 0); if (G) render(); }
  };
  load();
})();
