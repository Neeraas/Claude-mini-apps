// Casino for 2–4 spillere. Reglene ligger i casino-regler.js, maskinen i casino-ai.js. Her er bordet, knappene, tekstene og innstillingene.
(function () {
  'use strict';
  const C = window.CasinoRegler, B = Spill.bord, KEY = 'casino-v1', { rank, suit } = C, FARGE = ['spar', 'hjerter', 'ruter', 'kløver'];
  let G = null, regler = { ...C.STD }, stand = {}, gir = '', valgt = null, tar = [], auto = false, merker = [], samlet = [], naa = null, M = null, dekk = null, tall = null, vis = null, flytter = null;
  (function () { const d = Spill.hent(KEY); if (!d) return; for (const k in regler) if (d.regler && k in d.regler) regler[k] = d.regler[k]; stand = d.stand || {}; gir = d.gir || ''; G = d.G || null; if (G && !G.bygg) G.bygg = []; })();
  const lagre = () => Spill.lagre(KEY, { regler, stand, gir, G });
  const navnPaa = id => FARGE[suit(id)] + ' ' + ({ 1: 'ess', 11: 'knekt', 12: 'dame', 13: 'konge' }[rank(id)] || rank(id));
  const antall = n => n === 1 ? 'ett kort' : n + ' kort', aktiv = () => G && G.phase === 'spill' && G.players[G.turn].human && !G.players[G.turn].fjern ? G.turn : -1;

  /* ---------- runden ---------- */
  function nyRunde(forfra) {
    const ps = Spill.runde(B.liste()).map(p => ({ ...p, hand: [], tatt: [], tabber: 0, act: '' }));
    const hvem = ps.map(p => p.seat).join(); if (forfra || stand.hvem !== hvem || stand.ferdig) stand = { hvem, p: {}, runde: 0 };
    const d = Spill.blandet([...Array(52).keys()]), g = ps.findIndex(p => p.seat === gir), giver = g < 0 ? Spill.tilfeldig(ps.length) : (g + 1) % ps.length;
    gir = ps[giver].seat; stand.runde++; G = { players: ps, bord: [], bygg: [], deck: d, turn: (giver + 1) % ps.length, phase: 'spill', sist: -1, siste: [] };
    for (const p of ps) p.hand = d.splice(-4); G.bord = d.splice(-4); G.players[G.turn].act = 'Begynner'; slippValg(); samlet = []; naa = null; M.utdeling(); lagre();
  }
  const slippValg = () => { valgt = null; tar = []; auto = false; };
  /* Spilleren velger et kort på hånden og peker ut kort og bygg på bordet (tar). Knappene viser alt som går an med akkurat det utvalget.
     auto: utvalget er appens forslag til beste tak, ikke noe spilleren har pekt ut selv. */
  // På prøve: når spilleren selv har pekt ut noe, ligger kortet fra hånden oppå det på bordet. Trekket er ikke gjort før hun trykker «Bygg» eller «Ta».
  const prove = () => valgt != null && !auto && tar.length > 0;
  const byggAv = id => G.bygg.find(y => y.ids.includes(id)) || null;
  const utv = () => { const by = G.bygg.filter(y => tar.includes(y.ids[0])); return { los: tar.filter(x => G.bord.includes(x)), by }; };
  const taNaa = () => { if (valgt == null) return 0; const u = utv(); return C.taUtvalg(valgt, u.los, u.by, regler); };
  const byggNaa = uten => { if (valgt == null) return []; const u = utv(); return C.byggUtvalg(G.players[G.turn].hand, valgt, u.los, u.by, regler, uten); };
  const kanByggePaa = id => { const y = byggAv(id); return valgt != null && C.byggUtvalg(G.players[G.turn].hand, valgt, y ? [] : [id], y ? [y] : [], regler).length > 0; };
  function byggUt(pi, id, v) { // bygg av kortet og utvalget
    const u = utv(), p = G.players[pi]; slippValg(); samlet = []; naa = null; p.hand = p.hand.filter(x => x !== id); const q = C.leggUtvalg(G.bord, G.bygg, id, u.los, u.by, v, pi); G.bord = q.bord; G.bygg = q.bygg;
    G.siste = [id]; p.act = 'Bygde ' + v + ' med ' + navnPaa(id); Spill.snd('place'); neste(pi);
  }
  const mulige = () => valgt == null || !G ? [] : C.byggValg(G.players[G.turn].hand, valgt, G.bord, G.bygg, G.turn, regler, samlet);
  const alleBygg = () => [].concat(...G.bygg.map(y => y.ids)), tak = (id, maa, w) => C.besteTak(G.bord, id, regler, maa, G.bygg, w);
  function bygg(pi, id, paa, v) { // legg kortet oppå et kort, eller på et bygg
    const p = G.players[pi]; slippValg(); samlet = []; naa = null; p.hand = p.hand.filter(x => x !== id); const q = C.leggBygg(G.bord, G.bygg, id, paa, v, pi); G.bord = q.bord; G.bygg = q.bygg;
    G.siste = [id]; p.act = 'Bygde ' + v + ' med ' + navnPaa(id); Spill.snd('place'); neste(pi);
  }
  function utfor(pi, id, ta) {
    const p = G.players[pi]; valgt = null; auto = false; samlet = []; naa = null; p.hand = p.hand.filter(x => x !== id); G.siste = [];
    if (!ta || !ta.length) { G.bord.push(id); G.siste = [id]; p.act = 'La ut ' + navnPaa(id); tar = []; Spill.snd('place'); neste(pi); return; }
    // vis kortet ved siden av det som tas, før alt flyttes til haugen
    vis = { id, ta }; tar = ta; p.act = 'Tok ' + (ta.length === 1 ? navnPaa(ta[0]) : antall(ta.length)) + ' med ' + navnPaa(id); Spill.snd('place');
    const f = () => { vis = null; tar = []; p.tatt.push(...ta, id); G.bord = G.bord.filter(x => !ta.includes(x)); G.bygg = G.bygg.filter(y => !ta.includes(y.ids[0])); G.sist = pi; if (!G.bord.length && !G.bygg.length) { p.tabber++; p.act += regler.tabbe ? ' – tabbe!' : ''; Spill.snd('pair'); } else Spill.snd('found'); neste(pi); };
    G.vent = { pi, id, ta }; lagre(); M.pause(p.human ? 700 : 1300, () => { G.vent = null; f(); });
  }
  function neste(pi) {
    if (G.players.every(p => !p.hand.length)) {
      if (!G.deck.length) { slutt(); return; }
      // Sikring: bygg som ingen tok før hendene var tomme, løses opp. Kortene blir liggende løse på bordet.
      if (G.bygg.length) { G.bord.push(...alleBygg()); G.bygg = []; Spill.toast('Bygg som ikke ble tatt, er løst opp. Kortene ligger løse på bordet.'); }
      G.turn = (pi + 1) % G.players.length; for (const p of G.players) { p.hand = G.deck.splice(-4); if (M.viser(p)) p.hand.forEach(i => M.fly(i)); } Spill.snd('flip');
    } else G.turn = (pi + 1) % G.players.length;
    M.tegn(); lagre();
  }
  function slutt() {
    if (G.sist >= 0 && G.bord.length + G.bygg.length) { const p = G.players[G.sist]; p.tatt.push(...G.bord, ...alleBygg()); p.act = 'Tok sist og fikk resten av bordet'; G.bord = []; G.bygg = []; }
    G.res = C.poeng(G.players.map(p => p.tatt), G.players.map(p => p.tabber), G.sist, regler); G.phase = 'over';
    G.players.forEach((p, i) => { stand.p[Spill.sete(p)] = (stand.p[Spill.sete(p)] || 0) + G.res.sum[i]; });
    const t = G.players.map(p => stand.p[Spill.sete(p)]), m = Math.max(...t), v = t.filter(x => x === m).length === 1 && m >= regler.maal ? t.indexOf(m) : -1; if (v >= 0) stand.ferdig = true; G.vinner = v;
    M.tegn(); lagre(); setTimeout(visSlutt, 900);
  }
  function visSlutt() {
    if (!G || G.phase !== 'over' || Spill.aktiv !== 'casino') return; const P = G.players, r = G.res, rk = P.map((p, i) => i).sort((a, b) => stand.p[Spill.sete(P[b])] - stand.p[Spill.sete(P[a])]);
    const html = '<table class="stats ctab"><tbody><tr><th></th><th>Kort</th><th>Spar</th><th>Runden</th><th>Totalt</th></tr>' + rk.map(i => '<tr><td><b>' + Spill.esc(P[i].name) + '</b><small>' + (r.deler[i].map(d => d[0] + ' (' + d[1] + ')').join(', ') || 'Ingen poeng') + '</small></td><td>' + r.kort[i] + '</td><td>' + r.spar[i] + '</td><td>+' + r.sum[i] + '</td><td><b>' + stand.p[Spill.sete(P[i])] + '</b></td></tr>').join('') + '</tbody></table><p class="note" style="margin-top:12px">' + (G.vinner >= 0 ? '' : 'Dere spiller til ' + regler.maal + ' poeng.') + '</p>';
    const v = G.vinner >= 0 ? P[G.vinner] : null; B.resultat(v ? (M.erDu(v) ? 'Du vant!' : v.name + ' vant!') : 'Runde ' + stand.runde + ' er ferdig', [], { html, igjen: v ? 'Spill igjen' : 'Neste runde', lyd: !!v });
  }

  /* ---------- trykk ---------- */
  /* Kort på bordet kan legges sammen på prøve i egen tur, for å se hva de blir til sammen. Det er ikke et trekk:
     bunkene forsvinner når kortet er spilt. samlet: [[kort]], naa: bunken neste trykk legger til i. */
  const sum = q => q.reduce((a, x) => a + C.bord(x), 0), bunke = id => samlet.find(q => q.includes(id));
  // En bunke kan også inneholde hele bygg. Et bygg er én enhet: det flyttes, legges til og tas ut samlet, og teller byggets verdi.
  const enhet = id => { const y = byggAv(id); return y ? y.ids : [id]; }, delt = q => ({ los: q.filter(x => G.bord.includes(x)), by: G.bygg.filter(y => q.includes(y.ids[0])) });
  const verdier = q => { const d = delt(q); return d.by.map(y => y.v).concat(d.los.map(C.bord)); }, antEnh = q => { const d = delt(q); return d.los.length + d.by.length; };
  const passer = (id, q) => { const d = delt(q); return !!C.taUtvalg(id, d.los, d.by, regler); };
  const fjernEnhet = id => enhet(id).forEach(fjern);
  function samleEnhet(id, til) { // legg kortet eller bygget i bunken der «til» ligger, eller i en ny bunke
    if (til != null && bunke(til) && bunke(til) === bunke(id)) return; const a = enhet(id); a.forEach(fjern); let q = til == null ? null : bunke(til); if (!q) { q = til == null ? [] : enhet(til).slice(); samlet.push(q); }
    a.forEach(x => { if (!q.includes(x)) q.push(x); }); naa = q; samlet = samlet.filter(z => z.length > 1 || z === naa);
  }
  function fjern(id) { const q = bunke(id); if (!q) return; const r = q.filter(x => x !== id); samlet = samlet.map(s => s === q ? r : s).filter(s => s.length > 1 || s === r && s.length && naa === q); if (naa === q) naa = samlet.includes(r) ? r : null; }
  function samle(id, til) { // til: et kort som ligger i målet, eller null for en ny bunke
    if (til != null && bunke(til) && bunke(til) === bunke(id)) return; fjern(id); let q = til == null ? null : bunke(til); if (!q) { q = til == null ? [] : [til]; samlet.push(q); }
    q.push(id); naa = q; samlet = samlet.filter(s => s.length > 1 || s === naa);
  }
  function velgKort(id) {
    const bytte = valgt != null && !auto && tar.length; valgt = id; if (bytte) return;                       // det spilleren har pekt ut, står når hun bytter kort
    if (samlet.length) { tar = [].concat(...samlet); auto = false; samlet = []; naa = null; return; }                                   // bunker hun har lagt sammen, er utvalget
    const t = tak(id); tar = t ? t.ids : []; auto = !!t;
  }
  function hvorfor() {
    const u = utv(), vv = C.haand(valgt, regler).join(' eller '), uten = byggNaa(true);
    if (uten.length) return 'For å bygge ' + uten.join(' eller ') + ' må du ha et annet kort på hånden med den verdien.';
    return 'Det du har valgt' + (u.by.length || u.los.length < 2 ? '' : ' (' + u.los.map(C.bord).join(' + ') + ' = ' + sum(u.los) + ')') + ' kan ikke tas med ' + navnPaa(valgt) + ', som er verdt ' + vv + (regler.bygg ? ', og kortet kan ikke bygge på det.' : '.');
  }
  function trykk(hva, id) {
    const pi = aktiv(), p = G.players[pi]; if (hva === 'deck') return;
    if (hva === 'k' && p.hand.includes(id)) { if (valgt === id) slippValg(); else velgKort(id); M.tegn(); return; }
    if (hva === 'k' && (G.bord.includes(id) || alleBygg().includes(id))) {
      const y = G.bygg.find(q => q.ids.includes(id));
      if (valgt == null) {
        if (bunke(id)) fjernEnhet(id); else samleEnhet(id, naa ? naa[0] : null); Spill.snd('place'); M.tegn(); return;
      }
      const ids = y ? y.ids : [id], inne = tar.includes(id);
      if (auto) tar = ids; else if (inne) { tar = tar.filter(x => !ids.includes(x)); if (bunke(id)) fjernEnhet(id); } else tar = tar.concat(ids);   // første egne trykk erstatter forslaget: det du trykker på, er det som er valgt
      auto = false; Spill.snd('place'); M.tegn(); return;
    }
    if (hva === 'bord' && valgt != null) { if (prove()) return; if (!tar.length) utfor(pi, valgt, null); else if (taNaa()) utfor(pi, valgt, tar); else Spill.toast(byggNaa().length ? 'Velg med knappene.' : hvorfor()); }
    else if (hva === 'bord' && naa) { samlet = samlet.filter(q => q.length > 1); naa = null; M.tegn(); }   // neste trykk starter en ny bunke
  }
  const inni = k => { const R = M.L.reg; return k.x > R.l - 10 && k.x < R.r + 10 && k.y > R.t - 10 && k.y < R.b + 10; };
  // Hvilket kort eller bygg på bordet holdes kortet over?
  function under(k, ikke) { let b = null, bd = 1; for (const id of G.bord.concat(alleBygg(), prove() ? [valgt] : [])) { if (id === ikke || ikke != null && ikke !== valgt && enhet(ikke).includes(id)) continue; const e = M.els[id], d = Math.max(Math.abs(e._x - k.x) / (e._cw * .62), Math.abs(e._y - k.y) / (e._cw * .85)); if (d < bd) { bd = d; b = id; } } return b; }
  M = Spill.bordmotor({
    id: 'casino', navn: 'Casino', om: 'Ta kort fra bordet, 2–4 spillere', kort: '2-0', spillere: [2, 4], reglerSide: 'casino-regler', regelobjekt: C,
    G: () => G, aktiv: () => vis ? -1 : aktiv(), harHaug: true, haug: p => p.tatt, minst: 4, maksKort: 170, tempo: 1900, lagre,
    ordne: p => p.hand.filter(x => !(prove() && x === valgt)).sort((a, b) => a - b), valgt: id => valgt === id,
    klasse: (id, p, min) => valgt === id ? 'selc' : samlet.length && valgt == null ? (min && samlet.some(q => passer(id, q)) ? 'can' : '') : B.hint && min && !M.opptatt && valgt == null && kanNoe(p, id) ? 'can' : '',
    teller: p => p.tatt.length + ' tatt' + (p.tabber && regler.tabbe ? ' · ' + p.tabber + (p.tabber === 1 ? ' tabbe' : ' tabber') : ''),
    plass: o => rutenett(o) >= Math.min(o.x * .62, 92),
    midt(L, legg) {
      const cw = rutenett(L), R = L.reg, ch = Math.round(cw * 1.4), g = Math.round(cw * .12), pr = prove() && aktiv() >= 0, n = G.bord.length - samlet.reduce((a, q) => a + antEnh(q) - 1, 0) + G.bygg.length + (G.deck.length ? 1 : 0) + (vis ? 1 : 0) - (pr ? utv().los.length + utv().by.length - 1 : 0), kol = Math.max(1, Math.min(L.kol, Math.max(n, 1))), rad = Math.ceil(n / kol), hh = L.hinth;
      const y0 = R.t + (R.b - R.t - hh) / 2 - (rad * (ch + g) - g) / 2 + ch / 2, pos = i => { const r = Math.floor(i / kol), m = r === rad - 1 ? n - r * kol : kol; return [L.cx + (i % kol - (m - 1) / 2) * (cw + g), y0 + r * (ch + g)]; };
      let i = 0; if (G.deck.length) { const [x, y] = pos(i++); G.deck.forEach((id, k) => legg(id, x - Math.min(k, 6) * .6, y - Math.min(k, 6) * .6, 0, cw, 100 + k, false, '')); }
      // flere kort sammen: de ligger trappevis i én rute, så alle tallene synes, med verdien på et skilt
      merker.forEach(e => e.remove()); merker = []; const stabel = (ids, tekst, cls) => {
        const [x, y] = pos(i++), m = ids.length, k = Math.min(.84, 1.08 / (1 + (m - 1) * .29)), h = ch * k, st = h * .29, y1 = y - (m - 1) * st / 2;
        ids.forEach((id, j) => legg(id, x + (j - (m - 1) / 2) * cw * .1, y1 + j * st, 0, Math.round(cw * k), 300 + i * 10 + j, true, merke(id)));
        const e = document.createElement('div'); e.className = 'cbygg ' + cls; e.textContent = tekst; e.style.cssText = 'left:' + x + 'px;top:' + (y + ch * .52) + 'px;font-size:' + Math.max(12, Math.min(18, cw * .19)) + 'px'; M.stage.appendChild(e); merker.push(e);
      };
      // det som er valgt, og kortet fra hånden, ligger samlet der det første av dem lå
      let lagt = !pr; const paaProve = () => { if (lagt) return; lagt = true; const u = utv(), bs = byggNaa(), t = taNaa(), ids = [].concat(...u.by.map(y => y.ids), u.los, valgt), s = u.los.reduce((a, x) => a + C.bord(x), 0) + C.bord(valgt) + u.by.reduce((a, y) => a + y.v, 0);
        stabel(ids, bs.length ? (cw < 62 ? '' : 'Bygg ') + bs.join('/') + '?' : t ? 'Ta?' : (cw < 62 ? '' : 'Sum ') + s, bs.length || t ? 'ja' : 'csum'); };
      const tegnBunke = (q, id) => { if (id !== G.bord.concat(alleBygg()).find(z => q.includes(z))) return; const ok = M.menn() === 1 && G.players[G.turn].hand.some(h => passer(h, q)), t = verdier(q), harBygg = delt(q).by.length > 0;
        stabel(q, (harBygg ? t.join(' + ') : (cw < 62 ? '' : 'Sum ') + sum(q)) + (ok ? ' ✓' : ''), ok ? 'ja' : 'csum'); };
      G.bord.forEach(id => {
        if (pr && tar.includes(id)) { paaProve(); return; }
        const q = bunke(id); if (q) { tegnBunke(q, id); return; }
        const [x, y] = pos(i++); legg(id, x, y, 0, cw, 200 + i, true, merke(id));
      });
      G.bygg.forEach(b => { const q = bunke(b.ids[0]); if (pr && tar.includes(b.ids[0])) paaProve(); else if (q) tegnBunke(q, b.ids[0]); else stabel(b.ids, (cw < 62 ? '' : 'Bygg ') + b.v, ''); });
      if (vis) { const [x, y] = pos(i++); legg(vis.id, x, y, 0, cw, 700, true, 'fresh'); }
      if (!tall) { tall = document.createElement('div'); tall.className = 'gDeckN'; M.stage.appendChild(tall); }
      tall.hidden = !G.deck.length; tall.textContent = G.deck.length; if (G.deck.length) { const [x, y] = pos(0); tall.style.cssText = 'left:' + (x - cw / 2 - 8) + 'px;top:' + (y - ch / 2 - 10) + 'px'; }
      if (!dekk) { dekk = document.createElement('div'); dekk.className = 'cbord'; dekk.dataset.s = 'bord'; M.stage.insertBefore(dekk, M.stage.firstChild); }
      dekk.style.cssText = 'left:' + R.l + 'px;top:' + R.t + 'px;width:' + (R.r - R.l) + 'px;height:' + (R.b - R.t) + 'px';
      return [{ x0: R.l + 8, x1: R.r - 8, y0: Math.min(y0 - ch / 2 + rad * (ch + g), R.b - 40), y1: R.b - 2, bred: 640 }, { x0: R.l + 6, x1: L.cx - (kol * (cw + g)) / 2 - 6, y0: R.t, y1: R.b }];
    },
    hint(p) {
      if (!p.human || !G.players[G.turn].human) return '';
      if (valgt == null && samlet.length) {
        const q = naa || samlet[samlet.length - 1], tl = verdier(q), s = tl.reduce((a, x) => a + x, 0), bb = delt(q).by.length, t = bb ? (bb === 1 && tl.length === 1 ? 'Bygget er verdt ' + tl[0] + '. ' : (delt(q).los.length ? 'Bygg og kort: ' : 'Bygg: ') + tl.join(' + ') + '. ') : q.length > 1 ? q.map(C.bord).join(' + ') + ' = ' + s + '. ' : 'Kortet teller ' + s + '. ', h = p.hand.filter(id => passer(id, q));
        if (M.menn() > 1) return t; if (h.length) return t + 'Du kan ta ' + (q.length > 1 ? 'dem' : 'det') + ' med ' + h.map(navnPaa).join(' eller ') + '.';
        const v = [...new Set([].concat(...p.hand.map(id => C.haand(id, regler))))].sort((a, b) => a - b); return t + (v.length > 1 ? 'Kortene dine er verdt ' + v.slice(0, -1).join(', ') + ' og ' + v[v.length - 1] : 'Kortet ditt er verdt ' + v[0]) + '.';
      }
      if (valgt == null) return p.hand.some(id => tak(id)) ? 'Kortene med gul kant kan ' + (p.hand.some(id => !tak(id) && kanNoe(p, id)) ? 'ta noe eller bygge' : 'ta noe fra bordet') + '. Velg et kort.' : p.hand.some(id => kanNoe(p, id)) ? 'Du kan ikke ta noe, men kortene med gul kant kan bygge.' : 'Ingen av kortene dine kan ta noe. Velg et kort å legge ut.';
      const t = taNaa(), bs = byggNaa(), vv = C.haand(valgt, regler).join(' eller ');
      if (!tar.length) return 'Kortet er verdt ' + vv + (C.bord(valgt) + '' === vv ? '' : ' fra hånden og ' + C.bord(valgt) + ' på bordet') + '. Trykk på kortene på bordet du vil ta eller bygge på, eller legg kortet ut.';
      if (t || bs.length) return 'Du kan ' + [t ? 'ta ' + antall(tar.length) : '', bs.length ? 'bygge ' + bs.join(' eller ') : ''].filter(Boolean).join(', eller ') + '.' + (auto ? ' Dette er et forslag. Trykk på kortene på bordet for å velge selv.' : ' Du kan legge til flere kort fra bordet før du bestemmer deg.');
      return hvorfor() + ' Legg til flere kort fra bordet, eller angre.';
    },
    knapper: () => { if (valgt == null) return samlet.length ? '<button type="button" data-a="los">Løs opp</button>' : ''; const t = taNaa(), bs = byggNaa();
      return (prove() ? '<button type="button" data-a="angre">Angre</button>' : '<button type="button" data-a="ut"' + (t || bs.length ? '' : ' class="go"') + '>Legg ut</button>') + bs.map(v => '<button type="button" data-a="bygg' + v + '"' + (t ? '' : ' class="go"') + '>Bygg ' + v + '</button>').join('') + (t ? '<button type="button" data-a="ta" class="go">Ta ' + antall(tar.length) + '</button>' : ''); },
    knapp: a => { if (a === 'los') { samlet = []; naa = null; M.tegn(); return; } if (valgt == null) return; if (a === 'angre') { slippValg(); M.tegn(); return; } if (a.slice(0, 4) === 'bygg') { const v = +a.slice(4); if (byggNaa().includes(v)) byggUt(aktiv(), valgt, v); } else if (a === 'ta') { if (taNaa()) utfor(aktiv(), valgt, tar); } else utfor(aktiv(), valgt, null); },
    trykk, dra: id => G.players[aktiv()].hand.includes(id) || G.bord.includes(id) ? [id] : byggAv(id) ? byggAv(id).ids.slice() : null,
    draStart: ids => { flytter = G.bord.includes(ids[0]) || byggAv(ids[0]) ? ids[0] : null; if (flytter != null && prove()) return; if (flytter != null) { slippValg(); M.els.forEach(e => e.classList.remove('selc', 'mulig', 'merket')); return; } if (valgt !== ids[0]) velgKort(ids[0]); M.els.forEach((e, i) => { e.classList.toggle('selc', tar.includes(i)); e.classList.toggle('mulig', B.hint && !tar.includes(i) && (G.bord.includes(i) || !!byggAv(i)) && kanByggePaa(i)); }); },
    over(k) {
      if (flytter != null && prove()) { const u = under(k, flytter), q = u != null && (u === valgt || tar.includes(u)) ? tar.concat(valgt) : []; M.els.forEach((e, i) => e.classList.toggle('merket', q.includes(i))); return; }
      if (flytter != null) { const u = under(k, flytter), q = u == null ? [] : bunke(u) || enhet(u); M.els.forEach((e, i) => e.classList.toggle('merket', q.includes(i))); return; }
      dekk.classList.toggle('over', inni(k)); const u = under(k), y = u == null ? null : byggAv(u), q = u == null ? [] : y ? y.ids : bunke(u) || [u]; M.els.forEach((e, i) => e.classList.toggle('merket', q.includes(i))); },
    slipp(ids, k) {
      dekk.classList.remove('over');
      if (flytter != null && prove()) { const id = flytter, u = under(k, id), paa = u != null && (u === valgt || tar.includes(u)); flytter = null; const en = enhet(id); if (paa && !tar.includes(id)) tar = tar.concat(en); else if (!paa) tar = tar.filter(x => !en.includes(x)); Spill.snd('place'); return false; }
      if (flytter != null) { const id = flytter, u = under(k, id); flytter = null; if (u != null) { samleEnhet(id, u); Spill.snd('place'); } else fjernEnhet(id); return false; }
      if (!inni(k) || !G.players[aktiv()].hand.includes(ids[0])) { slippValg(); return false; }
      // Sluppet oppå et kort eller bygg: kortet blir liggende der på prøve, så spilleren kan bygge videre med flere kort fra bordet før hun bestemmer seg.
      const id = ids[0], u = under(k, id), y = u == null ? null : byggAv(u), maal = u == null ? null : y ? y.ids : bunke(u) || [u];
      if (!maal) { if (auto || !tar.length) { utfor(aktiv(), id, tar); return true; } return false; }       // på et tomt sted: ta forslaget, ellers legg ut. Ligger det noe på prøve, blir det liggende
      tar = auto ? maal : tar.concat(maal.filter(x => !tar.includes(x))); auto = false; samlet = []; naa = null; Spill.snd('place'); return false;
    },
    maskin(pi) { const c = window.CasinoAI.velg(G, pi, regler); if (c.paa) bygg(pi, c.id, c.paa, c.v); else utfor(pi, c.id, c.ta); },
    nyRunde, tom() { if (G && G.phase === 'over') G = null; }, rydd() { if (dekk) { dekk.style.cssText = 'width:0;height:0'; tall.hidden = true; } merker.forEach(e => e.remove()); merker = []; },
    nettInn(d, nySlutt) { for (const k in regler) if (d.regler && k in d.regler) regler[k] = d.regler[k]; stand = d.stand || {}; gir = d.gir || ''; G = d.G; if (!G.bygg) G.bygg = []; slippValg(); samlet = []; naa = null; vis = null; if (nySlutt) visSlutt(); },
    tilbake() { if (G.vent) { const v = G.vent; G.vent = null; vis = null; utfor(v.pi, v.id, v.ta); } },
    hjelp: '<h3>Slik spiller du casino</h3><p>Målet er å ta kort fra bordet. Dere får fire kort hver, og fire legges åpent på bordet. Når hendene er tomme, deles det ut fire nye, helt til kortstokken er tom.</p>'
      + '<p><b>På din tur</b> spiller du ett kort. Enten tar du kort fra bordet, eller så legger du kortet ut.</p>'
      + '<p><b>Å ta kort:</b> du kan ta et kort med samme verdi, eller flere kort som til sammen blir verdien. Med en 9-er kan du for eksempel ta 9, 4 og 5, og 6 og 3, alt på én gang.</p>'
      + '<p><b>Verdier:</b> knekt er 11, dame 12 og konge 13. Tre kort er verdt mer på hånden enn på bordet: <b>ess</b> er 1 på bordet, men 14 fra hånden. <b>Spar 2</b> er 2 på bordet, men 15 fra hånden. <b>Ruter 10</b> er 10 på bordet, men 16 fra hånden.</p>'
      + '<p><b>Å bygge:</b> du kan legge et kort fra hånden oppå kort på bordet og si hva bygget er verdt. Da ligger kortene sammen, og de kan bare tas samlet, av et kort med akkurat den verdien. Du må selv ha et slikt kort på hånden. Det er to måter å bygge på:</p>'
      + '<p><b>Legge sammen:</b> en 5-er på en 5-er kan bli 10, og en 3-er på 1, 2 og 7 blir 13, som en konge tar. Har du ruter 10, kan du legge en 6-er på en 10-er. Da er bygget verdt 16, og bare ruter 10 kan ta det.</p>'
      + '<p><b>Like verdier:</b> en 5-er på en 5-er kan også være et bygg på 5, som tas med én 5-er. En 10-er på 1, 2 og 7 er et bygg på 10. Et slikt bygg kan ikke økes, men alle kan legge på enda et kort med samme verdi.</p>'
      + '<p><b>Du bestemmer selv:</b> velg et kort på hånden og trykk på alt på bordet du vil ha med, både løse kort og bygg. Appen regner ut hva som går an, og du får en knapp for hver mulighet, for eksempel «Bygg 5», «Bygg 10» og «Ta 2 kort». Du kan legge flere kort og bygg sammen i samme trekk: ligger det et bygg på 10 og en 4-er på bordet, kan du legge på en 6-er, og alt blir ett bygg på 10.</p>'
      + '<p>Kort du legger på bordet, teller alltid bordverdien: ruter 10 teller 10, ess 1 og spar 2 teller 2. Alle kan ta et bygg hvis de har riktig kort, og alle kan øke et bygg som er lagt sammen, også den som bygde det. Du trenger ikke ta bygget med en gang: du kan bygge noe nytt først og ta byggene i senere turer. Men bygg som ingen har tatt når alle har spilt kortene sine og det deles ut nye, løses opp. Da ligger kortene løse på bordet igjen.</p>'
      + '<p><b>Å prøve seg fram:</b> i din tur kan du legge kortene på bordet sammen for å se hva de blir. Trykk på dem etter tur, eller dra det ene oppå det andre. Bygg kan også legges sammen på denne måten: to bygg på 8 kan legges oppå hverandre og tas med én 8-er. Summen står på et skilt, og kort på hånden som er verdt det samme, får gul kant. Trykk på et kort for å ta det ut igjen, eller på et tomt sted på bordet for å starte en ny bunke. Dette er ikke et trekk. Etterpå velger du et kort fra hånden for å ta bunken, eller for å bygge på den.</p>'
      + '<p><b>Tabbe:</b> tar du alle kortene på bordet, får du et ekstra poeng.</p>'
      + '<p><b>Slik gjør du det:</b> trykk på et kort på hånden. Appen foreslår de beste kortene du kan ta. Trykk på kortene på bordet for å velge selv: det første du trykker på, erstatter forslaget, og hvert trykk etterpå legger til eller tar bort. Kortet ditt legger seg da oppå det du har valgt, på prøve, og du kan bygge videre med flere kort fra bordet. Trekket er ikke gjort før du trykker «Bygg» eller «Ta». «Angre» tar kortet tilbake på hånden. Du kan også dra kortet oppå et kort eller et bygg, og dra flere kort fra bordet oppå bunken.</p>'
      + '<p><b>Poeng:</b> ruter 10 gir 2, spar 2 gir 1 og hvert ess gir 1. Den som har flest spar, flest kort og tok siste stikk, får poeng for det. Er det likt, får ingen poenget. Kortene som ligger igjen til slutt, går til den som tok sist.</p><p>Dere spiller runder til noen når målet.</p>'
  });
  const kanNoe = (p, id) => tak(id) || C.byggValg(p.hand, id, G.bord, G.bygg, G.turn, regler).length > 0;
  function merke(id) { // kantfarge på kort på bordet: lyseblå = valgt, lilla = kan bygges på
    const inne = tar.includes(id) || id === valgt; return (inne ? 'selc' : G.siste.includes(id) ? 'fresh' : '') + (naa && valgt == null && naa.includes(id) ? ' merket' : !inne && B.hint && valgt != null && aktiv() >= 0 && kanByggePaa(id) ? ' mulig' : '');
  }
  // Største kort som får plass i midten, med rom for minst åtte kort på bordet
  function rutenett(o) {
    const R = o.reg, w = R.r - R.l, hh = B.hint ? 46 : 8, h = R.b - R.t - hh, n = Math.max(9, (G ? G.bord.length + G.bygg.length : 4) + 2); let b = 0; o.hinth = hh;
    for (let k = 2; k <= 12; k++) { const r = Math.ceil(n / k), cw = Math.floor(Math.min(w / (k * 1.12 + .1), h / (r * (1.4 + .12)), 130)); if (cw > b) { b = cw; o.kol = k; } }
    return b;
  }

  /* ---------- regelsiden ---------- */
  const seg = (k, l) => '<div class="seg nw">' + l.map(v => '<label><input type="radio" name="casino-' + k + '" data-ca="' + k + '" value="' + v[0] + '"><span>' + v[1] + '</span></label>').join('') + '</div>', sw = (k, t, s) => '<label class="sw"><span>' + t + '<small>' + s + '</small></span><input type="checkbox" data-ca="' + k + '"></label>';
  Spill.side('casino', { id: 'casino-regler', regler: true, t: 'Regler', ikon: Spill.IKON.regler, sub: () => 'Til ' + regler.maal + ' poeng, ' + (regler.bygg ? 'med' : 'uten') + ' bygging', aapne: tegnRegler,
    html: '<p class="note" id="casinoNote"></p><h3>Hvor mange poeng spiller dere til?</h3>' + seg('maal', [[11, '11'], [16, '16'], [21, '21'], [50, '50']])
      + '<h3>Bygging</h3>' + sw('bygg', 'Bygging', 'Legg et kort oppå kort på bordet og si hva bygget er verdt: summen, eller samme verdi flere ganger') + sw('byggHa', 'Du må ha kortet som kan ta bygget', 'Av: du kan bygge alt opp til 16, også uten å ha kortet selv')
      + '<h3>Verdier</h3>' + sw('ess1', 'Ess fra hånden kan også være 1', 'Av: ess er alltid 14 fra hånden og 1 på bordet') + '<h3>Poeng for flest spar</h3>' + seg('spar', [[1, '1 poeng'], [2, '2 poeng']])
      + '<h3>Andre poeng</h3>' + sw('kort', 'Flest kort', '1 poeng til den som har tatt flest kort') + sw('siste', 'Siste stikk', '1 poeng til den som tar sist') + sw('tabbe', 'Tabbe', '1 poeng hver gang noen tar alle kortene på bordet') });
  const side = document.getElementById('pg-casino-regler');
  function tegnRegler() { side.querySelectorAll('input[data-ca]').forEach(i => { const v = regler[i.dataset.ca]; i.checked = i.type === 'radio' ? +i.value === v : !!v; if (i.dataset.ca === 'byggHa') { i.disabled = !regler.bygg; i.parentNode.style.opacity = regler.bygg ? '' : .45; } }); document.getElementById('casinoNote').textContent = 'Reglene varierer. Velg slik dere pleier å spille.' + (G && G.phase !== 'over' ? ' Endringer gjelder med en gang.' : ''); }
  side.addEventListener('change', e => { const i = e.target, k = i.dataset.ca; if (!k) return; regler[k] = i.type === 'radio' ? +i.value : i.checked; if (!vis) slippValg(); M.def.render(); tegnRegler(); lagre(); });
  Spill.css('.motor .ic.mulig{box-shadow:0 0 0 3px #c79bff}.motor .ic.merket{box-shadow:0 0 0 5px #a45cff}.motor .ic.selc.merket{box-shadow:0 0 0 4px #7cd4ff,0 0 0 8px #a45cff}.cbygg.csum{background:#22303a}.cbygg.ja{background:#1c7a3e}.cbygg{position:absolute;transform:translate(-50%,-50%);z-index:680;background:#5b21a6;color:#fff;font-weight:700;line-height:1;padding:.4em .7em;border-radius:99px;white-space:nowrap;pointer-events:none;box-shadow:0 2px 6px rgba(0,0,0,.4)}.cbord{position:absolute;border-radius:26px;z-index:0;transition:background .2s}.cbord.over{background:rgba(255,205,60,.14);box-shadow:inset 0 0 0 3px rgba(255,205,60,.7)}.ctab td small{display:block;color:var(--on-paper-2);line-height:1.3}');
  M.def.test = { get G() { return G; }, set G(x) { G = x; }, get regler() { return regler; }, get valgt() { return valgt; }, get tar() { return tar; }, get auto() { return auto; }, get samlet() { return samlet; }, get opptatt() { return M.opptatt; } };
})();
