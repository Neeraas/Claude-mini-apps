// Pyramidekabal: finn to kort som til sammen blir 13. Alle regler, tekster og innstillinger for spillet ligger her.
(function () {
  'use strict';
  const rank = id => id % 13 + 1, top = a => a[a.length - 1];
  // Kort nr. i ligger i rad R[i]. Det er fritt når de to kortene som dekker det, er borte.
  const RAD = [], NED = [];
  for (let r = 0, i = 0; r < 7; r++) for (let q = 0; q <= r; q++, i++) { RAD[i] = [r, q]; NED[i] = r < 6 ? [i + r + 1, i + r + 2] : []; }
  const fri = (s, i) => s.p[i] != null && NED[i].every(j => s.p[j] == null);
  const frie = s => { const a = []; for (let i = 0; i < 28; i++) if (fri(s, i)) a.push(s.p[i]); return a; };
  const igjen = s => s.p.reduce((n, x) => n + (x != null), 0);
  const kanSnu = s => !s.st.length && s.w.length > 0 && (!s.maks || s.n < s.maks);
  const iBunken = s => s.w.slice(-2);                                       // de to øverste kortene i bunken
  // Kan akkurat disse to tas sammen?
  function par(s, a, b) {
    if (a === b || rank(a) + rank(b) !== 13) return false; const f = frie(s), t = top(s.w), u = s.w[s.w.length - 2];
    const A = f.includes(a), C = f.includes(b); return A && C || A && b === t || C && a === t || a === t && b === u || b === t && a === u;
  }
  const kongeFri = (s, id) => rank(id) === 13 && (frie(s).includes(id) || id === top(s.w));
  function ta(s, ids) { for (const id of ids) { const i = s.p.indexOf(id); if (i >= 0) s.p[i] = null; else s.w.splice(s.w.indexOf(id), 1); s.u.push(id); } }
  const trekk = s => { s.w.push(s.st.pop()); };
  const snu = s => { s.st = s.w.reverse(); s.w = []; s.n++; };

  const regler = {
    // st: siste kort i listen trekkes først
    start: (d, v) => ({ p: d.slice(0, 28), st: d.slice(28).reverse(), w: [], u: [], n: 1, maks: v.runder, alt: v.maal === 'a' }),
    vunnet: s => !igjen(s) && (!s.alt || !s.st.length && !s.w.length),
    dra: (s, id) => frie(s).includes(id) || id === top(s.w) || id === s.w[s.w.length - 2] && s.w.length > 1 && rank(id) + rank(top(s.w)) === 13 ? [id] : null,
    maal: (s, [a]) => frie(s).concat(iBunken(s)).filter(b => par(s, a, b)).map(b => ({ til: 'k' + b, lyd: 'found' })),
    flytt: (s, [a], til) => ta(s, [a, +til.slice(1)]),
    trykk(s, ref) {
      const id = ref[0] === 'k' ? +ref.slice(1) : -1;
      if (id >= 0 && kongeFri(s, id)) { const f = q => ta(q, [id]); f.lyd = 'found'; return f; }
      if (ref === 'xs' || s.st.includes(id)) { if (s.st.length) return trekk; if (kanSnu(s)) return snu; return s.w.length ? 'Du kan ikke snu bunken flere ganger.' : null; }
      return null;
    },
    hvorfor: (s, id) => s.p.includes(id) ? 'Kortet er dekket. Ta først de to kortene som ligger på det.' : '',
    legg(s, W, H) {
      const staa = H > W * 1.05, k = staa ? 7.5 : 7.95; let cw = Math.floor(Math.min((W - 12) / k, 190)), of = .42;
      if (staa) { cw = Math.min(cw, Math.floor((H - 24) / (1.4 * (1 + 6 * .4 + 1.12)))); of = Math.min(.66, ((H - 24) / (cw * 1.4) - 2.14) / 6); }
      else { cw = Math.min(cw, Math.floor((H - 20) / (1.4 * (1 + 6 * .36)))); of = Math.min(.55, ((H - 20) / (cw * 1.4) - 1) / 6); }
      const ch = Math.round(cw * 1.4), g = Math.round(cw * .06), kort = [], hoyde = ch * (1 + 6 * of), y0 = 10 + (staa ? Math.round(Math.max(0, H - 24 - hoyde - ch * 1.14) * .3) : 0);
      const midt = W / 2, X = i => Math.round(midt + (RAD[i][1] - RAD[i][0] / 2) * (cw + g) - cw / 2), Y = i => Math.round(y0 + RAD[i][0] * ch * of);
      s.p.forEach((id, i) => { if (id != null) kort.push({ id, x: X(i), y: Y(i), z: 10 + i, opp: true, laast: !fri(s, i), dekket: !fri(s, i) }); });
      const bx = staa ? Math.round(midt - cw * 1.3) : Math.max(6, Math.round(midt - (cw + g) * 3.5 - cw * 1.1)), by = staa ? Math.round(y0 + hoyde + ch * .12) : y0;
      s.st.forEach((id, i) => kort.push({ id, x: bx + Math.min(i, 5), y: by, z: 60 + i, opp: false }));
      const wx = bx + Math.round(cw * 1.12), n = s.w.length;
      s.w.forEach((id, i) => kort.push({ id, x: wx + (i === n - 1 && n > 1 ? Math.round(cw * .38) : 0), y: by, z: 90 + i, opp: true, dekket: i < n - 1 }));
      s.u.forEach((id, i) => kort.push({ id, x: W - cw - 6, y: y0, z: 200 + i, opp: true, borte: true }));
      return { r: { cw, ch }, kort, ruter: [{ id: 's', x: bx, y: by, navn: 'Kortstokk', cls: kanSnu(s) ? 're' : '' }, { id: 'w', x: wx, y: by, navn: 'Bunke' }] };
    },
    tips(s) {
      const v = finn(s), t = v ? v.trekk : barn(s).map(x => x[0]).sort((a, b) => b.length - a.length)[0]; if (!t) return null;
      const ekstra = v ? '' : ' Jeg fant ingen sikker vei til seier herfra.';
      if (t === 'trekk') return { ids: s.st.slice(-1), tekst: 'Snu et kort fra kortstokken.' + ekstra };
      if (t === 'snu') return { ids: [], til: 'xs', tekst: 'Snu bunken og gå gjennom kortene på nytt.' + ekstra };
      return { ids: t, tekst: (t.length === 1 ? 'Kongen kan tas alene.' : 'Disse to blir 13.') + ekstra };
    }
  };
  /* ---------- tips: leter etter en vei til seier ---------- */
  const kopi = s => ({ ...s, p: s.p.slice(), st: s.st.slice(), w: s.w.slice(), u: s.u.slice() });
  function barn(s) {
    const r = [], leg = m => { const q = kopi(s); if (m === 'trekk') trekk(q); else if (m === 'snu') snu(q); else ta(q, m); r.push([m, q]); };
    const a = frie(s), k = a.find(x => rank(x) === 13); if (k != null) { leg([k]); return r; }
    const b = a.concat(iBunken(s)); if (s.w.length && rank(top(s.w)) === 13) leg([top(s.w)]);
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) if (par(s, b[i], b[j])) leg([b[i], b[j]]);
    if (s.st.length) leg('trekk'); else if (kanSnu(s)) leg('snu');
    return r;
  }
  const finn = Spill.veiviser({
    barn, vunnet: regler.vunnet, bredder: [60, 500], dybde: 130,
    nokkel: q => q.p.map(x => x == null ? 0 : 1).join('') + q.st.length + ',' + q.w.join('.') + ',' + q.n + ',' + q.u.length,
    verdi: q => igjen(q) * 2 + (q.n - 1) * 5 + (q.alt ? (q.st.length + q.w.length) * 1.6 : q.st.length * -.02) - frie(q).length * .3
  });
  Object.assign(regler, { par, frie, fri, kanSnu, finn });                 // til testene

  const seg = (k, l) => '<div class="seg">' + l.map(([v, t]) => '<label><input type="radio" name="pyramide-' + k + '" data-v="' + k + '" value="' + v + '"><span>' + t + '</span></label>').join('') + '</div>';
  Spill.solo({
    id: 'pyramide', navn: 'Pyramide', om: 'Finn to kort som blir 13', kort: '13-0', regler,
    valg: { runder: 3, maal: 'p', sikker: true },
    direkte: () => false,
    merke: s => s.maks === 1 ? null : s.maks ? ['Omgang ' + s.n + ' av ' + s.maks, s.n + '/' + s.maks] : s.n > 1 ? ['Omgang ' + s.n, s.n + '.'] : null,
    // Lister over spill som kan vinnes. Fritt antall omganger bruker listen for tre, siden flere omganger bare gjør det lettere.
    nivaa: v => (window.PYRAMIDE_NIVAA || {})[(v.runder === 1 ? 1 : 3) + v.maal],
    tilfeldig: v => !v.sikker,
    variant: v => (v.maal === 'a' ? 'Alle kort' : 'Bare pyramiden') + ', ' + (v.runder === 1 ? '1 omgang' : v.runder ? v.runder + ' omganger' : 'fritt antall omganger'),
    seier: (s, v) => v.maal === 'a' ? 'Du fjernet alle kortene.' : 'Du fjernet hele pyramiden.',
    reglerSub: v => (v.maal === 'a' ? 'Alle kort skal bort' : 'Pyramiden skal bort') + ', ' + (v.runder === 1 ? '1 omgang' : v.runder ? v.runder + ' omganger' : 'fritt antall omganger'),
    reglerHTML: '<h3>Hvor mange ganger kan du gå gjennom kortstokken?</h3>' + seg('runder', [[1, '1 gang'], [3, '3 ganger'], [0, 'Fritt']])
      + '<h3>Når har du vunnet?</h3>' + seg('maal', [['p', 'Når pyramiden er borte'], ['a', 'Når alle kortene er borte']])
      + '<label class="sw"><span>Bare spill som kan vinnes<small>Gjelder «Blandet». Av: helt tilfeldige kort, og de fleste av dem kan ikke vinnes.</small></span><input type="checkbox" data-v="sikker"></label>',
    nivTekst: 'Tallene viser hvor få trekk spillene kan løses på. Jo flere trekk, jo lenger er veien til seier.',
    hjelp: '<p>Målet er å fjerne hele pyramiden.</p><p><b>Slik tar du kort:</b> trykk på to kort som til sammen blir 13, eller dra det ene til det andre. Ess er 1, knekt 11 og dame 12. Kongen er 13 og tas alene med ett trykk.</p>'
      + '<p>Parene er altså ess og dame, 2 og knekt, 3 og 10, 4 og 9, 5 og 8, 6 og 7.</p><p>Du kan bare ta kort som ikke er dekket av andre kort i pyramiden.</p>'
      + '<p><b>Kortstokken:</b> trykk på den for å snu ett kort om gangen til bunken ved siden av. Det øverste kortet i bunken kan tas sammen med et kort i pyramiden, eller med kortet rett under seg i bunken.</p>'
      + '<p>Når kortstokken er tom, trykker du på pilen for å gå gjennom kortene på nytt. Under «Regler» velger du hvor mange ganger det er lov, og om også kortene i bunken må bort før du har vunnet.</p>'
      + '<p><b>Tips</b> leter etter en vei til seier fra der du står, og viser neste trekk.</p>'
  });
})();
