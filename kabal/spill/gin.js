// Gin rummy for to. Reglene ligger i gin-regler.js, maskinen i gin-ai.js. Her er bordet, knappene, tekstene og innstillingene.
(function () {
  'use strict';
  const R = window.GinRegler, B = Spill.bord, KEY = 'gin-v1', { rank, suit } = R, FARGE = ['spar', 'hjerter', 'ruter', 'kløver'], SORT = [0, 1, 3, 2];
  let G = null, regler = { ...R.STD }, stand = {}, valgt = null, M = null, hbunke = null, hstokk = null, tall = null;
  (function () { const d = Spill.hent(KEY); if (!d) return; for (const k in regler) if (d.regler && k in d.regler) regler[k] = d.regler[k]; stand = d.stand || {}; G = d.G || null; })();
  const lagre = () => Spill.lagre(KEY, { regler, stand, G }), top = a => a[a.length - 1];
  const navnPaa = id => FARGE[suit(id)] + ' ' + ({ 1: 'ess', 11: 'knekt', 12: 'dame', 13: 'konge' }[rank(id)] || rank(id));
  const aktiv = () => G && G.phase !== 'over' && G.players[G.turn].human && !G.players[G.turn].fjern ? G.turn : -1;

  /* ---------- hånden spilles ----------
     phase: 'tilbud' (vil noen ha det første åpne kortet?), 'trekk', 'kast', 'over' */
  function nyRunde(forfra) {
    const ps = Spill.runde(B.liste()).map(p => ({ ...p, hand: [], act: '' })), hvem = ps.map(p => p.seat).join();
    if (forfra || stand.hvem !== hvem || stand.ferdig) stand = { hvem, p: {}, seire: {}, runde: 0, giver: '' };
    const d = Spill.blandet([...Array(52).keys()]); let g = ps.findIndex(p => p.seat === stand.giver); if (g < 0) g = Spill.tilfeldig(2);
    stand.giver = ps[g].seat; stand.runde++; for (const p of ps) p.hand = d.splice(-10); const aapent = d.pop();
    G = { players: ps, deck: d, bunke: [aapent], kjent: [[], []], turn: 1 - g, phase: 'tilbud', tilbud: 0, trekk: 0, tatt: null, ny: null, grense: regler.okl ? (rank(aapent) === 1 ? 0 : R.verdi(aapent)) : 10 };
    ps[g].act = 'Delte ut'; valgt = null; M.utdeling(); lagre();
  }
  function nei() { // vil ikke ha det første kortet
    const p = G.players[G.turn]; p.act = 'Ville ikke ha kortet'; G.turn = 1 - G.turn; G.tilbud++; if (G.tilbud > 1) { G.phase = 'trekk'; G.maaTrekke = true; } M.tegn(); lagre();
  }
  function ta(fra) {
    const pi = G.turn, p = G.players[pi]; valgt = null;
    if (fra === 'bunke') { const id = G.bunke.pop(); p.hand.push(id); G.kjent[pi].push(id); G.tatt = G.ny = id; p.act = 'Tok ' + navnPaa(id); Spill.snd('place'); }
    else { const id = G.deck.pop(); p.hand.push(id); G.tatt = null; G.ny = id; p.act = 'Trakk et kort'; if (M.viser(p)) M.fly(id); Spill.snd('flip'); }
    G.maaTrekke = false; G.trekk++; G.phase = 'kast'; M.tegn(); lagre();
  }
  function kast(id, bank) {
    const pi = G.turn, p = G.players[pi]; valgt = null; p.hand = p.hand.filter(x => x !== id); G.kjent[pi] = G.kjent[pi].filter(x => x !== id); G.bunke.push(id); G.tatt = G.ny = null; Spill.snd('place');
    p.act = 'Kastet ' + navnPaa(id); if (bank) { slutt(pi); return; }
    if (G.deck.length <= 2) { slutt(-1); return; }
    G.turn = 1 - pi; G.phase = 'trekk'; M.tegn(); lagre();
  }
  function slutt(pi) {
    G.phase = 'over'; if (pi < 0) { G.res = null; M.tegn(); lagre(); setTimeout(visSlutt, 900); return; }
    const o = R.oppgjor(G.players[pi].hand, G.players[1 - pi].hand, regler), v = o.vinner === 'banker' ? pi : 1 - pi, w = Spill.sete(G.players[v]), l = Spill.sete(G.players[1 - v]);
    G.players[pi].act = o.gin ? 'Gin!' : 'Banket med ' + o.b.dw; G.res = { pi, v, poeng: o.poeng, gin: o.gin, kontra: o.kontra, b: o.b, m: o.m };
    stand.p[w] = (stand.p[w] || 0) + o.poeng; stand.seire[w] = (stand.seire[w] || 0) + 1; stand.giver = w;
    if (stand.p[w] >= regler.maal) { stand.ferdig = true; G.res.ferdig = true; const tap = stand.p[l] || 0; G.res.slutt = [stand.p[w] + (tap ? 100 : 200) + 20 * stand.seire[w], tap + 20 * (stand.seire[l] || 0)]; }
    M.tegn(); lagre(); setTimeout(visSlutt, 1100);
  }
  const mini = ids => '<span class="gmk">' + ids.map(id => '<img src="' + Spill.deckURI(rank(id), suit(id), 1) + '" alt="' + navnPaa(id) + '">').join('') + '</span>';
  function visSlutt() {
    if (!G || G.phase !== 'over' || Spill.aktiv !== 'gin') return; const P = G.players, r = G.res;
    if (!r) { B.resultat('Hånden er avbrutt', [], { html: '<p>Det er bare to kort igjen i kortstokken, og ingen har banket. Ingen får poeng, og det deles ut på nytt.</p>', igjen: 'Del ut på nytt', lyd: false }); return; }
    const a = P[r.pi], b = P[1 - r.pi], v = P[r.v], hvem = M.erDu(v) ? 'Du' : v.name, rad = (p, d, grupper, paa) => '<div class="ghand"><b>' + Spill.esc(p.name) + '</b> <small>' + (d.dw ? d.dw + ' poeng i løse kort' : 'ingen løse kort') + '</small><div>' + grupper.map(mini).join('') + (d.loese.length ? '<span class="gls"><small>Løse</small>' + mini(d.loese) + '</span>' : '') + '</div>' + (paa && paa.length ? '<small>La på ' + paa.map(navnPaa).join(' og ') + '</small>' : '') + '</div>';
    const t = r.gin ? hvem + ' fikk gin!' : r.kontra ? hvem + ' vant på kontra' : hvem + ' vant hånden';
    const hv = r.gin ? regler.gin + ' poeng for gin' + (r.m.dw ? ' + ' + r.m.dw + ' for de løse kortene til ' + b.name : '') : r.kontra ? b.name + ' hadde ikke flere løse poeng enn ' + a.name + ', som banket. Det gir ' + regler.kontra + ' poeng ekstra.' : r.m.dw + ' − ' + r.b.dw + ' = ' + r.poeng;
    const html = rad(a, r.b, r.gin ? r.b.grupper : r.m.bankers) + rad(b, r.m, r.m.grupper, r.m.paa) + '<p><b>+' + r.poeng + ' poeng til ' + Spill.esc(v.name) + '.</b> ' + Spill.esc(hv) + '</p><table class="stats"><tbody><tr><th></th><th>Hender</th><th>Poeng</th></tr>' + P.map(p => '<tr><td>' + Spill.esc(p.name) + '</td><td>' + (stand.seire[Spill.sete(p)] || 0) + '</td><td><b>' + (stand.p[Spill.sete(p)] || 0) + '</b></td></tr>').join('') + '</tbody></table>'
      + (r.ferdig ? '<p style="margin-top:12px"><b>' + Spill.esc(hvem) + ' vant spillet ' + r.slutt[0] + '–' + r.slutt[1] + '.</b> Med ' + ((stand.p[Spill.sete(P[1 - r.v])] || 0) ? 100 : 200) + ' poeng for seieren og 20 for hver hånd.</p>' : '<p class="note" style="margin-top:12px">Dere spiller til ' + regler.maal + ' poeng.</p>');
    B.resultat(r.ferdig ? (M.erDu(v) ? 'Du vant spillet!' : v.name + ' vant spillet!') : t, [], { html, igjen: r.ferdig ? 'Nytt spill' : 'Neste hånd', lyd: M.erDu(v) || M.menn() > 1 });
  }

  /* ---------- trykk ---------- */
  const etter = id => R.dw(G.players[G.turn].hand.filter(x => x !== id));   // løse poeng hvis kortet kastes
  function proevTa(fra) {
    if (fra === 'deck') { if (G.phase === 'tilbud') Spill.toast('Ta kortet i bunken, eller trykk «Nei takk».'); else if (G.phase === 'trekk') ta('deck'); else Spill.toast('Du har trukket. Kast et kort.'); return; }
    if (G.phase === 'kast') { if (valgt != null) proevKast(valgt); else Spill.toast('Trykk på kortet du vil kaste.'); return; }
    if (G.maaTrekke) Spill.toast('Begge sa nei til kortet. Trekk fra kortstokken.'); else ta('bunke');
  }
  function proevKast(id) { if (id === G.tatt) { M.nei(id); Spill.toast('Du kan ikke kaste kortet du nettopp tok fra bunken.'); return false; } kast(id, false); return true; }
  function trykk(hva, id) {
    if (hva !== 'k') { proevTa(hva); return; } const p = G.players[aktiv()];
    if (G.deck.includes(id)) { proevTa('deck'); return; } if (G.bunke.includes(id)) { proevTa('bunke'); return; } if (!p.hand.includes(id)) return;
    if (G.phase !== 'kast') { Spill.toast(G.phase === 'tilbud' ? 'Vil du ha kortet i bunken?' : 'Trekk et kort først.'); return; }
    valgt = valgt === id ? null : id; M.tegn();
  }
  const paa = (k, x) => Math.abs(k.x - x) < L().cwP * .95 && Math.abs(k.y - L().cy) < L().cwP * 1.3, L = () => M.L;
  function deling(p) { const h = p.hand; return R.del(h); }
  M = Spill.bordmotor({
    id: 'gin', navn: 'Gin rummy', om: 'Samle sett og rekker, for to', kort: '1-1', spillere: [2, 2], reglerSide: 'gin-regler', regelobjekt: R,
    G: () => G, aktiv, minst: 11.9, rader: 2, maksKort: 170, tempo: 1600, lagre,
    ordne(p) { const d = deling(p), ut = []; d.grupper.sort((a, b) => a[0] - b[0]).forEach(g => ut.push(...g, null)); const l = d.loese.sort((a, b) => SORT[suit(a)] - SORT[suit(b)] || rank(a) - rank(b)); if (!l.length) ut.pop(); return ut.concat(l); },
    valgt: id => valgt === id, klasse: (id, p, min) => valgt === id ? 'selc' : id === G.ny && min ? 'fresh' : '',
    teller: p => (stand.p[Spill.sete(p)] || 0) + ' poeng', merke: () => G.grense === 10 ? '' : G.grense ? 'Bank på ' + G.grense : 'Bare gin',
    plass: o => { const w = o.reg.r - o.reg.l, h = o.reg.b - o.reg.t; o.cwP = Math.round(Math.max(44, Math.min(o.x * .8, 120, h / 1.75, w / 2.9))); return h > o.cwP * 1.4 + (B.hint && w < o.cwP * 2.8 + 200 ? 74 : 20) && o.cwP > o.x * .6; },
    midt(L, legg) {
      const { cwP, reg: R0 } = L, ch = cwP * 1.4, smal = R0.r - R0.l < cwP * 2.8 + 200; if (!L.cwP) L.cwP = 60; if (B.hint && smal) L.cy = R0.t + Math.max(ch / 2 + 6, (R0.b - R0.t - 74) / 2); let dx = L.cx - cwP * .68, px = L.cx + cwP * .68;
      if (B.hint && !smal && R0.r - (px + cwP * .8) < 190) { dx = R0.l + 14 + cwP / 2; px = dx + cwP * 1.36; } L.dx = dx; L.px = px;
      G.deck.forEach((id, k) => legg(id, dx - Math.min(k, 8) * .6, L.cy - Math.min(k, 8) * .6, 0, cwP, 100 + k, false, ''));
      const n = G.bunke.length; G.bunke.forEach((id, k) => { const b = n - 1 - k; legg(id, px - Math.min(b, 3) * cwP * .04, L.cy, b ? id * 37 % 9 - 4 : 0, cwP, 200 + k, true, ''); });
      if (!hbunke) { const ny = (c, s) => { const e = document.createElement('div'); e.className = c; if (s) e.dataset.s = s; M.stage.appendChild(e); return e; }; hbunke = ny('gPile', 'bunke'); hstokk = ny('gDeck', 'deck'); tall = ny('gDeckN'); }
      const boks = (e, x) => { e.style.cssText = 'left:' + (x - cwP / 2 - 6) + 'px;top:' + (L.cy - ch / 2 - 6) + 'px;width:' + (cwP + 12) + 'px;height:' + (ch + 12) + 'px'; }; boks(hbunke, px); boks(hstokk, dx);
      const min = aktiv() >= 0 && !M.opptatt && B.hint; hbunke.dataset.empty = n ? 0 : 1; hbunke.classList.toggle('ready', min && (G.phase === 'tilbud' || valgt != null && valgt !== G.tatt)); hbunke.classList.toggle('kan', min && G.phase === 'trekk' && !G.maaTrekke); hstokk.classList.toggle('ready', min && G.phase === 'trekk');
      tall.textContent = G.deck.length; tall.style.cssText = 'left:' + (dx - cwP / 2 - 10) + 'px;top:' + (L.cy - ch / 2 - 10) + 'px';
      return [{ x0: px + cwP * .62, x1: R0.r - 8, y0: R0.t, y1: R0.b }, { x0: R0.l + 8, x1: dx - cwP * .7, y0: R0.t, y1: R0.b }, { x0: R0.l + 8, x1: R0.r - 8, y0: L.cy + ch / 2 + 8, y1: R0.b - 2 }, { x0: R0.l + 8, x1: R0.r - 8, y0: R0.t, y1: L.cy - ch / 2 - 8 }];
    },
    hint(p) {
      if (!G.players[G.turn].human || G.turn !== G.players.indexOf(p)) return ''; const t = top(G.bunke);
      if (G.phase === 'tilbud') return 'Vil du ha ' + navnPaa(t) + '? Hvis ikke, får den andre velge.';
      if (G.phase === 'trekk') return (G.maaTrekke ? 'Trekk fra kortstokken.' : 'Trekk fra kortstokken, eller ta ' + navnPaa(t) + ' fra bunken.') + ' Du har ' + R.dw(p.hand) + ' poeng i løse kort.';
      if (valgt == null) { const m = Math.min(...p.hand.filter(x => x !== G.tatt).map(etter)); return m === 0 ? 'Du kan få gin! Velg det siste løse kortet.' : m <= G.grense ? 'Du kan banke. Velg kortet du vil kaste.' : 'Velg et kort å kaste. De løse kortene ligger sist.'; }
      if (valgt === G.tatt) return 'Du kan ikke kaste kortet du nettopp tok fra bunken. Velg et annet kort.';
      return 'Kaster du ' + navnPaa(valgt) + ', har du ' + etter(valgt) + ' poeng i løse kort.';
    },
    knapper(p) {
      const k = (a, t, go) => '<button type="button" data-a="' + a + '"' + (go ? ' class="go"' : '') + '>' + t + '</button>';
      if (G.phase === 'tilbud') return k('nei', 'Nei takk') + k('ta', 'Ta kortet', true);
      if (G.phase === 'kast' && valgt != null && valgt !== G.tatt) { const d = etter(valgt); return k('kast', 'Kast', d > G.grense) + (d <= G.grense ? k('bank', d ? 'Bank med ' + d : 'Gin!', true) : ''); }
      return '';
    },
    knapp(a) { if (a === 'nei' && G.phase === 'tilbud') nei(); else if (a === 'ta' && G.phase === 'tilbud') ta('bunke'); else if (valgt != null && G.phase === 'kast') { if (a === 'kast') proevKast(valgt); else if (a === 'bank' && valgt !== G.tatt && etter(valgt) <= G.grense) kast(valgt, true); } },
    trykk,
    // dra et kort til bunken for å kaste, eller fra kortstokken eller bunken til hånden for å ta det
    dra(id) { const p = G.players[aktiv()]; if (G.phase === 'kast') return p.hand.includes(id) ? [id] : null; if (G.phase === 'trekk' && G.deck.includes(id)) return [top(G.deck)]; return G.bunke.includes(id) && !G.maaTrekke ? [top(G.bunke)] : null; },
    over: k => hbunke.classList.toggle('over', G.phase === 'kast' && paa(k, L().px)),
    slipp(ids, k) {
      hbunke.classList.remove('over'); if (G.phase === 'kast') return paa(k, L().px) && proevKast(ids[0]);
      const R0 = L().reg; if (k.x > R0.l && k.x < R0.r && k.y > R0.t && k.y < R0.b) return false; ta(G.deck.includes(ids[0]) ? 'deck' : 'bunke'); return true;
    },
    maskin(pi) {
      const A = window.GinAI; if (G.phase === 'tilbud') { if (A.ta(G, pi)) ta('bunke'); else nei(); return; }
      if (G.phase === 'trekk') { ta(!G.maaTrekke && A.ta(G, pi) ? 'bunke' : 'deck'); return; } const c = A.kast(G, pi, regler); kast(c.id, c.bank);
    },
    nyRunde, tom() { if (G && G.phase === 'over') G = null; },
    nettInn(d, nySlutt) { for (const k in regler) if (d.regler && k in d.regler) regler[k] = d.regler[k]; stand = d.stand || {}; G = d.G; valgt = null; if (nySlutt) visSlutt(); }, rydd() { if (hbunke) [hbunke, hstokk, tall].forEach(e => { e.style.cssText = 'width:0;height:0;left:-99px'; }); },
    hjelp: '<h3>Slik spiller du gin rummy</h3><p>Målet er å samle kortene på hånden i <b>sett</b> (tre eller fire med samme tall) og <b>rekker</b> (tre eller flere på rad i samme farge). Kort som ikke er med i noe, kalles <b>løse kort</b>. Du vil ha så få poeng i løse kort som mulig.</p>'
      + '<p>Ess teller 1, bildekort 10 og resten det tallet viser. I en rekke er ess alltid lavest: ess, 2, 3.</p><p><b>Starten:</b> dere får ti kort hver, og ett kort legges åpent. Den som ikke delte ut, kan ta det. Hvis ikke, får den andre sjansen.</p>'
      + '<p><b>På din tur</b> trekker du ett kort fra kortstokken, eller tar det øverste i bunken. Så kaster du ett kort. Du kan ikke kaste kortet du nettopp tok fra bunken. Trykk på kortet og så «Kast», eller dra det til bunken.</p>'
      + '<p><b>Å banke:</b> har du 10 poeng eller mindre i løse kort etter at du har kastet, kan du banke og avslutte hånden. Har du ingen løse kort, er det <b>gin</b>.</p>'
      + '<p><b>Oppgjøret:</b> når noen banker, kan den andre legge løse kort på bankerens sett og rekker. Det gjør appen for dere. Den som banket, får forskjellen i poeng. Har den andre like få eller færre poeng i løse kort, er det <b>kontra</b>: da får den andre forskjellen og ekstra poeng. Ved gin kan ingen legge på, og det gir ekstra poeng.</p>'
      + '<p>Er det bare to kort igjen i kortstokken, blir hånden avbrutt. Vinneren av en hånd deler ut neste. Den som først når målet, vinner. Da legges det til 100 poeng for seieren (200 hvis den andre har null) og 20 for hver vunnet hånd.</p><p>Appen sorterer hånden for deg. Sett og rekker ligger først, løse kort sist.</p>'
  });

  /* ---------- regelsiden ---------- */
  Spill.side('gin', { id: 'gin-regler', regler: true, t: 'Regler', ikon: Spill.IKON.regler, sub: () => 'Til ' + regler.maal + ' poeng' + (regler.okl ? ', Oklahoma' : ''), aapne: tegnRegler,
    html: '<p class="note" id="ginNote"></p><h3>Hvor mange poeng spiller dere til?</h3><div class="seg nw">' + [50, 100, 150].map(v => '<label><input type="radio" name="gin-maal" data-g1="maal" value="' + v + '"><span>' + v + '</span></label>').join('') + '</div>'
      + '<h3>Ekstra poeng</h3><div class="seg">' + [['20-10', '20 for gin, 10 for kontra'], ['25-25', '25 for gin, 25 for kontra']].map(v => '<label><input type="radio" name="gin-bonus" data-g1="bonus" value="' + v[0] + '"><span>' + v[1] + '</span></label>').join('') + '</div>'
      + '<h3>Når kan du banke?</h3><label class="sw"><span>Oklahoma<small>Det første åpne kortet bestemmer hvor mange poeng i løse kort du kan banke med. Er det et ess, må du ha gin. Av: alltid 10.</small></span><input type="checkbox" data-g1="okl"></label>' });
  const side = document.getElementById('pg-gin-regler');
  function tegnRegler() { side.querySelectorAll('input[data-g1]').forEach(i => { const k = i.dataset.g1; i.checked = k === 'okl' ? regler.okl : k === 'maal' ? +i.value === regler.maal : i.value === regler.gin + '-' + regler.kontra; }); document.getElementById('ginNote').textContent = G && G.phase !== 'over' ? 'Endringer gjelder med en gang, bortsett fra Oklahoma, som gjelder fra neste hånd.' : 'Reglene varierer. Velg slik dere pleier å spille.'; }
  side.addEventListener('change', e => { const i = e.target, k = i.dataset.g1; if (!k) return; if (k === 'okl') regler.okl = i.checked; else if (k === 'maal') regler.maal = +i.value; else [regler.gin, regler.kontra] = i.value.split('-').map(Number); lagre(); });
  Spill.css('.gmk{display:inline-flex;margin:4px 12px 4px 0;vertical-align:middle}.gmk img{width:46px;height:64px;border-radius:5px;box-shadow:0 1px 3px rgba(0,0,0,.4);margin-left:-18px}.gmk img:first-child{margin-left:0}@media (max-width:520px){.gmk{margin-right:8px}.gmk img{width:40px;height:56px;margin-left:-20px}}.ghand{padding:8px 0 10px;border-bottom:1px solid #efe9db;margin-bottom:8px}.ghand small{color:var(--on-paper-2)}.gls{display:inline-flex;align-items:center;gap:6px}.gPile.kan{box-shadow:0 0 0 2px rgba(255,214,102,.5)}');
  M.def.test = { get G() { return G; }, get regler() { return regler; }, get valgt() { return valgt; }, get stand() { return stand; }, get opptatt() { return M.opptatt; } };
})();
