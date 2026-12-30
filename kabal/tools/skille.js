// Sjekker at reglene i ett spill aldri kan påvirke et annet. Kjør: node tools/skille.js
// 1. Ingen spillfil nevner et annet spill (navn, globale navn, lagringsnøkler, id-er).
// 2. Fellesfilene nevner ingen spill, bortsett fra å flytte gamle innstillinger.
// 3. Alt en spillfil henter fra siden, er laget av filen selv eller av rammen i index.html.
// 4. Hvert spill bruker bare sine egne lagringsnøkler.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const les = f => fs.readFileSync(path.join(R, f), 'utf8'), spill = {};
for (const f of fs.readdirSync(path.join(R, 'spill'))) { const n = f.replace(/(-[a-z]+)?\.js$/, ''); (spill[n] = spill[n] || []).push(f); }
const navn = Object.keys(spill), feil = []; const uten = t => t.replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
const ORD = n => new RegExp("\\b(" + [n, n[0].toUpperCase() + n.slice(1), n.toUpperCase()].join('|') + ")(?=[A-Z_'\"`.\\-]|\\b)");
const EGET = { kabal: ['kabal-v2', 'kabal-v1', 'kabal-hist'], idiot: ['idiot-v1'], olsen: ['olsen-v1'], pyramide: [], frikabal: [], casino: ['casino-v1'], gin: ['gin-v1'], takeit: ['takeit-v1'], tressflush: ['tressflush-v1'], brikker: ['brikker-v1'] };
const ramme = new Set([...les('index.html').matchAll(/\bid="([\w-]+)"/g)].map(m => m[1]));
for (const n of navn) for (const f of spill[n]) {
  const t = uten(les('spill/' + f));
  for (const a of navn) if (a !== n) { const m = ORD(a).exec(t); if (m && !(a === 'kabal' && /kabal/i.test(n) && !/kabal-(v|hist)/.test(t))) feil.push(f + ' nevner ' + a + ': …' + t.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' ') + '…'); }
  const egne = new Set([...t.matchAll(/\bid="([\w-]+)"/g)].map(m => m[1]).concat([...t.matchAll(/id: ?'([\w-]+)'/g)].map(m => 'pg-' + m[1]), ['app-' + n]));
  for (const m of t.matchAll(/(?:\$|getElementById)\('([\w-]+)'\)/g)) if (!egne.has(m[1]) && !ramme.has(m[1])) feil.push(f + ' bruker #' + m[1] + ', som verken er laget i filen eller i rammen');
  for (const m of t.matchAll(/'([a-z]+-(?:v\d+|hist))'/g)) if (!(EGET[n] || []).includes(m[1])) feil.push(f + ' bruker lagringsnøkkelen ' + m[1]);
  for (const m of t.matchAll(/window\.([A-Z]\w+)/g)) if (!m[1].toLowerCase().startsWith(n) && !['ResizeObserver', 'PointerEvent', 'Spill', 'CSS'].includes(m[1])) feil.push(f + ' bruker window.' + m[1]);
}
const LOV = [/'kabal-v2'/g, /'kabal-own'/g, /'idiot-v1'/g];               // gamle nøkler: utseende, egne bilder og spillerliste
for (const f of fs.readdirSync(path.join(R, 'felles'))) { let t = uten(les('felles/' + f)); LOV.forEach(r => { t = t.replace(r, "''"); }); for (const a of navn) { const m = ORD(a).exec(t); if (m) feil.push('felles/' + f + ' nevner ' + a + ': …' + t.slice(Math.max(0, m.index - 30), m.index + 40).replace(/\s+/g, ' ')); } }
// id-er må være unike på tvers av spillene
const sett = {}; for (const n of navn) for (const f of spill[n]) for (const m of uten(les('spill/' + f)).matchAll(/\bid="([\w-]+)"/g)) { if (sett[m[1]] && sett[m[1]] !== n || ramme.has(m[1])) feil.push('#' + m[1] + ' finnes i både ' + (sett[m[1]] || 'rammen') + ' og ' + n); sett[m[1]] = n; }
console.log(navn.length + ' spill: ' + navn.join(', ')); console.log(feil.length ? 'FEIL:\n' + feil.join('\n') : 'Ingen spill bruker noe fra et annet spill.'); process.exit(feil.length ? 1 : 0);
