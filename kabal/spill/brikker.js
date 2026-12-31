// Rummy med brikker – tallbrikker i fire farger for 2–4 spillere (mennesker og maskiner).
// Reglene og maskinspilleren ligger i brikker-regler.js. Her er bordet, hyllen og flyttingen av brikker.
(function () {
  'use strict';
  const K = Spill, $ = K.$, B = Spill.bord, R = window.BrikkerRegler, esc = K.esc;
  Spill.css(`.brStage{position:relative;flex:1 1 auto;min-height:0;overflow:hidden;touch-action:none;touch-action:pinch-zoom}
.brAndre{position:absolute;left:0;right:0;top:0;display:flex;justify-content:center;gap:6px;padding:6px 8px 0}
.brSp{display:flex;align-items:center;gap:.45em;min-width:0;padding:.32em .6em;border-radius:12px;background:rgba(0,0,0,.28);font-size:16px;line-height:1.2}
.brSp b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.brSp i{font-style:normal;flex:none;min-width:1.5em;text-align:center;background:#fffdf6;color:#15171c;border-radius:5px;padding:.02em .3em;font-weight:700;font-variant-numeric:tabular-nums}
.brSp.tur{background:var(--gold);color:#3b2b00}
.brAndre.tett{display:grid;grid-template-columns:1fr 1fr;gap:4px 6px}.brAndre.tett .brSp{justify-content:space-between;font-size:15px;padding:.22em .6em}
.brMsg{position:absolute;left:0;right:0;box-sizing:border-box;min-height:2.75em;display:flex;align-items:center;justify-content:center;text-align:center;font-size:16px;line-height:1.25;padding:3px 12px;pointer-events:none}
.brHylle{position:absolute;left:0;right:0;background:linear-gradient(#303034,#19191b);box-shadow:inset 0 2px 0 rgba(255,255,255,.14),0 -3px 10px rgba(0,0,0,.3);border-radius:12px 12px 0 0}
.brDekke{position:absolute;left:0;right:0;z-index:40;display:grid;place-items:center;text-align:center;padding:0 16px;background:#232326;color:#fff;font-size:18px;font-weight:700;line-height:1.3;border-radius:12px 12px 0 0;border:0;width:100%}.brDekke[hidden]{display:none}
.brNy{position:absolute;left:0;top:0;box-sizing:border-box;border:2px dashed rgba(255,255,255,.6);border-radius:9px;display:grid;place-items:center;color:rgba(255,255,255,.85);font-weight:700;line-height:1;pointer-events:none;transition:transform .3s}.brNy[hidden]{display:none}.brStage.nt .brNy{transition:none}
.brBar{position:absolute;left:0;right:0;bottom:0;display:flex;gap:7px;padding:6px 8px 7px;background:#19191b}
.brBar button{flex:1 1 0;min-width:0;min-height:46px;padding:0 4px;border-radius:12px;border:0;background:#3d3d42;color:#fff;font-size:16px;font-weight:700;line-height:1.1}
.brBar button.gold{background:var(--gold);color:#3b2b00}.brBar button:disabled{opacity:.38}.brBar button[hidden]{display:none}
.brBar .stor{flex:1.5 1 0}
.brT{position:absolute;left:0;top:0;--w:40px;width:var(--w);height:calc(var(--w)*1.34);box-sizing:border-box;padding-top:calc(var(--w)*.07);border-radius:calc(var(--w)*.17);background:linear-gradient(#fffef9,#f0e9d8);box-shadow:0 1px 0 #c9bfa8,0 2px 4px rgba(0,0,0,.35);display:flex;flex-direction:column;align-items:center;font:700 calc(var(--w)*.6)/1 var(--ui);letter-spacing:-.05em;font-variant-numeric:tabular-nums;touch-action:none;transition:transform .32s cubic-bezier(.2,.8,.3,1),opacity .18s,width .3s,height .3s,font-size .3s}
.brT b{display:block;height:1em}
.brT i{display:grid;place-items:center;width:calc(var(--w)*.36);height:calc(var(--w)*.36);margin-top:calc(var(--w)*.09);border-radius:50%;background:rgba(0,0,0,.04);box-shadow:inset 0 1px 2px rgba(0,0,0,.3);font:400 calc(var(--w)*.22)/1 var(--ui);letter-spacing:0;font-style:normal}
.brT svg{display:block;width:calc(var(--w)*.7);height:calc(var(--w)*.7);margin-top:calc(var(--w)*.04)}
.brT.f0{color:#1466ad}.brT.f1{color:#e6760a}.brT.f2{color:#c21f3a}.brT.f3{color:#17181b}
.brStage.merke .brT.f0 i::before{content:"●"}.brStage.merke .brT.f1 i::before{content:"▲"}.brStage.merke .brT.f2 i::before{content:"■"}.brStage.merke .brT.f3 i::before{content:"◆"}
.brT.ute{opacity:0;pointer-events:none}
.brT.sist{box-shadow:0 0 0 2px #8fdcff,0 2px 4px rgba(0,0,0,.35)}
.brT.ufull{box-shadow:0 0 0 2.5px #ffb627,0 2px 4px rgba(0,0,0,.35)}
.brT.feil{box-shadow:0 0 0 2.5px #ff5a4d,0 2px 4px rgba(0,0,0,.35)}
.brT.ny{box-shadow:0 0 0 3px #fff,0 2px 4px rgba(0,0,0,.35)}
.brT.sel{box-shadow:0 0 0 3px var(--gold),0 7px 12px rgba(0,0,0,.5);z-index:5}
.brT.dra{transition:none;z-index:60;box-shadow:0 0 0 3px var(--gold),0 12px 22px rgba(0,0,0,.55)}
.brStage.nt .brT{transition:none!important}
.brSam{margin-top:14px;font-size:17px}.brSam summary{font-weight:700;padding:10px 0;cursor:pointer}.brSam table{width:100%;border-collapse:collapse;margin:4px 0 12px}.brSam th{text-align:left;font-weight:700}.brSam th,.brSam td{padding:6px 8px 6px 0;border-top:1px solid #ddd5c4}.brSam button{min-height:44px;padding:0 16px;border-radius:12px;background:var(--btn-2);color:var(--on-paper);font-weight:700}`);
  const IK = { ny: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="11" height="15" rx="2"/><path d="M9 21h9a2 2 0 0 0 2-2V8"/><path d="M9.5 8v5M7 10.5h5"/></svg>', folk: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2c3 .2 5.5 2.6 5.5 5.8"/></svg>', spm: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 3.9"/><path d="M12 17.2v.3"/></svg>', meny: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>' };
  Spill.html(`<div id="brikker" class="spill bordspill">
  <header class="tbar" id="brTop">
    <div class="ttl">
      <h1>Rummy</h1>
      <span class="chip" id="brPose" hidden></span>
    </div>
    <nav class="tnav" aria-label="Rummy med brikker">
      <button id="brNewB" type="button" aria-label="Ny runde" class="gold">${IK.ny}<span class="lg">Ny runde</span><span class="sm">Ny</span></button>
      <button id="brPlB" type="button" aria-label="Spillere">${IK.folk}<span class="lg">Spillere</span><span class="sm">Spillere</span></button>
      <button id="brRuleB" type="button" aria-label="Hjelp og hint">${IK.spm}<span class="lg">Hjelp og hint</span><span class="sm">Hjelp</span></button>
      <button id="brOptB" type="button" aria-label="Meny">${IK.meny}<span class="lg">Meny</span><span class="sm">Meny</span></button>
    </nav>
  </header>
  <div id="brStage" class="brStage"><div id="brAndre" class="brAndre"></div><div id="brMsg" class="brMsg" aria-live="polite"></div><div id="brNy" class="brNy" hidden>Legg her</div><div id="brHylle" class="brHylle"></div><button id="brDekke" class="brDekke" type="button" hidden></button>
    <div id="brBar" class="brBar"><button id="brSort" type="button">Sorter</button><button id="brHint" type="button">Hint</button><button id="brAngre" type="button">Angre</button><button id="brGo" type="button" class="stor"></button></div>
  </div>
</div>`);
  Spill.side('brikker', { id: 'brrules', regler: true, t: 'Regler', ikon: `<path d="M6 3h9l4 4v14H6z"/><path d="M9.5 11h6M9.5 15h6"/>`, html: `    <p class="note" id="brRuleNote"></p>
    <h3>Første gang du legger ut</h3>
    <div class="seg nw"><label><input type="radio" name="br-grense" data-br="grense" value="0"><span>Ingen</span></label><label><input type="radio" name="br-grense" data-br="grense" value="30"><span>30</span></label><label><input type="radio" name="br-grense" data-br="grense" value="40"><span>40</span></label><label><input type="radio" name="br-grense" data-br="grense" value="50"><span>50</span></label></div>
    <p class="note">Så mange poeng må det første du legger ut, være verdt. Det vanlige er 30. Noen spiller med 40 eller 50.</p>
    <label class="sw"><span>Jokere<small>To jokere som kan stå for hvilken som helst brikke. Gjelder fra neste runde.</small></span><input type="checkbox" data-br="joker"></label>
    <h3>Utseende</h3>
    <label class="sw"><span>Fargemerke på brikkene<small>Et lite tegn under tallet viser fargen: ● blå, ▲ oransje, ■ rød, ◆ svart. Til hjelp hvis fargene er vanskelige å skille.</small></span><input type="checkbox" data-bru="merke"></label>
    `, sub: () => 'Første gang: ' + (rules.grense ? rules.grense + ' poeng' : 'ingen krav'), aapne: () => renderRules() });

  const KEY = 'brikker-v1', UKEY = 'brikker-utseende', stage = $('brStage'), andre = $('brAndre'), msg = $('brMsg'), bar = $('brBar');
  const FARGE = ['blå', 'oransje', 'rød', 'svart'];
  const DEF = { grense: 30, joker: true };
  let rules = { ...DEF }, stand = {}, start = '', G = null, sel = [], vist = -1, aiT = 0, L = null, pk = null;
  let U = { sort: 'farge', merke: false, ...(K.hent(UKEY) || {}) };
  // Rekkefølgen på hyllen bestemmer spilleren selv. Den hører til denne enheten og sendes ikke til de andre.
  const OKEY = 'brikker-orden'; let O = K.hent(OKEY) || {};
  const flat = a => [].concat(...a), kopi = a => a.map(s => s.slice());
  const brikker = n => n === 1 ? 'én brikke' : n + ' brikker';
  const navn = id => R.joker(id) ? 'joker' : FARGE[R.farge(id)] + ' ' + R.tall(id);
  function beskriv(s) {                                                     // «blå 5–7» eller «tre 9-ere»
    const r = R.ordne(s), e = s.filter(x => !R.joker(x)), j = s.length - e.length, med = j ? ' med joker' : '';
    if (r.type === 'gruppe') return ['', '', '', 'tre', 'fire'][s.length] + ' ' + r.tall + '-ere' + med;
    return FARGE[r.farge] + ' ' + r.start + '–' + (r.start + s.length - 1) + med;
  }
  // her: et menneske som sitter ved denne enheten. Ved spill på nett er de andre menneskene «fjern».
  const her = p => !!p && p.human && !p.fjern;
  const humans = () => G.players.filter(her).length;
  const isYou = p => her(p) && humans() === 1;
  const live = () => !!G && G.phase === 'play';
  const cur = () => G.players[G.turn];
  // Hvem sin hylle vises: den som har turen hvis det er et menneske her, ellers neste menneske her.
  function seer() {
    const P = G.players, n = P.length;
    for (let k = 0; k < n; k++) { const i = (G.turn + k) % n; if (her(P[i])) return i; }
    return -1;
  }
  const dekket = () => live() && humans() > 1 && B.skjul && vist !== seer();
  const minTur = () => live() && her(cur()) && !dekket();
  const endret = () => !!G.lagt.length || JSON.stringify(G.bord) !== JSON.stringify(G.foer);
  const finnSett = id => G.bord.findIndex(s => s.includes(id));
  const pen = s => { const r = R.ordne(s); return r ? r.ids : s.slice().sort((a, b) => R.joker(a) - R.joker(b) || R.tall(a) - R.tall(b) || R.farge(a) - R.farge(b)); };
  function sorter(rack) {
    const f = U.sort === 'farge';
    return rack.slice().sort((a, b) => R.joker(a) - R.joker(b) || (f ? R.farge(a) - R.farge(b) || R.tall(a) - R.tall(b) : R.tall(a) - R.tall(b) || R.farge(a) - R.farge(b)) || a - b);
  }

  // Hyllen til spiller pi slik den står: nye brikker kommer bakerst, i den rekkefølgen de trekkes.
  function hylle(pi) {
    if (O.nr !== G.nr) O = { nr: G.nr };
    const r = G.players[pi].rack, o = (O[pi] || []).filter(x => r.includes(x));
    for (const x of r) if (!o.includes(x)) o.push(x);
    O[pi] = o; return o;
  }
  // Legg brikker på hyllen foran en bestemt brikke (eller bakerst). Brikker lagt i denne turen tas tilbake fra bordet.
  function tilHylle(ids, foran) {
    const v = seer(); if (v < 0 || dekket()) return render();
    const p = G.players[v], fra = ids.filter(x => !p.rack.includes(x));
    if (fra.length) { if (!minTur()) return render(); flytt(fra, { hylle: 1 }); }
    const med = ids.filter(x => p.rack.includes(x)), o = hylle(v).filter(x => !med.includes(x)), k = foran != null && o.includes(foran) ? o.indexOf(foran) : o.length;
    o.splice(k, 0, ...med); O[v] = o; K.lagre(OKEY, O); sel = sel.filter(x => !ids.includes(x)); render();
  }

  /* ---------- brikkene (lages først når spillet åpnes) ---------- */
  const els = [];
  const FJES = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M8.6 9.4v.6M15.4 9.4v.6"/><path d="M7.6 14.2c1 1.9 2.6 2.9 4.4 2.9s3.4-1 4.4-2.9"/></svg>';
  function build() {
    if (els.length) return;
    for (let id = 0; id < 106; id++) {
      const d = document.createElement('div'), j = R.joker(id);
      d._k = 'brT ' + (j ? (id === 104 ? 'f2' : 'f3') + ' jok' : 'f' + R.farge(id)); d.className = d._k + ' ute'; d.dataset.id = id;
      d.innerHTML = j ? FJES : '<b>' + R.tall(id) + '</b><i></i>';
      d.setAttribute('aria-label', navn(id));
      stage.insertBefore(d, $('brDekke')); els.push(d);
    }
  }
  function sett(e, x, y, w, kl) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w);
    if (e._w !== w) { e._w = w; e.style.setProperty('--w', w + 'px'); }
    if (e._x !== x || e._y !== y) { e._x = x; e._y = y; e.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; }
    const k = e._k + (kl ? ' ' + kl : ''); if (e.className !== k) e.className = k;
  }

  /* ---------- runden ---------- */
  function newRound(ny) {
    if (K.nett && K.nett.gjest) { K.toast('Det er verten som starter en ny runde.', 1); return; }
    if (ny) stand = {};
    const ps = B.liste().map(p => ({ ...p, rack: [], ute: !rules.grense }));   // turen går i den rekkefølgen spillerne er satt opp
    let pose = K.blandet(R.stokk()); if (!rules.joker) pose = pose.filter(x => !R.joker(x));
    for (const p of ps) p.rack = pose.splice(0, 14);
    // Den som begynner, går på rundgang fra runde til runde. Første gang trekkes det.
    const sist = ps.findIndex(p => p.seat === start), t = sist < 0 ? K.tilfeldig(ps.length) : (sist + 1) % ps.length; start = ps[t].seat;
    G = { nr: Date.now() + '-' + K.tilfeldig(1e6), players: ps, pose, bord: [], foer: [], lagt: [], turn: t, phase: 'play', pass: 0, siste: null, ny: null };
    sel = []; vist = -1; pk = null; clearTimeout(aiT); B.lukk(); build(); save(); still(render); schedule();
  }
  function neste() {
    const n = G.players.length; G.turn = (G.turn + 1) % n; G.foer = kopi(G.bord); G.lagt = []; sel = [];
    save(); render(); schedule();
  }
  function trekkFor(pi) {
    const p = G.players[pi];
    if (G.pose.length) { const id = G.pose.pop(); p.rack.push(id); G.ny = { pi, id }; G.siste = { pi, hva: 'trakk' }; G.pass = 0; K.snd('flip'); return false; }
    G.siste = { pi, hva: 'pass' }; G.ny = null; G.pass++;
    return G.pass >= G.players.length;                                     // posen er tom og alle har stått over: runden er låst
  }
  function slutt(v) {
    clearTimeout(aiT); G.phase = 'over'; G.lagt = []; sel = [];
    const P = G.players, s = P.map(p => R.sum(p.rack)); let w = v;
    if (w < 0) { w = s.indexOf(Math.min(...s)); G.laast = true; }
    // Taperne får minus for det de har igjen (jokeren teller 30). Vinneren får summen.
    const d = P.map((p, i) => i === w ? 0 : -(s[i] - s[w])); d[w] = -d.reduce((a, x) => a + x, 0);
    G.vinner = w; G.poeng = d; P.forEach((p, i) => { const k = K.sete(p); stand[k] = (stand[k] || 0) + d[i]; }); stand.runder = (stand.runder || 0) + 1;
    stand.seire = stand.seire || {}; stand.seire[K.sete(P[w])] = (stand.seire[K.sete(P[w])] || 0) + 1;
    save(); render(); showEnd();
  }
  function showEnd() {
    if (!G || G.phase !== 'over' || Spill.aktiv !== 'brikker') return;
    const P = G.players, w = P[G.vinner], rek = P.map((p, i) => i).sort((a, b) => G.poeng[b] - G.poeng[a]);
    const pm = d => (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d), hvem = p => isYou(p) ? 'Du' : p.name;
    const rader = rek.map((i, k) => [(k + 1) + '.', hvem(P[i]), (P[i].rack.length ? brikker(P[i].rack.length) + ' igjen, ' : '') + pm(G.poeng[i]) + ' poeng']);
    let html = G.laast ? '<p class="note">Posen var tom, og ingen kunne legge mer. Den som har lavest sum igjen på hyllen, vinner.</p>' : '';
    // Hvert spill står for seg selv. Etter minst to spill kan stillingen sammenlagt åpnes, for eksempel for å spille best av tre.
    if (stand.runder > 1) {
      const se = stand.seire || {}, sam = P.map((p, i) => i).sort((a, b) => (se[K.sete(P[b])] || 0) - (se[K.sete(P[a])] || 0) || (stand[K.sete(P[b])] || 0) - (stand[K.sete(P[a])] || 0));
      html += '<details class="brSam"><summary>Sammenlagt etter ' + stand.runder + ' spill</summary><table>' + sam.map(i => { const k = K.sete(P[i]), n = se[k] || 0; return '<tr><th>' + esc(hvem(P[i])) + '</th><td>' + (n === 1 ? '1 seier' : n + ' seire') + '</td><td>' + pm(stand[k] || 0) + ' poeng</td></tr>'; }).join('') + '</table>' +
        (K.nett && K.nett.gjest ? '' : '<button type="button" data-bra="null" style="background:#e8e2d4;color:#15171c">Nullstill sammenlagt</button>') + '</details>';
    }
    B.resultat(isYou(w) ? 'Du vant!' : w.name + ' vant!', rader, { igjen: 'Nytt spill', html });
  }
  document.addEventListener('click', e => {
    if (!e.target.closest || !e.target.closest('[data-bra="null"]') || !G || G.phase !== 'over') return;
    stand = {}; save(); showEnd(); K.toast('Sammenlagt er nullstilt.', 1);
  });

  /* ---------- maskinene ---------- */
  function schedule() {
    clearTimeout(aiT);
    if (!live() || Spill.aktiv !== 'brikker' || K.nett && K.nett.gjest) return;   // på nett er det verten som kjører maskinene
    if (!cur().human) aiT = setTimeout(aiMove, K.anim() ? 1500 : 600);
  }
  function aiMove() {
    if (!live() || cur().human) return;
    const pi = G.turn, p = cur(); let m = null;
    try { m = R.maskin({ rack: p.rack, bord: G.bord, ute: p.ute, lvl: p.lvl || 2, grense: rules.grense }); } catch (_) { m = null; }
    if (m) {
      G.bord = m.bord.map(pen); p.rack = p.rack.filter(x => !m.lagt.includes(x)); p.ute = true; G.pass = 0; G.ny = null;
      G.siste = { pi, hva: 'la', ids: m.lagt.slice() }; K.snd('place');
      if (!p.rack.length) return slutt(pi);
    } else if (trekkFor(pi)) return slutt(-1);
    neste();
  }

  /* ---------- det spilleren gjør ---------- */
  const FORST = () => 'Første gang må du legge ut egne brikker for minst ' + rules.grense + ' poeng. Etterpå kan du flytte på det som ligger på bordet.';
  // Kan denne brikken flyttes nå? Gir '' eller en forklaring.
  function kanRore(id) {
    const p = cur();
    if (!p.ute && R.joker(id)) return 'Jokeren kan ikke brukes i det første utlegget. Du kan bruke den fra turen etter.';
    if (p.rack.includes(id) || G.lagt.includes(id)) return '';
    return p.ute ? '' : FORST();
  }
  // maal: { anker: en brikke i kombinasjonen det skal legges til } | { ny: 1 } | { hylle: 1 }
  function flytt(ids, maal) {
    if (!minTur() || !maal) return;
    const p = cur(); ids = ids.filter(id => p.rack.includes(id) || finnSett(id) >= 0);
    const stopp = t => { K.toast(t, 1); sel = []; render(); };
    for (const id of ids) { const f = kanRore(id); if (f) return stopp(f); }
    let til = null;
    if (maal.anker != null) {
      til = G.bord[finnSett(maal.anker)]; if (!til) return;
      if (!p.ute && til.some(x => !G.lagt.includes(x))) return stopp(FORST());
    }
    const tas = maal.hylle ? ids.filter(id => G.lagt.includes(id)) : ids.filter(id => !til || !til.includes(id));
    // Bytte ut en joker: legges brikken jokeren står for, rett på jokeren, tar brikken plassen og jokeren blir løs. Den må legges ut igjen i samme tur.
    let fri = null;
    if (til && maal.paa != null && R.joker(maal.paa) && tas.length === 1 && !R.joker(tas[0])) {
      const r = R.ordne(til), k = r ? r.ids.indexOf(maal.paa) : -1;
      if (k >= 0) { const ny = r.ids.slice(); ny[k] = tas[0]; const r2 = R.ordne(ny); if (r2 && r2.type === r.type && (r.type === 'gruppe' || r2.start === r.start && R.tall(tas[0]) === r.start + k)) fri = maal.paa; }
    }
    if (maal.hylle && ids.some(id => !p.rack.includes(id) && !G.lagt.includes(id))) K.toast('Brikker som lå på bordet da turen din startet, må bli liggende på bordet.', 1);
    if (!tas.length) { sel = []; render(); return; }
    // ta brikkene ut der de ligger. En rekke som får et hull, deles i to.
    const kilder = new Map();
    for (const id of tas) {
      const k = p.rack.indexOf(id);
      if (k >= 0) { p.rack.splice(k, 1); G.lagt.push(id); continue; }
      const s = G.bord[finnSett(id)]; if (!kilder.has(s)) { const r = R.ordne(s); kilder.set(s, r && r.type === 'rekke' ? r.ids.slice() : null); }
      s.splice(s.indexOf(id), 1);
    }
    kilder.forEach((orden, s) => {
      if (!orden || !s.length || R.ordne(s)) return;
      const deler = []; let d = [];
      for (const x of orden) { if (s.includes(x)) d.push(x); else if (d.length) { deler.push(d); d = []; } }
      if (d.length) deler.push(d);
      G.bord.splice(G.bord.indexOf(s), 1, ...deler);
    });
    if (maal.hylle) { p.rack.push(...tas); G.lagt = G.lagt.filter(x => !tas.includes(x)); }
    else { if (!til) { til = []; G.bord.push(til); } til.push(...tas); }
    if (fri != null) { til.splice(til.indexOf(fri), 1); G.bord.push([fri]); }
    G.bord = G.bord.filter(s => s.length).map(pen);
    sel = fri != null ? [fri] : []; G.ny = null; K.snd('place'); save(); render();
    if (fri != null) K.toast('Du byttet ut jokeren. Legg den i en kombinasjon før du trykker «Ferdig».', 1);
  }
  function angre() {
    if (!minTur() || !endret()) return;
    const p = cur(); p.rack.push(...G.lagt); G.lagt = []; G.bord = kopi(G.foer); sel = []; save(); render();
  }
  function ferdig() {
    if (!minTur()) return;
    const pi = G.turn, p = cur();
    if (!G.lagt.length) {                                                   // trekk en brikke, eller stå over når posen er tom
      if (endret()) { G.bord = kopi(G.foer); K.toast('Du la ingen egne brikker, så bordet ble lagt tilbake slik det var.', 1); }
      sel = []; if (trekkFor(pi)) return slutt(-1);
      return neste();
    }
    const f = R.sjekkTur(G.bord, G.foer, G.lagt, p.ute, rules.grense);
    if (f) { K.toast(f, 1); return; }
    p.ute = true; G.pass = 0; G.ny = null; G.siste = { pi, hva: 'la', ids: G.lagt.slice() };
    if (!p.rack.length) return slutt(pi);
    neste();
  }
  function hint() {
    if (!minTur()) return;
    const p = cur(), s = R.beste(p.ute ? p.rack : p.rack.filter(x => !R.joker(x))), v = s.reduce((a, x) => a + R.ordne(x).verdi, 0), si = t => K.toast(t, 1);
    if (s.length && (p.ute || v >= rules.grense)) {
      sel = s[0].slice(); render();
      return si('Du kan legge ' + s.map(beskriv).join(' og ') + (p.ute ? '' : ' (' + v + ' poeng)') + '. ' + (s.length > 1 ? 'Den første er merket.' : 'Brikkene er merket.') + ' Trykk på «Legg her» for å legge dem.');
    }
    if (!p.ute) {
      const ute = G.lagt.length ? ' Du har allerede lagt noe: trykk «Angre» hvis du vil ta det tilbake.' : '';
      return si((s.length ? 'Du har ' + s.map(beskriv).join(' og ') + ', men det er bare ' + v + ' poeng. Du trenger ' + rules.grense + ' første gang.' : 'Du har ingen kombinasjon på tre brikker ennå.') + (G.lagt.length ? ute : G.pose.length ? ' Trekk en brikke.' : ' Stå over.'));
    }
    for (const x of sorter(p.rack)) for (const b of G.bord) if (R.ordne(b.concat(x))) { sel = [x]; render(); return si(navn(x)[0].toUpperCase() + navn(x).slice(1) + ' passer rett på en kombinasjon på bordet. Brikken er merket.'); }
    let m = null; try { m = R.maskin({ rack: p.rack, bord: G.bord, ute: true, lvl: 3, grense: 0 }); } catch (_) { }
    if (m) return si('Du kan få lagt ' + m.lagt.map(navn).join(', ') + ' hvis du bygger om på bordet.');
    si(G.lagt.length ? 'Jeg finner ikke mer du kan legge.' : 'Jeg finner ikke noe du kan legge. ' + (G.pose.length ? 'Trekk en brikke.' : 'Stå over.'));
  }

  /* ---------- trykk og dra ---------- */
  function tapBrikke(id) {
    if (!minTur()) return;
    const p = cur(), i = sel.indexOf(id);
    if (i >= 0) { sel.splice(i, 1); return render(); }
    if (p.rack.includes(id)) { sel.push(id); return render(); }
    const s = G.bord[finnSett(id)]; if (!s) return;
    if (sel.length && !s.some(x => sel.includes(x))) return flytt(sel.slice(), { anker: id, paa: id });   // legg det som er merket, på denne kombinasjonen
    const f = kanRore(id); if (f) { K.toast(f, 1); return; }
    sel.push(id); render();
  }
  // Hva ligger under dette punktet? En kombinasjon, tomt bord eller hyllen.
  function treff(x, y, ids) {
    if (!L) return null;
    if (y >= L.hyY) {                                                        // hyllen: foran hvilken brikke?
      const r = L.rack.filter(q => !ids.includes(q.id)); if (!r.length) return { hylle: 1, foran: null };
      const rad = r.reduce((a, q) => Math.abs(q.y + q.h / 2 - y) < Math.abs(a + r[0].h / 2 - y) ? q.y : a, r[0].y), f = r.find(q => q.y === rad && q.x + q.w / 2 > x) || r.find(q => q.y > rad);
      return { hylle: 1, foran: f ? f.id : null };
    }
    if (y < L.y0 - 12) return null;
    const m = L.t * .32;
    for (const s of L.sett) if (x >= s.x - m && x <= s.x + s.w + m && y >= s.y - m * .6 && y <= s.y + s.h + m * .6) {
      const a = s.ids.find(q => !ids.includes(q)), k = Math.max(0, Math.min(s.ids.length - 1, Math.floor((x - s.x) / (s.w / s.ids.length))));
      return a == null ? null : { anker: a, paa: s.ids[k] };
    }
    return { ny: 1 };
  }
  K.peker(stage, e => {
    if (pk && Date.now() - pk.t > 1500 && pk.pid !== e.pointerId) { for (const id of pk.ids) els[id].classList.remove('dra'); pk = null; if (G) render(); }   // et trykk som aldri ble avsluttet, skal ikke låse brettet
    if (pk || !G || !e.target || !e.target.closest || e.target.closest('button')) return;
    const t = e.target.closest('.brT');
    pk = { pid: e.pointerId, id: t ? +t.dataset.id : null, x0: e.clientX, y0: e.clientY, drar: false, ids: [], t: Date.now() };
  }, e => {
    if (!pk || e.pointerId !== pk.pid) return;
    const dx = e.clientX - pk.x0, dy = e.clientY - pk.y0;
    if (!pk.drar) {
      if (pk.id == null || dx * dx + dy * dy < 64 || !live() || dekket()) return;
      const v = seer(), egen = v >= 0 && G.players[v].rack.includes(pk.id);  // egne brikker kan ordnes på hyllen også når det ikke er ens tur
      if (!egen && (!minTur() || kanRore(pk.id))) return;
      pk.drar = true; pk.ids = minTur() && sel.includes(pk.id) ? sel.filter(id => !kanRore(id)) : [pk.id];
      for (const id of pk.ids) els[id].classList.add('dra');
    }
    pk.t = Date.now();
    for (const id of pk.ids) { const el = els[id]; el.style.transform = 'translate3d(' + (el._x + dx) + 'px,' + (el._y + dy - 8) + 'px,0)'; }
  }, (e, avbrutt) => {
    if (!pk || e.pointerId !== pk.pid) return;
    const q = pk, r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; pk = null;
    if (q.drar) {
      for (const id of q.ids) { const el = els[id]; el.classList.remove('dra'); el._x = null; }
      const t = avbrutt ? null : treff(x, y, q.ids);
      if (t && t.hylle) tilHylle(q.ids, t.foran); else if (t && minTur()) flytt(q.ids, t); else render();
    } else if (!avbrutt) {
      if (q.id != null) tapBrikke(q.id);
      else if (sel.length && minTur()) { const t = treff(x, y, sel); if (t && t.hylle) tilHylle(sel.slice(), t.foran); else if (t) flytt(sel.slice(), t); }
    }
  });
  $('brDekke').onclick = () => { if (G) { vist = seer(); render(); } };
  // «Sorter» ordner hyllen. Annethvert trykk etter farge og etter tall.
  $('brSort').onclick = () => { const v = G ? seer() : -1; if (v < 0 || dekket()) return; hylle(v); O[v] = sorter(G.players[v].rack); U.sort = U.sort === 'farge' ? 'tall' : 'farge'; K.lagre(UKEY, U); K.lagre(OKEY, O); render(); };
  $('brHint').onclick = hint;
  $('brAngre').onclick = angre;
  $('brGo').onclick = ferdig;

  /* ---------- tegning ---------- */
  function tekst() {
    if (!live()) return '';
    const p = cur(), s = G.siste, hvem = q => isYou(q) ? 'Du' : q.name;
    let f = '';
    if (s && s.pi !== G.turn && G.players[s.pi]) f = hvem(G.players[s.pi]) + (s.hva === 'la' ? ' la ' + brikker(s.ids.length) : s.hva === 'trakk' ? ' trakk en brikke' : ' sto over') + '. ';
    if (!her(p)) return f + (p.human ? 'Venter på ' + p.name + '.' : p.name + ' tenker …');
    if (dekket()) return f + p.name + ' sin tur.';
    if (sel.length) return 'Trykk på «Legg her» for å lage en ny kombinasjon, eller på en kombinasjon for å legge til der.';
    const du = isYou(p) ? 'Din tur. ' : p.name + ' sin tur. ';
    if (!endret()) return f + du + (!p.ute ? 'Første gang må du legge minst ' + rules.grense + ' poeng med egne brikker.' : G.pose.length ? 'Legg brikker, eller trekk en ny.' : 'Legg brikker, eller stå over.');
    if (!p.ute) { const v = G.bord.filter(b => b.every(x => G.lagt.includes(x))).reduce((a, b) => { const r = R.ordne(b); return a + (r ? r.verdi : 0); }, 0); return 'Første gang: minst ' + rules.grense + ' poeng. Du har lagt ' + v + '.'; }
    if (G.bord.some(b => !R.ordne(b))) return 'Kombinasjoner med gul eller rød kant er ikke gyldige ennå.';
    return G.lagt.length ? 'Trykk «Ferdig» når du er fornøyd.' : 'Du har flyttet på bordet. Legg minst én egen brikke, eller trykk «Angre».';
  }
  function render() {
    if (!G || !els.length) return;
    const P = G.players, over = G.phase === 'over', v = seer(), meg = v >= 0 ? P[v] : null, dk = dekket(), min = minTur();
    stage.classList.toggle('merke', !!U.merke);
    andre.classList.toggle('tett', P.length > 3 && stage.clientWidth < 520); if (!K.anim()) stage.classList.add('nt');
    andre.innerHTML = P.map((p, i) => '<div class="brSp' + (!over && i === G.turn ? ' tur' : '') + '"><b>' + esc(isYou(p) ? 'Du' : p.name) + '</b><i>' + p.rack.length + '</i></div>').join('');
    $('brPose').hidden = false; $('brPose').textContent = 'I posen: ' + G.pose.length;
    msg.textContent = tekst();
    const lagt = min && G.lagt.length, gyldig = lagt && !R.sjekkTur(G.bord, G.foer, G.lagt, cur().ute, rules.grense);
    $('brSort').setAttribute('aria-label', U.sort === 'farge' ? 'Sorter hyllen etter farge' : 'Sorter hyllen etter tall');
    $('brHint').hidden = !B.hint; $('brHint').disabled = !min;
    $('brAngre').disabled = !min || !endret();
    const go = $('brGo'); go.disabled = !min; go.textContent = lagt ? 'Ferdig' : G.pose.length || !live() ? 'Trekk brikke' : 'Stå over'; go.classList.toggle('gold', !!(min && (!lagt || gyldig)));
    K.fitBar('brTop');

    const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
    const pad = 8, barH = bar.offsetHeight, yA = andre.offsetHeight; msg.style.top = yA + 'px'; const hM = msg.offsetHeight;
    // hyllen: så store brikker som det er plass til, på så få rader som mulig
    const rack = meg ? hylle(v) : [], n = rack.length, maksT = Math.min(60, (W - 2 * pad) / 7.4), maksH = (H - barH - yA - hM) * .5;
    // én rad så lenge brikkene får plass i full størrelse, ellers to rader. Først når brikkene ville blitt svært små, kommer en tredje.
    let rader = n <= Math.max(7, Math.floor((W - 2 * pad + 3) / (maksT + 3))) ? 1 : 2, per, tw;
    for (; ; rader++) { per = Math.max(7, Math.ceil(n / rader)); tw = Math.min(maksT, (W - 2 * pad - (per - 1) * 3) / per); if (tw >= 21 || rader >= 4) break; }
    tw = Math.floor(Math.max(16, Math.min(tw, (maksH / rader - 6) / 1.34)));
    const th = Math.round(tw * 1.34), hyH = rader * (th + 6) + 9, hyY = H - barH - hyH;
    $('brHylle').style.top = hyY + 'px'; $('brHylle').style.height = hyH + 'px';
    const dekke = $('brDekke'); dekke.hidden = !dk;
    if (dk) { dekke.style.top = hyY + 'px'; dekke.style.height = hyH + 'px'; dekke.textContent = meg.name + ' sin tur. Trykk her for å se brikkene.'; }
    const plass = new Map(), hy = [];
    for (let r = 0; r < rader; r++) {
      const rad = rack.slice(r * per, (r + 1) * per), x0 = (W - (rad.length * tw + (rad.length - 1) * 3)) / 2;
      rad.forEach((id, c) => { const s = sel.includes(id); hy.push({ id, x: x0 + c * (tw + 3), y: hyY + 8 + r * (th + 6), w: tw, h: th }); plass.set(id, [x0 + c * (tw + 3), hyY + 8 + r * (th + 6) - (s ? 7 : 0), tw, dk ? 'ute' : s ? 'sel' : G.ny && G.ny.pi === v && G.ny.id === id ? 'ny' : '']); });
    }
    // bordet: kombinasjonene legges etter hverandre på rader. Brikkene krympes til alt får plass.
    const y0 = yA + hM + 2, y1 = hyY - 8, lengst = Math.max(3, ...G.bord.map(s => s.length));
    let t = Math.floor(Math.min(tw * .94, 54, (W - 2 * pad) / lengst - 2)), rk, g, rg;
    for (; ; t--) {
      g = Math.max(1, Math.round(t * .06)); rg = Math.round(t * .3); rk = [[]]; let x = 0; const sg = Math.round(t * .55);
      for (const s of G.bord.concat(over ? [] : [null])) { const k = s ? s.length : 2, w = s ? k * t + (k - 1) * g : Math.max(2 * t + g, 64); if (x && x + w > W - 2 * pad) { rk.push([]); x = 0; } rk[rk.length - 1].push({ ids: s, w, x }); x += w + sg; }   // sist: ruten «Legg her», der en ny kombinasjon kan legges
      if (rk.length * Math.round(t * 1.34) + (rk.length - 1) * rg <= y1 - y0 || t <= 13) break;
    }
    const bh = Math.round(t * 1.34), siste = G.siste && G.siste.hva === 'la' && !her(P[G.siste.pi]) ? G.siste.ids : [], mid = !over && her(cur());
    L = { hyY, y0, t, sett: [], rack: hy }; $('brNy').hidden = over;
    let y = y0 + Math.max(0, Math.min(10, (y1 - y0 - (rk.length * bh + (rk.length - 1) * rg)) / 2));
    for (const rad of rk) {
      if (!rad.length) continue;
      const sl = rad[rad.length - 1], off = pad + Math.max(0, (W - 2 * pad - (sl.x + sl.w)) / 2);
      for (const s of rad) {
        if (!s.ids) { const e = $('brNy'); e.style.width = s.w + 'px'; e.style.height = bh + 'px'; e.style.fontSize = Math.max(12, Math.min(17, Math.round(t * .4))) + 'px'; e.style.transform = 'translate3d(' + Math.round(off + s.x) + 'px,' + Math.round(y) + 'px,0)'; continue; }
        const ok = !mid || !!R.ordne(s.ids), kl = ok ? '' : s.ids.length < 3 ? 'ufull' : 'feil';
        L.sett.push({ x: off + s.x, y, w: s.w, h: bh, ids: s.ids });
        s.ids.forEach((id, c) => { const m = sel.includes(id); plass.set(id, [off + s.x + c * (t + g), y - (m ? 5 : 0), t, m ? 'sel' : kl || (siste.includes(id) ? 'sist' : '')]); });
      }
      y += bh + rg;
    }
    // resten er skjult: i posen (ved knappen) eller hos de andre spillerne (ved navnet)
    const sr = stage.getBoundingClientRect(), midt = el => { const r = el.getBoundingClientRect(); return [r.left - sr.left + r.width / 2 - t / 2, r.top - sr.top + r.height / 2 - bh / 2]; };
    const pp = midt($('brGo')); for (const id of G.pose) plass.set(id, [pp[0], pp[1], t, 'ute']);
    P.forEach((p, i) => { if (i === v) return; const q = midt(andre.children[i]); for (const id of p.rack) plass.set(id, [q[0], q[1], t, 'ute']); });
    for (let id = 0; id < 106; id++) { const a = plass.get(id); if (a) sett(els[id], a[0], a[1], a[2], a[3]); else sett(els[id], W / 2, -80, t, 'ute'); }
  }
  const still = f => { stage.classList.add('nt'); f(); requestAnimationFrame(() => requestAnimationFrame(() => { if (K.anim()) stage.classList.remove('nt'); })); };

  /* ---------- regelsiden ---------- */
  const page = $('pg-brrules');
  function renderRules() {
    page.querySelectorAll('[data-br]').forEach(i => { if (i.type === 'radio') i.checked = +i.value === rules.grense; else i.checked = !!rules[i.dataset.br]; });
    page.querySelectorAll('[data-bru]').forEach(i => { i.checked = !!U[i.dataset.bru]; });
    $('brRuleNote').textContent = live() ? 'Kravet til første utlegg gjelder med en gang. Jokere gjelder fra neste runde.' : 'Velg slik dere pleier å spille.';
  }
  page.addEventListener('change', e => {
    const i = e.target;
    if (i.dataset.bru) { U[i.dataset.bru] = i.checked; K.lagre(UKEY, U); if (G) render(); return; }
    if (!i.dataset.br) return;
    rules[i.dataset.br] = i.type === 'radio' ? +i.value : i.checked;
    if (G && !rules.grense) G.players.forEach(p => { p.ute = true; });
    if (G) render();
    save();
  });

  /* ---------- knapper, lagring, inn og ut ---------- */
  $('brNewB').onclick = () => { if (live()) B.spor(); else if (G) newRound(); else B.aapne(); };
  $('brPlB').onclick = () => B.aapne();
  $('brRuleB').onclick = () => B.hjelp();
  $('brOptB').onclick = () => Spill.meny();
  function save() { const v = { rules, stand, start, G }; if (K.nett && K.nett.lagre(KEY, v)) return; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) { } }
  const hel = g => !!g && Array.isArray(g.players) && Array.isArray(g.bord) && Array.isArray(g.pose) && g.players.every(p => Array.isArray(p.rack)) && flat(g.bord).length + g.pose.length + g.players.reduce((a, p) => a + p.rack.length, 0) >= 104;
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) { rules = { ...DEF, ...d.rules }; stand = d.stand || {}; start = d.start || ''; if (hel(d.G)) G = d.G; } } catch (_) { }
  let ro = null;

  Spill.reg({
    id: 'brikker', navn: 'Rummy med brikker', om: 'Tallbrikker i fire farger for 2–4 spillere', type: 'bord', rot: 'brikker', topp: 'brTop', spillere: [2, 4], regler: 'brrules',
    bilde: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 89"><rect width="64" height="89" fill="#22743f"/><g transform="rotate(-9 24 44)"><rect x="6" y="14" width="34" height="46" rx="6" fill="#fffdf6" stroke="#c9bfa8"/><text x="23" y="42" font-family="Arial,sans-serif" font-weight="700" font-size="24" text-anchor="middle" fill="#1466ad">7</text><circle cx="23" cy="50" r="5" fill="none" stroke="#d6cdb8" stroke-width="1.5"/></g><g transform="rotate(8 42 52)"><rect x="25" y="30" width="34" height="46" rx="6" fill="#fffdf6" stroke="#c9bfa8"/><text x="42" y="58" font-family="Arial,sans-serif" font-weight="700" font-size="24" text-anchor="middle" fill="#c21f3a">8</text><circle cx="42" cy="66" r="5" fill="none" stroke="#d6cdb8" stroke-width="1.5"/></g></svg>'),
    flere: 'Dere deler på skjermen. Hyllen med brikker skjules når turen går videre, til neste spiller trykker på den.',
    hjelp: `    <h3>Slik spiller du Rummy med brikker</h3>
    <p>Spillet har 104 brikker med tallene 1–13 i fire farger (blå, oransje, rød og svart), to av hver, og to jokere. Alle får 14 brikker på hyllen sin. Resten ligger i posen. Målet er å bli kvitt alle brikkene først.</p>
    <p><b>Kombinasjoner.</b> Brikker legges på bordet i kombinasjoner på minst tre:</p>
    <p>• <b>Rekke:</b> tall etter hverandre i samme farge, for eksempel blå 5, 6, 7. 1 er lavest og 13 høyest. Etter 13 kommer ingenting.<br>• <b>Gruppe:</b> samme tall i tre eller fire ulike farger, for eksempel tre 9-ere.</p>
    <p><b>Første gang du legger ut</b> må det du legger, være verdt minst 30 poeng til sammen. Hver brikke teller tallet sitt. Du må bruke bare egne brikker, i nye kombinasjoner, og jokeren kan ikke være med. Kravet kan endres til 40, 50 eller ingen under Regler.</p>
    <p><b>Senere</b> kan du også legge brikker til det som ligger på bordet, og bygge om: del en rekke, ta en brikke ut av en gruppe, flytt brikker mellom kombinasjoner. Du må legge minst én brikke fra hyllen, og når du trykker «Ferdig», må alt på bordet være gyldige kombinasjoner. Brikker som lå på bordet, må bli liggende på bordet.</p>
    <p><b>Kan eller vil du ikke legge?</b> Trykk «Trekk brikke». Da får du én brikke fra posen, og turen går videre.</p>
    <p><b>Jokeren</b> kan stå for hvilken som helst brikke. Den kan ikke brukes i det første utlegget, bare fra turen etter. Ligger det en joker på bordet, og du har brikken den står for, kan du bytte: merk brikken din og trykk på jokeren (eller dra brikken oppå den). Brikken tar plassen, og jokeren blir løs. Den må du legge ut igjen i samme tur, i en kombinasjon. Dette kan du gjøre når du har lagt ut første gang.</p>
    <h3>Slik flytter du brikker</h3>
    <p><b>Trykk:</b> trykk på brikkene du vil legge, så de får gul kant. Trykk så på ruten «Legg her» (eller et tomt sted på bordet) for å lage en ny kombinasjon, eller på en kombinasjon for å legge dem til der. Trykk på hyllen for å ta tilbake en brikke du har lagt i denne turen.</p>
    <p><b>Dra:</b> du kan også dra en brikke dit du vil ha den.</p>
    <p>Gul kant rundt en kombinasjon betyr at den mangler brikker. Rød kant betyr at den ikke er gyldig. «Angre» legger alt tilbake slik det var da turen din startet.</p>
    <p><b>Hyllen din</b> står i den rekkefølgen du trakk brikkene. Dra en brikke for å flytte den dit du vil ha den, også mens de andre spiller. «Sorter» ordner hele hyllen: annethvert trykk etter farge og etter tall.</p>
    <h3>Poeng</h3>
    <p>Runden er over når noen har tom hylle. De andre får minus for brikkene de har igjen: hver brikke teller tallet sitt, og en joker teller 30. Vinneren får summen av de andres minuspoeng.</p>
    <p>Hvert spill står for seg selv. Når dere har spilt minst to, kan dere åpne «Sammenlagt» i resultatet og se seire og poeng til sammen, for eksempel for å spille best av tre.</p>
    <p>Blir posen tom, spiller dere videre til ingen kan legge mer. Da vinner den som har lavest sum igjen.</p>
`,
    enter() {
      build();
      if (!ro && window.ResizeObserver) { ro = new ResizeObserver(() => { if (G) still(render); }); ro.observe(stage); }
      if (live()) { sel = []; pk = null; still(render); schedule(); }
      else { G = null; els.forEach(e => sett(e, e._x || 0, e._y || 0, e._w || 30, 'ute')); andre.innerHTML = ''; msg.textContent = ''; $('brNy').hidden = true; $('brPose').hidden = true; $('brDekke').hidden = true; ['brHint', 'brAngre', 'brGo'].forEach(i => { $(i).disabled = true; }); $('brGo').textContent = 'Trekk brikke'; B.aapne(); }
    },
    leave() { clearTimeout(aiT); pk = null; },
    live, newRound, render() { if (G) render(); },
    // Spill på nett: stillingen kom fra en annen enhet
    stilling: () => G,
    nettInn(d, nySlutt) {
      clearTimeout(aiT); pk = null; rules = { ...DEF, ...d.rules }; stand = d.stand || {}; start = d.start || ''; G = d.G;
      sel = sel.filter(id => her(cur()) && (cur().rack.includes(id) || finnSett(id) >= 0));
      build(); render(); schedule(); if (nySlutt) showEnd();
    },
    has: () => !!G,
    level(seat, v) { const q = live() && G.players.find(p => p.seat === seat); if (q) { q.lvl = v; save(); } },
    rename(seat, name, human) { const q = live() && G.players.find(p => p.seat === seat); if (q && q.human === human) { q.name = name; render(); save(); } },
    repaint() { if (G && els.length) render(); }
  });
})();
