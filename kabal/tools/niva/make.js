// Lager ../../spill/kabal-nivaa.js av løserens resultat: utdelinger sortert etter korteste kjente løsning, delt i fem grupper.
const fs=require('fs'),o={};
for(const st of[1,3]){const seen=new Set(),a=fs.readFileSync(`d${st}.txt`,'utf8').split('\n').slice(0,-1).map(l=>l.split(' ')).filter(x=>x.length>3).map(x=>[+x[0],+x[x.length-2]]).filter(x=>x[1]<9999&&!seen.has(x[0])&&seen.add(x[0])).sort((x,y)=>x[1]-y[1]);
 const cut=[.17,.38,.62,.83].map(p=>a[Math.floor(p*a.length)][1]);const g=[[],[],[],[],[]];for(const x of a){let i=0;while(i<4&&x[1]>cut[i])i++;g[i].push(x)}
 o[st]=g.map(k=>({m:[k[0][1],k[k.length-1][1]],d:k.map(x=>x[0].toString(36)+'.'+x[1]).join(' ')}));console.error(st,g.map((k,i)=>k.length+': '+o[st][i].m.join('-')).join(' | '))}
fs.writeFileSync(require('path').join(__dirname,'../../spill/kabal-nivaa.js'),'// Ferdig løste kabaler, gruppert etter hvor mange trekk den korteste kjente løsningen bruker. Laget med tools/niva.\n// «frø.trekk», der frøet (base 36) er spillets ID. Nøkkel 1 og 3 er antall kort fra bunken.\nwindow.KABAL_LEVELS='+JSON.stringify(o)+';\n');
