// Rummy med brikker: regler og maskinspiller. Bare logikk, ingen skjerm.
// Brikkene: nr 0–103 er tallene 1–13 i fire farger, to av hver. Nr 104 og 105 er jokere.
//   farge(id) = 0 blå, 1 oransje, 2 rød, 3 svart.   tall(id) = 1–13.
// En kombinasjon er minst tre brikker: en REKKE (samme farge, tall etter hverandre, 1 er lavest og 13 høyest)
// eller en GRUPPE (samme tall, tre eller fire ulike farger). En joker kan stå for hvilken som helst brikke.
(function () {
  'use strict';
  const farge = id => Math.floor((id % 52) / 13), tall = id => id % 13 + 1, joker = id => id >= 104;
  const poeng = id => joker(id) ? 30 : tall(id), sum = ids => ids.reduce((a, x) => a + poeng(x), 0);
  const stokk = () => [...Array(106).keys()];

  // Er brikkene én gyldig kombinasjon? Gir { type, ids (i rekkefølge), verdi } eller null. verdi: summen av tallene, der jokeren teller det den står for.
  function ordne(ids) {
    const n = ids.length; if (n < 3 || n > 13) return null;
    const ekte = ids.filter(x => !joker(x)), jok = ids.filter(joker), j = jok.length; if (!ekte.length) return null;
    const f0 = farge(ekte[0]), t0 = tall(ekte[0]);
    // rekke
    if (ekte.every(x => farge(x) === f0)) {
      const s = ekte.slice().sort((a, b) => tall(a) - tall(b)); let ok = true; for (let i = 1; i < s.length; i++) if (tall(s[i]) === tall(s[i - 1])) ok = false;
      if (ok) {
        const lav = tall(s[0]), hoy = tall(s[s.length - 1]), hull = hoy - lav + 1 - s.length;
        if (hull <= j) {
          const rest = j - hull, opp = Math.min(rest, 13 - hoy), ned = rest - opp, start = lav - ned;
          if (start >= 1) {
            const ut = [], jj = jok.slice(); let v = 0, k = 0;
            for (let t = start; t < start + n; t++) { v += t; if (k < s.length && tall(s[k]) === t) ut.push(s[k++]); else ut.push(jj.pop()); }
            return { type: 'rekke', ids: ut, verdi: v, farge: f0, start };
          }
        }
      }
    }
    // gruppe
    if (n <= 4 && ekte.every(x => tall(x) === t0) && new Set(ekte.map(farge)).size === ekte.length)
      return { type: 'gruppe', ids: ekte.slice().sort((a, b) => farge(a) - farge(b)).concat(jok), verdi: t0 * n, tall: t0 };
    return null;
  }

  /* ---------- dele en haug brikker i gyldige kombinasjoner ----------
     Tar alltid den laveste brikken som er igjen (lavest tall først), og prøver hver kombinasjon den kan være med i.
     Fordi den er lavest, er den nederst i en rekke (bortsett fra jokere foran) eller med i en gruppe av sitt tall. */
  function del(ids, tak) {
    const c = new Int8Array(52), haug = Array.from({ length: 52 }, () => []), jok = []; let J = 0;
    for (const x of ids) if (joker(x)) { J++; jok.push(x); } else { const i = (tall(x) - 1) * 4 + farge(x); c[i]++; haug[i].push(x); }
    const minne = new Set(); let noder = 0; tak = tak || 20000; const ut = [];
    const I = (t, f) => (t - 1) * 4 + f;
    function g() {
      let i = 0; while (i < 52 && !c[i]) i++;
      if (i === 52) return J === 0;
      if (++noder > tak) return false;
      const nk = c.join('') + J; if (minne.has(nk)) return false;
      const t = (i >> 2) + 1, f = i & 3;
      // rekker: a jokere foran, så oppover. Hver plass er en ekte brikke eller en joker.
      for (let a = 0; a <= J && t - a >= 1; a++) {
        const sett = []; for (let q = 0; q < a; q++) sett.push(-1); sett.push(i); c[i]--; J -= a;
        let brukt = a; const lagt = [i];
        (function opp(tt) {
          if (sett.length >= 3) { ut.push(sett.slice()); if (g()) return true; ut.pop(); }
          if (tt > 13) return false;
          const k = I(tt, f);
          if (c[k]) { c[k]--; sett.push(k); lagt.push(k); if (opp(tt + 1)) return true; sett.pop(); lagt.pop(); c[k]++; }
          if (J) { J--; brukt++; sett.push(-1); if (opp(tt + 1)) return true; sett.pop(); brukt--; J++; }
          return false;
        })(t + 1) ? (a = 99) : 0;
        if (a === 99) return true;
        c[i]++; J += a;
      }
      // grupper: denne brikken, andre farger med samme tall, og jokere, tre eller fire i alt
      const andre = []; for (let ff = 0; ff < 4; ff++) if (ff !== f && c[I(t, ff)]) andre.push(I(t, ff));
      c[i]--;
      for (let m = 0; m < 1 << andre.length; m++) {
        const valg = andre.filter((_, b) => m >> b & 1);
        for (let jj = 0; jj <= J; jj++) {
          const st = 1 + valg.length + jj; if (st < 3 || st > 4) continue;
          for (const k of valg) c[k]--; J -= jj; const sett = [i].concat(valg); for (let q = 0; q < jj; q++) sett.push(-1);
          ut.push(sett); if (g()) return true; ut.pop();
          for (const k of valg) c[k]++; J += jj;
        }
      }
      c[i]++; minne.add(nk); return false;
    }
    if (!g()) return null;
    const jj = jok.slice(), h = haug.map(a => a.slice());
    return ut.map(s => { const r = ordne(s.map(k => k < 0 ? jj.pop() : h[k].pop())); return r ? r.ids : null; });
  }

  // Beste kombinasjoner av brikker fra én haug, der resten kan bli stående igjen. Flest poeng lagt.
  function beste(ids, tak) {
    const s = ids.filter(x => !joker(x)).sort((a, b) => tall(a) - tall(b) || farge(a) - farge(b)), jok = ids.filter(joker); let J = jok.length;
    const fri = s.map(() => true); let noder = 0, topp = 0, toppSett = []; const naa = []; tak = tak || 30000;
    function g(i, p) {
      while (i < s.length && !fri[i]) i++;
      if (p > topp) { topp = p; toppSett = naa.map(x => x.slice()); }
      if (i >= s.length || ++noder > tak) return;
      const x = s[i], t = tall(x), f = farge(x); fri[i] = false;
      // rekke oppover fra denne brikken (jokere kan fylle hull)
      (function opp(sett, tt, jb) {
        if (sett.length >= 3) { naa.push(sett.map(k => k < 0 ? -1 : s[k])); g(i + 1, p + sett.reduce((a, k, q) => a + (t + q), 0)); naa.pop(); }
        if (tt > 13 || sett.length >= 13) return;
        const k = s.findIndex((y, q) => fri[q] && farge(y) === f && tall(y) === tt);
        if (k >= 0) { fri[k] = false; opp(sett.concat(k), tt + 1, jb); fri[k] = true; }
        if (J - jb > 0) opp(sett.concat(-1), tt + 1, jb + 1);
      })([i], t + 1, 0);
      // gruppe med samme tall
      const andre = []; for (let ff = 0; ff < 4; ff++) if (ff !== f) { const k = s.findIndex((y, q) => fri[q] && farge(y) === ff && tall(y) === t); if (k >= 0) andre.push(k); }
      for (let m = 0; m < 1 << andre.length; m++) {
        const valg = andre.filter((_, b) => m >> b & 1);
        for (let jb = 0; jb <= J; jb++) {
          const st = 1 + valg.length + jb; if (st < 3 || st > 4) continue;
          for (const k of valg) fri[k] = false; J -= jb; const sett = [x].concat(valg.map(k => s[k])); for (let q = 0; q < jb; q++) sett.push(-1);
          naa.push(sett); g(i + 1, p + t * st); naa.pop(); for (const k of valg) fri[k] = true; J += jb;
        }
      }
      fri[i] = true; g(i + 1, p);                                          // eller la brikken stå
    }
    // jokere som brukes i rekker, må trekkes fra antallet mens søket går videre: gjøres enkelt ved å telle dem i settet
    const g0 = g; g = function (i, p) { const brukt = naa.reduce((a, x) => a + x.filter(y => y === -1).length, 0), J0 = J; J = jok.length - brukt; if (J >= 0) g0(i, p); J = J0; };
    g(0, 0);
    const jj = jok.slice(); return toppSett.map(x => ordne(x.map(y => y < 0 ? jj.pop() : y)).ids);
  }

  /* ---------- maskinen ----------
     c = { rack, bord: [[ids]], ute (har lagt første gang), lvl 1–3, grense (poeng som kreves første gang) }
     Svarer { bord, lagt } med det nye bordet og brikkene som ble lagt, eller null: da trekker den en brikke. */
  function maskin(c) {
    const rack = c.rack.slice(), flat = a => [].concat(...a), uten = (a, b) => { const r = a.slice(); for (const x of b) { const k = r.indexOf(x); if (k >= 0) r.splice(k, 1); } return r; };
    if (!c.ute) {
      const s = beste(rack.filter(x => !joker(x))); if (!s.length) return null;   // jokeren kan ikke brukes i det første utlegget
      const v = s.reduce((a, x) => a + ordne(x).verdi, 0); if (v < c.grense) return null;
      return { bord: c.bord.map(x => x.slice()).concat(s), lagt: flat(s) };
    }
    let bord = c.bord.map(x => x.slice()), lagt = [];
    // 1: hele kombinasjoner fra egne brikker
    const egne = c.lvl === 1 && Math.random() < .12 ? [] : beste(rack);
    for (const s of egne) { bord.push(s); lagt = lagt.concat(s); }
    let rest = uten(rack, lagt);
    // 2: enkeltbrikker som passer rett på en kombinasjon som ligger der
    const paa = () => { let noe = false; for (const x of rest.slice()) for (let i = 0; i < bord.length; i++) { const r = ordne(bord[i].concat(x)); if (r) { bord[i] = r.ids; lagt.push(x); rest = uten(rest, [x]); noe = true; break; } } return noe; };
    if (c.lvl > 1 || Math.random() < .8) while (paa()) { /* til ingen flere passer */ }
    // 3: bygge om: ta med kombinasjonene som ligger nær brikken (samme tall, eller samme farge like ved), og del dem opp på nytt sammen med den.
    //    Resten av bordet blir liggende urørt. På vanskeligste nivå prøves også et større område, og to brikker som bare går sammen.
    if (c.lvl > 1 && rest.length) {
      const tak = c.lvl === 3 ? 5000 : 1500; let forsok = 0;
      const nabo = (xs, grad) => {
        let kjerne = xs.filter(x => !joker(x)); const med = [];
        for (let g = 0; g < grad; g++) {
          const ny = [];
          bord.forEach((s, i) => { if (med.includes(i)) return; if (s.some(y => joker(y) ? g === 0 : kjerne.some(x => tall(y) === tall(x) || farge(y) === farge(x) && Math.abs(tall(y) - tall(x)) <= 2))) { med.push(i); for (const y of s) if (!joker(y)) ny.push(y); } });
          kjerne = kjerne.concat(ny);
        }
        return med;
      };
      const prov = xs => {
        for (let grad = 1; grad <= (c.lvl === 3 ? 2 : 1); grad++) {
          const ix = nabo(xs, grad); if (!ix.length || ++forsok > 28) return false;
          const d = del(flat(ix.map(i => bord[i])).concat(xs), tak);
          if (d && d.every(Boolean)) { bord = bord.filter((_, i) => !ix.includes(i)).concat(d); lagt = lagt.concat(xs); rest = uten(rest, xs); return true; }
        }
        return false;
      };
      let noe = true;
      while (noe && rest.length) {
        noe = false;
        for (const x of rest.slice().sort((a, b) => poeng(b) - poeng(a))) if (prov([x])) noe = true;
        if (c.lvl === 3) par: for (let i = 0; i < rest.length; i++) for (let k = i + 1; k < rest.length; k++) {
          const a = rest[i], b = rest[k]; if (joker(a) || joker(b)) continue;
          if (!(tall(a) === tall(b) && farge(a) !== farge(b) || farge(a) === farge(b) && tall(a) !== tall(b) && Math.abs(tall(a) - tall(b)) <= 2)) continue;
          if (prov([a, b])) { noe = true; break par; }
        }
        if (noe) while (paa()) { /* det nye bordet kan ha åpnet for flere */ }
      }
    }
    if (!lagt.length) return null;
    if (bord.some(s => !ordne(s)) || flat(bord).length !== flat(c.bord).length + lagt.length) return null;                     // sikring: aldri et ugyldig bord
    return { bord, lagt };
  }

  // Er bordet lovlig etter en tur? Gir '' eller en forklaring. for_: bordet da turen startet. lagt: brikker fra egen hylle.
  function sjekkTur(bord, for_, lagt, ute, grense) {
    if (!lagt.length) return 'Du må legge minst én brikke fra hyllen din, eller trekke en ny.';
    const gale = bord.filter(s => !ordne(s)).length; if (gale) return gale === 1 ? 'Én kombinasjon på bordet er ikke gyldig ennå. Den har gul eller rød kant.' : gale + ' kombinasjoner på bordet er ikke gyldige ennå. De har gul eller rød kant.';
    if (!ute) {
      if (lagt.some(joker)) return 'Jokeren kan ikke brukes i det første utlegget. Du kan bruke den fra turen etter.';
      const n = s => s.slice().sort((a, b) => a - b).join(), gamle = for_.map(n), nye = bord.filter(s => { const k = gamle.indexOf(n(s)); if (k >= 0) { gamle.splice(k, 1); return false; } return true; });
      if (gamle.length || nye.some(s => s.some(x => !lagt.includes(x)))) return 'Første gang du legger, må du bare bruke brikker fra din egen hylle og la det som ligger på bordet, være i fred.';
      const v = nye.reduce((a, s) => a + ordne(s).verdi, 0); if (v < grense) return 'Første gang må det du legger, være verdt minst ' + grense + ' poeng til sammen. Dette er ' + v + '.';
    }
    return '';
  }

  window.BrikkerRegler = { farge, tall, joker, poeng, sum, stokk, ordne, del, beste, maskin, sjekkTur };
})();
