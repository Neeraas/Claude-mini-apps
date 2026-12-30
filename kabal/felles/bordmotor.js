// Felles motor for bordspill: plasser rundt bordet, hender, animasjoner, trykk og dra, meldinger. Kjenner ingen spilleregler.
// Spillet gir den et oppsett (cfg) med det den trenger å vite:
//   G()                       stillingen: { players: [{ name, human, lvl, seat, hand, act }], turn, phase }
//   aktiv()                   hvem kan gjøre noe nå (nummer, -1 = ingen)
//   ordne(p) → [kort|null]    rekkefølgen på hånden, null = mellomrom
//   klasse(id, p, min)        uthevet, dempet eller valgt kort på hånden
//   haug(p) → [kort]          kort spilleren har tatt inn (bare hvis cfg.harHaug)
//   midt(L, legg)             tegner midten av bordet og gir tilbake ledige felter til hint
//   knapper(p, pi, on), hint(p), trykk(ref), knapp(a, data), dra(id), slipp(ids, x, y)
//   turTekst()                egen tekst i «hvem har tur»-merket øverst (tom tekst = den vanlige), bare hvis spillet trenger det
//   antKort                   antall kort på bordet hvis det ikke er 52 (to kortstokker og jokere: nr 52–103 er kortene en gang til, 104+ er jokere)
(function () {
  'use strict';
  const S = window.Spill, $ = S.$, ORDER = ['bottom', 'left', 'top', 'right'], ROT = { bottom: 0, left: 90, top: 180, right: -90 }, ROW = .52;
  // Plassen en spiller har hos verten. Ved spill på nett snus bordet på hver enhet, men poeng og giver følger alltid denne.
  S.sete = p => p.sete0 || p.seat;
  S.runde = l => l.slice().sort((a, b) => ORDER.indexOf(a.seat) - ORDER.indexOf(b.seat));   // med klokka rundt bordet
  S.bordmotor = cfg => {
    const id = cfg.id, p$ = x => id + '-' + x, B = S.bord, els = [];
    const kn = (i, ik, navn, kort, gull) => '<button id="' + p$(i) + '" type="button" aria-label="' + navn + '"' + (gull ? ' class="gold"' : '') + '><svg viewBox="0 0 24 24">' + ik + '</svg><span class="lg">' + navn + '</span><span class="sm">' + kort + '</span></button>';
    S.html('<div id="' + p$('flate') + '" class="spill bordspill"><header id="' + p$('topp') + '" class="tbar"><div class="ttl"><h1>' + cfg.navn + '</h1><span class="chip gold fit" id="' + p$('tur') + '" hidden></span><span class="chip" id="' + p$('merke') + '" hidden></span></div><nav class="tnav" aria-label="' + cfg.navn + '">'
      + kn('ny', '<rect x="4" y="3" width="11" height="15" rx="2"/><path d="M9.500 7.500v6M6.500 10.500h6M18 7l2 .6-3 12-7-1.800"/>', 'Ny runde', 'Ny', true)
      + kn('sp', '<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-3.500 2.700-6 6-6s6 2.500 6 6M15.500 5a3.200 3.200 0 0 1 0 6.200M17 14.500c2.400.7 4 2.800 4 5.500"/>', 'Spillere', 'Spillere')
      + kn('hj', S.IKON.hjelp, 'Hjelp og hint', 'Hjelp') + kn('me', '<path d="M4 7h16M4 12h16M4 17h16"/>', 'Meny', 'Meny')
      + '</nav></header><div class="gStage motor" id="' + p$('bord') + '"></div></div>');
    const stage = $(p$('bord')), melding = document.createElement('div'); melding.className = 'gMsg'; melding.hidden = true; stage.appendChild(melding);
    let L = null, luft = [], T = 0, opptatt = false, ro = null;
    // her: et menneske som sitter ved denne enheten. Ved spill på nett er de andre menneskene «fjern», og tegnes som motspillere uten synlige kort.
    const G = () => cfg.G(), her = p => !!p && p.human && !p.fjern, menn = () => G().players.filter(her).length, erDu = p => her(p) && menn() === 1;
    const viser = p => her(p) && (!B.skjul || menn() === 1 || G().phase === 'over' || G().players.indexOf(p) === cfg.aktiv());
    function bygg() { if (els.length) return; for (let i = 0; i < (cfg.antKort || 52); i++) { const d = document.createElement('div'); d.className = 'c ic down'; d.dataset.id = i; stage.appendChild(d); els.push(d); } S.paint(els); }

    /* ---------- størrelser ---------- */
    const rader = (cw, n, span) => { const steg = S.bigNum() ? cw * .52 : S.fiOf(cw) * 1.1 + cw * .05; return Math.ceil(n / Math.max(1, Math.floor((span - 16 - cw) / steg) + 1)); };
    function geo() {
      const W = stage.clientWidth, H = stage.clientHeight, P = G().players, at = s => P.find(p => p.seat === s), side = s => s === 'left' || s === 'right';
      const wide = !P.some(p => side(p.seat) && her(p)) && P.some(p => side(p.seat)); let o = null;
      for (let x = cfg.maksKort || 180; x >= 24; x -= 2) {
        const cc = Math.round(Math.min(62, Math.max(30, x * .5))), rows = {}, T = { left: 0, right: 0, top: 0, bottom: 0 }; let ok = true;
        const hb = cfg.harHaug ? Math.round(x * .56) + 22 : 0;
        for (const s of ['left', 'right', 'top', 'bottom']) {
          const p = at(s); if (!p) continue; if (!her(p)) { T[s] = side(s) ? Math.max(cc * 1.9, 92) : 8 + cc * 1.4 + 40; continue; }
          const span = (side(s) ? H - 8 : W - (wide ? 0 : T.left + T.right) - 16) - hb, r = rader(x, cfg.minst, span);
          if (r > (cfg.rader || 1) && x > 24) { ok = false; break; }
          rows[s] = Math.min(r, cfg.rader || 1); T[s] = 10 + x * 1.4 * (1.08 + (rows[s] - 1) * ROW) + 34;
        }
        const pad = s => at(s) && her(at(s)) ? 20 : 0;
        o = { W, H, x, cc, seats: {}, reg: { t: T.top + pad('top'), b: H - T.bottom - pad('bottom'), l: T.left + pad('left'), r: W - T.right - pad('right') } };
        if (x > 24 && (!ok || !cfg.plass(o))) continue;
        for (const p of P) { const s = p.seat, sp = side(s) ? (wide ? H - T.top - T.bottom - 6 : H - 8) : W - (wide ? 0 : T.left + T.right) - 16; o.seats[s] = { cw: her(p) ? x : cc, ch: Math.round((her(p) ? x : cc) * 1.4), T: T[s], rows: rows[s] || 1, side: side(s), span: sp, hb: her(p) ? hb : 0 }; }
        o.cx = T.left + (W - T.left - T.right) / 2; o.hx = wide ? W / 2 : o.cx; o.cy = (o.reg.t + o.reg.b) / 2; o.sy = wide ? T.top + (H - T.top - T.bottom) / 2 : H / 2; break;
      }
      return o;
    }
    function toG(seat, lx, ly) { if (seat === 'bottom') return [L.hx + lx, L.H - ly]; if (seat === 'top') return [L.hx - lx, ly]; if (seat === 'left') return [ly, L.sy + lx]; return [L.W - ly, L.sy - lx]; }
    function legg(i, x, y, rot, cw, z, up, cls) {
      const e = els[i], ch = Math.round(cw * 1.4), fi = S.fiOf(cw);
      if (e._cw !== cw || e._fi !== fi) { e._cw = cw; e._fi = fi; e.style.cssText += ';width:' + cw + 'px;height:' + ch + 'px;--cw:' + cw + 'px;--ch:' + ch + 'px;--fi:' + fi + 'px;--r:' + Math.round(cw * .09) + 'px'; }
      e._x = x; e._y = y; S.skyv(e, Math.round(x - cw / 2), Math.round(y - ch / 2));
      e._r0 = e._rot == null ? 0 : e._rot; e._rot = rot; e.style.transform = 'rotate(' + rot + 'deg)'; e.style.zIndex = z; e.style.opacity = '';
      if (luft.includes(i)) { e._upT = up; e._zT = z; } else if (!e._fly) e.classList.toggle('down', !up);
      e.className = e.className.replace(/\b(can|dim|selc|fresh|hd|held|mulig|merket)\b/g, '').replace(/\s+/g, ' ') + (cls ? ' ' + cls : '');
    }

    /* ---------- hender ---------- */
    function menneske(p, s, rot, bar, min, vis) {
      const alle = vis ? cfg.ordne(p) : p.hand.slice(), per = Math.ceil(alle.length / s.rows), { cw, ch } = s, hs = s.span - s.hb, mx = -s.hb / 2;
      for (let r = 0; r < s.rows; r++) {
        const row = alle.slice(r * per, (r + 1) * per), ek = row.filter(i => i == null).length, m = row.length - ek, gap = .45;
        const fan = s.rows === 1 && m > 1 && !ek ? Math.min(20, 5 * (m - 1)) : 0, enh = m - 1 + ek * gap, step = m > 1 ? Math.min(cw * (m < 6 ? 1.04 : .9), (hs - 16 - cw - (fan ? ch * .2 : 0)) / enh) : 0;
        let u = 0, k = 0;
        row.forEach(i => {
          if (i == null) { u += gap; return; }
          const w = m > 1 ? u / enh * 2 - 1 : 0, valgt = cfg.valgt(i), y = 10 + ch * .55 + (s.rows - 1 - r) * ch * ROW + (valgt ? ch * .16 : 0) - (fan ? w * w * ch * .05 : 0), [gx, gy] = toG(p.seat, mx + (u - enh / 2) * step, y);
          legg(i, gx, gy, rot + w * fan / 2, cw, 40 + r * 30 + k++, vis, 'hd ' + (vis ? cfg.klasse(i, p, min) : '')); u++;
        });
      }
      if (cfg.harHaug) haug(p, ...toG(p.seat, s.span / 2 - s.hb / 2 - 2, 14 + cw * .36), rot, Math.round(cw * .5));
      const bw = bar.offsetWidth, off = Math.max(0, Math.min(s.span * .25, s.span / 2 - bw / 2 - 10)), [x, y] = toG(p.seat, off, s.T - 4);
      bar.style.left = (x - bw / 2) + 'px'; bar.style.top = (y - bar.offsetHeight / 2) + 'px'; bar.style.transform = 'rotate(' + rot + 'deg)';
    }
    const haug = (p, x, y, rot, cw) => cfg.haug(p).forEach((i, k) => legg(i, x - Math.min(k, 8) * .5, y - Math.min(k, 8) * .5, rot, cw, 1 + k, false, ''));
    function maskin(p, s, bar) {
      const h = p.hand, { cw, ch } = s, n = h.length, end = G().phase === 'over', hh = cfg.harHaug;
      if (s.side) {
        const x = p.seat === 'left' ? s.T / 2 : L.W - s.T / 2, bh = bar.offsetHeight, step = Math.min(ch * .3, (s.span - bh - ch * (hh ? 2 : 1) - 34) / Math.max(1, n - 1)), tot = bh + 10 + ch + Math.max(0, n - 1) * step + (hh ? ch + 8 : 0); let y = L.sy - tot / 2;
        bar.style.left = (x - bar.offsetWidth / 2) + 'px'; bar.style.top = y + 'px'; y += bh + 10 + ch / 2; h.forEach((i, k) => legg(i, x, y + k * step, 0, cw, 20 + k, end, ''));
        if (hh) haug(p, x, y + Math.max(0, n - 1) * step + ch + 8, 0, cw); return;
      }
      const tp = p.seat === 'top', y = tp ? 8 + ch * .5 : L.H - 8 - ch * .5, step = Math.min(cw * (hh ? 1.02 : .5), (s.span - 20 - cw * (hh ? 2.2 : 1)) / Math.max(1, n - 1)), w = Math.max(0, n - 1) * step, x0 = L.hx - w / 2 - (hh ? cw * .65 : 0);
      h.forEach((i, k) => legg(i, x0 + k * step, y, 0, cw, 20 + k, end, '')); if (hh) haug(p, n ? x0 + w + cw * 1.35 : L.hx, y, 0, cw);
      bar.style.maxWidth = (s.span - 12) + 'px'; const by = tp ? s.T - 20 : L.H - (s.T - 20); bar.style.left = (L.hx - bar.offsetWidth / 2) + 'px'; bar.style.top = (by - bar.offsetHeight / 2) + 'px';
    }

    /* ---------- tegne ---------- */
    function tegn() {
      const g = G(); if (!g || S.aktiv !== id || !stage.clientWidth) return; bygg(); L = geo(); const hi = cfg.aktiv();
      for (const e of stage.querySelectorAll('.seat,.seatbg')) e.remove();
      g.players.forEach((p, pi) => {
        const s = L.seats[p.seat], rot = ROT[p.seat], on = g.phase !== 'over' && g.turn === pi, bg = document.createElement('div'), [bx, by] = toG(p.seat, 0, s.T / 2);
        bg.className = 'seatbg' + (on ? ' on' : ''); bg.style.cssText = 'width:' + s.span + 'px;height:' + (s.T - 6) + 'px;left:' + (bx - s.span / 2) + 'px;top:' + (by - (s.T - 6) / 2) + 'px;transform:rotate(' + rot + 'deg)'; stage.appendChild(bg);
        const bar = document.createElement('div'); bar.className = 'seat' + (on ? ' on' : '') + (her(p) ? ' hum' : ' cpu') + (!her(p) && s.side ? ' col' : '');
        const act = B.aktivitet && p.act ? '<span class="act">' + S.esc(p.act) + '</span>' : '', nm = '<span class="nm">' + S.esc(p.name) + '</span>', ct = '<span class="ct">' + S.esc(cfg.teller(p)) + '</span>';
        const k = on && her(p) && !opptatt ? cfg.knapper(p, pi) : '';
        bar.innerHTML = !her(p) ? nm + (on ? '<span class="ct">' + (p.fjern ? 'har tur …' : 'tenker …') + '</span>' : ct) + act : k ? k : on && !opptatt ? '<span class="nm">Din tur' + (menn() > 1 && p.name !== 'Du' ? ', ' + S.esc(p.name) : '') + '</span>' : act + nm;
        if (!her(p) && s.side) bar.style.width = (s.T - 12) + 'px'; if (her(p)) bar.style.maxWidth = (s.span - 16) + 'px';
        stage.appendChild(bar); if (her(p)) menneske(p, s, rot, bar, pi === hi, viser(p)); else maskin(p, s, bar);
      });
      const leser = her(g.players[g.turn]) ? g.players[g.turn] : g.players.find(her) || g.players[0], felt = cfg.midt(L, legg, ROT[leser.seat]);
      skriv(g.phase !== 'over' && g.players[g.turn].fjern ? 'Venter på ' + g.players[g.turn].name + '.' : B.hint && g.phase !== 'over' && !opptatt ? cfg.hint(leser) : '', felt, ROT[leser.seat]);
      stage.classList.toggle('many', menn() > 1); const ap = g.players[g.turn], t = $(p$('tur')); t.hidden = false;
      const egen = g.phase !== 'over' && cfg.turTekst ? cfg.turTekst() : ''; t.textContent = egen ? egen : g.phase === 'over' ? 'Ferdig' : her(ap) ? 'Din tur' + (erDu(ap) || ap.name === 'Du' ? '' : ', ' + ap.name) : ap.name + ' sin tur';
      const m = cfg.merke ? cfg.merke() : ''; $(p$('merke')).hidden = !m; $(p$('merke')).textContent = m;
      document.body.classList.toggle('noanim', !S.anim()); const q = luft; luft = []; q.forEach((i, k) => fly(els[i], k * 140)); planlegg(); S.fitBar(p$('topp'));
    }
    function skriv(t, felt, rr) {
      const vert = rr === 90 || rr === -90; melding.innerHTML = '<span class="l1"></span>'; melding.firstChild.textContent = t; melding.hidden = false; melding.style.transform = 'none'; melding.style.left = melding.style.top = '0'; let best = null, bs = -1, mw0 = 0;
      for (const a of felt) {
        const w = a.x1 - a.x0, h = a.y1 - a.y0, along = vert ? h : w, across = vert ? w : h; if (along < 110 || across < 30) continue;
        const mw = Math.min(a.bred || 380, along - 8); melding.style.maxWidth = mw + 'px'; if (melding.offsetHeight > across || melding.offsetWidth > along) continue;
        const sc = Math.min(along, 380) * Math.min(across, 110); if (sc > bs) { bs = sc; best = a; mw0 = mw; }
      }
      melding.hidden = !t || !best; if (melding.hidden) return;
      melding.style.maxWidth = mw0 + 'px'; melding.style.transform = 'translate(-50%,-50%) translate(' + ((best.x0 + best.x1) / 2) + 'px,' + ((best.y0 + best.y1) / 2) + 'px) rotate(' + rr + 'deg)';
    }
    function fly(e, vent) {
      if (!S.anim() || !e.animate) { e.classList.toggle('down', !e._upT); return; }
      e._fly = 1; e.classList.add('slow'); const r0 = e._r0 || 0, r1 = e._rot || 0, P = 'perspective(700px) rotate(';
      setTimeout(() => {
        e.style.zIndex = 900; const a = e.animate([{ transform: P + r0 + 'deg) translateY(0) scale(1) rotateY(0deg)' }, { transform: P + (r0 + r1) / 2 + 'deg) translateY(-30%) scale(1.2) rotateY(90deg)', offset: .45 }, { transform: P + r1 + 'deg) translateY(0) scale(1) rotateY(0deg)' }], { duration: 600, easing: 'ease-in-out' });
        setTimeout(() => e.classList.toggle('down', !e._upT), 270);
        const end = () => { e._fly = 0; e.classList.remove('slow'); e.style.zIndex = e._zT; e.classList.toggle('down', !e._upT); }; a.onfinish = end; a.oncancel = end;
      }, vent);
    }
    const still = f => { stage.classList.add('nt'); f(); void stage.offsetWidth; requestAnimationFrame(() => stage.classList.remove('nt')); };
    function utdeling() {
      bygg(); if (!S.anim()) { tegn(); return; }
      const W = stage.clientWidth, H = stage.clientHeight; stage.classList.add('nt'); els.forEach(e => { S.skyv(e, Math.round(W / 2 - 30), Math.round(H / 2 - 42)); e.style.transform = 'rotate(0deg)'; e.classList.add('down'); }); void stage.offsetWidth; stage.classList.remove('nt');
      els.forEach((e, i) => { e.style.transitionDelay = (i % 27) * 18 + 'ms'; }); tegn(); setTimeout(() => els.forEach(e => { e.style.transitionDelay = ''; }), 1200);
    }
    const nei = i => { if (!S.anim()) return; const e = els[i]; e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); setTimeout(() => e.classList.remove('nope'), 400); S.snd('nope'); };

    /* ---------- maskinens tur og pauser ---------- */
    function planlegg() { clearTimeout(T); const g = G(); if (!g || g.phase === 'over' || opptatt || S.aktiv !== id || g.players[g.turn].human || S.nett && S.nett.gjest) return; T = setTimeout(() => { if (G() === g && !opptatt && S.aktiv === id) cfg.maskin(g.turn, g.players[g.turn]); }, S.anim() ? cfg.tempo || 1500 : 300); }
    let PT = 0;
    function pause(ms, f) { const g = G(); opptatt = true; tegn(); clearTimeout(PT); PT = setTimeout(() => { PT = 0; if (G() !== g) return; opptatt = false; f(); }, S.anim() ? ms : ms / 3); }

    /* ---------- trykk og dra ---------- */
    let drag = null, spis = 0; const kan = () => G() && !opptatt && cfg.aktiv() >= 0 && !G().players[cfg.aktiv()].fjern;
    const ned = e => { if (!kan() || drag || (e.button != null && e.button > 0)) return; const c = e.target.closest('.ic'); if (!c) return; const ids = cfg.dra(+c.dataset.id); if (ids) drag = { pid: e.pointerId, ids, x: e.clientX, y: e.clientY, on: false, tur: G().turn, fase: G().phase }; };
    const kort = d => { const e = els[d.ids[0]], r = stage.getBoundingClientRect(); return { x: e._x + d.dx, y: e._y + d.dy, w: e._cw, fx: d.x + d.dx - r.left, fy: d.y + d.dy - r.top }; };   // fx, fy: der fingeren er
    const flyttes = e => {
      const d = drag; if (!d || e.pointerId !== d.pid) return; d.dx = e.clientX - d.x; d.dy = e.clientY - d.y; if (!d.on) { if (d.dx * d.dx + d.dy * d.dy < 100) return; d.on = true; if (cfg.draStart) cfg.draStart(d.ids); }
      d.ids.forEach((i, k) => { const q = els[i]; q.classList.add('held'); q.style.zIndex = 1500 + k; q.style.transform = 'translate(' + d.dx + 'px,' + d.dy + 'px) rotate(' + (q._rot || 0) + 'deg) scale(1.06)'; });
      if (cfg.over) cfg.over(kort(d));
    };
    const slipp = (e, avbryt) => { const d = drag; if (!d || e.pointerId !== d.pid) return; drag = null; if (!d.on) return; spis = Date.now(); d.ids.forEach(i => els[i].classList.remove('held')); const g = G(); if (avbryt || !kan() || g.turn !== d.tur || g.phase !== d.fase || !cfg.slipp(d.ids, kort(d))) tegn(); };
    S.peker(stage, ned, flyttes, slipp); stage.addEventListener('dragstart', e => e.preventDefault());
    stage.addEventListener('click', e => {
      if (Date.now() - spis < 350 || !G() || (drag && drag.on)) return; S.audio(); const b = e.target.closest('button[data-a]'), c = e.target.closest('.ic'), z = e.target.closest('[data-s]');
      if (!kan()) return; if (b) cfg.knapp(b.dataset.a, b.dataset); else if (c) cfg.trykk('k', +c.dataset.id); else if (z) cfg.trykk(z.dataset.s);
    });

    $(p$('ny')).onclick = () => { if (def.live()) B.spor(); else if (G()) def.newRound(); else B.aapne(); };
    $(p$('sp')).onclick = () => B.aapne(); $(p$('hj')).onclick = () => B.hjelp(); $(p$('me')).onclick = () => S.meny();
    const def = S.reg({
      id, navn: cfg.navn, om: cfg.om, kort: cfg.kort, type: 'bord', rot: p$('flate'), topp: p$('topp'), spillere: cfg.spillere, hjelp: cfg.hjelp, regler: cfg.reglerSide, regelobjekt: cfg.regelobjekt,
      enter() {
        bygg(); if (!ro && window.ResizeObserver) { ro = new ResizeObserver(() => { if (G() && S.aktiv === id) still(tegn); }); ro.observe(stage); }
        if (def.live()) { opptatt = false; still(tegn); if (cfg.tilbake) cfg.tilbake(); }
        else { cfg.tom(); for (const e of stage.querySelectorAll('.seat,.seatbg')) e.remove(); els.forEach(e => { e.style.opacity = '0'; }); melding.hidden = true; $(p$('tur')).hidden = true; $(p$('merke')).hidden = true; if (cfg.rydd) cfg.rydd(); B.aapne(); }
      },
      leave() { clearTimeout(T); clearTimeout(PT); PT = 0; drag = null; B.lukk(); },
      // Spill på nett: stillingen kom fra en annen enhet
      stilling: () => G(), nettInn(d, nySlutt) { clearTimeout(T); clearTimeout(PT); PT = 0; opptatt = false; drag = null; bygg(); cfg.nettInn(d, nySlutt); if (G()) tegn(); },
      live: () => !!G() && G().phase !== 'over', has: () => !!G(), newRound(forfra) { if (S.nett && S.nett.gjest) { S.toast('Det er verten som starter en ny runde.', 1); return; } clearTimeout(PT); PT = 0; opptatt = false; drag = null; B.lukk(); cfg.nyRunde(forfra); }, render() { if (G()) tegn(); },
      rename(seat, navn, human) { const q = def.live() && G().players.find(p => p.seat === seat); if (q && q.human === human) { q.name = navn; tegn(); cfg.lagre(); } },
      level(seat, v) { const q = def.live() && G().players.find(p => p.seat === seat); if (q) { q.lvl = v; cfg.lagre(); } },
      repaint() { if (!els.length) return; S.paint(els); els.forEach(e => { e._cw = 0; }); if (G()) tegn(); }
    });
    return { stage, els, tegn, utdeling, nei, pause, menn, erDu, viser, def, fly: i => luft.push(i), get opptatt() { return opptatt; }, get L() { return L; }, subj: p => erDu(p) ? 'Du' : p.name };
  };
})();
