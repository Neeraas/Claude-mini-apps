// Frikabal (FreeCell): alle kortene ligger åpent, og fire ledige plasser hjelper deg. Alle regler, tekster og innstillinger for spillet ligger her.
(function () {
  'use strict';
  const suit = id => Math.floor(id / 13), rank = id => id % 13 + 1, rod = id => suit(id) === 1 || suit(id) === 2, top = a => a[a.length - 1];
  const passer = (c, paa) => rank(paa) === rank(c) + 1 && rod(paa) !== rod(c);
  const opp = (s, id) => s.f[suit(id)] === rank(id) - 1;                    // klar for bunken øverst?
  const ledige = s => s.x.filter(x => x < 0).length, tomme = s => s.c.filter(k => !k.length).length;
  // Så mange kort kan flyttes samlet: (ledige plasser + 1), doblet for hver tom kolonne som ikke er målet.
  const kap = (s, tilTom) => (ledige(s) + 1) * Math.pow(2, tomme(s) - (tilTom ? 1 : 0));
  function rekke(s, id) {                                                   // kortet og alle som ligger på det, hvis de er i rekkefølge
    const k = s.c.find(k => k.includes(id)); if (!k) return s.x.includes(id) ? [id] : null;
    const a = k.slice(k.indexOf(id)); for (let i = 1; i < a.length; i++) if (!passer(a[i], a[i - 1])) return null; return a;
  }
  function fjern(s, ids) { const i = s.x.indexOf(ids[0]); if (i >= 0) { s.x[i] = -1; return; } const k = s.c.find(k => k.includes(ids[0])); k.length -= ids.length; }
  function tilPlass(s, til) {                                               // 'k12' eller 'xc3' = kolonne, 'xp1' = ledig plass, 'xf2' = bunke øverst
    if (til[0] === 'k') { const id = +til.slice(1), k = s.c.findIndex(k => top(k) === id); return k >= 0 ? ['c', k] : s.f[suit(id)] === rank(id) ? ['f', suit(id)] : null; }
    return [til[1], +til.slice(2)];
  }
  function maal(s, ids) {
    const r = [], a = ids[0], n = ids.length, fraPlass = s.x.includes(a), fra = s.c.findIndex(k => k.includes(a));
    if (n === 1 && opp(s, a)) { const u = suit(a); r.push({ til: s.f[u] ? 'k' + (u * 13 + s.f[u] - 1) : 'xf' + u, lyd: 'found' }); }
    if (n <= kap(s, false)) s.c.forEach((k, i) => { if (i !== fra && k.length && passer(a, top(k))) r.push({ til: 'k' + top(k) }); });
    const cel = n === 1 && !fraPlass ? s.x.map((x, i) => x < 0 ? { til: 'xp' + i } : null).filter(Boolean) : [];
    const tom = n <= kap(s, true) ? s.c.map((k, i) => !k.length && i !== fra ? { til: 'xc' + i, hel: fra >= 0 && s.c[fra].length === n } : null).filter(Boolean) : [];
    return r.concat(cel, tom.filter(t => !t.hel));
  }
  function flytt(s, ids, til) {
    const [t, i] = tilPlass(s, til); fjern(s, ids);
    if (t === 'c') s.c[i].push(...ids); else if (t === 'p') s.x[i] = ids[0]; else s.f[suit(ids[0])]++;
  }
  // Går resten av seg selv? Ja, når ingen kort ligger oppå et lavere kort.
  const klar = s => s.c.every(k => k.every((id, i) => !i || rank(id) <= rank(k[i - 1])));
  const regler = {
    start: d => { const c = [[], [], [], [], [], [], [], []]; d.forEach((id, i) => c[i % 8].push(id)); return { c, f: [0, 0, 0, 0], x: [-1, -1, -1, -1] }; },
    vunnet: s => s.f.every(n => n === 13),
    dra(s, id) { const a = rekke(s, id); return a && a.length <= kap(s, false) ? a : null; },
    hvorfor(s, id) { const a = rekke(s, id); if (a) return 'Du kan flytte ' + kap(s, false) + ' kort samlet nå. Flere ledige plasser gir plass til flere.'; return s.c.some(k => k.includes(id)) ? 'Kortene på dette ligger ikke i rekkefølge.' : ''; },
    maal, flytt,
    auto(s) {
      if (regler.vunnet(s) || !klar(s)) return null;
      const a = s.x.filter(x => x >= 0).concat(s.c.filter(k => k.length).map(top)).filter(id => opp(s, id)).sort((p, q) => rank(p) - rank(q))[0];
      return a == null ? null : q => { fjern(q, [a]); q.f[suit(a)]++; };
    },
    legg(s, W, H, fi) {
      const lig = W > H, g = Math.max(3, Math.round(W * .008)); let cw = Math.floor(Math.min((W - 10 - g * 7) / 8, 150)); const lengst = Math.max(...s.c.map(k => k.length), 8); if (lig) cw = Math.min(cw, Math.floor((H - 20) / (3 + (Math.min(lengst, 12) - 1) * .32)));
      const ch = Math.round(cw * 1.4), gg = Math.min(Math.round(cw * .16), Math.floor((W - 10 - cw * 8) / 7)), x0 = Math.round((W - cw * 8 - gg * 7) / 2), X = i => x0 + i * (cw + gg), kort = [], ruter = [], y1 = 8, y2 = y1 + ch + Math.round(ch * .14);
      for (let i = 0; i < 4; i++) { ruter.push({ id: 'p' + i, x: X(i), y: y1, navn: 'Ledig plass', cls: 'plass' }); if (s.x[i] >= 0) kort.push({ id: s.x[i], x: X(i), y: y1, z: 5, opp: true }); }
      for (let u = 0; u < 4; u++) { ruter.push({ id: 'f' + u, x: X(4 + u), y: y1, navn: 'Bunke', html: Spill.svgS(u) }); for (let r = 1; r <= s.f[u]; r++) kort.push({ id: u * 13 + r - 1, x: X(4 + u), y: y1, z: r, opp: true }); }
      const max = Math.max(fi(cw) * 1.12 + cw * .06, ch * .34);
      const steg = Math.min(max, (H - y2 - ch - 8) / Math.max(1, lengst - 1));
      s.c.forEach((k, i) => { ruter.push({ id: 'c' + i, x: X(i), y: y2, navn: 'Kolonne' }); k.forEach((id, j) => kort.push({ id, x: X(i), y: Math.round(y2 + j * steg), z: 20 + j, opp: true, dekket: j < k.length - 1 })); });
      return { r: { cw, ch }, kort, ruter };
    },
    tips(s) {
      const v = finn(s); if (!v) return barn(s).length ? { ids: [], tekst: 'Jeg fant ingen vei til seier herfra. Prøv å angre noen trekk.' } : null;
      const [ids, til] = v.trekk, p = tilPlass(s, til);
      return { ids, til, tekst: (p[0] === 'p' ? 'Legg kortet på en ledig plass.' : p[0] === 'f' ? 'Kortet kan legges øverst.' : ids.length > 1 ? 'Flytt disse ' + ids.length + ' kortene.' : 'Flytt dette kortet.') + ' Herfra kan spillet løses på ' + v.n + ' trekk.' };
    }
  };
  /* ---------- tips: leter etter en vei til seier ---------- */
  function barn(s) {
    const r = [], leg = (ids, til) => { const q = { c: s.c.map(k => k.slice()), f: s.f.slice(), x: s.x.slice() }; flytt(q, ids, til); r.push([[ids, til], q]); };
    const proev = ids => { let p = 0, t = 0; for (const m of maal(s, ids)) { if (m.til[1] === 'p' && m.til[0] === 'x') { if (p++) continue; } if (m.til[1] === 'c' && m.til[0] === 'x') { if (t++) continue; } leg(ids, m.til); } };
    s.x.forEach(id => { if (id >= 0) proev([id]); });
    s.c.forEach(k => { for (let i = k.length - 1; i >= 0; i--) { if (i < k.length - 1 && !passer(k[i + 1], k[i])) break; proev(k.slice(i)); } });
    return r;
  }
  function verdi(s) {
    let e = 0; for (const k of s.c) { const m = [99, 99, 99, 99]; k.forEach((id, j) => { const u = suit(id), r = rank(id), rk = j && passer(id, k[j - 1]); if (!rk && m.some((x, i) => x < 99 && (i === u ? x < r : x + 1 < r - 1))) e++; if (r < m[u]) m[u] = r; }); }
    return (52 - s.f.reduce((a, b) => a + b, 0)) * 10 + e * 13 + (4 - ledige(s)) * 4 - tomme(s) * 5;
  }
  const finn = Spill.veiviser({ barn, vunnet: regler.vunnet, verdi, bredder: [30, 150, 600], dybde: 140, nokkel: q => q.c.map(k => k.join('.')).sort().join('|') + '/' + q.x.slice().sort().join('.') + '/' + q.f.join('') });
  Object.assign(regler, { finn, kap, rekke, klar });                       // til testene

  Spill.solo({
    id: 'frikabal', navn: 'Frikabal', om: 'Alle kortene ligger åpent', kort: '12-3', regler, valg: {},
    direkte: () => true, nivaa: () => window.FRIKABAL_NIVAA, tilfeldig: () => false, variant: () => '',
    seier: () => 'Du la kabalen.', reglerSub: () => 'Fire ledige plasser',
    reglerHTML: '<p class="note">Frikabal spilles etter de vanlige reglene, uten varianter. Alle spillene i listene er løst på forhånd.</p>',
    nivTekst: 'Tallene viser hvor få trekk vi har funnet at spillene kan løses på. Å flytte en hel rekke regnes som ett trekk.',
    hjelp: '<p>Målet er å flytte alle kortene opp til de fire bunkene øverst til høyre, sortert etter farge fra ess til konge.</p>'
      + '<p>Nede på bordet legger du kortene i synkende rekkefølge med annenhver rød og svart, for eksempel svart 8 på rød 9.</p>'
      + '<p><b>Ledige plasser:</b> øverst til venstre er det fire plasser der du kan legge ett kort hver, midlertidig. En tom kolonne kan ta imot hvilket som helst kort.</p>'
      + '<p><b>Slik flytter du:</b> trykk på et kort, så flyttes det dit det passer. Du kan også dra kortene. Ligger flere kort i rekkefølge, kan du flytte dem samlet. Hvor mange avhenger av hvor mange ledige plasser og tomme kolonner du har.</p>'
      + '<p>Når ingen kort ligger i veien for et lavere kort, legger appen opp resten av seg selv.</p>'
      + '<p><b>Tips</b> leter etter en løsning fra der du står, og viser neste trekk. Finner den ingen, bør du angre.</p><p>Nesten alle utdelinger av frikabal kan løses.</p>'
  });
})();
