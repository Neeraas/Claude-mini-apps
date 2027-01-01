// Felles: rammen rundt spillene. Meny, bytte av spill og dialoger. Her finnes ingen spilleregler.
// Et spill melder seg med Spill.reg({...}) og får sin egen flate, sine egne menysider og sin egen lagring.
(function () {
  'use strict';
  const S = window.Spill, $ = S.$, liste = [], sider = [], gammel = {};
  const finn = id => liste.find(g => g.id === id);
  const el = h => { const t = document.createElement('template'); t.innerHTML = h; return t.content; };
  const naa = () => finn(S.aktiv);

  /* ---------- det spillene bruker for å melde seg ---------- */
  S.aktiv = '';
  S.css = t => { const s = document.createElement('style'); s.textContent = t; document.head.appendChild(s); };
  S.html = (flate, dialoger) => { $('spillflate').appendChild(el(flate)); if (dialoger) $('dialoger').appendChild(el(dialoger)); };
  // side i menyen som bare vises i dette spillet: { id, t, navn, ikon, html, sub(), aapne() }
  S.side = (spill, o) => { sider.push({ spill, ...o }); $('setm').querySelector('.box').appendChild(el('<div class="pg" id="pg-' + o.id + '" data-t="' + o.t + '" hidden>' + o.html + '</div>')); };
  // valg i Appinnstillinger som bare gjelder dette spillet
  S.app = (spill, html) => $('pg-app').appendChild(el('<div id="app-' + spill + '" data-spill="' + spill + '">' + html + '</div>'));
  S.reg = g => { liste.push(g); return g; };
  S.finn = finn; S.naa = naa;
  S.show = i => { $(i).hidden = false; const b = $(i).querySelector('button'); if (b) b.focus({ preventScroll: true }); };
  S.hide = i => { $(i).hidden = true; };
  S.esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // Trygg lagring: hvert spill bruker sin egen nøkkel
  S.lagre = (k, v) => { if (S.nett && S.nett.lagre(k, v)) return; try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { } };   // ved spill på nett sendes stillingen også til de andre
  S.hent = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
  S.tilfeldig = n => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % n; };
  S.blandet = a => { const d = a.slice(); for (let i = d.length - 1; i > 0; i--) { const j = S.tilfeldig(i + 1); [d[i], d[j]] = [d[j], d[i]]; } return d; };

  // Finger, penn og mus. Eldre iPader uten pekerhendelser får berøringer oversatt.
  S.peker = (flate, ned, flytt, opp) => {
    if (window.PointerEvent) { flate.addEventListener('pointerdown', ned); addEventListener('pointermove', flytt); addEventListener('pointerup', e => opp(e, false)); addEventListener('pointercancel', e => opp(e, true)); return; }
    const hver = (e, f) => { for (const q of e.changedTouches) f({ target: q.target, pointerId: q.identifier, clientX: q.clientX, clientY: q.clientY }); };
    flate.addEventListener('touchstart', e => hver(e, ned), { passive: true }); flate.addEventListener('touchmove', e => { if (e.touches.length < 2) e.preventDefault(); hver(e, flytt); }, { passive: false });
    flate.addEventListener('touchend', e => hver(e, q => opp(q, false))); flate.addEventListener('touchcancel', e => hver(e, q => opp(q, true)));
  };

  // Skriften i topplinjen krymper litt hvis den ikke får plass
  S.fitBar = id => {
    const b = $(id); if (!b || !b.offsetParent) return; const t = b.querySelector('.ttl'), g = b.querySelector('.cgrp') || t;
    const n = t.textContent.length + ',' + t.querySelectorAll('[hidden]').length + ',' + innerWidth + ',' + innerHeight; if (b._maalt === n) return; b._maalt = n;
    let f = 1; g.style.fontSize = '';
    while (t.scrollWidth > t.clientWidth + 1 && f > .72) { f -= .04; g.style.fontSize = f + 'em'; }
  };
  addEventListener('resize', () => { const g = naa(); if (g) S.fitBar(g.topp); });

  /* ---------- bytte spill ---------- */
  S.bytt = id => {
    if (!finn(id)) id = liste[0].id;
    const f = naa(); if (f && f.leave) f.leave();
    S.aktiv = id; document.body.dataset.game = id; try { localStorage.setItem('kort-spill', id); } catch (_) { }
    document.querySelectorAll('.spill').forEach(e => e.classList.toggle('paa', e.id === finn(id).rot));
    document.querySelectorAll('[data-spill]').forEach(e => { e.hidden = e.dataset.spill !== id; });
    const g = finn(id); try { if (gammel[id]) { gammel[id] = false; g.repaint(); } g.enter(); } catch (e) { meld('start av ' + id, e); }
    S.fitBar(g.topp);
  };
  // Kortene har fått nytt utseende: tegn spillet på skjermen nå, og de andre når de åpnes
  S.repaint = () => { liste.forEach(g => { gammel[g.id] = true; }); const g = naa(); if (g) { gammel[g.id] = false; g.repaint(); } };

  /* ---------- meny: én side om gangen, med lukkeknapp som alltid er synlig ---------- */
  const IKON = {
    game: '<rect x="4" y="5" width="10" height="14" rx="2"/><path d="M17 6.5l2.6.9a1.6 1.6 0 0 1 1 2L17.6 18"/>',
    look: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.6-2.2-.5-1.6.5-2.800 2-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10z"/><circle cx="7.500" cy="11" r=".8"/><circle cx="11" cy="7.300" r=".8"/><circle cx="15.800" cy="8.500" r=".8"/>',
    nett: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><circle cx="12" cy="6" r="3"/><path d="M10.500 8.600 7.500 14.400M13.500 8.600l3 5.800M9 17h6"/>',
    app: '<path d="M10.300 3h3.400l.5 2.500 1.900 1.100 2.400-.8 1.700 2.900-1.900 1.700v2.200l1.900 1.700-1.700 2.900-2.400-.8-1.900 1.100-.5 2.500h-3.400l-.5-2.500-1.900-1.100-2.400.8-1.700-2.900 1.900-1.700v-2.200L3.900 8.700l1.700-2.900 2.400.8 1.900-1.100z"/><circle cx="12" cy="11.500" r="2.800"/>'
  };
  S.IKON = {
    regler: '<path d="M6 3h9l4 4v14H6z"/><path d="M9.5 11h6M9.5 15h6"/>',
    hist: '<path d="M4 12a8 8 0 1 0 2.600-5.900L4 8.500"/><path d="M4 4v4.500h4.500M12 8v4.500l3 1.800"/>',
    stat: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    hjelp: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.200a2.600 2.600 0 0 1 5 .9c0 1.800-2.500 2.200-2.500 3.900"/><path d="M12 17.200v.1"/>'
  };
  const punkt = (pg, ikon, navn, sub) => '<button type="button" class="mi" data-pg="' + pg + '"><svg viewBox="0 0 24 24">' + ikon + '</svg><span><b>' + navn + '</b><small>' + S.esc(sub || '') + '</small></span><svg class="ch" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button>';
  function rot() {
    const g = naa(), egne = sider.filter(s => s.spill === g.id), p = s => punkt(s.id, s.ikon, s.navn || s.t, s.sub ? s.sub() : '');
    $('pg-root').innerHTML = punkt('game', IKON.game, 'Bytt spill', 'Du spiller ' + g.navn)
      + egne.filter(s => s.regler).map(p).join('')
      + (S.nett ? punkt('nett', IKON.nett, 'Spill sammen på nett', S.nett.status()) : '')
      + punkt('look', IKON.look, 'Utseende', 'Kortdesign, bakside og egne bilder')
      + punkt('app', IKON.app, 'Appinnstillinger', $('app-' + g.id) ? 'Lyd, animasjoner og hvordan du flytter kort' : 'Lyd og animasjoner')
      + egne.filter(s => !s.regler).map(p).join('');
  }
  function gaa(pg) {
    document.querySelectorAll('#setm .pg').forEach(p => { p.hidden = p.id !== 'pg-' + pg; });
    $('setT').textContent = $('pg-' + pg).dataset.t; $('setBack').hidden = pg === 'root';
    if (pg === 'root') rot();
    if (pg === 'game') document.querySelectorAll('.gtile').forEach(b => { if (b.dataset.g === S.aktiv) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    const s = sider.find(x => x.id === pg); if (s && s.aapne) s.aapne();
    $('setm').querySelector('.box').scrollTop = 0;
  }
  const meld = (hva, e) => { if (window.visFeil) window.visFeil(hva + ': ' + (e && (e.stack || e.message) || e)); };
  S.meny = pg => { const g = naa(); try { if (g && g.innstillinger) g.innstillinger(); } catch (e) { meld('innstillinger', e); } S.syncU(); S.show('setm'); gaa(typeof pg === 'string' ? pg : 'root'); };
  $('setBack').onclick = () => gaa('root');
  $('setClose').onclick = () => S.hide('setm');
  $('setm').addEventListener('click', e => {
    const b = e.target.closest('.mi'); if (b) gaa(b.dataset.pg);
    const g = e.target.closest('.gtile'); if (g) { S.hide('setm'); if (S.aktiv !== g.dataset.g) S.bytt(g.dataset.g); }
  });

  function fliser() {
    const gr = [['solo', 'For én'], ['bord', 'For flere, eller mot maskinen']];
    $('gtiles').innerHTML = gr.map(([t, n]) => '<h3>' + n + '</h3><div class="gtiles">' + liste.filter(g => g.type === t).map(g => {
      const [r, s] = (g.kort || '1-0').split('-');
      return '<button type="button" class="gtile" data-g="' + g.id + '"><img src="' + (g.bilde || S.deckURI(+r, +s, 1)) + '" alt=""><b>' + g.navn + '</b><small>' + g.om + '</small></button>';
    }).join('') + '</div>').join('');
  }

  const UTGAVE = 62;                                                        // samme tall som VERSJON i sw.js
  // Dobbelttrykk skal ikke zoome. Safari regner det som dobbelttrykk når finger nummer to SETTES NED kort tid etter at den første ble løftet,
  // uansett hvor lenge den så holdes. Derfor avgjøres det når fingeren settes ned, ikke når den løftes. Trykket stoppes før Safari zoomer,
  // og klikket sendes herfra i stedet. Knip med to fingre zoomer som før.
  let sisteOpp = 0, sisteX = 0, sisteY = 0, dobbelt = false, nedX = 0, nedY = 0;
  document.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) { dobbelt = false; sisteOpp = 0; return; }
    const t = e.touches[0]; nedX = t.clientX; nedY = t.clientY; dobbelt = Date.now() - sisteOpp < 600 && Math.abs(nedX - sisteX) < 90 && Math.abs(nedY - sisteY) < 90;
  }, { passive: true, capture: true });
  document.addEventListener('touchend', e => {
    if (e.touches.length || e.changedTouches.length !== 1) { sisteOpp = 0; dobbelt = false; return; }
    const t = e.changedTouches[0], var2 = dobbelt; dobbelt = false; sisteOpp = Date.now(); sisteX = t.clientX; sisteY = t.clientY;
    const m = e.target; if (!var2 || !e.cancelable || !m || !m.closest || m.closest('input[type=text],textarea,select')) return;
    e.preventDefault();                                                     // da kommer det heller ikke noe klikk av seg selv, så det sendes her
    if (Math.abs(t.clientX - nedX) < 12 && Math.abs(t.clientY - nedY) < 12) m.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));   // ikke etter et drag
  }, { passive: false });
  document.addEventListener('dblclick', e => { if (!e.target.closest || !e.target.closest('input[type=text],textarea')) e.preventDefault(); });
  S.start = () => {
    fliser();
    // Utgaven står nederst i Appinnstillinger. Avviker det som er lagret på enheten, vises det også, så det er lett å se om en oppdatering er kommet helt inn.
    $('pg-app').appendChild(el('<p class="note" id="utgave" style="margin-top:22px">Utgave ' + UTGAVE + '</p>'));
    try { if (window.caches) caches.keys().then(k => { const n = k.map(x => (/-v(\d+)$/.exec(x) || [])[1]).filter(Boolean); if (n.length && n.join() !== String(UTGAVE)) $('utgave').textContent = 'Utgave ' + UTGAVE + ' (lagret på enheten: ' + n.join(', ') + ')'; }).catch(() => { }); } catch (_) { }
    // trykk utenfor lukker dialogen, bortsett fra der det må tas et valg
    document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m && !('fast' in m.dataset)) m.hidden = true; }));
    addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.modal:not([data-fast])').forEach(m => { m.hidden = true; }); });
    let id = ''; try { id = localStorage.getItem('kort-spill'); } catch (_) { }
    S.bytt(id);
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !/claude/.test(location.hostname)) {
      // Når en ny utgave tar over mens appen står åpen, lastes siden på nytt, så gammelt og nytt aldri blandes. Spillet er lagret og fortsetter der det var.
      if (navigator.serviceWorker.controller) { let lastet = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (lastet) return; lastet = true; setTimeout(() => location.reload(), 1200); }); }
      // Ser etter ny utgave når appen åpnes, når den hentes fram igjen, når nettet kommer tilbake, og hver halvtime mens den står åpen.
      // Uten nett skjer ingenting, og utgaven som ligger på enheten brukes. Der enheten oppgir at den er på mobilnett, sjekkes det heller ikke.
      addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
        let sist = Date.now(); const k = navigator.connection || {}, se = () => { if (navigator.onLine === false || k.type === 'cellular' || k.saveData || document.hidden || Date.now() - sist < 60000) return; sist = Date.now(); try { reg.update().catch(() => { }); } catch (_) { } };
        document.addEventListener('visibilitychange', se); addEventListener('online', se); addEventListener('pageshow', se); setInterval(se, 30 * 60000);
      }).catch(() => { }));
    }
  };
})();
