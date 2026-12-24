// Felles motor for kabaler: kort på bordet, trykk og dra, angre, tid, historikk, nivåer, statistikk og seiersvindu.
// Motoren kjenner ingen spilleregler. Hvert spill gir den et regelobjekt:
//   start(kort, valg) → stilling            utdeling
//   vunnet(s), poeng?(s)                    er spillet ferdig?
//   legg(s, W, H, fi) → { r, kort, ruter }  hvor alt ligger, i piksler (r = { cw, ch, h })
//   dra(s, id) → [kort] eller null          hvilke kort følger med når dette dras
//   maal(s, ids) → [{ til, vekt }]          hvor kan de slippes, beste først ('k12' = på kort 12, 'x…' = en rute)
//   flytt(s, ids, til)                      utfører flyttingen
//   trykk?(s, id|rute) → funksjon | null    egne trykk (for eksempel bunken)
//   tips(s) → { ids, til, tekst } | null
//   auto?(s) → funksjon | null              neste trekk når resten går av seg selv
(function () {
  'use strict';
  const S = window.Spill, { $, anim, snd, audio, toast } = S;
  const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const ALF = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  // Samme nummer gir alltid samme stokking: nummeret er spillets ID.
  S.kortstokk = seed => {
    let a = seed >>> 0; const d = [...Array(52).keys()];
    const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  };
  // Strålesøk: leter fram en vei til seier fra stillingen nå, så tipset faktisk leder et sted. Spillet gir reglene.
  // o: { barn(s) → [[trekk, ny stilling]], nokkel(s), verdi(s) (lavest er best), vunnet(s), bredder, dybde }
  // Gir en funksjon s → { trekk, n } eller null. Hele veien huskes, så neste tips på samme vei kommer med en gang.
  S.veiviser = o => {
    let plan = new Map();
    let frist = 0;
    const let1 = (start, bredde) => {
      let lag = [{ s: start, k: o.nokkel(start) }]; const sett = new Set([lag[0].k]);
      for (let d = 0; d < o.dybde && lag.length; d++) {
        if (Date.now() > frist) return null;
        const ny = [];
        for (const q of lag) for (const [m, s] of o.barn(q.s)) {
          const k = o.nokkel(s); if (sett.has(k)) continue; sett.add(k); const x = { s, k, m, far: q, v: 0 };
          if (o.vunnet(s)) { const p = new Map(); let n = 1; for (let y = x; y.far; y = y.far) p.set(y.far.k, { trekk: y.m, n: n++ }); return p; }
          x.v = o.verdi(s); ny.push(x);
        }
        ny.sort((a, b) => a.v - b.v); lag = ny.slice(0, bredde);
      }
      return null;
    };
    return s => { const k = o.nokkel(s); if (plan.has(k)) return plan.get(k); frist = Date.now() + 3000; for (const b of o.bredder) { const p = let1(s, b); if (p) { plan = p; return p.get(k); } } return null; };
  };
  const gid = seed => { let n = seed >>> 0, t = ''; for (let i = 0; i < 7; i++) { t = ALF[n % 34] + t; n = Math.floor(n / 34); } return t.slice(0, 3) + '-' + t.slice(3); };
  const NIV = ['Blandet', 'Lett', 'Ganske lett', 'Middels', 'Vanskelig', 'Svært vanskelig'];

  // cfg: { id, navn, om, kort, regler, valg: {…standard}, reglerHTML, reglerSub(valg), hjelp, nivaa(valg) → [{ m:[fra,til], d:'frø36.trekk …' }×5], variant(valg) → tekst, nivTekst, tilfeldigTekst }
  S.solo = cfg => {
    const id = cfg.id, R = cfg.regler, KEY = id + '-v1', p = x => id + '-' + x;
    const B = (i, ik, navn, kort, gull) => '<button id="' + p(i) + '" type="button" aria-label="' + navn + '"' + (gull ? ' class="gold"' : '') + '><svg viewBox="0 0 24 24">' + ik + '</svg><span class="lg">' + navn + '</span><span class="sm">' + kort + '</span></button>';
    const X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    S.html('<div id="' + p('flate') + '" class="spill solo"><header id="' + p('topp') + '" class="tbar"><div class="ttl"><h1>' + cfg.navn + '</h1><span class="cgrp">'
      + '<span class="chip" aria-label="Tid"><svg class="ci" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.500 2M9.500 2h5"/></svg><span class="lb">Tid</span><b id="' + p('tid') + '">0:00</b></span>'
      + '<span class="chip" aria-label="Trekk"><svg class="ci" viewBox="0 0 24 24"><path d="M4 9h13l-3.500-3.500M20 15H7l3.500 3.500"/></svg><span class="lb">Trekk</span><b id="' + p('trekk') + '">0</b></span></span>'
      + '<span class="chip" id="' + p('merke') + '" hidden></span></div><nav class="tnav" aria-label="' + cfg.navn + '">'
      + B('ny', '<rect x="4" y="3" width="11" height="15" rx="2"/><path d="M9.500 7.500v6M6.500 10.500h6M18 7l2 .6-3 12-7-1.800"/>', 'Nytt spill', 'Nytt', true)
      + B('angre', '<path d="M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3"/>', 'Angre', 'Angre') + B('tips', '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.600 10.800c.6.500.9 1.200.9 2v.2h5.400v-.2c0-.8.3-1.500.9-2A6 6 0 0 0 12 3z"/>', 'Tips', 'Tips')
      + B('meny', '<path d="M4 7h16M4 12h16M4 17h16"/>', 'Meny', 'Meny') + '</nav></header><div class="soloflate" id="' + p('bord') + '"></div></div>',
      '<div class="modal" id="' + p('nydlg') + '" hidden><div class="box" role="dialog" aria-modal="true"><h2>Nytt spill</h2><p class="note" id="' + p('advarsel') + '">Spillet du holder på med blir avsluttet.</p><div class="stackb"><button id="' + p('omigjen') + '" type="button" class="alt">Start dette spillet på nytt</button><button id="' + p('tidl') + '" type="button" class="alt">Velg et tidligere spill</button></div><p class="note" id="' + p('denne') + '" style="margin-top:14px"></p><h3>Vanskelighetsgrad</h3><div class="lvls ' + p('niv') + '"></div><div class="row foot"><button id="' + p('avbryt') + '" type="button" class="alt">Avbryt</button><button id="' + p('start') + '" type="button">Start nytt spill</button></div></div></div>'
      + '<div class="modal" id="' + p('nulldlg') + '" hidden><div class="box" role="dialog" aria-modal="true"><h2>Nullstille statistikken?</h2><p>Alle spill, seire og rekorder i ' + cfg.navn + ' slettes. Dette kan ikke angres.</p><div class="row"><button id="' + p('nullja') + '" type="button">Ja, nullstill</button><button id="' + p('nullnei') + '" type="button" class="alt">Avbryt</button></div></div></div>'
      + '<div class="modal" id="' + p('seier') + '" data-fast hidden><div class="box seierboks" role="dialog" aria-modal="true"><div class="mhead"><h2>Gratulerer!</h2><button type="button" class="mx" id="' + p('lukk') + '" aria-label="Lukk">' + X + '</button></div><div class="suits"><span class="k">&#9824;&#xFE0E;</span><span class="r">&#9829;&#xFE0E;</span><span class="r">&#9830;&#xFE0E;</span><span class="k">&#9827;&#xFE0E;</span></div><p id="' + p('seiertxt') + '"></p><div class="big3" id="' + p('tall') + '"></div><p class="rekord" id="' + p('rekord') + '"></p><div class="row"><button id="' + p('nytt2') + '" type="button">Nytt spill</button><button id="' + p('igjen2') + '" type="button" class="alt">Spill samme spill igjen</button></div></div></div>');
    if (cfg.reglerHTML) S.side(id, { id: p('regler'), t: 'Regler', regler: true, ikon: S.IKON.regler, html: cfg.reglerHTML + '<h3>Vanskelighetsgrad</h3><p class="note" style="margin:0 0 8px">' + cfg.nivTekst + '</p><div class="lvls ' + p('niv') + '"></div><div class="ventende" id="' + p('vent') + '"><p class="note" style="margin:0 0 10px">Endringene gjelder fra neste spill.</p><button id="' + p('bruk') + '" type="button">Start nytt spill med disse valgene</button></div>', sub: () => cfg.reglerSub(valg) + ', ' + NIV[nivNaa()].toLowerCase(), aapne: () => { side(); tegnNiv(); } });
    S.side(id, { id: p('hist'), t: 'Tidligere spill', ikon: S.IKON.hist, html: '<p class="note">Hvert spill har sin egen ID. Spiller du det igjen, får du nøyaktig samme kort.</p><div class="seg nw" id="' + p('filter') + '">' + [['alle', 'Alle'], ['vunnet', 'Vunnet'], ['ikke', 'Ikke vunnet']].map(([v, t], i) => '<label><input type="radio" name="' + p('hf') + '" value="' + v + '"' + (i ? '' : ' checked') + '><span>' + t + '</span></label>').join('') + '</div><div id="' + p('liste') + '"></div>', sub: () => H.length ? H.length + ' spill du kan prøve igjen' : 'Spill det samme spillet på nytt', aapne: () => tegnHist() });
    S.side(id, { id: p('stat'), t: 'Statistikk', ikon: S.IKON.stat, html: '<table class="stats"><tbody id="' + p('tabell') + '"></tbody></table><div class="row"><button id="' + p('null') + '" type="button" class="alt">Nullstill statistikk</button></div>', aapne: () => tegnStat() });
    S.side(id, { id: p('hjelp'), t: 'Slik spiller du ' + cfg.navn.toLowerCase(), navn: 'Slik spiller du', ikon: S.IKON.hjelp, html: cfg.hjelp });

    /* ---------- lagret tilstand ---------- */
    let valg = { ...cfg.valg }, lvl = 0, G = null, U = [], H = [], st = blank(), els = [], ruter = {}, startet = false, L = null, valgt = null, busy = false, autoT = 0;
    function blank() { return { spilt: 0, vunnet: 0, faerrest: 0, raskest: 0, rad: 0, flest: 0 }; }
    const lagre = () => S.lagre(KEY, { valg, lvl, G, U, H, st });
    (function () { const d = S.hent(KEY); if (!d) return; for (const k in valg) if (d.valg && k in d.valg) valg[k] = d.valg[k]; lvl = d.lvl || 0; G = d.G; U = d.U || []; H = d.H || []; st = { ...blank(), ...d.st }; })();
    const bord = $(p('bord'));

    /* ---------- nivåer ---------- */
    const lister = v => cfg.nivaa(v) || [];
    const lesNiv = o => o.d.split(' ').map(x => { const [a, b] = x.split('.'); return [parseInt(a, 36), +b]; });
    // Hva vet vi om dette spillet? → [nivå, trekk]
    function info(seed, v) { const l = lister(v); for (let i = 0; i < l.length; i++) for (const [a, m] of lesNiv(l[i])) if (a === seed) return [i + 1, m]; return null; }
    const infoTekst = (seed, v) => { const i = info(seed, v); return i ? (lister(v).length > 1 ? NIV[i[0]] + ', kan' : 'Kan') + ' løses på ' + i[1] + ' trekk' : ''; };
    // Noen varianter har bare én samlet liste. Da gjelder ikke nivået.
    const nivNaa = () => lister(valg).length > 1 ? lvl : 0;
    function trekkSeed() {
      const l = lister(valg), n = nivNaa(); if (!l.length || (!n && cfg.tilfeldig(valg))) return S.tilfeldig(4294967295);
      const a = lesNiv(l[n ? n - 1 : S.tilfeldig(l.length)]), sist = H.slice(0, 60).map(h => h.s), ny = a.filter(x => !sist.includes(x[0]));
      const b = ny.length ? ny : a; return b[S.tilfeldig(b.length)][0];
    }
    function tegnNiv() {
      const l = lister(valg), nn = nivNaa(), en = l.length < 2;
      document.querySelectorAll('.' + p('niv')).forEach((d, j) => { d.innerHTML = NIV.slice(0, en ? 1 : 6).map((n, i) => '<label><input type="radio" name="' + p('niv' + j) + '" value="' + i + '"' + (i === nn ? ' checked' : '') + '><span><b>' + n + '</b><small>' + (i ? (l[i - 1] ? l[i - 1].m[0] === l[i - 1].m[1] ? l[i - 1].m[0] + ' trekk' : l[i - 1].m[0] + '–' + l[i - 1].m[1] + ' trekk' : '') : 'alle nivåer') + '</small></span></label>').join(''); });
      if ($(p('vent'))) $(p('vent')).hidden = !G || G.vunnet || !(JSON.stringify(G.valg) !== JSON.stringify(valg) || nn && (info(G.seed, G.valg) || [0])[0] !== nn);
    }
    function side() { const s = $('pg-' + p('regler')); if (!s) return; s.querySelectorAll('input[data-v]').forEach(i => { const v = valg[i.dataset.v]; i.checked = i.type === 'radio' ? String(v) === i.value : !!v; }); }
    if ($('pg-' + p('regler'))) $('pg-' + p('regler')).addEventListener('change', e => {
      const i = e.target; if (!i.dataset.v) return;
      valg[i.dataset.v] = i.type === 'radio' ? (typeof cfg.valg[i.dataset.v] === 'number' ? +i.value : i.value) : i.checked;
      if (G && !G.trekk && !G.vunnet) {
        const l = lister(valg), sjekket = l.length && (nivNaa() || !cfg.tilfeldig(valg));
        G.valg = { ...valg }; if (sjekket && !info(G.seed, valg)) G.seed = trekkSeed();
        G.s = R.start(S.kortstokk(G.seed), G.valg); U = []; valgt = null; drag = null; tegn();
      }
      side(); tegnNiv(); lagre();
    });
    document.addEventListener('change', e => { const i = e.target; if (i.name && i.name.indexOf(p('niv')) === 0) { lvl = +i.value; tegnNiv(); lagre(); } });

    /* ---------- nytt spill, angre, slutt ---------- */
    function slutt(vant) {                                                  // skriv spillet inn i historikk og statistikk
      const h = H.find(x => x.s === G.seed && JSON.stringify(x.v) === JSON.stringify(G.valg)) || { s: G.seed, v: G.valg, n: 0, w: 0, t: 0, m: 0 };
      h.n++; if (vant) { h.w++; if (!h.m || G.trekk < h.m) h.m = G.trekk; if (!h.t || G.tid < h.t) h.t = Math.max(1, Math.floor(G.tid)); }
      h.d = Date.now(); H = [h].concat(H.filter(x => x !== h)).slice(0, 200);
      st.spilt++; if (vant) { st.vunnet++; st.rad++; st.flest = Math.max(st.flest, st.rad); } else st.rad = 0;
    }
    function ny(seed, v) {
      if (G && G.trekk && !G.vunnet) slutt(false);
      ['nydlg', 'seier'].forEach(x => S.hide(p(x))); S.hide('setm'); clearTimeout(autoT); busy = false; valgt = null; drag = null;
      G = { seed: seed == null ? trekkSeed() : seed, valg: { ...(v || valg) }, trekk: 0, tid: 0, vunnet: false }; G.s = R.start(S.kortstokk(G.seed), G.valg); U = [];
      bord.classList.add('nt'); els.forEach(e => { sett(e, Math.round(bord.clientWidth / 2), -Math.round(bord.clientHeight * .4)); e.style.opacity = ''; }); void bord.offsetWidth; bord.classList.remove('nt');
      if (anim()) { const l = lagLegg(); l.kort.slice().sort((a, b) => a.z - b.z).forEach((k, i) => { els[k.id].style.transitionDelay = i * 14 + 'ms'; }); setTimeout(() => els.forEach(e => { e.style.transitionDelay = ''; }), 1300); }
      tegn(); lagre(); if (anim()) setTimeout(() => snd('flip'), 250);
    }
    function gjor(f, lyd) {
      if (busy && !f.auto) return; U.push(JSON.stringify(G.s)); if (U.length > 400) U.shift();
      f(G.s); G.trekk++; valgt = null; snd(lyd || 'place'); tegn(); lagre(); etter();
    }
    function etter() {
      if (R.vunnet(G.s)) { vant(); return; }
      if (R.auto && S.naa() === def) { const f = R.auto(G.s); if (f) { busy = true; f.auto = 1; autoT = setTimeout(() => gjor(f, 'found'), anim() ? 85 : 20); return; } }
      busy = false;
    }
    function vant() {
      busy = false; G.vunnet = true; const r = [], t = Math.max(1, Math.floor(G.tid));
      if (!st.faerrest || G.trekk < st.faerrest) { if (st.vunnet) r.push('Ny rekord: færrest trekk!'); st.faerrest = G.trekk; }
      if (!st.raskest || t < st.raskest) { if (st.vunnet) r.push('Ny rekord: raskeste seier!'); st.raskest = t; }
      slutt(true); lagre(); snd('win');
      if (anim()) els.forEach((e, i) => { if (e.style.opacity !== '0') setTimeout(() => { e.classList.add('land'); setTimeout(() => e.classList.remove('land'), 520); }, (i % 13) * 45 + Math.floor(i / 13) * 90); });
      const i = info(G.seed, G.valg);
      $(p('seiertxt')).textContent = cfg.seier(G.s, G.valg) + (i ? ' Spillet kan løses på ' + i[1] + ' trekk.' : '');
      $(p('tall')).innerHTML = '<div><b>' + G.trekk + '</b><small>Trekk</small></div><div><b>' + fmt(t) + '</b><small>Tid</small></div>'; $(p('rekord')).textContent = r.join(' ');
      setTimeout(() => { if (G.vunnet && S.aktiv === id) S.show(p('seier')); }, anim() ? 1300 : 50);
    }
    function angre() { if (busy || !U.length || G.vunnet) return; drag = null; G.s = JSON.parse(U.pop()); G.trekk++; valgt = null; snd('flip'); tegn(); lagre(); }

    /* ---------- tegne ---------- */
    // Kortene flyttes med «translate» der nettleseren kan det (jevnere på eldre iPad), ellers med left/top.
    const SKYV = !!(window.CSS && CSS.supports && CSS.supports('translate', '1px 2px'));
    const sett = SKYV ? (e, x, y) => { e.style.translate = x + 'px ' + y + 'px'; } : (e, x, y) => { e.style.left = x + 'px'; e.style.top = y + 'px'; };
    function bygg() { for (let i = 0; i < 52; i++) { const d = document.createElement('div'); d.className = 'c down'; d.dataset.id = i; bord.appendChild(d); els.push(d); } S.paint(els); }
    const lagLegg = () => R.legg(G.s, bord.clientWidth, bord.clientHeight, S.fiOf);
    function tegn() {
      if (!G || S.aktiv !== id || !bord.clientWidth) return;
      L = lagLegg(); const r = L.r, fi = S.fiOf(r.cw);
      const maal = '--cw:' + r.cw + 'px;--ch:' + r.ch + 'px;--fi:' + fi + 'px;--r:' + Math.round(r.cw * .07) + 'px'; if (bord._maal !== maal) { bord._maal = maal; bord.style.cssText = maal; }
      const brukt = {};
      for (const q of L.ruter) {
        brukt[q.id] = 1; let e = ruter[q.id]; if (!e) { e = ruter[q.id] = document.createElement('div'); e.dataset.r = q.id; bord.insertBefore(e, bord.firstChild); }
        e.className = 'slot ' + (q.cls || ''); e.innerHTML = q.html || ''; e.style.left = q.x + 'px'; e.style.top = q.y + 'px'; e.setAttribute('aria-label', q.navn || '');
      }
      for (const k in ruter) if (!brukt[k]) { ruter[k].remove(); delete ruter[k]; }
      const sett_ = {}, mm = valgt ? R.maal(G.s, valgt).map(m => m.til) : [];
      for (const k of L.kort) {
        sett_[k.id] = 1; const e = els[k.id]; sett(e, k.x, k.y); e.style.zIndex = k.z; e.style.opacity = k.borte ? '0' : ''; e.style.pointerEvents = k.borte ? 'none' : ''; e._x = k.x; e._y = k.y; e._z = k.z;
        e.className = 'c' + (k.opp ? '' : ' down') + (k.dekket ? ' cov' : '') + (k.laast ? ' laast' : '') + (valgt && valgt.includes(k.id) ? ' sel' : '') + (mm.includes('k' + k.id) ? ' maal' : '') + (drag && drag.on && drag.ids.includes(k.id) ? ' drag' : '');
      }
      els.forEach((e, i) => { if (!sett_[i]) { e.style.opacity = '0'; e.style.pointerEvents = 'none'; } });
      for (const k in ruter) ruter[k].classList.toggle('glow', mm.includes('x' + k));
      $(p('trekk')).textContent = G.trekk; $(p('tid')).textContent = fmt(G.tid); $(p('angre')).disabled = !U.length || G.vunnet;
      const m = cfg.merke && cfg.merke(G.s, G.valg), mk = $(p('merke')); mk.hidden = !m; if (m) { mk.innerHTML = '<span class="lang">' + m[0] + '</span><span class="kort">' + m[1] + '</span>'; mk.setAttribute('aria-label', m[0]); }
      document.body.classList.toggle('noanim', !anim()); S.fitBar(p('topp'));
    }

    /* ---------- trykk og dra ---------- */
    let drag = null;
    const nei = i => { if (!anim()) return; const e = els[i]; e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); setTimeout(() => e.classList.remove('nope'), 400); snd('nope'); };
    function trykk(ref, i) {                                                // ref: 'k12' eller 'x<rute>'
      if (busy || !G || G.vunnet) return; audio();
      if (valgt) {
        if (i != null && valgt.includes(i)) { valgt = null; tegn(); return; }
        const m = R.maal(G.s, valgt).find(x => x.til === ref); if (m) { const v = valgt; gjor(s => R.flytt(s, v, m.til), m.lyd); return; }
      }
      const f = R.trykk && R.trykk(G.s, ref); if (f) { if (typeof f === 'string') { valgt = null; tegn(); toast(f); } else gjor(f, f.lyd || 'flip'); return; }
      if (i == null) { valgt = null; tegn(); return; }
      const ids = R.dra(G.s, i); if (!ids) { valgt = null; tegn(); nei(i); const h = R.hvorfor && R.hvorfor(G.s, i); if (h) toast(h); return; }
      if (cfg.direkte(G.valg)) {                                            // ett trykk flytter kortet dit det passer best
        const m = R.maal(G.s, ids)[0]; if (m) gjor(s => R.flytt(s, ids, m.til), m.lyd); else { nei(i); }
        return;
      }
      valgt = ids; tegn();
    }
    const ned = e => {
      if (busy || drag || !G || G.vunnet || (e.button != null && e.button > 0)) return;
      const c = e.target.closest('.c'), r = e.target.closest('.slot');
      const i = c ? +c.dataset.id : null; drag = { pid: e.pointerId, i, ref: c ? 'k' + i : r ? 'x' + r.dataset.r : '', ids: c ? R.dra(G.s, i) : null, x: e.clientX, y: e.clientY, on: false };
    };
    const treff = d => {                                                    // hvilket lovlig mål dekker kortet mest av?
      const a = els[d.ids[0]], r = L.r, x = a._x + d.dx, y = a._y + d.dy; let best = null, bs = r.cw * r.ch * .08;
      for (const m of d.maal) {
        const k = m.til[0] === 'k' ? els[+m.til.slice(1)] : ruter[m.til.slice(1)]; if (!k) continue;
        const kort = m.til[0] === 'k', kx = kort ? k._x : parseFloat(k.style.left), ky = kort ? k._y : parseFloat(k.style.top), w = Math.min(x, kx) + r.cw - Math.max(x, kx), h = Math.min(y, ky) + r.ch * 1.35 - Math.max(y, ky);
        if (w > 0 && h > 0 && w * h > bs) { bs = w * h; best = m; }
      }
      return best;
    };
    const flyttes = e => {
      const d = drag; if (!d || e.pointerId !== d.pid || !d.ids) return; d.dx = e.clientX - d.x; d.dy = e.clientY - d.y;
      if (!d.on) { if (d.dx * d.dx + d.dy * d.dy < 64) return; d.on = true; valgt = null; d.maal = R.maal(G.s, d.ids); tegn(); }
      d.ids.forEach((i, k) => { const q = els[i]; q.classList.add('drag'); q.style.zIndex = 3000 + k; sett(q, q._x + d.dx, q._y + d.dy); });
      const t = treff(d); els.forEach((q, i) => q.classList.toggle('maal', !!t && t.til === 'k' + i)); for (const k in ruter) ruter[k].classList.toggle('glow', !!t && t.til === 'x' + k);
    };
    const ferdig = (e, avbryt) => {
      const d = drag; if (!d || e.pointerId !== d.pid) return; drag = null;
      if (!d.on) { if (!avbryt && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) trykk(d.ref, d.i); return; }
      let t = !avbryt && !busy && G && !G.vunnet && treff(d);
      if (t) { const ids = R.dra(G.s, d.i); t = ids && ids.join() === d.ids.join() && R.maal(G.s, ids).find(m => m.til === t.til); }   // stillingen kan ha endret seg mens kortet ble holdt
      if (t) gjor(s => R.flytt(s, d.ids, t.til), t.lyd); else tegn();
    };
    S.peker(bord, ned, flyttes, ferdig);

    function tips() {
      if (busy || !G || G.vunnet) return; const g = G, s = JSON.stringify(G.s); toast('Leter …');
      setTimeout(() => { if (G === g && !busy && JSON.stringify(G.s) === s) visTips(R.tips(G.s)); }, 40);
    }
    function visTips(t) {
      if (!t) { toast(U.length ? 'Ingen flere trekk. Prøv å angre, eller start spillet på nytt.' : 'Ingen trekk å gjøre.'); return; }
      valgt = null; tegn(); const e = t.ids.map(i => els[i]); if (t.til) e.push(t.til[0] === 'k' ? els[+t.til.slice(1)] : ruter[t.til.slice(1)]);
      e.forEach(q => { if (q) { q.classList.add('hint'); setTimeout(() => q.classList.remove('hint'), 1900); } }); if (t.tekst) toast(t.tekst);
    }

    /* ---------- historikk og statistikk ---------- */
    let filter = 'alle';
    function tegnHist() {
      const l = H.filter(h => filter === 'alle' || (filter === 'vunnet') === (h.w > 0)).slice(0, 60);
      $(p('liste')).innerHTML = l.map((h, i) => { const n = infoTekst(h.s, h.v); return '<div class="hrow' + (G && G.seed === h.s ? ' cur' : '') + '"><div class="hhead"><b>' + gid(h.s) + '</b><span>' + new Date(h.d).toLocaleDateString('no', { day: 'numeric', month: 'short' }) + '</span></div><div class="hmeta">' + [cfg.variant(h.v), n].filter(Boolean).join(' · ') + '</div><div class="hmeta">Spilt ' + h.n + (h.n === 1 ? ' gang' : ' ganger') + (h.w ? ', vunnet ' + h.w + '. Beste: ' + h.m + ' trekk, ' + fmt(h.t) : ', ikke vunnet ennå') + '</div><button type="button" class="alt" data-h="' + H.indexOf(h) + '">Spill dette igjen</button></div>'; }).join('') || '<p class="note">Ingen spill å vise ennå.</p>';
    }
    $(p('liste')).addEventListener('click', e => { const b = e.target.closest('button[data-h]'); if (b) { const h = H[+b.dataset.h]; ny(h.s, h.v); } });
    $(p('filter')).addEventListener('change', e => { filter = e.target.value; tegnHist(); });
    function tegnStat() {
      $(p('tabell')).innerHTML = [['Spill', st.spilt], ['Vunnet', st.vunnet], ['Vinnprosent', st.spilt ? Math.round(100 * st.vunnet / st.spilt) + ' %' : '–'], ['Færrest trekk', st.faerrest || '–'], ['Raskeste seier', st.raskest ? fmt(st.raskest) : '–'], ['Seire på rad nå', st.rad], ['Flest seire på rad', st.flest]].map(([a, b]) => '<tr><td>' + a + '</td><td>' + b + '</td></tr>').join('');
    }

    /* ---------- knapper ---------- */
    $(p('meny')).onclick = () => S.meny(); $(p('angre')).onclick = angre; $(p('tips')).onclick = tips;
    $(p('ny')).onclick = () => { $(p('advarsel')).hidden = !(G.trekk && !G.vunnet); const n = infoTekst(G.seed, G.valg); $(p('denne')).textContent = 'Dette spillet: ' + gid(G.seed) + (cfg.variant(G.valg) ? ' · ' + cfg.variant(G.valg) : '') + (n ? ' · ' + n : ''); tegnNiv(); S.show(p('nydlg')); };
    $(p('start')).onclick = () => ny(); $(p('avbryt')).onclick = () => S.hide(p('nydlg')); $(p('omigjen')).onclick = () => ny(G.seed, G.valg);
    $(p('tidl')).onclick = () => { S.hide(p('nydlg')); S.meny(p('hist')); }; if ($(p('bruk'))) $(p('bruk')).onclick = () => ny();
    $(p('null')).onclick = () => S.show(p('nulldlg')); $(p('nullnei')).onclick = () => S.hide(p('nulldlg')); $(p('nullja')).onclick = () => { st = blank(); lagre(); S.hide(p('nulldlg')); tegnStat(); };
    $(p('lukk')).onclick = () => S.hide(p('seier')); $(p('nytt2')).onclick = () => ny(); $(p('igjen2')).onclick = () => ny(G.seed, G.valg);
    setInterval(() => { if (S.aktiv !== id || !G || G.vunnet || !G.trekk || document.hidden || document.querySelector('.modal:not([hidden])')) return; G.tid++; $(p('tid')).textContent = fmt(G.tid); if (G.tid % 10 === 0) lagre(); }, 1000);
    let ro = null;
    const still = f => { bord.classList.add('nt'); f(); void bord.offsetWidth; bord.classList.remove('nt'); };
    const def = S.reg({
      id, navn: cfg.navn, om: cfg.om, kort: cfg.kort, type: 'solo', rot: p('flate'), topp: p('topp'), regelobjekt: R,
      enter() {
        if (!startet) { startet = true; bygg(); if (window.ResizeObserver) { ro = new ResizeObserver(() => { if (G && S.aktiv === id) still(tegn); }); ro.observe(bord); } }
        let ok = false;
        if (G && G.s) { try { busy = false; still(tegn); if (!G.vunnet) etter(); ok = true; } catch (_) { G = null; U = []; bord.classList.remove('nt'); } }
        if (!ok) ny();
      },
      leave() { clearTimeout(autoT); busy = false; valgt = null; drag = null; ['nydlg', 'nulldlg', 'seier'].forEach(x => S.hide(p(x))); lagre(); },
      repaint() { if (!startet) return; S.paint(els); tegn(); },
      innstillinger() { side(); tegnNiv(); }
    });
    // til automatiske tester
    def.test = { get G() { return G; }, ny, gjor, get busy() { return busy; } };
    return def;
  };
})();
