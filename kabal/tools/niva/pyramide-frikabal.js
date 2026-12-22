// Lager nivålistene. Hvert spill kontrolleres ved å spille løsningen gjennom med spillets egne regler.
// Bygg først: gcc -O3 -o pyr pyramide.c && gcc -O3 -o fc frikabal.c, og lag p1g0.txt, p1g1.txt, p3g0.txt, p3g1.txt og fc.txt med dem.
const fs=require('fs'),{execFileSync}=require('child_process');const D=require('path').join(__dirname,'../../');
global.window=global;global.addEventListener=()=>{};let cfgs={};global.document={createElement:()=>({}),addEventListener(){} };global.Spill={solo:c=>cfgs[c.id]=c,svgS:()=>''};
const src=fs.readFileSync(D+'felles/solo.js','utf8');(0,eval)('window.Spill.$=()=>null;'+src.replace(/S\.solo = cfg => \{[\s\S]*\n  \};\n\}\)\(\);/,'})();'));
for(const f of['pyramide','frikabal'])(0,eval)(fs.readFileSync(D+'spill/'+f+'.js','utf8'));
const rows=f=>{const m=new Map();for(const l of fs.readFileSync(f,'utf8').split('\n')){const a=l.trim().split(' ');if(a.length>=2&&+a[1]>0&&/^\d+$/.test(a[0]))m.set(+a[0],+a[1])}return [...m]};
function levels(list,per,check){list.sort((a,b)=>a[1]-b[1]);const n=list.length,mv=[...new Set(list.map(x=>x[1]))].sort((a,b)=>a-b);const cut=[];let i=0;const out=[];
 // fem intervaller uten overlapp, så jevnt fordelt som mulig
 let bounds=[];for(let k=1;k<5;k++){let m=list[Math.floor(n*k/5)][1];if(bounds.length&&m<=bounds[bounds.length-1])m=bounds[bounds.length-1]+1;bounds.push(m)}
 bounds=[-1,...bounds,999];for(let k=0;k<5;k++){let a=list.filter(x=>x[1]>=bounds[k]&&x[1]<bounds[k+1]);const st=Math.max(1,a.length/per);a=a.filter((x,i)=>Math.floor(i/st)!==Math.floor((i-1)/st)||i===0).slice(0,per);a=a.filter(check);out.push({m:[a[0][1],a[a.length-1][1]],d:a.map(x=>x[0].toString(36)+'.'+x[1]).join(' ')})}return out}
// når alle kortene skal bort, sier antall trekk lite om vanskelighet (ofte 52), så da er det én samlet liste
const en=(l,n,check)=>{const a=l.slice(0,n).filter(check);const m=a.map(x=>x[1]);return [{m:[Math.min(...m),Math.max(...m)],d:a.map(x=>x[0].toString(36)+'.'+x[1]).join(' ')}]};
let ok=0,bad=0;
function pyr(pass,goal,all){return ([seed,mv])=>{const o=execFileSync('./pyr',[seed,1,1,pass,goal,4000000,'s'].map(String)).toString().trim().split(' ');if(+o[1]!==mv){bad++;return false}
 const R=cfgs.pyramide.regler,s=R.start(Spill.kortstokk(seed),{runder:pass,maal:goal?'a':'p'}),d=Spill.kortstokk(seed);const path=o.slice(3).map(BigInt),M=(1n<<52n)-1n;
 for(let i=1;i<path.length;i++){const a=path[i-1]&M,b=path[i]&M,x=a&~b;if(!x){const f=R.trykk(s,'xs');if(typeof f!=='function'){bad++;return false}f(s);continue}
  const ids=[];for(let k=0;k<52;k++)if(x>>BigInt(k)&1n)ids.push(d[k]);if(ids.length===1){const f=R.trykk(s,'k'+ids[0]);if(typeof f!=='function'){bad++;return false}f(s)}else{const m=R.maal(s,[ids[0]]).find(t=>t.til==='k'+ids[1]);if(!m){bad++;return false}R.flytt(s,[ids[0]],m.til)}}
 if(!R.vunnet(s)||path.length-1!==mv){bad++;return false}ok++;return true}}
const P={};for(const [k,f,p,g] of [['1p','p1g0',1,0],['1a','p1g1',1,1],['3p','p3g0',3,0],['3a','p3g1',3,1]]){const l=rows(f+'.txt');P[k]=g?en(l,110,pyr(p,g)):levels(l,40,pyr(p,g));console.log(k,l.length,P[k].map(x=>x.m.join('-')+' ('+x.d.split(' ').length+')').join('  '))}
fs.writeFileSync(D+'spill/pyramide-nivaa.js','// Pyramide: spill som kan vinnes, fordelt på nivåer etter færrest trekk. Nøkkel: antall omganger + p (pyramiden) eller a (alle kort). Laget av tools/niva.\nwindow.PYRAMIDE_NIVAA = '+JSON.stringify(P)+';\n');
const F=levels(rows('fc.txt'),50,([seed,mv])=>{const o=execFileSync('./fc',[seed,1,1,1000,'s'].map(String)).toString().trim().split(' ');const R=cfgs.frikabal.regler,s=R.start(Spill.kortstokk(seed));let n=0;
 for(const m of o.slice(2)){const [a,b,k]=m.split(',').map(Number);const ids=a<8?s.c[a].slice(-k):[s.x[a-10]];const til=b<8?(s.c[b].length?'k'+s.c[b][s.c[b].length-1]:'xc'+b):b<20?'xp'+(b-10):null;
  if(a<8&&JSON.stringify(R.dra(s,ids[0]))!==JSON.stringify(ids)){bad++;return false}const l=R.maal(s,ids);const t=til?l.find(x=>x.til===til):l.find(x=>x.lyd==='found');if(!t){bad++;return false}R.flytt(s,ids,t.til);n++}
 if(!R.vunnet(s)||n>mv){bad++;return false}ok++;return true});
console.log('frikabal',F.map(x=>x.m.join('-')+' ('+x.d.split(' ').length+')').join('  '));fs.writeFileSync(D+'spill/frikabal-nivaa.js','// Frikabal: spill som er løst, fordelt på nivåer etter færrest trekk vi har funnet. Laget av tools/niva.\nwindow.FRIKABAL_NIVAA = '+JSON.stringify(F)+';\n');
console.log('kontrollert',ok,'feil',bad);
