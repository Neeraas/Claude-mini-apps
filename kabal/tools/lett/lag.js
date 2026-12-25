const fs=require('fs');global.window={};const P='/home/claude/kabal2/spill/kabal-nivaa.js';const src=fs.readFileSync(P,'utf8');require(P);const L=window.KABAL_LEVELS;
const les=(f,n,min)=>fs.readFileSync(f,'utf8').trim().split('\n').map(l=>l.split(' ').map(Number)).filter(r=>r[1]>=min).sort((a,b)=>b[1]-a[1]).slice(0,n);
const ny={1:les('r1b.txt',150,0),3:les('r3b.txt',60,120)};
for(const d of [1,3]){const a=ny[d].sort((x,y)=>x[2]-y[2]),sett=new Set(a.map(r=>r[0]));
  L[d][0]={m:[a[0][2],a[a.length-1][2]],d:a.map(r=>(r[0]>>>0).toString(36)+'.'+r[2]).join(' ')};
  for(let i=1;i<5;i++)L[d][i].d=L[d][i].d.split(' ').filter(x=>!sett.has(parseInt(x.split('.')[0],36))).join(' ');
  console.log('trekk',d,'antall',a.length,'trekk i løsning',L[d][0].m,'vinnerandel tilfeldig spiller',Math.min(...a.map(r=>r[1]))/4,'–',Math.max(...a.map(r=>r[1]))/4,'%')}
const hode="// Ferdig løste kabaler i fem nivåer. Nivå 1 («Lett») er utdelinger som tåler at spilleren velger feil: en spiller som velger helt tilfeldig\n// blant de naturlige trekkene, vinner dem likevel oftest (laget med tools/lett). Nivå 2–5 er gruppert etter hvor mange trekk den korteste kjente løsningen bruker.\n// «frø.trekk», der frøet (base 36) er spillets ID og trekk er en kjent løsning. Nøkkel 1 og 3 er antall kort fra bunken.\n";
fs.writeFileSync(P,hode+'window.KABAL_LEVELS='+JSON.stringify(L)+';\n');
