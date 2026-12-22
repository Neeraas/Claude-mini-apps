// Casino for 2–4 spillere. Reglene ligger i casino-regler.js, maskinen i casino-ai.js. Her er bordet, knappene, tekstene og innstillingene.
(function () {
  'use strict';
  const C = window.CasinoRegler, B = Spill.bord, KEY = 'casino-v1', { rank, suit } = C, FARGE = ['spar', 'hjerter', 'ruter', 'kløver'];
  let G = null, regler = { ...C.STD }, stand = {}, gir = '', valgt = null, tar = [], mot = null, merker = [], M = null, dekk = null, tall = null, vis = null;
  (function () { const d = Spill.hent(KEY); if (!d) return; for (const k in regler) if (d.regler && k in d.regler) regler[k] = d.regler[k]; stand = d.stand || {}; gir = d.gir || ''; G = d.G || null; if (G && !G.bygg) G.bygg = []; })();
  const lagre = () => Spill.lagre(KEY, { regler, stand, gir, G });
  const navnPaa = id => FARGE[suit(id)] + ' ' + ({ 1: 'ess', 11: 'knekt', 12: 'dame', 13: 'konge' }[rank(id)] || rank(id));
  const antall = n => n === 1 ? 'ett kort' : n + ' kort', aktiv = () => G && G.phase === 'spill' && G.players[G.turn].human ? G.turn : -1;

  /* ---------- runden ---------- */
  function nyRunde(forfra) {
    const ps = Spill.runde(B.liste()).map(p => ({ ...p, hand: [], tatt: [], tabber: 0, act: '' }));
    const hvem = ps.map(p => p.seat).join(); if (forfra || stand.hvem !== hvem || stand.ferdig) stand = { hvem, p: {}, runde: 0 };
    const d = Spill.blandet([...Array(52).keys()]), g = ps.findIndex(p => p.seat === gir), giver = g < 0 ? Spill.tilfeldig(ps.length) : (g + 1) % ps.length;
    gir = ps[giver].seat; stand.runde++; G = { players: ps, bord: [], bygg: [], deck: d, turn: (giver + 1) % ps.length, phase: 'spill', sist: -1, siste: [] };
    for (const p of ps) p.hand = d.splice(-4); G.bord = d.splice(-4); G.players[G.turn].act = 'Begynner'; slippValg(); M.utdeling(); lagre();
  }
  const slippValg = () => { valgt = null; tar = []; mot = null; };
  const mulige = () => valgt == null || !G ? [] : C.byggValg(G.players[G.turn].hand, valgt, G.bord, G.bygg, G.turn, regler);
  const alleBygg = () => [].concat(...G.bygg.map(y => y.ids)), tak = (id, maa, w) => C.besteTak(G.bord, id, regler, maa, G.bygg, w);
  function bygg(pi, id, paa, v) { // legg kortet oppå et kort, eller på et bygg
    const p = G.players[pi]; slippValg(); p.hand = p.hand.filter(x => x !== id); const q = C.leggBygg(G.bord, G.bygg, id, paa, v, pi); G.bord = q.bord; G.bygg = q.bygg;
    G.siste = [id]; p.act = 'Bygde ' + v + ' med ' + navnPaa(id); Spill.snd('place'); neste(pi);
  }
  function utfor(pi, id, ta) {
    const p = G.players[pi]; valgt = null; mot = null; p.hand = p.hand.filter(x => x !== id); G.siste = [];
    if (!ta || !ta.length) { G.bord.push(id); G.siste = [id]; p.act = 'La ut ' + navnPaa(id); tar = []; Spill.snd('place'); neste(pi); return; }
    // vis kortet ved siden av det som tas, før alt flyttes til haugen
    vis = { id, ta }; tar = ta; p.act = 'Tok ' + (ta.length === 1 ? navnPaa(ta[0]) : antall(ta.length)) + ' med ' + navnPaa(id); Spill.snd('place');
    const f = () => { vis = null; tar = []; p.tatt.push(...ta, id); G.bord = G.bord.filter(x => !ta.includes(x)); G.bygg = G.bygg.filter(y => !ta.includes(y.ids[0])); G.sist = pi; if (!G.bord.length && !G.bygg.length) { p.tabber++; p.act += regler.tabbe ? ' – tabbe!' : ''; Spill.snd('pair'); } else Spill.snd('found'); neste(pi); };
    G.vent = { pi, id, ta }; lagre(); M.pause(p.human ? 700 : 1300, () => { G.vent = null; f(); });
  }
  function neste(pi) {
    if (G.players.every(p => !p.hand.length)) {
      if (!G.deck.length) { slutt(); return; }
      G.turn = (pi + 1) % G.players.length; for (const p of G.players) { p.hand = G.deck.splice(-4); if (M.viser(p)) p.hand.forEach(i => M.fly(i)); } Spill.snd('flip');
    } else G.turn = (pi + 1) % G.players.length;
    M.tegn(); lagre();
  }
  function slutt() {
    if (G.sist >= 0 && G.bord.length + G.bygg.length) { const p = G.players[G.sist]; p.tatt.push(...G.bord, ...alleBygg()); p.act = 'Tok sist og fikk resten av bordet'; G.bord = []; G.bygg = []; }
    G.res = C.poeng(G.players.map(p => p.tatt), G.players.map(p => p.tabber), G.sist, regler); G.phase = 'over';
    G.players.forEach((p, i) => { stand.p[p.seat] = (stand.p[p.seat] || 0) + G.res.sum[i]; });
    const t = G.players.map(p => stand.p[p.seat]), m = Math.max(...t), v = t.filter(x => x === m).length === 1 && m >= regler.maal ? t.indexOf(m) : -1; if (v >= 0) stand.ferdig = true; G.vinner = v;
    M.tegn(); lagre(); setTimeout(visSlutt, 900);
  }
  function visSlutt() {
    if (!G || G.phase !== 'over' || Spill.aktiv !== 'casino') return; const P = G.players, r = G.res, rk = P.map((p, i) => i).sort((a, b) => stand.p[P[b].seat] - stand.p[P[a].seat]);
    const html = '<table class="stats ctab"><tbody><tr><th></th><th>Kort</th><th>Spar</th><th>Runden</th><th>Totalt</th></tr>' + rk.map(i => '<tr><td><b>' + Spill.esc(P[i].name) + '</b><small>' + (r.deler[i].map(d => d[0] + ' (' + d[1] + ')').join(', ') || 'Ingen poeng') + '</small></td><td>' + r.kort[i] + '</td><td>' + r.spar[i] + '</td><td>+' + r.sum[i] + '</td><td><b>' + stand.p[P[i].seat] + '</b></td></tr>').join('') + '</tbody></table><p class="note" style="margin-top:12px">' + (G.vinner >= 0 ? '' : 'Dere spiller til ' + regler.maal + ' poeng.') + '</p>';
    const v = G.vinner >= 0 ? P[G.vinner] : null; B.resultat(v ? (M.erDu(v) ? 'Du vant!' : v.name + ' vant!') : 'Runde ' + stand.runde + ' er ferdig', [], { html, igjen: v ? 'Spill igjen' : 'Neste runde', lyd: !!v });
  }

  /* ---------- trykk ---------- */
  function velgKort(id) { valgt = id; const t = tak(id), m = mulige(); tar = t ? t.ids : []; mot = m.length === 1 ? m[0] : null; }
  const taMed = id => tak(valgt, [id], x => C.vekt(regler)(x) + (tar.includes(x) ? 5 : 0));   // behold mest mulig av det som er valgt
  const byggMed = id => mulige().find(m => m.paa.includes(id)) || null;
  function hvorforIkke(id) {
    const y = G.bygg.find(q => q.ids.includes(id)), v = (y ? y.v : C.bord(id)) + C.bord(valgt), stor = t => t.replace(/^./, c => c.toUpperCase());
    if (regler.bygg && y && y.av === G.turn) return 'Bygget kan bare tas med et kort som er verdt ' + y.v + '. Du kan ikke øke ditt eget bygg.';
    if (regler.bygg && v <= 16) return 'For å bygge ' + v + ' må du ha et annet kort på hånden som er verdt ' + v + '.';
    return stor(y ? 'bygget' : navnPaa(id)) + ' kan ikke tas med ' + navnPaa(valgt) + ' (verdi ' + C.haand(valgt, regler).join(' eller ') + ').';
  }
  function trykk(hva, id) {
    const pi = aktiv(), p = G.players[pi]; if (hva === 'deck') return;
    if (hva === 'k' && p.hand.includes(id)) { if (valgt === id) slippValg(); else velgKort(id); M.tegn(); return; }
    if (hva === 'k' && (G.bord.includes(id) || alleBygg().includes(id))) {
      if (valgt == null) { Spill.toast('Velg først et kort fra hånden.'); return; }
      const y = G.bygg.find(q => q.ids.includes(id)), m = byggMed(id);
      if (tar.includes(id)) { // fjern kortet eller bygget, og behold det som fortsatt går opp
        const ut = y ? y.ids : [id], t = C.besteTak(G.bord.filter(x => tar.includes(x) && !ut.includes(x)), valgt, regler, null, G.bygg.filter(q => q !== y && tar.includes(q.ids[0]))); tar = t ? t.ids : []; mot = m;
      } else {
        const egne = taMed(id);
        if (!egne && !m) { M.nei(id); Spill.toast(hvorforIkke(id)); return; }
        tar = egne ? egne.ids : []; mot = m;
      }
      M.tegn(); return;
    }
    if (hva === 'bord' && valgt != null) utfor(pi, valgt, tar);
  }
  const inni = k => { const R = M.L.reg; return k.x > R.l - 10 && k.x < R.r + 10 && k.y > R.t - 10 && k.y < R.b + 10; };
  // Hvilket kort eller bygg på bordet holdes kortet over?
  function under(k) { let b = null, bd = 1; for (const id of G.bord.concat(alleBygg())) { const e = M.els[id], d = Math.max(Math.abs(e._x - k.x) / (e._cw * .62), Math.abs(e._y - k.y) / (e._cw * .85)); if (d < bd) { bd = d; b = id; } } return b; }
  M = Spill.bordmotor({
    id: 'casino', navn: 'Casino', om: 'Ta kort fra bordet, 2–4 spillere', kort: '2-0', spillere: [2, 4], reglerSide: 'casino-regler', regelobjekt: C,
    G: () => G, aktiv: () => vis ? -1 : aktiv(), harHaug: true, haug: p => p.tatt, minst: 4, maksKort: 170, tempo: 1900, lagre,
    ordne: p => p.hand.slice().sort((a, b) => a - b), valgt: id => valgt === id,
    klasse: (id, p, min) => valgt === id ? 'selc' : B.hint && min && !M.opptatt && valgt == null && kanNoe(p, id) ? 'can' : '',
    teller: p => p.tatt.length + ' tatt' + (p.tabber && regler.tabbe ? ' · ' + p.tabber + (p.tabber === 1 ? ' tabbe' : ' tabber') : ''),
    plass: o => rutenett(o) >= Math.min(o.x * .62, 92),
    midt(L, legg) {
      const cw = rutenett(L), R = L.reg, ch = Math.round(cw * 1.4), g = Math.round(cw * .12), n = G.bord.length + G.bygg.length + (G.deck.length ? 1 : 0) + (vis ? 1 : 0), kol = Math.max(1, Math.min(L.kol, Math.max(n, 1))), rad = Math.ceil(n / kol), hh = L.hinth;
      const y0 = R.t + (R.b - R.t - hh) / 2 - (rad * (ch + g) - g) / 2 + ch / 2, pos = i => { const r = Math.floor(i / kol), m = r === rad - 1 ? n - r * kol : kol; return [L.cx + (i % kol - (m - 1) / 2) * (cw + g), y0 + r * (ch + g)]; };
      let i = 0; if (G.deck.length) { const [x, y] = pos(i++); G.deck.forEach((id, k) => legg(id, x - Math.min(k, 6) * .6, y - Math.min(k, 6) * .6, 0, cw, 100 + k, false, '')); }
      G.bord.forEach(id => { const [x, y] = pos(i++); legg(id, x, y, 0, cw, 200 + i, true, merke(id)); });
      // et bygg: kortene ligger trappevis i én rute, så alle tallene synes, med verdien på et skilt
      merker.forEach(e => e.remove()); merker = G.bygg.map(b => {
        const [x, y] = pos(i++), m = b.ids.length, k = Math.min(.84, 1.08 / (1 + (m - 1) * .29)), h = ch * k, st = h * .29, y1 = y - (m - 1) * st / 2;
        b.ids.forEach((id, j) => legg(id, x + (j - (m - 1) / 2) * cw * .1, y1 + j * st, 0, Math.round(cw * k), 300 + i * 10 + j, true, merke(id)));
        const e = document.createElement('div'); e.className = 'cbygg'; e.textContent = (cw < 62 ? '' : 'Bygg ') + b.v; e.style.cssText = 'left:' + x + 'px;top:' + (y + ch * .52) + 'px;font-size:' + Math.max(12, Math.min(18, cw * .19)) + 'px'; M.stage.appendChild(e); return e;
      });
      if (vis) { const [x, y] = pos(i++); legg(vis.id, x, y, 0, cw, 700, true, 'fresh'); }
      if (!tall) { tall = document.createElement('div'); tall.className = 'gDeckN'; M.stage.appendChild(tall); }
      tall.hidden = !G.deck.length; tall.textContent = G.deck.length; if (G.deck.length) { const [x, y] = pos(0); tall.style.cssText = 'left:' + (x - cw / 2 - 8) + 'px;top:' + (y - ch / 2 - 10) + 'px'; }
      if (!dekk) { dekk = document.createElement('div'); dekk.className = 'cbord'; dekk.dataset.s = 'bord'; M.stage.insertBefore(dekk, M.stage.firstChild); }
      dekk.style.cssText = 'left:' + R.l + 'px;top:' + R.t + 'px;width:' + (R.r - R.l) + 'px;height:' + (R.b - R.t) + 'px';
      return [{ x0: R.l + 8, x1: R.r - 8, y0: Math.min(y0 - ch / 2 + rad * (ch + g), R.b - 40), y1: R.b - 2, bred: 640 }, { x0: R.l + 6, x1: L.cx - (kol * (cw + g)) / 2 - 6, y0: R.t, y1: R.b }];
    },
    hint(p) {
      if (!p.human || !G.players[G.turn].human) return '';
      if (valgt == null) return p.hand.some(id => tak(id)) ? 'Kortene med gul kant kan ' + (p.hand.some(id => !tak(id) && kanNoe(p, id)) ? 'ta noe eller bygge' : 'ta noe fra bordet') + '. Velg et kort.' : p.hand.some(id => kanNoe(p, id)) ? 'Du kan ikke ta noe, men kortene med gul kant kan bygge.' : 'Ingen av kortene dine kan ta noe. Velg et kort å legge ut.';
      const m = mulige(), b = mot ? 'bygge ' + mot.v + ': kortet teller ' + C.bord(valgt) + ' på bordet.' : 'bygge på kortene med lilla kant.';
      if (m.length) return tar.length ? 'Du kan ta ' + antall(tar.length) + ', eller ' + b : 'Du kan ' + b;
      const v = C.haand(valgt, regler).join(' eller '); return tar.length ? navnPaa(valgt).replace(/^./, c => c.toUpperCase()) + ' er verdt ' + v + '. Trykk på kort på bordet for å velge andre.' : 'Kortet er verdt ' + v + '. Ingenting på bordet blir det.';
    },
    knapper: () => valgt == null ? '' : '<button type="button" data-a="ut"' + (tar.length || mot ? '' : ' class="go"') + '>Legg ut</button>' + (mot ? '<button type="button" data-a="bygg"' + (tar.length ? '' : ' class="go"') + '>Bygg ' + mot.v + '</button>' : '') + (tar.length ? '<button type="button" data-a="ta" class="go">Ta ' + antall(tar.length) + '</button>' : ''),
    knapp: a => { if (valgt == null) return; if (a === 'bygg') { if (mot) bygg(aktiv(), valgt, mot.paa, mot.v); } else utfor(aktiv(), valgt, a === 'ta' ? tar : null); },
    trykk, dra: id => G.players[aktiv()].hand.includes(id) ? [id] : null,
    draStart: ids => { if (valgt !== ids[0]) velgKort(ids[0]); M.els.forEach((e, i) => { e.classList.toggle('selc', tar.includes(i)); e.classList.toggle('mulig', B.hint && mulige().some(m => m.paa.includes(i))); }); },
    over(k) { dekk.classList.toggle('over', inni(k)); const u = under(k), m = u == null ? null : byggMed(u); M.els.forEach((e, i) => e.classList.toggle('merket', !!m && m.paa.includes(i))); },
    slipp(ids, k) { dekk.classList.remove('over'); if (!inni(k)) { slippValg(); return false; }
      // sluppet oppå et kort: bygg eller ta akkurat det. Går begge deler, velger spilleren med knappene.
      const u = under(k); if (u != null) { const m = byggMed(u), t = taMed(u); if (m && t) { mot = m; tar = t.ids; Spill.toast('Vil du ta eller bygge?'); return false; } if (m) { bygg(aktiv(), ids[0], m.paa, m.v); return true; } if (t) tar = t.ids; }
      utfor(aktiv(), ids[0], tar); return true;
    },
    maskin(pi) { const c = window.CasinoAI.velg(G, pi, regler); if (c.paa) bygg(pi, c.id, c.paa, c.v); else utfor(pi, c.id, c.ta); },
    nyRunde, tom() { if (G && G.phase === 'over') G = null; }, rydd() { if (dekk) { dekk.style.cssText = 'width:0;height:0'; tall.hidden = true; } merker.forEach(e => e.remove()); merker = []; },
    tilbake() { if (G.vent) { const v = G.vent; G.vent = null; vis = null; utfor(v.pi, v.id, v.ta); } },
    hjelp: '<h3>Slik spiller du casino</h3><p>Målet er å ta kort fra bordet. Dere får fire kort hver, og fire legges åpent på bordet. Når hendene er tomme, deles det ut fire nye, helt til kortstokken er tom.</p>'
      + '<p><b>På din tur</b> spiller du ett kort. Enten tar du kort fra bordet, eller så legger du kortet ut.</p>'
      + '<p><b>Å ta kort:</b> du kan ta et kort med samme verdi, eller flere kort som til sammen blir verdien. Med en 9-er kan du for eksempel ta 9, 4 og 5, og 6 og 3, alt på én gang.</p>'
      + '<p><b>Verdier:</b> knekt er 11, dame 12 og konge 13. Tre kort er verdt mer på hånden enn på bordet: <b>ess</b> er 1 på bordet, men 14 fra hånden. <b>Spar 2</b> er 2 på bordet, men 15 fra hånden. <b>Ruter 10</b> er 10 på bordet, men 16 fra hånden.</p>'
      + '<p><b>Å bygge:</b> du kan legge et kort fra hånden oppå et kort på bordet, slik at de to til sammen blir det et annet kort på hånden din er verdt. Da er de ett bygg, og det kan bare tas samlet, av et kort med akkurat den verdien. Har du ruter 10, kan du legge en 6-er på en 10-er. Bygget er verdt 16, og bare ruter 10 kan ta det.</p>'
      + '<p>Kort du legger på bordet, teller alltid bordverdien: ruter 10 teller 10, ess 1 og spar 2 teller 2. Andre kan ta bygget ditt hvis de har riktig kort. De kan også legge på et kort til og øke verdien, men du kan ikke øke ditt eget bygg.</p>'
      + '<p><b>Tabbe:</b> tar du alle kortene på bordet, får du et ekstra poeng.</p>'
      + '<p><b>Slik gjør du det:</b> trykk på et kort på hånden. Appen velger de beste kortene du kan ta, og du kan trykke på kortene på bordet for å velge andre. Trykk så «Ta», «Bygg» eller «Legg ut», eller dra kortet inn på bordet. Drar du det oppå et kort med lilla kant, bygger du.</p>'
      + '<p><b>Poeng:</b> ruter 10 gir 2, spar 2 gir 1 og hvert ess gir 1. Den som har flest spar, flest kort og tok siste stikk, får poeng for det. Er det likt, får ingen poenget. Kortene som ligger igjen til slutt, går til den som tok sist.</p><p>Dere spiller runder til noen når målet.</p>'
  });
  const kanNoe = (p, id) => tak(id) || C.byggValg(p.hand, id, G.bord, G.bygg, G.turn, regler).length > 0;
  function merke(id) { // kantfarge på kort på bordet: lyseblå = blir tatt, lilla = kan bygges på
    const m = B.hint && valgt != null && aktiv() >= 0 && byggMed(id); return (tar.includes(id) ? 'selc' : G.siste.includes(id) ? 'fresh' : '') + (mot && mot.paa.includes(id) ? ' merket' : m ? ' mulig' : '');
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
      + '<h3>Bygging</h3>' + sw('bygg', 'Bygging', 'Legg et kort oppå et annet på bordet, så de til sammen blir verdien av ett kort') + sw('byggHa', 'Du må ha kortet som kan ta bygget', 'Av: du kan bygge alt opp til 16, også uten å ha kortet selv')
      + '<h3>Verdier</h3>' + sw('ess1', 'Ess fra hånden kan også være 1', 'Av: ess er alltid 14 fra hånden og 1 på bordet') + '<h3>Poeng for flest spar</h3>' + seg('spar', [[1, '1 poeng'], [2, '2 poeng']])
      + '<h3>Andre poeng</h3>' + sw('kort', 'Flest kort', '1 poeng til den som har tatt flest kort') + sw('siste', 'Siste stikk', '1 poeng til den som tar sist') + sw('tabbe', 'Tabbe', '1 poeng hver gang noen tar alle kortene på bordet') });
  const side = document.getElementById('pg-casino-regler');
  function tegnRegler() { side.querySelectorAll('input[data-ca]').forEach(i => { const v = regler[i.dataset.ca]; i.checked = i.type === 'radio' ? +i.value === v : !!v; if (i.dataset.ca === 'byggHa') { i.disabled = !regler.bygg; i.parentNode.style.opacity = regler.bygg ? '' : .45; } }); document.getElementById('casinoNote').textContent = 'Reglene varierer. Velg slik dere pleier å spille.' + (G && G.phase !== 'over' ? ' Endringer gjelder med en gang.' : ''); }
  side.addEventListener('change', e => { const i = e.target, k = i.dataset.ca; if (!k) return; regler[k] = i.type === 'radio' ? +i.value : i.checked; if (!vis) slippValg(); M.def.render(); tegnRegler(); lagre(); });
  Spill.css('.motor .ic.mulig{box-shadow:0 0 0 3px #c79bff}.motor .ic.merket{box-shadow:0 0 0 5px #a45cff}.motor .ic.selc.merket{box-shadow:0 0 0 4px #7cd4ff,0 0 0 8px #a45cff}.cbygg{position:absolute;transform:translate(-50%,-50%);z-index:680;background:#5b21a6;color:#fff;font-weight:700;line-height:1;padding:.4em .7em;border-radius:99px;white-space:nowrap;pointer-events:none;box-shadow:0 2px 6px rgba(0,0,0,.4)}.cbord{position:absolute;border-radius:26px;z-index:0;transition:background .2s}.cbord.over{background:rgba(255,205,60,.14);box-shadow:inset 0 0 0 3px rgba(255,205,60,.7)}.ctab td small{display:block;color:var(--on-paper-2);line-height:1.3}');
  M.def.test = { get G() { return G; }, set G(x) { G = x; }, get regler() { return regler; }, get valgt() { return valgt; }, get tar() { return tar; }, get mot() { return mot; }, get opptatt() { return M.opptatt; } };
})();
