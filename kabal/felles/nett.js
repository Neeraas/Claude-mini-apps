// Spill sammen på flere enheter. Én enhet er vert og eier bordet. De andre kobler seg til verten.
// Det finnes ingen felles stilling å holde i takt: den som har tur, gjør trekket på sin egen enhet, og den nye stillingen
// sendes via verten til alle. Verten kjører maskinene og starter rundene. Her finnes ingen spilleregler.
//   Stillingen som sendes, er den samme som spillet lagrer (Spill.lagre). Hver spiller i den har «eier»: enheten som styrer plassen.
//   På hver enhet merkes de andres plasser med «fjern», og bordet snus så en selv sitter nederst.
(function () {
  'use strict';
  const S = window.Spill, $ = S.$, LAGER = 'kort-nett', CW = ['bottom', 'left', 'top', 'right'], TEGN = 'ABCDEFGHJKLMNPRSTUVWXYZ', FOR = 'anettesess-', MAKS = 3;
  let rolle = '', kode = '', navn = '', peer = null, tilVert = null, gjester = [], lobby = null, tilstand = '', feil = '';
  let meg = -1, mottar = false, turFor = -1, varOver = false, sist = 0, forsok = 0, PT = 0, RT = 0, laas = null;
  const tok = (function () { let t = ''; try { t = localStorage.getItem('kort-nett-id') || ''; if (!t) { t = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem('kort-nett-id', t); } } catch (_) { t = 'x' + Math.random().toString(36).slice(2); } return t; })();
  const husk = () => { try { if (rolle) localStorage.setItem(LAGER, JSON.stringify({ rolle, kode, navn, tid: Date.now() })); else localStorage.removeItem(LAGER); } catch (_) { } };
  const megler = () => { const m = S.hent('kort-megler'); return m && m.host ? m : {}; };        // uten oppsett brukes den åpne tjenesten til koblingsbiblioteket
  const nokkel = id => id + '-v1', spillNaa = () => { const g = S.naa(); return g && g.nettInn ? g : null; };
  const inne = () => gjester.filter(g => g.c && g.c.open), tall = { be: 0, avvist: 0 };
  const turI = (g, G) => g.nettTur ? g.nettTur() : G.turn;                                     // hvem som har lov til å sende stillingen nå

  /* ---------- stillingen: slik den sendes, og slik den ser ut på denne enheten ---------- */
  // Kopi slik den sendes og lagres: alle mennesker er mennesker, og plassene er vertens
  function kanon(v) {
    const d = JSON.parse(JSON.stringify(v));
    if (d.G && d.G.players) for (const p of d.G.players) { if (p.sete0) { p.seat = p.sete0; delete p.sete0; } delete p.fjern; }
    return d;
  }
  // Gjør stillingen til denne enhetens: de andres plasser er «fjern», og bordet snus så egen plass er nederst
  function lokal(d) {
    const P = d.G.players; meg = P.findIndex(p => p.eier === tok); const s0 = p => p.sete0 || p.seat, skift = meg >= 0 ? Math.max(0, CW.indexOf(s0(P[meg]))) : 0;
    for (const p of P) { const c = s0(p); p.sete0 = c; p.seat = CW[(CW.indexOf(c) - skift + 4) % 4]; if (p.eier) p.fjern = p.eier !== tok; else delete p.fjern; }
    return d;
  }
  // Ta imot en stilling og vis den
  function settInn(id, d) {
    const g = S.finn(id); if (!g || !g.nettInn || !d || !d.G || !Array.isArray(d.G.players)) return false;
    mottar = true;
    try {
      if (S.aktiv !== id) { S.hide('setm'); S.bytt(id); }
      lokal(d); const over = d.G.phase === 'over'; if (!over || !varOver) S.bord.lukk();
      g.nettInn(d, over && !varOver); varOver = over; turFor = turI(g, d.G);
    } catch (e) { if (window.visFeil) window.visFeil('nett: ' + (e && (e.stack || e.message) || e)); }
    mottar = false; return true;
  }

  /* ---------- sending ---------- */
  const send = (c, m) => { try { if (c && c.open) c.send(m); } catch (_) { } };
  const kringkast = (m, unntatt) => { for (const g of inne()) if (g.c !== unntatt) send(g.c, m); };
  const lobbyUt = () => { kringkast({ t: 'lobby', vert: navn, gjester: gjester.map(g => ({ navn: g.navn, inne: !!(g.c && g.c.open) })) }); tegnSide(); };
  const stillingTil = c => { const g = spillNaa(); if (!g) return; const d = S.hent(nokkel(g.id)); if (d && d.G && d.G.players && d.G.players.some(p => p.eier)) send(c, { t: 'st', spill: g.id, d }); };

  // Kalles av Spill.lagre. Svarer true når lagringen er tatt hånd om her.
  function lagre(k, v) {
    if (!rolle || !v || !v.G || !Array.isArray(v.G.players)) return false;
    const g = spillNaa(); if (!g || k !== nokkel(g.id)) return false;
    if (rolle === 'vert') {
      if (!v.G.players.some(p => p.eier)) return false;                     // et spill som ble startet før bordet: lagres som vanlig
      const d = kanon(v); try { localStorage.setItem(k, JSON.stringify(d)); } catch (_) { }
      if (!mottar) kringkast({ t: 'st', spill: g.id, d });
      return true;
    }
    // Gjest: vertens spill lagres ikke på denne enheten. Trekket sendes bare hvis det var denne spillerens tur.
    if (mottar) return true;
    const eg = g.nettEgen && g.nettEgen(); if (eg) { send(tilVert, { t: 'gj', a: eg }); return true; }      // noe alle gjør samtidig: bare egne kort sendes
    if (meg >= 0 && turFor === meg) { send(tilVert, { t: 'st', spill: g.id, d: kanon(v) }); turFor = turI(g, v.G); } else { tall.be++; send(tilVert, { t: 'be' }); }
    return true;
  }

  /* ---------- verten ---------- */
  function fraGjest(c, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hei') {
      let g = gjester.find(x => x.tok === m.tok); const n = String(m.navn || 'Gjest').slice(0, 16);
      if (!g) { if (gjester.length >= MAKS) { send(c, { t: 'fullt' }); return; } g = { tok: String(m.tok), navn: n, c }; gjester.push(g); S.toast(n + ' ble med.', 1); }
      else { if (g.c && g.c !== c) try { g.c.close(); } catch (_) { } g.c = c; g.navn = n; }
      c._g = g; lobbyUt(); stillingTil(c); return;
    }
    const g = c._g; if (!g) return;
    if (m.t === 'be') { stillingTil(c); return; }
    if (m.t === 'gj') { const sp = spillNaa(), G = sp && sp.stilling(), hvem = G ? G.players.findIndex(p => p.eier === g.tok) : -1; if (sp && sp.nettGjor && hvem >= 0) sp.nettGjor(hvem, m.a); return; }   // noe en spiller gjør utenom tur
    if (m.t === 'st') {
      const sp = spillNaa(), G = sp && sp.stilling(); if (!sp || m.spill !== sp.id || !G || !m.d || !m.d.G) { stillingTil(c); return; }
      const hvem = G.players.findIndex(p => p.eier === g.tok);
      if (hvem < 0 || hvem !== turI(sp, G) || G.phase === 'over') { tall.avvist++; stillingTil(c); return; }              // ikke denne spillerens tur: send riktig stilling tilbake
      if (!settInn(sp.id, m.d)) { stillingTil(c); return; }
      const d = kanon(m.d); try { localStorage.setItem(nokkel(sp.id), JSON.stringify(d)); } catch (_) { }
      kringkast({ t: 'st', spill: sp.id, d }, c);
    }
  }
  function startVert(gjenoppta) {
    tilstand = 'kobler'; feil = ''; tegnSide();
    last(() => {
      if (rolle !== 'vert') return; const P = window.Peer; if (!P) { tilstand = 'feil'; feil = 'Fikk ikke lastet koblingen.'; tegnSide(); return; }
      peer = new P(FOR + kode, megler());
      peer.on('open', () => { tilstand = 'oppe'; forsok = 0; husk(); tegnSide(); const g = spillNaa(), d = g && S.hent(nokkel(g.id)); if (gjenoppta && d && d.G && d.G.players && d.G.players.some(p => p.eier) && g.has()) settInn(g.id, d); });
      peer.on('connection', c => { c.on('data', m => fraGjest(c, m)); c.on('close', () => { if (c._g && c._g.c === c) { S.toast(c._g.navn + ' mistet kontakten.', 1); lobbyUt(); } }); });
      peer.on('disconnected', () => { if (rolle === 'vert' && peer && !peer.destroyed) try { peer.reconnect(); } catch (_) { } });
      peer.on('error', e => {
        const t = e && e.type;
        if (t === 'unavailable-id') { if (gjenoppta && forsok++ < 6) { try { peer.destroy(); } catch (_) { } RT = setTimeout(() => startVert(true), 2500); return; } kode = nyKode(); try { peer.destroy(); } catch (_) { } startVert(false); return; }
        if (t === 'peer-unavailable') return;
        tilstand = 'feil'; feil = t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed' ? 'Får ikke kontakt med koblingstjenesten. Sjekk nettet.' : 'Noe gikk galt med koblingen (' + t + ').'; tegnSide();
        if (rolle === 'vert') { clearTimeout(RT); RT = setTimeout(() => { if (rolle === 'vert' && (!peer || peer.destroyed || peer.disconnected)) { try { if (peer) peer.destroy(); } catch (_) { } startVert(true); } }, 5000); }
      });
    });
  }

  /* ---------- gjesten ---------- */
  function fraVert(m) {
    if (!m || typeof m !== 'object') return; sist = Date.now();
    if (m.t === 'lobby') { lobby = m; tilstand = 'oppe'; tegnSide(); }
    else if (m.t === 'st') { tilstand = 'oppe'; settInn(m.spill, m.d); }
    else if (m.t === 'fullt') { feil = 'Bordet er fullt.'; forlat(true); }
    else if (m.t === 'slutt') { S.toast('Verten har avsluttet bordet.', 1); forlat(true, 1800); }
  }
  function kobleTil() {
    clearTimeout(RT); if (rolle !== 'gjest') return; tilstand = 'kobler'; tegnSide();
    last(() => {
      if (rolle !== 'gjest') return; const P = window.Peer; if (!P) { tilstand = 'feil'; feil = 'Fikk ikke lastet koblingen.'; tegnSide(); return; }
      try { if (peer) peer.destroy(); } catch (_) { }
      peer = new P(megler()); const igjen = () => { clearTimeout(RT); if (rolle === 'gjest') RT = setTimeout(kobleTil, 3000); };
      peer.on('open', () => {
        const c = tilVert = peer.connect(FOR + kode, { reliable: true, serialization: 'json' });
        c.on('open', () => { feil = ''; sist = Date.now(); husk(); send(c, { t: 'hei', navn, tok }); });
        c.on('data', fraVert); c.on('close', () => { if (rolle === 'gjest') { tilstand = 'kobler'; S.toast('Mistet kontakten med verten. Prøver igjen.', 1); tegnSide(); igjen(); } });
      });
      peer.on('error', e => { const t = e && e.type; feil = t === 'peer-unavailable' ? 'Finner ikke bordet ' + kode + '. Sjekk koden, og at verten har appen åpen.' : 'Får ikke kontakt. Sjekk nettet.'; tilstand = 'feil'; tegnSide(); igjen(); });
    });
  }
  // Hold forbindelsen varm, og oppdag at den er borte
  PT = setInterval(() => {
    if (rolle === 'vert') kringkast({ t: 'p' });
    else if (rolle === 'gjest' && tilVert && tilVert.open) { send(tilVert, { t: 'p' }); if (Date.now() - sist > 20000) { sist = Date.now(); try { tilVert.close(); } catch (_) { } kobleTil(); } }
  }, 6000);

  /* ---------- inn og ut av bordet ---------- */
  const nyKode = () => { let k = ''; for (let i = 0; i < 4; i++) k += TEGN[S.tilfeldig(TEGN.length)]; return k; };
  function last(f) { if (window.Peer) { f(); return; } const s = document.createElement('script'); s.src = 'felles/peerjs.min.js'; s.onload = f; s.onerror = f; document.head.appendChild(s); }
  function vaak() { try { if (rolle && navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(l => { laas = l; }, () => { }); } catch (_) { } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { vaak(); if (rolle === 'gjest' && (!tilVert || !tilVert.open)) kobleTil(); else if (rolle === 'gjest') send(tilVert, { t: 'be' }); } });
  function forlat(last_, ms) {
    const var_ = rolle; if (var_ === 'vert') kringkast({ t: 'slutt' });
    rolle = ''; husk(); clearTimeout(RT); try { if (laas) laas.release(); } catch (_) { } setTimeout(() => { try { if (peer) peer.destroy(); } catch (_) { } peer = null; }, 300);
    gjester = []; lobby = null; tilstand = ''; meg = -1; tegnSide();
    if (var_ === 'gjest' && last_ !== false) setTimeout(() => location.reload(), ms || 400);      // gjestens egne lagrede spill kommer tilbake
    else if (var_ === 'vert') { const g = spillNaa(); if (g && g.has()) { const d = S.hent(nokkel(g.id)); if (d && d.G) { mottar = true; try { for (const p of d.G.players) delete p.eier; g.nettInn(d, false); } catch (_) { } mottar = false; } } }
  }

  /* ---------- siden i menyen ---------- */
  const HTML = '<p class="note" id="ntInfo"></p>'
    + '<div id="ntStart"><label class="ntl">Navnet ditt<input type="text" id="ntNavn" maxlength="16" autocomplete="off"></label>'
    + '<button type="button" class="go ntb" id="ntVert">Start et bord</button>'
    + '<p class="note">Eller bli med på et bord en annen har startet. Skriv koden du har fått:</p>'
    + '<div class="ntrad"><input type="text" id="ntKode" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="KODE" aria-label="Kode til bordet"><button type="button" class="ntb" id="ntBli">Bli med</button></div></div>'
    + '<div id="ntRom" hidden><p class="note" id="ntRolle"></p><div class="ntkode" id="ntVis"></div><button type="button" class="ntb" id="ntDel">Del lenke til bordet</button>'
    + '<ul class="nthvem" id="ntHvem"></ul><p class="note" id="ntHjelp"></p><button type="button" class="ntb" id="ntSlutt">Avslutt</button></div>';
  S.side('', { id: 'nett', t: 'Spill sammen på nett', html: HTML, aapne: tegnSide });
  const lenke = () => location.origin + location.pathname + '?bord=' + kode;
  function tegnSide() {
    if (!$('ntStart')) return; const iRom = !!rolle; $('ntStart').hidden = iRom; $('ntRom').hidden = !iRom;
    $('ntInfo').textContent = feil ? feil : !iRom ? 'Spill mot hverandre på hver deres enhet. Én starter et bord, de andre blir med ved hjelp av koden. Alle må ha nett.' : tilstand === 'kobler' ? 'Kobler til …' : '';
    $('ntInfo').classList.toggle('ntfeil', !!feil);
    if (!iRom) { if (!$('ntNavn').value) $('ntNavn').value = navn || (S.hent(LAGER + '-navn') || ''); return; }
    $('ntVis').textContent = kode; $('ntDel').hidden = rolle !== 'vert';
    if (rolle === 'vert') {
      $('ntRolle').textContent = 'Du er vert. Gi koden til dem som skal være med:';
      $('ntHvem').innerHTML = '<li><b>' + S.esc(navn) + '</b> (deg)</li>' + gjester.map(g => '<li><b>' + S.esc(g.navn) + '</b>' + (g.c && g.c.open ? '' : ' <small>frakoblet</small>') + '</li>').join('');
      $('ntHjelp').textContent = gjester.length ? 'Lukk menyen, velg spill og trykk «Start spillet». Plasser som ikke er tatt, spilles av maskiner. La appen stå åpen: går du ut av den, stopper spillet for alle.' : 'Venter på at noen blir med …';
      $('ntSlutt').textContent = 'Avslutt bordet';
    } else {
      $('ntRolle').textContent = 'Du er med på bordet til ' + (lobby ? lobby.vert : 'verten') + '.';
      $('ntHvem').innerHTML = lobby ? '<li><b>' + S.esc(lobby.vert) + '</b> (vert)</li>' + lobby.gjester.map(g => '<li><b>' + S.esc(g.navn) + '</b>' + (g.navn === navn ? ' (deg)' : '') + '</li>').join('') : '';
      $('ntHjelp').textContent = tilstand === 'oppe' ? (meg >= 0 ? 'Spillet er i gang. Lukk menyen for å spille.' : 'Venter på at verten starter et spill …') : '';
      $('ntSlutt').textContent = 'Forlat bordet';
    }
  }
  const navnOk = () => { const n = $('ntNavn').value.trim().slice(0, 16); if (!n) { feil = 'Skriv navnet ditt først.'; tegnSide(); $('ntNavn').focus(); return ''; } S.lagre(LAGER + '-navn', n); return n; };
  $('ntVert').onclick = () => { const n = navnOk(); if (!n) return; navn = n; rolle = 'vert'; kode = nyKode(); gjester = []; husk(); vaak(); startVert(false); };
  $('ntBli').onclick = () => { const n = navnOk(); if (!n) return; const k = $('ntKode').value.toUpperCase().replace(/[^A-Z]/g, ''); if (k.length !== 4) { feil = 'Koden er fire bokstaver.'; tegnSide(); return; } navn = n; kode = k; rolle = 'gjest'; feil = ''; husk(); vaak(); kobleTil(); };
  $('ntSlutt').onclick = () => forlat();
  $('ntDel').onclick = () => { const t = 'Bli med på kortspill i Anettes Ess. Kode: ' + kode, u = lenke(); if (navigator.share) navigator.share({ title: 'Anettes Ess', text: t, url: u }).catch(() => { }); else if (navigator.clipboard) navigator.clipboard.writeText(t + ' ' + u).then(() => S.toast('Lenken er kopiert.', 1), () => { }); else S.toast(u, 1); };

  S.nett = {
    get aktiv() { return !!rolle; }, get vert() { return rolle === 'vert'; }, get gjest() { return rolle === 'gjest'; }, get kode() { return kode; }, lagre,
    gjor: a => send(tilVert, { t: 'gj', a }), tall,
    status: () => rolle === 'vert' ? 'Du er vert for bord ' + kode + (gjester.length ? ', ' + gjester.length + ' med' : '') : rolle === 'gjest' ? 'Du er med på bord ' + kode : 'Spill mot andre på hver deres enhet',
    // Spillerne når verten starter en runde: verten, gjestene som er inne, og maskiner på resten av plassene
    liste(o, n, maks, seter) {
      const folk = [{ name: navn, human: true, eier: tok }].concat(inne().map(g => ({ name: g.navn, human: true, fjern: true, eier: g.tok }))).slice(0, maks);
      const mask = o.players.filter(p => !p.human), ant = Math.min(maks, Math.max(n, folk.length, 2)), ut = folk.slice();
      for (let k = 0; ut.length < ant; k++) { const m = mask[k] || {}; ut.push({ name: m.name && m.name.trim() || 'Maskin ' + (k + 1), human: false, lvl: m.lvl || 2 }); }
      return ut.map((p, k) => ({ ...p, lvl: p.lvl || 2, seat: seter[k] }));
    }
  };

  // Fortsett etter at appen ble lastet på nytt, eller bli med fra en lenke
  addEventListener('load', () => setTimeout(() => {
    const q = /[?&]bord=([A-Za-z]{4})/.exec(location.search), d = S.hent(LAGER);
    if (d && d.rolle && d.kode && Date.now() - (d.tid || 0) < 6 * 3600e3 && !(q && q[1].toUpperCase() !== d.kode)) { rolle = d.rolle; kode = d.kode; navn = d.navn || 'Spiller'; vaak(); if (rolle === 'vert') startVert(true); else kobleTil(); return; }
    if (q) { S.meny('nett'); $('ntKode').value = q[1].toUpperCase(); }
  }, 400));
})();
