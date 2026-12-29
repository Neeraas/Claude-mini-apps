// Felles: hvordan kortene ser ut, lyd og små meldinger. Her finnes ingen spilleregler.
window.Spill=(function(){
'use strict';
const $=i=>document.getElementById(i);
const UKEY='kort-utseende',UDEF={style:'d1',letters:'en',back:0,bigIdx:true,anim:true,sound:true,midt:true};
let U={...UDEF};
(function(){
  const pick=o=>{const r={};for(const k in UDEF)if(o&&k in o)r[k]=o[k];return r};
  try{
    const d=JSON.parse(localStorage.getItem(UKEY));if(d){U={...UDEF,...pick(d)};return}
    const o=JSON.parse(localStorage.getItem('kabal-v2'));                    // fra før utseendet fikk sin egen plass
    if(o&&o.set){U={...UDEF,...pick(o.set)};if(!o.set.v&&U.style!=='num'||U.style==='simple'||U.style==='art')U.style='d1';localStorage.setItem(UKEY,JSON.stringify(U))}
  }catch(_){}
})();
const saveU=()=>{try{localStorage.setItem(UKEY,JSON.stringify(U))}catch(_){}};
const SU=['\u2660\uFE0E','\u2665\uFE0E','\u2666\uFE0E','\u2663\uFE0E'];
const LAB={en:['','A','2','3','4','5','6','7','8','9','10','J','Q','K'],no:['','A','2','3','4','5','6','7','8','9','10','Kn','D','K']};
const ART={1:'a',11:'j',12:'q',13:'k'};
const T4=['#d3dbe4','#f9e1d0','#f2d9a0','#cbdac3'];
const TINT=['#c8d1db','#f7dcc8','#ecce89','#bdcfb4'];
const SUITP=[
 ['M50 4C62 22 95 39 95 60C95 74 84 82 72 82C63 82 57 78 53 72C54 81 58 89 67 96H33C42 89 46 81 47 72C43 78 37 82 28 82C16 82 5 74 5 60C5 39 38 22 50 4Z'],
 ['M50 92C20 69 4 51 4 31C4 15 16 5 29 5C38 5 45 10 50 19C55 10 62 5 71 5C84 5 96 15 96 31C96 51 80 69 50 92Z'],
 ['M50 2C61 22 74 37 90 50C74 63 61 78 50 98C39 78 26 63 10 50C26 37 39 22 50 2Z'],
 ['M31 27a19 19 0 1 0 38 0a19 19 0 1 0 -38 0Z','M7 57a19 19 0 1 0 38 0a19 19 0 1 0 -38 0Z','M55 57a19 19 0 1 0 38 0a19 19 0 1 0 -38 0Z','M41 38h18v26h-18Z','M46 60C46 79 40 88 30 96H70C60 88 54 79 54 60Z']];
const svgS=(s,st)=>'<svg class="sv" viewBox="0 0 100 100"'+(st?' style="'+st+'"':'')+'>'+SUITP[s].map(d=>'<path d="'+d+'"/>').join('')+'</svg>';
const P2D=SUITP.map(a=>a.map(d=>new Path2D(d)));
const A=.15,B=.85,M=.5,T3=1/3,T6=2/3;
const PC=[.09,.295,.5,.705,.91],colP=(...c)=>[].concat(...c.map(([x,n])=>n===2?[[x,0],[x,1]]:[[x,.5]]));
const PIPS={2:colP([.27,1],[.73,1]),3:colP([.14,1],[.5,1],[.86,1]),4:colP([.24,2],[.76,2]),5:colP([.16,2],[.5,1],[.84,2]),6:colP([.14,2],[.5,2],[.86,2]),
7:colP([PC[0],2],[PC[1],1],[PC[2],1],[PC[3],1],[PC[4],2]),8:colP([.11,2],[.37,2],[.63,2],[.89,2]),9:colP([PC[0],2],[PC[1],2],[PC[2],1],[PC[3],2],[PC[4],2]),10:colP(...PC.map(x=>[x,2]))};
const pipS=r=>r<4?.29:r<7?.2:.16;
const pipDown=([x,y])=>y>.5||(y===.5&&x>.5);
const BACKS=['img/b-0.webp','img/b-1.webp','img/b-2.webp','img/b-3.webp','img/b-4.webp','img/b-5.webp','',null,1,2,3];   // 7 = egen bakside, 8-10 = baksidene til kortdesignene
const backURL=i=>i>7?DECKS.backURI(i-7):BACKS[i];
// Lagrede valg appen ikke kjenner (gammel eller ødelagt lagring) byttes med standard, så kortene alltid kan tegnes
if(!LAB[U.letters])U.letters=UDEF.letters;
if(!/^(d[123]|num)$/.test(U.style))U.style=UDEF.style;
if(!(Number.isInteger(U.back)&&U.back>=0&&U.back<BACKS.length))U.back=UDEF.back;
const suit=id=>Math.floor(id/13),rank=id=>id%13+1,red=id=>{const s=suit(id);return s===1||s===2};
// Kortdesignet som gjelder nå. Et spill kan melde seg med midt:true og får da «Stort i midten» så lenge det er valgt.
let tving='';
const spillMidt=()=>{const g=window.Spill&&Spill.naa&&Spill.naa();return !!(g&&g.midt)};
const st=()=>tving||(U.midt&&spillMidt()?'mid':U.style);
const fiOf=cw=>Math.round(Math.min(cw*.44,cw*(cw<64?.4:cw<100?.33:.3)*(U.bigIdx?1.15:1)));
const anim=()=>U.anim&&!matchMedia('(prefers-reduced-motion:reduce)').matches;

const OKEY='kabal-own';
let OWN={on:false,back:'',faces:{}};
try{const o=JSON.parse(localStorage.getItem(OKEY)||'null');if(o&&o.faces)OWN=o}catch(_){}
const artURL=(r,s)=>(OWN.on&&OWN.faces[ART[r]+'-'+s])||'';      // bare egne bilder, resten tegnes av decks.js
const imgs={};
function loadImgs(){for(const r of [1,11,12,13])for(let s=0;s<4;s++){const u=artURL(r,s);if(!u){delete imgs[r+'-'+s];continue}if(imgs[r+'-'+s]&&imgs[r+'-'+s].src.slice(-40)===u.slice(-40))continue;const im=new Image();im.src=u;imgs[r+'-'+s]=im}}
loadImgs();
/* Kortet er likt opp ned: alt i hjørnene tegnes to ganger, der den andre er snudd 180 grader. */
const twice=x=>'<div class="hf">'+x+'</div><div class="hf b">'+x+'</div>';
const DK=()=>st()[0]==='d'?+st()[1]:0;       // 1 enkel, 2 kreativ, 3 avansert
const ownFace=(r,s)=>OWN.on&&ART[r]&&OWN.faces[ART[r]+'-'+s];
const dkOf=r=>st()==='num'&&ART[r]?4:DK();          // bildekortene i «Store tall» tegnes også av decks.js
const deckURI=(r,s,d=dkOf(r))=>DECKS.cardURI(d,s,r,{big:U.bigIdx,label:LAB[U.letters][r]});
/* Malte figurer til «Avansert» hentes først når de trengs */
let artWait=null;
function needArt(){
  if(window.ART3)return Promise.resolve();
  return artWait||(artWait=new Promise(ok=>{const e=document.createElement('script');e.src='decks-art.js';e.onload=ok;e.onerror=()=>{artWait=null};document.head.appendChild(e)}));
}
const dkNow=(r,d=dkOf(r))=>d>2&&r>10&&!window.ART3?1:d;   // Enkel til de malte figurene er hentet
function faceHTML(id,d=dkOf(rank(id))){
  d=dkNow(rank(id),d);
  if(d&&!ownFace(rank(id),suit(id))){
    const r=rank(id),s=suit(id);
    return '<div class="f dk d'+d+' '+(red(id)?'r':'k')+'"'+(d===4?' style="background:'+T4[s]+'"':'')+'><div class="dimg" style="background-image:url('+deckURI(r,s,d)+')"></div><div class="strip"'+(d===4?' style="background:'+T4[s]+'"':'')+'><div class="cr"><b>'+LAB[U.letters][r]+'</b>'+svgS(s)+'</div></div></div>';
  }
  const r=rank(id),s=suit(id),lab=LAB[U.letters][r],mt=st()==='mid',pic=ART[r]&&(!mt||ownFace(r,s)),num=st()==='num'&&PIPS[r],art=true;
  if(mt&&!pic)return '<div class="f mid '+(red(id)?'r':'k')+(lab.length>1?' to':'')+'"><div class="cr"><b>'+lab+'</b>'+svgS(s)+'</div><div class="mt">'+lab+'</div></div>';
  const own=pic&&OWN.on&&OWN.faces[ART[r]+'-'+s];
  let mid='';
  if(pic)mid=twice('<div class="art'+(own?' own':r===1?' ace':r===12&&s===1?' low':'')+'" style="background-image:url('+artURL(r,s)+')"></div>');
  else if(art&&PIPS[r]&&!num)mid='<div class="pips" style="--ps:'+pipS(r)+'">'+PIPS[r].map(p=>svgS(s,'left:'+p[0]*100+'%;top:'+p[1]*100+'%'+(pipDown(p)?';transform:translate(-50%,-50%) rotate(180deg)':''))).join('')+'</div>';
  else if(!num)mid=twice('<div class="midt">'+svgS(s)+'</div>');
  return '<div class="f '+(red(id)?'r':'k')+(num?' num'+(r===10?' ten':''):'')+(pic?' pic" style="--tint:'+TINT[s]:'')+'">'+mid+twice('<div class="cr"><b>'+lab+'</b>'+svgS(s)+'</div>')+'</div>';
}
function applyBack(){
  const b=U.back===7?(OWN.on&&OWN.back)||BACKS[0]:backURL(U.back);
  document.documentElement.style.setProperty('--back',b?'#7a1a26 url('+b+') center/cover':'#a32232 repeating-linear-gradient(45deg,rgba(255,255,255,.13) 0 5px,transparent 5px 11px)');
}

/* ---------- sound ---------- */
let ac=null;
// Lyden må startes fra en berøring. På iPad stanses den også når appen har ligget i bakgrunnen («interrupted»), så den vekkes hver gang den ikke går.
function audio(){if(!U.sound)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running'){const p=ac.resume();if(p&&p.catch)p.catch(()=>{})}}catch(_){}}
['pointerup','touchend','click','keydown'].forEach(t=>addEventListener(t,()=>audio(),true));   // første berøring hvor som helst, også når man bare drar kort
function snd(t){
  if(!U.sound||!ac)return;
  try{
    const n=ac.currentTime;
    const tone=(f,d,v,ty,s)=>{s=s||0;const o=ac.createOscillator(),g=ac.createGain();o.type=ty||'sine';o.frequency.setValueAtTime(f,n+s);g.gain.setValueAtTime(0,n+s);g.gain.linearRampToValueAtTime(v,n+s+.006);g.gain.exponentialRampToValueAtTime(.0001,n+s+d);o.connect(g).connect(ac.destination);o.start(n+s);o.stop(n+s+d+.03)};
    const noise=(d,v,f)=>{const b=ac.createBuffer(1,Math.ceil(ac.sampleRate*d),ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/x.length,3);const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();fl.type='bandpass';fl.frequency.value=f;fl.Q.value=.9;g.gain.value=v;s.buffer=b;s.connect(fl).connect(g).connect(ac.destination);s.start(n)};
    if(t==='flip')noise(.07,.45,3200);
    else if(t==='place')noise(.09,.55,1300);
    else if(t==='found'){noise(.07,.35,1600);tone(880,.2,.09);tone(1318,.28,.08,'sine',.07)}
    else if(t==='pair'){noise(.07,.35,1500);tone(660,.18,.08,'triangle');tone(990,.24,.08,'triangle',.06);tone(1320,.3,.06,'triangle',.12)}
    else if(t==='nope')tone(170,.16,.07,'triangle');
    else if(t==='win')[523,659,784,1046,1318].forEach((f,i)=>tone(f,.4,.1,'triangle',i*.11));
  }catch(_){}
}

function toast(t,hoy){const m=$('msg');m.textContent=t;m.classList.toggle('hoy',!!hoy);m.classList.add('on');clearTimeout(m._t);m._t=setTimeout(()=>m.classList.remove('on'),3000)}
const DIM={};
function warmDeck(){                          // tegnes på forhånd til seiersanimasjonen
  for(let id=0;id<52;id++){delete DIM[id];if(!dkOf(rank(id)))continue;const im=new Image();im.src=deckURI(rank(id),suit(id));DIM[id]=im}
}
function cardCanvas(id,L){
  const dm=DIM[id];
  if(dkOf(rank(id))&&!ownFace(rank(id),suit(id))&&dm&&dm.complete&&dm.naturalWidth){
    const dpr=Math.min(2,devicePixelRatio||1),w=L.cw,h=L.ch,r=L.r,c=document.createElement('canvas');c.width=w*dpr;c.height=h*dpr;const x=c.getContext('2d');x.scale(dpr,dpr);
    const edge=()=>{x.beginPath();x.moveTo(r,0);x.arcTo(w,0,w,h,r);x.arcTo(w,h,0,h,r);x.arcTo(0,h,0,0,r);x.arcTo(0,0,w,0,r);x.closePath()};
    x.save();edge();x.clip();x.drawImage(dm,0,0,w,h);x.restore();edge();x.strokeStyle='rgba(0,0,0,.3)';x.stroke();return c;
  }
  const dpr=Math.min(2,devicePixelRatio||1),w=L.cw,h=L.ch,c=document.createElement('canvas');
  c.width=w*dpr;c.height=h*dpr;const x=c.getContext('2d');x.scale(dpr,dpr);
  const r=L.r,edge=()=>{x.beginPath();x.moveTo(r,0);x.arcTo(w,0,w,h,r);x.arcTo(w,h,0,h,r);x.arcTo(0,h,0,0,r);x.arcTo(0,0,w,0,r);x.closePath()};edge();
  const col=red(id)?'#c41e2a':'#15171c',rr=rank(id),s=suit(id),im=imgs[rr+'-'+s],md=st()==='mid',pic=ART[rr]&&im&&im.complete&&im.naturalWidth;
  x.save();x.clip();x.fillStyle=pic?TINT[s]:'#fffdf6';x.fillRect(0,0,w,h);
  const nm=st()==='num'&&PIPS[rr],ten=rr===10,fz=nm?w*(ten?.55:.62):L.fi,sz=nm?w*(ten?.28:.36):L.fi*.82,own=pic&&OWN.on&&OWN.faces[ART[rr]+'-'+s];
  const both=f=>{f();x.save();x.translate(w,h);x.rotate(Math.PI);f();x.restore()};
  if(pic)both(()=>{
    x.save();if(rr!==1||own){x.beginPath();x.moveTo(0,0);x.lineTo(w,0);x.lineTo(w,h*.44+.5);x.lineTo(0,h*.56+.5);x.closePath();x.clip()}
    const iw=im.naturalWidth,ih=im.naturalHeight;
    if(own){const bh=h*.56,sc=Math.max(w/iw,bh/ih);x.drawImage(im,(w-iw*sc)/2,(bh-ih*sc)*.3,iw*sc,ih*sc)}
    else if(rr===1){x.beginPath();x.rect(0,h*.27,w*.5,h*.46);x.clip();const dw=w*.6,dh=dw*ih/iw;x.drawImage(im,-.1*(w-dw),(h-dh)/2,dw,dh)}
    else{const dw=w*(rr===12&&s===1?.72:.86),dh=dw*ih/iw;x.drawImage(im,(w-dw)/2,0,dw,dh)}
    x.restore();
  });
  x.restore();edge();x.strokeStyle='rgba(0,0,0,.3)';x.lineWidth=1;x.stroke();
  const suitAt=(cx,cy,sz,dn)=>{x.save();x.translate(cx,cy);if(dn)x.rotate(Math.PI);x.scale(sz/100,sz/100);x.translate(-50,-50);x.fillStyle=col;P2D[s].forEach(p=>x.fill(p));x.restore()};
  const lab=LAB[U.letters][rr],en=md&&!pic;(en?f=>f():both)(()=>{x.fillStyle=col;x.font='700 '+fz+'px "Atkinson Hyperlegible",Arial,sans-serif';x.textBaseline='top';x.textAlign='left';
    x.fillText(LAB[U.letters][rr],w*.06,h*.03);suitAt(w*.94-sz/2,h*.03+fz*.5,sz)});
  if(en){x.fillStyle=col;x.textAlign='center';x.textBaseline='alphabetic';x.font='700 '+w*(lab.length>1?.74:.94)+'px "Atkinson Hyperlegible",Arial,sans-serif';x.fillText(lab,w/2,h*.9)}
  else if(!pic&&!nm){
    both(()=>suitAt(w*.31,h/2,w*.3));
  }
  return c;
}
function paintBacks(){
  const list=BACKS.map((b,i)=>[i,i===7?null:backURL(i)]).filter(x=>x[1]!==null);if(OWN.on&&OWN.back)list.push([7,OWN.back]);
$('backs').innerHTML=list.map(([i,b])=>'<label title="'+(i===7?'Egen bakside':'Bakside '+(i+1))+'"><input type="radio" name="back" value="'+i+'"><i style="background:'+(b?'url('+b+') center/cover':'#a32232 repeating-linear-gradient(45deg,rgba(255,255,255,.13) 0 5px,transparent 5px 11px)')+'"></i></label>').join('');
}
/* ---------- egne bilder ---------- */
const ARTR={a:1,j:11,q:12,k:13};
const SUITN=['Spar','Hjerter','Ruter','Kløver'],ARTN={a:'ess',j:'knekt',q:'dame',k:'konge'};
const STYLES=[['d1','Enkel'],['d2','Kreativ'],['d3','Avansert'],['num','Store tall']];
function paintStyles(){
  const box=$('styles'),naa=st(),l=spillMidt()?[['mid','Stort i midten']].concat(STYLES):STYLES;
  box.innerHTML=l.map(([k,n])=>{tving=k;const h=[24,30].map(id=>'<i class="c">'+faceHTML(id)+'</i>').join('');return '<label><input type="radio" name="style" value="'+k+'"><span><em aria-hidden="true">'+h+'</em>'+n+'</span></label>'}).join('');
  tving='';box.querySelectorAll('input').forEach(i=>i.checked=i.value===naa);
  if(!window.ART3)needArt().then(paintStyles);
}
function paintOwn(){
  $('ownOn').checked=!!OWN.on;$('ownBox').hidden=!OWN.on;
  const tile=(key,u,lab,has,pick)=>'<div class="owntile'+(has?' has':'')+'"><button type="button" class="pick" data-o="'+key+'" aria-label="'+(pick||'Velg bilde for '+lab)+'">'+(u?'<i style="background-image:url('+u+')"></i>':'<i class="add">+</i>')+'<span>'+lab+'</span></button>'+(has?'<button type="button" class="x" data-x="'+key+'" aria-label="Fjern eget bilde for '+lab+'">✕</button>':'')+'</div>';
  $('ownBack').innerHTML=tile('back',OWN.back,OWN.back?'Egen bakside':'Velg bakside',!!OWN.back,'Velg bilde til baksiden');
  $('ownFaces').innerHTML=[0,1,2,3].map(su=>'<h4>'+SUITN[su]+'</h4><div class="owngrid">'+['a','k','q','j'].map(a=>{const k=a+'-'+su,o=OWN.faces[k];return tile(k,o||deckURI(ARTR[a],su,dkNow(ARTR[a])||1),SUITN[su].toLowerCase()+' '+ARTN[a],!!o)}).join('')+'</div>').join('');
}
function saveOwn(){
  try{localStorage.setItem(OKEY,JSON.stringify(OWN));return true}
  catch(_){toast('Det er ikke plass til flere bilder på enheten. Fjern noen bilder og prøv igjen.');return false}
}
function ownChanged(){loadImgs();applyBack();paintBacks();syncU();Spill.repaint()}
function cropTo(file,w,h){
  return new Promise((ok,bad)=>{
    const u=URL.createObjectURL(file),im=new Image();
    im.onload=()=>{
      const iw=im.naturalWidth,ih=im.naturalHeight,want=w/h;let sw=iw,sh=ih,sx=0,sy=0;
      if(iw/ih>want){sw=ih*want;sx=(iw-sw)/2}else{sh=iw/want;sy=(ih-sh)*.3}
      const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
      x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(im,sx,sy,sw,sh,0,0,w,h);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.82));
    };
    im.onerror=()=>{URL.revokeObjectURL(u);bad()};im.src=u;
  });
}
let ownTarget=null;
$('ownOn').onchange=e=>{OWN.on=e.target.checked;if(!OWN.on&&U.back===7){U.back=0;saveU()}saveOwn();ownChanged()};
$('ownBox').addEventListener('click',e=>{
  const x=e.target.closest('[data-x]');
  if(x){e.stopPropagation();const k=x.dataset.x;if(k==='back'){OWN.back='';if(U.back===7){U.back=0;saveU()}}else delete OWN.faces[k];saveOwn();ownChanged();return}
  const t=e.target.closest('[data-o]');if(!t)return;ownTarget=t.dataset.o;$('ownFile').value='';$('ownFile').click();
});
$('ownFile').onchange=async e=>{
  const f=e.target.files&&e.target.files[0];if(!f||!ownTarget)return;
  try{
    const d=await cropTo(f,420,588),k=ownTarget,old=k==='back'?OWN.back:OWN.faces[k];
    if(k==='back')OWN.back=d;else OWN.faces[k]=d;
    if(!saveOwn()){if(k==='back')OWN.back=old||'';else if(old)OWN.faces[k]=old;else delete OWN.faces[k];return}
    if(k==='back'){U.back=7;saveU()}
    ownChanged();toast('Bildet er lagt inn.');
  }catch(_){toast('Klarte ikke å lese bildet. Prøv et annet bilde.')}
};
$('ownClear').onclick=()=>{if(!confirmOwn())return;OWN={on:true,back:'',faces:{}};if(U.back===7){U.back=0;saveU()}saveOwn();ownChanged()};
function confirmOwn(){return !Object.keys(OWN.faces).length&&!OWN.back?true:window.confirm('Fjerne alle egne bilder? Du kan velge dem på nytt senere.')}

/* ---------- sidene Utseende og Appinnstillinger ---------- */
const sw=(k,t,s,attr)=>'<label class="sw"><span>'+t+(s?'<small>'+s+'</small>':'')+'</span><input type="checkbox" '+(attr||'data-u')+'="'+k+'"></label>';
$('swLook').innerHTML=sw('bigIdx','Ekstra store tall i hjørnet','Gjør tallet og symbolet i hjørnet av kortene større');
$('swApp').innerHTML=sw('anim','Animasjoner')+sw('sound','Lyd');
paintBacks();
function syncU(){
  paintStyles();paintOwn();
  document.querySelectorAll('#setm input[data-u]').forEach(i=>i.checked=!!U[i.dataset.u]);
  for(const n of['letters','back'])document.querySelectorAll('#setm input[name='+n+']').forEach(i=>i.checked=String(U[n])===i.value);
}
function onU(e){
  const i=e.target;if(i.id==='ownOn'||i.id==='ownFile')return;
  if(i.dataset.u)U[i.dataset.u]=i.checked;else if(i.name==='back')U.back=+i.value;else if(i.name==='letters')U.letters=i.value;else if(i.name==='style'){if(i.value==='mid')U.midt=true;else{if(spillMidt())U.midt=false;U.style=i.value}}else return;
  saveU();
  if(i.name==='back')applyBack();
  if(i.dataset.u==='sound'&&U.sound){audio();snd('found')}
  if(i.dataset.u==='anim')document.body.classList.toggle('noanim',!anim());
  if(i.name==='style'||i.name==='letters'||i.dataset.u==='bigIdx'){if(!window.ART3)needArt().then(paintOwn);Spill.repaint()}
  syncU();
}
$('pg-look').addEventListener('change',onU);$('pg-app').addEventListener('change',onU);
applyBack();document.body.classList.toggle('noanim',!anim());
// tegner kortsidene på en liste med kort-elementer (nr = kortets nummer)
const JOKER='<div class="f jok"><div class="cr"><b>★</b></div><div class="jk">★</div><div class="jn">JOKER</div></div>';
function paint(els){
  if((DK()===3||st()==='num')&&!window.ART3)needArt().then(()=>Spill.repaint());
  // Spill med to kortstokker: nr 52–103 er de samme kortene en gang til, og nr 104 og oppover er jokere
  els.forEach((e,id)=>e.innerHTML=id>103?JOKER:faceHTML(id%52));
}
// Flytter et kort til (x, y). Alle spillene bruker denne. Der nettleseren kan «translate», skyves kortet uten at siden regnes ut på nytt
// for hvert bilde (jevnere på eldre iPad). Ellers brukes left/top.
const SKYV=!!(window.CSS&&CSS.supports&&CSS.supports('translate','1px 2px'));
const skyv=SKYV?(e,x,y)=>{e.style.translate=x+'px '+y+'px'}:(e,x,y)=>{e.style.left=x+'px';e.style.top=y+'px'};
return {$,skyv,suit,rank,red,faceHTML,JOKER,paint,svgS,deckURI,fiOf,DK,anim,snd,audio,toast,cardCanvas,warmDeck,sw,syncU,bigNum:()=>st()==='num'};
})();
