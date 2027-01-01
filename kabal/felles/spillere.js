// Felles for bordspillene: hvem som spiller, hint, «ny runde?» og resultatlisten. Her finnes ingen spilleregler.
(function () {
  'use strict';
  const S = window.Spill, $ = S.$, KEY = 'kort-spillere', SETER = ['bottom', 'top', 'left', 'right'];
  let o = { n: 2, players: [{ name: 'Du', human: true }, { name: 'Maskin 1', human: false }, { name: 'Maskin 2', human: false }, { name: 'Maskin 3', human: false }], hide: true, hints: true, act: true };
  (function () {
    const std = o.players, hel = l => std.map((s, k) => { const p = Array.isArray(l) && l[k]; return p && typeof p.name === 'string' ? p : s; });   // alltid fire spillere med navn
    const d = S.hent(KEY); if (d && d.players) { o = { ...o, ...d, players: hel(d.players), n: Math.max(2, Math.min(4, +d.n || 2)) }; return; }
    const g = S.hent('idiot-v1');                                          // fra før spillerlisten fikk sin egen plass
    if (g && g.setup && g.setup.players) { const s = g.setup; o = { ...o, n: Math.max(2, Math.min(4, +s.n || 2)), players: hel(s.players), hints: s.hints !== false, act: s.act !== false, hide: !s.rules || s.rules.hide !== false }; S.lagre(KEY, o); }
  })();
  const lagre = () => S.lagre(KEY, o), spill = () => S.naa();
  const maks = () => (spill() && spill().spillere || [2, 4])[1], minst = () => (spill() && spill().spillere || [2, 4])[0], antall = () => Math.max(minst(), Math.min(o.n, maks()));
  const B = S.bord = {
    get hint() { return o.hints; }, get aktivitet() { return o.act; }, get skjul() { return o.hide; },
    // Spillerne i den rekkefølgen de er satt opp, med plass rundt bordet
    liste: () => S.nett && S.nett.vert && spill().nettInn ? S.nett.liste(o, antall(), maks(), SETER) : o.players.slice(0, antall()).map((p, k) => ({ name: p.name.trim() || (p.human ? 'Spiller' : 'Maskin'), human: p.human, lvl: p.lvl || 2, seat: SETER[k] })),
    aapne() { if (S.nett && S.nett.gjest) { S.toast('Det er verten som setter opp spillet.', 1); return; } tegn(); $('iSetup').hidden = false; },
    spor() { $('iAsk').hidden = false; },
    hjelp() { $('iHints').checked = o.hints; $('iAct').checked = o.act; $('iHjelp').innerHTML = spill().hjelp || ''; $('iRules').hidden = false; $('iRules').querySelector('.box').scrollTop = 0; },
    lukk() { ['iSetup', 'iEnd', 'iAsk', 'iRules'].forEach(i => { $(i).hidden = true; }); },
    // rader: [[plass, navn, tillegg]]. valg: { html, igjen: 'tekst', naar(): i stedet for ny runde }
    resultat(tittel, rader, valg) {
      valg = valg || {}; $('iEndT').textContent = tittel;
      $('iEndList').innerHTML = rader.map(r => '<li><b>' + S.esc(r[0]) + '</b> ' + S.esc(r[1]) + (r[2] ? ' <small>(' + S.esc(r[2]) + ')</small>' : '') + '</li>').join('');
      $('iEndMer').innerHTML = valg.html || ''; $('iAgain').textContent = valg.igjen || 'Spill igjen'; videre = valg.naar || null;
      $('iEnd').hidden = false; if (valg.lyd !== false) S.snd('win');
    }
  };
  let videre = null;

  function tegn() {
    const n = antall(), live = spill().live();
    $('iAntall').hidden = maks() < 3;
    document.querySelectorAll('#iSetup input[name=in]').forEach(i => { i.checked = +i.value === n; i.parentNode.hidden = +i.value > maks() || +i.value < minst(); });
    const paaNett = S.nett && S.nett.vert && !!spill().nettInn, ikkeNett = S.nett && S.nett.vert && !paaNett;
    if (paaNett) $('iPl').innerHTML = B.liste().map((p, i) => '<div class="prow"><span class="pnum">' + (i + 1) + '. ' + ['Nederst', 'Øverst', 'Venstre', 'Høyre'][i] + '</span><b class="ntnavn">' + S.esc(p.name) + '</b><span class="note">' + (p.eier ? (i ? 'på nett' : 'deg') : 'maskin, ' + ['lett', 'vanlig', 'vanskelig'][(p.lvl || 2) - 1]) + '</span></div>').join('');
    else $('iPl').innerHTML = o.players.slice(0, n).map((p, i) =>
      '<div class="prow"><span class="pnum">' + (i + 1) + '. ' + ['Nederst', 'Øverst', 'Venstre', 'Høyre'][i] + '</span><input type="text" id="pn' + i + '" value="' + S.esc(p.name) + '" maxlength="16" aria-label="Navn på spiller ' + (i + 1) + '">' +
      '<div class="seg sm"><label><input type="radio" name="pt' + i + '" value="h"' + (p.human ? ' checked' : '') + '><span>Menneske</span></label><label><input type="radio" name="pt' + i + '" value="c"' + (p.human ? '' : ' checked') + '><span>Maskin</span></label></div>' +
      (p.human ? '' : '<div class="seg sm lv" role="group" aria-label="Vanskelighetsgrad">' + ['Lett', 'Vanlig', 'Vanskelig'].map((t, k) => '<label><input type="radio" name="pl' + i + '" value="' + (k + 1) + '"' + ((p.lvl || 2) === k + 1 ? ' checked' : '') + '><span>' + t + '</span></label>').join('') + '</div>') + '</div>').join('');
    $('iHide').checked = o.hide;
    const h = o.players.slice(0, n).filter(p => p.human).length;
    $('iSetNote').textContent = ikkeNett ? spill().navn + ' kan ikke spilles på nett ennå. Her spiller dere på denne enheten.' : paaNett ? 'Dere spiller på nett. De som har blitt med på bordet, får hver sin plass. Resten av plassene spilles av maskiner.' : h === 0 ? 'Minst én spiller må være et menneske.' : h > 1 ? spill().flere || 'Menneskene sitter på hver sin kant av skjermen. Legg iPaden flatt på bordet.' : '';
    $('iStart').disabled = !paaNett && h === 0;
    $('iLive').hidden = !live; $('iToRules').hidden = live;
    $('iSetupClose').textContent = live ? 'Tilbake' : 'Avbryt'; $('iStart').textContent = live ? 'Start ny runde' : 'Start spillet';
  }
  $('iSetup').addEventListener('change', e => {
    const i = e.target;
    if (i.name === 'in') o.n = +i.value;
    else if (/^pl\d$/.test(i.name)) { const k = +i.name.slice(2); o.players[k].lvl = +i.value; spill().level(SETER[k], +i.value); }
    else if (/^pt\d$/.test(i.name)) {
      const k = +i.name.slice(2), p = o.players[k]; p.human = i.value === 'h';
      if (p.human && /^Maskin/.test(p.name)) p.name = 'Spiller ' + (k + 1);
      if (!p.human && (/^Spiller/.test(p.name) || p.name === 'Du')) p.name = k ? 'Maskin ' + k : 'Maskin';
    }
    else if (i.id === 'iHide') { o.hide = i.checked; spill().render(); }
    else return;
    tegn(); lagre();
  });
  $('iSetup').addEventListener('input', e => {
    const m = /^pn(\d)$/.exec(e.target.id); if (!m) return; const p = o.players[+m[1]], v = e.target.value.trim();
    p.name = e.target.value; if (v) spill().rename(SETER[+m[1]], v, p.human); lagre();
  });
  const gjest = () => { if (S.nett && S.nett.gjest) { S.toast('Det er verten som starter.', 1); return true; } return false; };
  $('iStart').onclick = () => { if (gjest()) return; if (!B.liste().some(p => p.human)) return; $('iSetup').hidden = true; lagre(); spill().newRound(true); };
  $('iSetupClose').onclick = () => { $('iSetup').hidden = true; if (!spill().has()) S.meny('game'); };
  $('iToRules').onclick = () => S.meny(spill().regler);
  $('iAskYes').onclick = () => { $('iAsk').hidden = true; if (gjest()) return; spill().newRound(true); };
  $('iAskNo').onclick = () => { $('iAsk').hidden = true; };
  $('iHints').onchange = e => { o.hints = e.target.checked; lagre(); spill().render(); };
  $('iAct').onchange = e => { o.act = e.target.checked; lagre(); spill().render(); };
  $('iRulesClose').onclick = () => { $('iRules').hidden = true; };
  $('iAgain').onclick = () => { if (gjest()) return; $('iEnd').hidden = true; if (videre) videre(); else spill().newRound(); };
  $('iEndClose').onclick = () => { $('iEnd').hidden = true; };
  $('iChange').onclick = () => { if (gjest()) return; $('iEnd').hidden = true; B.aapne(); };
})();
