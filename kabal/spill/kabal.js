// Kabal (7-kabal / Klondike). Alt om spillet ligger her: bord, regler, poeng, historikk, innstillinger og hjelpetekst.
// Bruker bare Spill (felles) og sin egen løser og nivåliste (kabal-loser.js og kabal-nivaa.js).
// Hele filen ligger i en funksjon. En bar blokk { } virker ikke i Safari på iOS 16: funksjonene i blokken ser da ikke blokkens egne const og let.
(function(){
const {$,suit,rank,red,fiOf,anim,snd,audio,toast,DK,cardCanvas,warmDeck,show,hide,fitBar}=Spill;
Spill.html(`<div id="app" class="spill">
<header id="top" class="tbar">
  <div class="ttl">
  <h1>Kabal</h1>
  <span class="chip" id="modeTag" hidden>Fargepar &#9827;&#xFE0E;&#9830;&#xFE0E; &#9829;&#xFE0E;&#9824;&#xFE0E;</span>
  <span class="chip" id="cSolv" hidden>Kan vinnes</span>
  <span class="cgrp"><span class="chip" id="cScore" aria-label="Poeng"><svg class="ci" viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg><span class="lb" id="lScore">Poeng</span><b id="vScore">0</b></span>
  <span class="chip" id="cBank" hidden><svg class="ci" viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/></svg><span class="lb">Konto</span><b id="vBank">0</b></span>
  <span class="chip" id="cTime" aria-label="Tid"><svg class="ci" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2h4"/></svg><span class="lb">Tid</span><b id="vTime">0:00</b></span>
  <span class="chip" id="cMoves" aria-label="Trekk"><svg class="ci" viewBox="0 0 24 24"><path d="M4 12h13M13 7l5 5-5 5"/></svg><span class="lb">Trekk</span><b id="vMoves">0</b></span></span>
  </div>
  <nav id="bar" class="tnav" aria-label="Kabal">
  <button id="bNew" type="button" aria-label="Nytt spill" class="gold"><svg viewBox="0 0 24 24"><rect x="4" y="3" width="11" height="15" rx="2"/><path d="M9 21h9a2 2 0 0 0 2-2V8"/><path d="M9.5 8v5M7 10.5h5"/></svg><span class="lg">Nytt spill</span><span class="sm">Nytt</span></button>
  <button id="bUndo" type="button" aria-label="Angre"><svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg><span class="lg">Angre</span><span class="sm">Angre</span></button>
  <button id="bHint" type="button" aria-label="Tips"><svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg><span class="lg">Tips</span><span class="sm">Tips</span></button>
  <button id="bMenu" type="button" aria-label="Meny"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span class="lg">Meny</span><span class="sm">Meny</span></button>
</nav>
</header>
<div id="stage"><div id="board" aria-label="Kortbordet"></div></div>
<button id="auto" type="button" hidden>Legg opp alle kortene</button>
</div>
`,`<div class="modal" id="finding" data-fast hidden><div class="box" style="text-align:center;max-width:380px"><div class="spin"></div><p style="margin:12px 0 0">Finner et spill som kan vinnes …</p></div></div>
<div class="modal" id="ask" hidden>
  <div class="box" role="dialog" aria-modal="true" aria-labelledby="askT">
    <h2 id="askT">Starte et nytt spill?</h2>
    <p>Spillet du holder på med blir avsluttet.</p>
    <div class="row"><button id="askYes" type="button">Ja, nytt spill</button><button id="askNo" type="button" class="alt">Nei, fortsett</button></div>
  </div>
</div>
<div class="modal" id="newm" hidden>
  <div class="box" role="dialog" aria-modal="true" aria-labelledby="newT">
    <h2 id="newT">Nytt spill</h2>
    <p class="note" id="newWarn">Spillet du holder på med blir avsluttet.</p>
    <div class="stackb"><button id="nRestart" type="button" class="alt">Start dette spillet på nytt</button><button id="nHist" type="button" class="alt">Velg et tidligere spill</button></div>
    <p class="note" id="newId" style="margin-top:14px"></p>
    <h3>Vanskelighetsgrad</h3>
    <div class="lvls klv"></div>
    <div class="row foot"><button id="nClose" type="button" class="alt">Avbryt</button><button id="nNew" type="button">Start nytt spill</button></div>
  </div>
</div>
<div class="modal" id="reset" hidden>
  <div class="box" role="dialog" aria-modal="true" aria-labelledby="resT">
    <h2 id="resT">Nullstille statistikken?</h2>
    <p>Alle spill, seire og rekorder slettes. Dette kan ikke angres.</p>
    <div class="row"><button id="resYes" type="button">Ja, nullstill</button><button id="resNo" type="button" class="alt">Avbryt</button></div>
  </div>
</div>
<div class="modal" id="win" data-fast hidden>
  <div class="box" id="winbox" role="dialog" aria-modal="true" aria-labelledby="winT">
    <div class="mhead"><h2 id="winT">Gratulerer!</h2><button type="button" class="mx" id="winClose" aria-label="Lukk"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
    <div class="suits"><span style="color:#15171c">&#9824;&#xFE0E;</span><span style="color:#c41e2a">&#9829;&#xFE0E;</span><span style="color:#c41e2a">&#9830;&#xFE0E;</span><span style="color:#15171c">&#9827;&#xFE0E;</span></div>
    <p id="winTxt"></p>
    <div class="big3" id="winNums"></div>
    <p id="recs"></p>
    <div id="winBoard"></div>
    <div class="row"><button id="winNew" type="button">Nytt spill</button><button id="winReplay" type="button" class="alt">Spill samme spill igjen</button></div>
  </div>
</div>`);
// Stående skjerm: tid og poeng øverst, kortene kant i kant, og knappene nederst
Spill.css(`#board .slot{background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.38)}
@media (orientation:portrait){
body #app{padding-bottom:0}#top{display:contents}#top h1,#top #cSolv,#top .ci{display:none!important}
#top .ttl{order:0;flex:none;justify-content:space-between;align-items:flex-end;gap:6px;overflow:visible;color:var(--on-felt);font-size:min(16px,3.7vw);padding:calc(env(safe-area-inset-top) + 12px) 9px 6px}
#top .cgrp{display:contents;font-size:inherit!important}#top .cgrp .chip{flex-direction:column;gap:5px;background:none;padding:0;font-size:1em;font-weight:700;text-transform:uppercase;letter-spacing:.03em}#top .cgrp .chip[hidden]{display:none}
#top .cgrp .lb{display:block}#top .cgrp b{display:block;box-sizing:border-box;width:23vw;max-width:170px;text-align:center;font-size:1.42em;letter-spacing:0;line-height:1;padding:.2em 0 .22em;border-radius:99px;background:rgba(0,0,0,.36);border:2px solid rgba(140,225,165,.28)}
#cTime{order:0}#cMoves{order:1}#modeTag{order:2;font-size:.85em;margin-bottom:.4em}#cBank{order:3}#cScore{order:4}
#stage{order:1}
#bar{order:2;gap:0;justify-content:space-around;padding:9px 6px max(7px,calc(env(safe-area-inset-bottom) - 14px));background:rgba(0,0,0,.42);box-shadow:0 -1px 0 rgba(255,255,255,.14)}
#bar button,#bar button.gold{flex:1 1 0;flex-direction:column;gap:4px;min-height:0;padding:0;background:none;color:var(--on-felt);font-size:14px;font-weight:700}
#bar .sm{display:inline}#bar .lg{display:none}
#bar svg{box-sizing:border-box;width:46px;height:46px;padding:10px;border-radius:50%;background:rgba(255,255,255,.17)}#bar .gold svg{background:var(--gold);color:#3b2b00}
body[data-game=kabal] #msg,#auto{bottom:calc(98px + env(safe-area-inset-bottom))}
}
@media (orientation:portrait) and (min-width:700px){#top .ttl{font-size:19px;padding-left:16px;padding-right:16px}#bar button,#bar button.gold{font-size:17px}#bar svg{width:58px;height:58px;padding:13px}body[data-game=kabal] #msg,#auto{bottom:118px}}
@media (orientation:portrait) and (max-height:600px){#top .ttl{padding-top:6px;padding-bottom:3px}#top .cgrp .chip{gap:2px}#bar{padding-top:5px}#bar svg{width:38px;height:38px;padding:8px}#bar button,#bar button.gold{gap:2px;font-size:13px}}`);
Spill.side('kabal',{id:'var',regler:true,t:'Spillvarianter',ikon:`<path d="M5 6h9M18 6h1M5 12h2M11 12h8M5 18h7M16 18h3"/><circle cx="16" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="14" cy="18" r="2"/>`,html:`    <h3>Hva spiller du om?</h3>
    <div id="modes"></div>
    <label class="sw" id="vegasCumRow"><span>Vegas: samlet konto<small>Pengene fra hvert Vegas-spill legges sammen, så du kan se om du går i pluss over tid.</small></span><input type="checkbox" data-k="vegasCum"></label>
    <h3>Kort fra bunken</h3>
    <div class="seg"><label><input type="radio" name="draw" value="1"><span>1 kort (lettere)</span></label><label><input type="radio" name="draw" value="3"><span>3 kort (vanskeligere)</span></label></div>
    <h3>Vanskelighetsgrad</h3>
    <p class="note" style="margin:0 0 8px">«Lett» er spill som tåler de fleste valg. For de andre viser tallene hvor få trekk spillene kan løses på. Jo flere trekk, jo vanskeligere er spillet som regel. I Vegas er det i tillegg en grense for hvor mange ganger du kan gå gjennom bunken.</p>
    <div class="lvls klv"></div>
    <div id="swDeal"></div>
    <div id="pending"><p class="note" style="margin:0 0 10px">Endringene gjelder fra neste spill.</p><button id="applyNew" type="button">Start nytt spill med disse valgene</button></div>
    `,sub:()=>(MODES[set.mode]||MODES.classic).n+', '+(set.draw===3?'3 kort':'1 kort')+' fra bunken, '+LV[set.lvl||0][0].toLowerCase(),aapne:()=>syncSet()});
Spill.side('kabal',{id:'hist',t:'Tidligere spill',ikon:`<path d="M4 12a8 8 0 1 0 2.600-5.900L4 8.500"/><path d="M4 4v4.500h4.500M12 8v4.500l3 1.800"/>`,html:`    <p class="note">Hvert spill har sin egen ID. Spiller du det igjen, får du nøyaktig samme kort.<span id="histWarn"> Spillet du holder på med nå, blir avsluttet, men du finner det igjen her.</span></p>
    <div class="seg nw" id="histF"><label><input type="radio" name="hf" value="all" checked><span>Alle</span></label><label><input type="radio" name="hf" value="won"><span>Vunnet</span></label><label><input type="radio" name="hf" value="open"><span>Uløst</span></label></div>
    <div id="histList"></div>
    `,sub:()=>H.o.length?H.o.length+' spill du kan prøve igjen':'Spill det samme spillet på nytt',aapne:()=>showHist()});
Spill.side('kabal',{id:'stat',t:'Statistikk',ikon:`<path d="M5 20V11M12 20V4M19 20v-6"/>`,html:`    <p class="note" style="margin:0 0 6px" id="statFor"></p><table class="stats"><tbody id="statBody"></tbody></table>
    <div class="row"><button id="resetStats" type="button" class="alt">Nullstill statistikk</button></div>
    `,aapne:()=>syncSet()});
Spill.side('kabal',{id:'how',t:'Slik spiller du kabal',navn:'Slik spiller du',ikon:`<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.8-2.500 2.200-2.500 3.900"/><path d="M12 17.200v.300"/>`,html:`      <p>Målet er å flytte alle kortene opp til de fire bunkene øverst, sortert etter farge fra ess til konge.</p>
      <p>Nede på bordet legger du kortene i synkende rekkefølge med annenhver rød og svart, for eksempel svart 8 på rød 9. En tom plass kan bare få en konge.</p>
      <p>Trykk på et kort, så flyttes det dit det passer. Du kan også dra kortene med fingeren. Trykk på bunken for å trekke nye kort, og på pilen for å snu bunken når den er tom.</p>
      <p><b>Poeng:</b> kort fra bunken til bordet +5, kort til de øverste bunkene +10, snu et kort på bordet +5, kort tilbake fra de øverste bunkene −15, snu bunken −50 (1 kort) eller −20 (3 kort). Du får tidsbonus når du vinner på under 10 minutter.</p>
      <p><b>Fargepar:</b> +10 for hvert fargepar, og +5 ekstra for hvert par på rad.</p>
    `});
Spill.app('kabal',`<h3 style="border-top:1px solid #e6dfcf;padding-top:16px;margin-top:24px">Slik flytter du kort</h3>
    <div id="swHelp"></div>
    <h3>Vis øverst på skjermen</h3>
    <div id="swShow"></div>`);
const top=a=>a[a.length-1];
const board=$('board'),stage=$('stage'),KEY='kabal-v2';
const staaMQ=matchMedia('(orientation:portrait)');
const sideMQ=matchMedia('(orientation:landscape) and (max-height:560px)');
const MODES={
  classic:{n:'Klassisk',d:'Vanlig 7-kabal med poeng. 10 poeng for hvert kort du legger opp, 5 for kort fra bunken til bordet og 5 for hvert kort du snur. Jo raskere du vinner, jo større tidsbonus.',m:'score'},
  timed:{n:'På tid',d:'Som klassisk, men klokka teller: du mister 2 poeng hvert 10. sekund. Vinner du raskt, får du en stor tidsbonus (700 000 delt på antall sekunder).',m:'score'},
  vegas:{n:'Vegas',d:'Du «betaler» 52 kr for kortstokken og får 5 kr for hvert kort du legger opp. Du kan bare gå gjennom bunken én gang (tre ganger med 3 kort). Klarer du mer enn 11 kort, går du i pluss.',m:'score'},
  moves:{n:'Færrest trekk',d:'Ingen poeng. Målet er å vinne på så få trekk som mulig. Poengtavlen viser de beste forsøkene med færrest trekk.',m:'moves'},
  pair:{n:'Fargepar',d:'Som klassisk, men du får bonuspoeng når du legger kløver på hjerter (eller hjerter på kløver), eller spar på ruter (eller ruter på spar). Flere fargepar på rad gir mer bonus.',m:'score'},
  open:{n:'Åpen kabal',d:'Alle kortene på bordet ligger med forsiden opp fra start, så du kan planlegge hele veien. Vanlige poeng, men ingen poeng for å snu kort.',m:'score'},
  relax:{n:'Avslappet',d:'Ingen poeng og ingen klokke. Bare legg kabalen i ditt eget tempo.',m:'none'}
};
const MKEYS=Object.keys(MODES);
const PART=[2,3,0,1];                       // fargepar: spar–ruter og hjerter–kløver
const DEF={vegasCum:false,autoSolve:true,solvable:true,lvl:0,mode:'classic',draw:1,showScore:true,showTime:true,showMoves:true,tap:true,autoPlay:false,autoFinish:true,stokkV:false};
const blankStat=()=>({played:0,won:0,best:null,fast:0,streak:0,bestStreak:0,least:0,bank:0});
const allStats=()=>{const o={};MKEYS.forEach(m=>o[m]=blankStat());return o};
let S=null,hist=[],set={...DEF},stats=allStats(),L={},drag=null,sel=null,busy=false,casc=null,autoT=0;

/* ---------- slots, cards, images ---------- */
const slots={};
const mk=(cls,txt,key)=>{const d=document.createElement('div');d.className='slot '+cls;d.textContent=txt;d.dataset.s=key;board.appendChild(d);slots[key]=d};
mk('st','','s');for(let k=0;k<4;k++)mk('fd','A','f'+k);for(let k=0;k<7;k++)mk('td','K','t'+k);
const els=[];
for(let id=0;id<52;id++){const d=document.createElement('div');d.className='c down';d.dataset.id=id;board.appendChild(d);els.push(d)}
const paintFaces=()=>Spill.paint(els);
/* ---------- rules ---------- */
function where(id){
  let i=S.stock.indexOf(id);if(i>=0)return{p:'s',i:0,x:i};
  i=S.waste.indexOf(id);if(i>=0)return{p:'w',i:0,x:i};
  for(let k=0;k<4;k++){i=S.f[k].indexOf(id);if(i>=0)return{p:'f',i:k,x:i}}
  for(let k=0;k<7;k++){i=S.t[k].indexOf(id);if(i>=0)return{p:'t',i:k,x:i}}
}
const pile=(p,i)=>p==='s'?S.stock:p==='w'?S.waste:p==='f'?S.f[i]:S.t[i];
function canF(id,k){const a=S.f[k];if(!a.length)return rank(id)===1;const t=top(a);return suit(t)===suit(id)&&rank(id)===rank(t)+1}
function canT(id,k){const a=S.t[k];if(!a.length)return rank(id)===13;const t=top(a);return S.up[t]&&red(t)!==red(id)&&rank(id)===rank(t)-1}
function movable(w){
  const a=pile(w.p,w.i);
  if(w.p==='t')return S.up[a[w.x]]?a.slice(w.x):null;
  if(w.p==='w'||w.p==='f')return w.x===a.length-1?[a[w.x]]:null;
  return null;
}
const canMove=(ids,to)=>to.p==='f'?ids.length===1&&canF(ids[0],to.i):to.p==='t'&&canT(ids[0],to.i);
const isPair=(id,k)=>S.t[k].length&&PART[suit(top(S.t[k]))]===suit(id);

function shuffle(){const d=[...Array(52).keys()],r=new Uint32Array(52);crypto.getRandomValues(r);for(let i=51;i>0;i--){const j=r[i]%(i+1);[d[i],d[j]]=[d[j],d[i]]}return d}
function deal(seed,draw){
  if(seed==null)seed=window.KabalSolver.cryptoSeed();
  const d=window.KabalSolver.seedDeck(seed);
  S={stock:[],waste:[],f:[[],[],[],[]],t:[[],[],[],[],[],[],[]],up:Array(52).fill(false),moves:0,draw:draw||set.draw,mode:set.mode,seed:seed>>>0,score:0,time:0,streak:0,won:false,counted:false,bonus:0,solv:false};
  let k=0;
  for(let i=0;i<7;i++)for(let j=0;j<=i;j++){const id=d[k++];S.t[i].push(id);if(j===i||S.mode==='open')S.up[id]=true}
  if(S.mode==='vegas')S.score=-52;
  S.stock=d.slice(k);hist=[];
}
function snap(){hist.push(JSON.stringify(S));if(hist.length>300)hist.shift()}
const st=()=>stats[S.mode]||stats.classic;
const MD=()=>MODES[S.mode]||MODES.classic;
const passesLeft=()=>S.mode!=='vegas'?Infinity:(S.draw===1?1:3)-1-(S.recyc||0);

/* ---------- moves ---------- */
let fxQ=[];
function doMove(w,to,auto){
  snap();
  const a=pile(w.p,w.i),dest=pile(to.p,to.i),under=top(dest),ids=a.splice(w.x);
  dest.push(...ids);
  let pts=0,msg='',kind='';
  const flipped=w.p==='t'&&a.length&&!S.up[top(a)];
  if(flipped)S.up[top(a)]=true;
  if(S.mode==='vegas'){
    if(to.p==='f'){if(w.p!=='f')pts=5;kind='found'}else{if(w.p==='f')pts=-5;kind='place'}
    S.score+=pts;
    fxQ.push({ids,kind,txt:pts>0?'+'+pts+' kr':pts<0?pts+' kr':'',neg:pts<0});bump();if(!auto)schedAuto();return;
  }
  if(to.p==='f'){if(w.p!=='f')pts+=10;kind='found'}
  else{
    if(w.p==='w')pts+=5;if(w.p==='f')pts-=15;kind='place';
    if(S.mode==='pair'&&under!==undefined){
      if(PART[suit(under)]===suit(ids[0])){S.streak++;const b=10+5*Math.min(S.streak-1,8);pts+=b;msg=(S.streak>1?'Fargepar x'+S.streak:'Fargepar!')+' +'+b;kind='pair'}
      else S.streak=0;
    }
  }
  if(flipped)pts+=5;
  if(MD().m!=='score'){pts=0;msg=''}
  S.score=Math.max(0,S.score+pts);
  fxQ.push({ids,kind,txt:msg||(pts>0?'+'+pts:pts<0?String(pts):''),neg:pts<0});
  bump();
  if(!auto)schedAuto();
}
// Flytter de neste kortene fra bunken til haugen ved siden av. Kortene glir bort, ett om gangen, og snus på veien.
function taFraBunken(){
  const n=Math.min(S.draw,S.stock.length),air=[];
  for(let i=0;i<n;i++){const id=S.stock.pop();S.up[id]=true;S.waste.push(id);if(anim()){const e=els[id];e._air=1;e.style.transitionDuration='.4s';e.style.transitionDelay=i*120+'ms';air.push([e,i*120])}}
  return air;
}
// Det første kortet fra bunken ligger framme når spillet starter. Det teller ikke som et trekk og kan ikke angres.
function forsteKort(stille){
  if(!S||S.won||S.moves||S.waste.length||!S.stock.length)return;
  const air=taFraBunken();
  if(stille){air.forEach(([e])=>{e._air=0;e.style.transitionDuration='';e.style.transitionDelay=''})}
  render();save();
  if(!stille){air.forEach(([e,d])=>airFlip(e,d));if(anim())snd('flip')}
}
function drawStock(){
  clearSel();
  if(!S.stock.length){
    if(!S.waste.length){toast('Bunken er tom.');return}
    if(passesLeft()<=0){toast(S.draw===1?'I Vegas kan du bare gå gjennom bunken én gang.':'I Vegas kan du bare gå gjennom bunken tre ganger.');return}
    snap();S.stock=S.waste.reverse();S.waste=[];S.stock.forEach(id=>S.up[id]=false);
    if(S.mode==='vegas')S.recyc=(S.recyc||0)+1;
    else if(MD().m==='score'){const pen=S.draw===1?50:20;S.score=Math.max(0,S.score-pen)}
    snd('flip');bump();return;
  }
  snap();
  const air=taFraBunken();
  snd('flip');bump();air.forEach(([e,d])=>airFlip(e,d));schedAuto();
  if(!S.stock.length&&S.waste.length)toast(passesLeft()<=0?'Bunken er tom. I Vegas kan du ikke snu den igjen.':S.mode==='vegas'?'Bunken er tom. Du kan snu den '+(passesLeft()===1?'én gang':passesLeft()+' ganger')+' til.':'Bunken er tom. Trykk på pilen for å snu den.');
}
function bump(){
  S.moves++;
  if(!S.counted){S.counted=true;st().played++;touchGame()}
  render();
  if(!S.won&&S.f.every(a=>a.length===13))win();
  save();
}
function findTarget(w,ids){
  if(ids.length===1&&w.p!=='f'){
    for(let k=0;k<4;k++)if(S.f[k].length&&canF(ids[0],k))return{p:'f',i:k};
    for(let k=0;k<4;k++)if(canF(ids[0],k))return{p:'f',i:k};
  }
  let empty=null,any=null;
  for(let k=0;k<7;k++){
    if(w.p==='t'&&w.i===k)continue;
    if(!canT(ids[0],k))continue;
    if(S.t[k].length){if(S.mode==='pair'&&isPair(ids[0],k))return{p:'t',i:k};any=any||{p:'t',i:k}}
    else if(!empty)empty={p:'t',i:k};
  }
  if(any)return any;
  if(empty&&!(w.p==='t'&&w.x===0))return empty;
  return null;
}
function findHint(){
  const srcs=[];
  if(S.waste.length)srcs.push({p:'w',i:0,x:S.waste.length-1});
  for(let k=0;k<7;k++)if(S.t[k].length)srcs.push({p:'t',i:k,x:S.t[k].length-1});
  for(const w of srcs){const id=pile(w.p,w.i)[w.x];for(let k=0;k<4;k++)if(canF(id,k))return[w,{p:'f',i:k}]}
  const tabMoves=[];
  for(let k=0;k<7;k++){
    const a=S.t[k],x=a.findIndex(id=>S.up[id]);
    if(x<1)continue;
    for(let j=0;j<7;j++)if(j!==k&&canT(a[x],j))tabMoves.push([{p:'t',i:k,x},{p:'t',i:j}]);
  }
  if(S.waste.length){const w={p:'w',i:0,x:S.waste.length-1};for(let j=0;j<7;j++)if(canT(top(S.waste),j))tabMoves.push([w,{p:'t',i:j}])}
  if(tabMoves.length){
    if(S.mode==='pair'){const p=tabMoves.find(([w,to])=>isPair(pile(w.p,w.i)[w.x],to.i));if(p)return p}
    return tabMoves[0];
  }
  const rest=[...S.stock,...S.waste];
  if(!S.stock.length&&passesLeft()<=0)return null;
  if(rest.some(id=>[0,1,2,3].some(k=>canF(id,k))||[0,1,2,3,4,5,6].some(k=>canT(id,k))))return'stock';
  return null;
}
function safeMove(){
  const fr=s=>{const a=S.f.find(p=>p.length&&suit(p[0])===s);return a?a.length:0};
  const srcs=[];
  if(S.waste.length)srcs.push({p:'w',i:0,x:S.waste.length-1});
  for(let k=0;k<7;k++)if(S.t[k].length)srcs.push({p:'t',i:k,x:S.t[k].length-1});
  for(const w of srcs){
    const id=pile(w.p,w.i)[w.x],r=rank(id),opp=red(id)?[0,3]:[1,2];
    if(!(r<=2||opp.every(s=>fr(s)>=r-1)))continue;
    for(let k=0;k<4;k++)if(canF(id,k))return[w,{p:'f',i:k}];
  }
  return null;
}
function schedAuto(){
  if(!set.autoPlay||S.won)return;
  clearTimeout(autoT);
  autoT=setTimeout(()=>{if(drag||busy||S.won)return;const m=safeMove();if(m){doMove(m[0],m[1],true);schedAuto()}},anim()?320:10);
}
/* Alle kort på bordet er snudd, og alle kortene fra kortstokken er spilt (både kortstokken og bunken ved siden av er tomme):
   gir rekkefølgen kortene går opp i, eller null hvis de ikke går opp av seg selv (kan skje i Åpen kabal). */
function finishPlan(){
  if(S.won||!S.moves||S.stock.length||S.waste.length||!S.t.every(a=>a.every(id=>S.up[id])))return null;
  const t=S.t.map(a=>a.slice()),f=[0,0,0,0],order=[];
  S.f.forEach(a=>{if(a.length)f[suit(a[0])]=a.length});
  for(;;){
    let best=null;
    for(const a of t)if(a.length&&rank(top(a))===f[suit(top(a))]+1&&(!best||rank(top(a))<rank(top(best))))best=a;
    if(!best)return t.some(a=>a.length)||!order.length?null:order;
    const id=best.pop();f[suit(id)]++;order.push(id);
  }
}
let autoRun=false,autoId=0;

/* ---------- layout ---------- */
// Stående skjerm: luft over og under essene, så langt det er plass til den lengste kolonnen som kan oppstå.
function luft(H,cw){
  const ch=Math.round(cw*1.4),mu=fiOf(cw)*1.12+cw*.07,fri=H-2*ch-6*ch*.1-12*mu,sum=Math.max(cw*.2,Math.min(ch*1.45,fri)),y0=Math.round(sum*.45);
  return{y0,ty:Math.round(sum)+ch};
}
function geo(){
  const W=stage.clientWidth,H=stage.clientHeight,side=sideMQ.matches;
  const staa=staaMQ.matches,g=staa?Math.max(1.5,(W-7*Math.min(200,Math.floor(W/7.32)))/8):W<500?4:Math.round(Math.max(5,Math.min(10,W*.0075)));
  let cw=staa?Math.min(200,Math.floor(W/7.32)):side?Math.min((W-11*g)/10,(H-3*g)/2.9,200):Math.min((W-8*g)/7,(H-4*g)/5.2,200);
  cw=Math.max(30,Math.floor(cw));
  if(S){
    const fits=c=>{const h=Math.round(c*1.4),f=fiOf(c),mu=Math.round(f*1.12+c*.07),ty=side?g:staa?luft(H,c).ty:g+h+Math.round(g*1.6);
      let m=h;for(const a of S.t){const nD=a.filter(id=>!S.up[id]).length,nU=a.length-nD;m=Math.max(m,h+nD*h*.05+Math.max(0,nU-1)*mu)}
      return ty+m+g<=H};
    const c0=cw;while(cw>Math.max(30,c0*.62)&&!fits(cw))cw-=2;
  }
  const ch=Math.round(cw*1.4),lu=staa?luft(H,cw):null,cols=side?10:7,ox=Math.max(0,(W-(cols*cw+(cols+1)*g))/2),X=i=>Math.round(ox+g+i*(cw+g));
  const fi=fiOf(cw);
  const l=!set.stokkV;                     // kortstokken til høyre
  const o={W,H,g,cw,ch,side,fi,r:Math.round(cw*.09),minUp:Math.round(fi*1.12+cw*.07)};
  if(side){
    const sc=l?9:0,fc=l?0:8,t0=l?2:1;
    o.stock=[X(sc),g];o.waste=[X(sc),g+ch+g];o.fan=[0,Math.max(ch*.22,o.minUp)];
    o.found=k=>[X(fc+(k%2)),g+(k>1?ch+g:0)];o.fH=()=>ch;
    o.tx=k=>X(t0+k);o.ty=g;
  }else{
    const y0=lu?lu.y0:g;o.stock=[X(l?6:0),y0];o.fan=[cw*.34,0];o.waste=[X(l?5:1)-(l&&S&&S.draw===3?cw*.68:0),y0];   // viften går mot høyre, så tallene synes
    o.found=k=>[X(l?k:3+k),y0];o.fH=()=>ch;
    o.tx=k=>X(k);o.ty=lu?lu.ty:g+ch+Math.round(g*1.6);
  }
  return o;
}
let quiet=false;
// Kortene flyttes med den felles Spill.skyv (se felles/kort.js)
const sett=(e,x,y)=>{Spill.skyv(e,x,y);e._px=x;e._py=y};
const SKYVER=!!(window.CSS&&CSS.supports&&CSS.supports('translate','1px 2px')&&CSS.supports('rotate','y 10deg'));
function pos(id,x,y,z,up){
  const e=els[id];
  x=Math.round(x);y=Math.round(y);
  if(e._x!==x||e._y!==y){
    if(e._air&&SKYVER){e._fra=[e._x,e._y];e.style.transition='none'}
    sett(e,x,y);
    if(e._x!=null&&!quiet){e.style.zIndex=1000+z;clearTimeout(e._t);e._t=setTimeout(()=>{e.style.zIndex=e._z;e._t=0},320)}else e.style.zIndex=z;
    e._x=x;e._y=y;
  }else if(!e._t)e.style.zIndex=z;
  e._z=z;
  if(e._up!==up){
    const was=e._up;e._up=up;
    if(e._air){}
    else if(was===false&&up&&!quiet&&anim()){
      const dl=(parseFloat(e.style.transitionDelay)||0)+120;
      setTimeout(()=>{if(!e._up)return;e.classList.add('flip');setTimeout(()=>{if(e._up)e.classList.remove('down')},140);setTimeout(()=>e.classList.remove('flip'),300)},dl);
    }else e.classList.toggle('down',!up);
  }
}
const place=(el,x,y,h)=>{el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';if(h)el.style.height=Math.round(h)+'px'};
function render(){
  L=geo();
  const{g,cw,ch,ty,W,H}=L;
  const maal=cw+','+ch+','+L.fi+','+L.r;
  if(board._maal!==maal){board._maal=maal;board.style.setProperty('--cw',cw+'px');board.style.setProperty('--ch',ch+'px');board.style.setProperty('--fi',L.fi+'px');board.style.setProperty('--r',L.r+'px')}
  place(slots.s,...L.stock);
  for(let k=0;k<4;k++){place(slots['f'+k],...L.found(k));slots['f'+k].style.zIndex=k}
  for(let k=0;k<7;k++)place(slots['t'+k],L.tx(k),ty);
  slots.s.classList.toggle('re',!S.stock.length&&S.waste.length>0&&passesLeft()>0);
  S.stock.forEach((id,i)=>pos(id,L.stock[0],L.stock[1],10+i,false));
  const wl=S.waste.length,s0=Math.max(0,wl-3);
  S.waste.forEach((id,i)=>{const n=S.draw===3&&i>s0?i-s0:0;pos(id,L.waste[0]+n*L.fan[0],L.waste[1]+n*L.fan[1],100+i,true)});
  S.f.forEach((a,k)=>a.forEach((id,i)=>pos(id,...L.found(k),200+k*20+i,true)));
  els.forEach(e=>e.classList.remove('lit','cov'));
  (DK()?S.t:S.t.concat([S.waste])).forEach(a=>a.slice(0,-1).forEach(id=>els[id].classList.add('cov')));
  const avail=H-ty-g;let maxY=ty+ch;
  const dD0=Math.max(ch*.1,cw*.1),dUall=Math.round(Math.min(ch*.5,Math.max(L.minUp*1.2,ch*.3,(avail-ch-6*dD0*1.3)/12)));
  if(board._band!==dUall){board._band=dUall;board.style.setProperty('--band',dUall+'px')}L.band=dUall;
  S.t.forEach((a,k)=>{
    const nD=a.filter(id=>!S.up[id]).length,nU=a.length-nD;
    let dD=dD0*1.3,dU=dUall;
    const need=()=>ch+nD*dD+Math.max(0,nU-1)*dU;
    if(need()>avail&&nU>1)dU=Math.max(L.minUp,(avail-ch-nD*dD)/(nU-1));
    if(need()>avail&&nD)dD=Math.max(ch*.05,(avail-ch-Math.max(0,nU-1)*dU)/nD);
    let y=ty;
    a.forEach((id,i)=>{pos(id,L.tx(k),y,300+i,S.up[id]);if(i>0&&!S.up[a[i-1]])els[id].classList.add('lit');if(i===a.length-1)maxY=Math.max(maxY,y+ch);y+=S.up[id]?dU:dD});
  });
  board.style.height=Math.max(H,maxY+g)+'px';
  paintChips();
  $('cSolv').hidden=!S.solv||S.mode==='vegas';
  $('bUndo').disabled=!hist.length||busy||S.won;
  const plan=busy||drag||autoRun?null:finishPlan();
  $('auto').hidden=!plan||set.autoSolve||!set.autoFinish;
  if(plan&&set.autoSolve){autoRun=true;const me=++autoId;setTimeout(()=>{if(me!==autoId)return;autoRun=false;if(!busy&&!drag)autoFinish();else render()},0)}
  runFx();
}
function runFx(){
  const q=fxQ;fxQ=[];
  for(const f of q){
    const e0=els[f.ids[0]];
    if(f.kind==='found'){fx(e0,'land',520);snd('found');sparks(e0)}
    else if(f.kind){f.ids.forEach(id=>fx(els[id],'settle',340));snd(f.kind==='pair'?'pair':'place')}
    if(f.txt&&set.showScore)floatTxt(f.txt,e0._x+L.cw/2,e0._y,f.kind==='pair'?'pair':f.neg?'neg':'');
  }
}
function fx(el,c,ms){if(!anim())return;setTimeout(()=>{el.classList.remove(c);void el.offsetWidth;el.classList.add(c);setTimeout(()=>el.classList.remove(c),ms)},200)}
function floatTxt(t,x,y,c){
  if(!t)return;const d=document.createElement('div');d.className='fl '+c;d.textContent=t;
  x=Math.min(Math.max(x,90),L.W-90);d.style.left=x+'px';d.style.top=Math.max(4,y-8)+'px';board.appendChild(d);setTimeout(()=>d.remove(),anim()?1250:900);
}
function sparks(el){
  if(!anim())return;
  setTimeout(()=>{for(let i=0;i<10;i++){
    const p=document.createElement('div'),a=Math.random()*Math.PI*2,r=30+Math.random()*40;
    p.style.cssText='position:absolute;z-index:4400;width:7px;height:7px;border-radius:50%;background:'+(i%2?'#ffcd3c':'#fff6c8')+';left:'+(el._x+L.cw/2)+'px;top:'+(el._y+L.ch/2)+'px;pointer-events:none;transition:transform .6s cubic-bezier(.1,.7,.3,1),opacity .6s';
    board.appendChild(p);requestAnimationFrame(()=>requestAnimationFrame(()=>{p.style.transform='translate('+Math.cos(a)*r+'px,'+Math.sin(a)*r+'px) scale(.4)';p.style.opacity='0'}));
    setTimeout(()=>p.remove(),700);
  }},220);
}
const fmt=s=>{s=Math.floor(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

/* ---------- input ---------- */
function rectsOverlap(a,b){return Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]))}
function dropTarget(d){
  const e=els[d.ids[0]],r=[e._px,e._py,L.cw,L.ch],c=[];
  for(let k=0;k<4;k++){const[x,y]=L.found(k);c.push({p:'f',i:k,r:[x,y,L.cw,L.fH(k)]})}
  for(let k=0;k<7;k++){const a=S.t[k],last=a.length?els[a[a.length-1]]._y:L.ty;c.push({p:'t',i:k,r:[L.tx(k),L.ty,L.cw,last-L.ty+L.ch]})}
  return c.map(o=>({...o,o:rectsOverlap(r,o.r)})).filter(o=>o.o>0).sort((a,b)=>b.o-a.o).find(o=>canMove(d.ids,o))||null;
}
function slotPile(k){return k[0]==='f'?{p:'f',i:+k.slice(1)}:k[0]==='t'?{p:'t',i:+k.slice(1)}:null}
function setSel(d){clearSel();sel={w:d.w,ids:d.ids};d.ids.forEach(id=>els[id].classList.add('sel'))}
function clearSel(){if(sel)sel.ids.forEach(id=>els[id].classList.remove('sel'));sel=null}
function nope(ids){snd('nope');if(!anim())return;ids.forEach(id=>{const e=els[id];e.classList.remove('nope');void e.offsetWidth;e.classList.add('nope');setTimeout(()=>e.classList.remove('nope'),400)})}
const onDown=e=>{
  if(busy||drag||casc)return;
  audio();
  const c=e.target.closest('.c'),sl=e.target.closest('.slot');
  if(c){
    const id=+c.dataset.id,w=where(id);
    if(!w)return;
    if(w.p==='s'){drag={stock:true,pid:e.pointerId};try{board.setPointerCapture(e.pointerId)}catch(_){}return}
    const ids=movable(w);
    drag={w,ids,pid:e.pointerId,sx:e.clientX,sy:e.clientY,on:false,o:ids&&ids.map(i=>[els[i]._x,els[i]._y])};
    if(ids){e.preventDefault();try{board.setPointerCapture(e.pointerId)}catch(_){}}
  }else if(sl){
    if(sl.dataset.s==='s'){drag={stock:true,pid:e.pointerId};try{board.setPointerCapture(e.pointerId)}catch(_){}return}
    drag={slot:sl.dataset.s,pid:e.pointerId,on:false};
  }
};
const onMove=e=>{
  if(!drag||!drag.ids||annen(e))return;
  const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;
  if(!drag.on){if(Math.hypot(dx,dy)<9)return;drag.on=true;clearSel();drag.ids.forEach((id,i)=>{els[id].classList.add('drag');els[id].style.zIndex=3000+i})}
  drag.ids.forEach((id,i)=>sett(els[id],drag.o[i][0]+dx,drag.o[i][1]+dy));
  if(set.tap===false||true){const t=dropTarget(drag);for(const k in slots)slots[k].classList.remove('glow');if(t){const p=pile(t.p,t.i);if(!p.length)slots[t.p+t.i].classList.add('glow')}}
};
// Ligger kortene fortsatt der de lå da fingeren ble satt ned? (Spillet kan ha endret seg i mellomtiden, f.eks. med Angre.)
function gyldig(d){
  if(!d.ids)return true;
  const w=where(d.ids[0]),ids=w&&w.p!=='s'&&movable(w);
  if(!ids||ids.length!==d.ids.length||ids.some((x,i)=>x!==d.ids[i]))return false;
  d.w=w;return true;
}
function endDrag(d,cancel){
  for(const k in slots)slots[k].classList.remove('glow');
  d.ids.forEach(id=>{els[id].classList.remove('drag');els[id]._x=null});
  const to=!cancel&&S&&!S.won&&gyldig(d)&&dropTarget(d);
  if(to)doMove(d.w,to);else{if(S)render();if(!cancel)snd('nope')}
}
const annen=e=>!!(e&&drag&&drag.pid!=null&&e.pointerId!=null&&e.pointerId!==drag.pid);   // en annen finger enn den som holder kortet
const onUp=e=>{
  if(!drag||annen(e))return;
  const d=drag;drag=null;
  const stopp=busy||!!casc||!S;                          // spillet gjør noe selv akkurat nå
  if(d.on){endDrag(d,stopp);return}
  if(stopp)return;
  if(d.stock){drawStock();return}
  if(gyldig(d))tap(d);
};
const onCancel=e=>{if(!drag||annen(e))return;const d=drag;drag=null;if(d.on)endDrag(d,true)};
if(window.PointerEvent){board.addEventListener('pointerdown',onDown);board.addEventListener('pointermove',onMove);board.addEventListener('pointerup',onUp);board.addEventListener('pointercancel',onCancel)}
else{
  const tp=(e,t)=>({target:e.target,clientX:t.clientX,clientY:t.clientY,pointerId:0,preventDefault:()=>e.preventDefault()});
  board.addEventListener('touchstart',e=>onDown(tp(e,e.changedTouches[0])),{passive:false});
  board.addEventListener('touchmove',e=>{if(drag&&drag.ids)e.preventDefault();onMove(tp(e,e.changedTouches[0]))},{passive:false});
  board.addEventListener('touchend',e=>{if(drag){e.preventDefault();onUp()}},{passive:false});
  board.addEventListener('touchcancel',()=>onCancel());
  board.addEventListener('mousedown',onDown);addEventListener('mousemove',onMove);addEventListener('mouseup',()=>onUp());
}
function tap(d){
  if(sel&&!gyldig(sel))clearSel();
  if(set.tap){
    if(!d.ids)return;
    const to=findTarget(d.w,d.ids);if(to)doMove(d.w,to);else nope(d.ids);return;
  }
  const dest=d.slot?slotPile(d.slot):d.w&&(d.w.p==='t'||d.w.p==='f')?{p:d.w.p,i:d.w.i}:null;
  if(sel){
    if(d.ids&&d.ids[0]===sel.ids[0]){const s=sel;clearSel();const to=findTarget(s.w,s.ids);if(to)doMove(s.w,to);else nope(s.ids);return}
    if(dest&&!(dest.p===sel.w.p&&dest.i===sel.w.i)&&canMove(sel.ids,dest)){const s=sel;clearSel();doMove(s.w,dest);return}
    if(d.ids){setSel(d);return}
    nope(sel.ids);clearSel();return;
  }
  if(d.ids)setSel(d);
}

/* ---------- buttons, hint, finish ---------- */
function flash(list){list.forEach(el=>el&&el.classList.add('hint'));setTimeout(()=>list.forEach(el=>el&&el.classList.remove('hint')),1900)}
function undo(){
  if(!S||S.won||!hist.length||busy||casc)return;
  if(drag){const d=drag;drag=null;if(d.on)endDrag(d,true)}               // et kort som holdes, legges tilbake først
  clearSel();clearTimeout(autoT);
  const t=S.time,c=S.counted;S=JSON.parse(hist.pop());S.time=t;S.counted=c;   // spillet er allerede talt med i statistikken
  render();save();
}
function hint(){
  if(busy||!S||S.won)return;clearSel();
  const h=findHint();
  if(h==='stock'){flash([S.stock.length?els[top(S.stock)]:slots.s]);toast(S.stock.length?'Trekk et kort fra bunken.':'Snu bunken og trekk på nytt.');return}
  if(!h){toast(hist.length?'Jeg ser ingen flere nyttige trekk. Prøv å angre noen trekk, eller start et nytt spill.':'Jeg ser ingen nyttige trekk. Start et nytt spill.');return}
  const[w,to]=h,src=pile(w.p,w.i).slice(w.x).map(id=>els[id]),dst=pile(to.p,to.i);
  flash([...src,dst.length?els[top(dst)]:slots[to.p+to.i]]);
  if(S.mode==='pair'&&to.p==='t'&&isPair(src.length&&+src[0].dataset.id,to.i))toast('Det er et fargepar!');
}
function autoFinish(){
  const plan=finishPlan();if(!plan)return;
  const me=++autoId;autoRun=true;busy=true;clearTimeout(autoT);clearSel();$('auto').hidden=true;
  const stop=()=>{busy=false;autoRun=false;render()};
  const step=()=>{
    if(me!==autoId)return;                               // nytt spill er startet i mellomtiden
    const id=plan.shift(),k=id===undefined?-1:[0,1,2,3].findIndex(j=>canF(id,j));
    if(k<0){stop();return}
    if(!plan.length)busy=false;
    doMove(where(id),{p:'f',i:k},true);
    if(S.won){autoRun=false;busy=false}else setTimeout(step,anim()?95:0);
  };
  step();
}
/* ---------- vanskelighetsgrad: ferdig løste spill gruppert etter antall trekk (levels.js) ---------- */
const lvWin=()=>{const i=lvInfo(S.seed,S.draw);return !i?'':i[0]===1?' Nivå: Lett.':S.moves<i[1]?' Det er færre enn den korteste løsningen appen kjente ('+i[1]+')!':S.moves===i[1]?' Det er like få som den korteste løsningen appen kjenner!':' Det går an på '+i[1]+'. Nivå: '+LV[i[0]][0]+'.'};
const LV=[['Blandet','Tilfeldig spill'],['Lett','Tåler de fleste valg'],['Ganske lett','Få til middels trekk'],['Middels','Middels antall trekk'],['Vanskelig','Mange trekk'],['Svært vanskelig','Svært mange trekk']];
const lvIdx={};
function lvData(draw){
  if(!window.KABAL_LEVELS)return null;
  if(!lvIdx[draw]){const map={},g=window.KABAL_LEVELS[draw].map((k,i)=>k.d.split(' ').map(x=>{const p=x.split('.'),sd=parseInt(p[0],36);map[sd]=[i+1,+p[1]];return sd}));lvIdx[draw]={map,g}}
  return lvIdx[draw];
}
const lvInfo=(seed,draw)=>{const d=lvData(draw);return d&&d.map[seed]||null};   // [nivå, trekk i korteste kjente løsning]
function lvPick(draw,l){
  const d=lvData(draw);if(!d)return null;
  const a=d.g[l-1].filter(x=>!S||x!==S.seed),nw=a.filter(x=>!H.g[gkey(x,draw)]),b=nw.length?nw:a,q=new Uint32Array(1);crypto.getRandomValues(q);
  return b[q[0]%b.length];
}
const lvLine=(seed,draw)=>{const i=lvInfo(seed,draw);return !i?'':i[0]===1?'Lett, tåler de fleste valg':LV[i[0]][0]+', kan løses på '+i[1]+' trekk'};
function paintLv(){
  const draw=set.draw;
  document.querySelectorAll('.klv').forEach((e,n)=>{e.innerHTML=LV.map((l,i)=>'<label><input type="radio" name="lvl'+n+'" data-lv="'+i+'"'+(set.lvl===i?' checked':'')+'><span><b>'+l[0]+'</b><small>'+l[1]+(i>1&&window.KABAL_LEVELS?'<br>'+window.KABAL_LEVELS[draw][i-1].m.join('–')+' trekk':'')+'</small></span></label>').join('')});
  const sw=document.querySelector('#setm input[data-k=solvable]');if(sw){sw.disabled=set.lvl>0;sw.closest('.sw').style.opacity=set.lvl?.45:''}
}
document.addEventListener('change',e=>{const v=e.target.dataset&&e.target.dataset.lv;if(v==null)return;set.lvl=+v;save();syncSet();const f=document.querySelector('.modal:not([hidden]) .klv input:checked');f&&f.focus({preventScroll:true})});
function newGame(){
  hide('win');hide('ask');stopCasc();clearSel();clearTimeout(autoT);
  if(S&&S.counted&&!S.won)st().streak=0;
  if(set.lvl){const sd=lvPick(set.draw,set.lvl);if(sd!=null){startDeal(sd,true);return}}
  if(!set.solvable){startDeal(null);return}
  if(nextDeal&&nextDeal.draw===set.draw){const d=nextDeal.seed;nextDeal=null;startDeal(d,true);prefetch();return}
  {const d=lvData(set.draw);if(d){const q=new Uint32Array(1);crypto.getRandomValues(q);const sd=lvPick(set.draw,1+q[0]%d.g.length);if(sd!=null){startDeal(sd,true);prefetch();return}}}
  $('finding').hidden=false;busy=true;
  const done=()=>{if(!busy)return;busy=false;$('finding').hidden=true;clearTimeout(waitT);
    if(nextDeal&&nextDeal.draw===set.draw){const d=nextDeal.seed;nextDeal=null;startDeal(d,true)}
    else{startDeal(null);toast('Fant ikke et sjekket spill i tide, så dette spillet er tilfeldig.')}
    prefetch()};
  waiting=done;const waitT=setTimeout(()=>{waiting=null;done()},15000);
  prefetch();
}
function startDeal(seed,solv,draw){
  if(S&&S.counted&&!S.won)recordAttempt(false);
  hide('newm');hide('setm');hide('win');stopCasc();clearSel();clearTimeout(autoT);autoId++;if(autoRun){autoRun=false;busy=false}
  deal(seed,draw);S.solv=!!solv;
  L=geo();
  board.classList.add('nt');
  els.forEach(e=>{sett(e,L.stock[0],L.stock[1]);e._x=L.stock[0];e._y=L.stock[1];e._up=false;e.classList.add('down')});
  void board.offsetWidth;board.classList.remove('nt');
  const tops=[];
  if(anim()){let k=0;for(let r=0;r<7;r++)for(let c=r;c<7;c++){const e=els[S.t[c][r]];e.style.transitionDelay=(k++)*32+'ms';if(r===c){e._air=1;e.style.transitionDuration='.55s';tops.push([e,(k-1)*32])}}}
  render();save();
  tops.forEach(([e,d])=>airFlip(e,d));
  setTimeout(()=>els.forEach(e=>{if(!e._air)e.style.transitionDelay=''}),1500);
  if(anim())setTimeout(()=>snd('flip'),300);
  const sd=S.seed;setTimeout(()=>{if(S&&S.seed===sd&&!busy)forsteKort()},anim()?1250:0);
}
/* ---------- card lifted, flipped in the air, landed ---------- */
function airFlip(e,delay){
  const ferdig=()=>{e._air=0;e._fra=null;e.style.transition='';e.style.transitionDuration='';e.style.transitionDelay='';e.style.zIndex=e._z;e.classList.toggle('down',!e._up)};
  if(!anim()){ferdig();return}
  if(!e.animate||!e._fra){setTimeout(ferdig,delay+250);return}
  // Hele flukten er én animasjon: kortet løftes fra der det lå, snus midtveis, svever i en liten bue og lander. Ingenting annet flytter kortet imens.
  const [x0,y0]=e._fra,x1=e._px,y1=e._py,ch=L.ch,dx=x1-x0,dy=y1-y0,lang=Math.abs(dx)+Math.abs(dy)>L.cw*2,ms=lang?560:480;
  const p=(t,loft)=>(x0+dx*t)+'px '+(y0+dy*t-ch*loft)+'px';
  e.style.zIndex=4000+Math.round(delay/10);
  const a=e.animate([
    {translate:p(0,0),rotate:'y 0deg',scale:'1',offset:0},
    {translate:p(.42,.2),rotate:'y 90deg',scale:'1.2',offset:.42},
    {translate:p(.86,.1),rotate:'y 0deg',scale:'1.12',offset:.8},
    {translate:p(1,0),rotate:'y 0deg',scale:'1',offset:1}],{duration:ms,delay:delay,easing:'cubic-bezier(.3,.1,.25,1)',fill:'backwards'});
  setTimeout(()=>e.classList.toggle('down',!e._up),delay+ms*.42);
  a.onfinish=ferdig;a.oncancel=ferdig;
}
/* ---------- history: every deal has an ID ---------- */
const HKEY='kabal-hist';let H={g:{},o:[]};
try{const h=JSON.parse(localStorage.getItem(HKEY));if(h&&h.g)H=h}catch(_){}
const saveH=()=>{try{localStorage.setItem(HKEY,JSON.stringify(H))}catch(_){}};
const gkey=(seed,draw)=>seed+'-'+draw;
const gid=seed=>{const h=(seed>>>0).toString(16).toUpperCase().padStart(8,'0');return h.slice(0,4)+'-'+h.slice(4)};
function touchGame(){
  if(S.legacy)return;
  const k=gkey(S.seed,S.draw);
  if(!H.g[k])H.g[k]={seed:S.seed,draw:S.draw,solv:!!S.solv,a:[]};
  H.g[k].last=Date.now();H.o=[k,...H.o.filter(x=>x!==k)].slice(0,200);
  for(const x in H.g)if(!H.o.includes(x))delete H.g[x];
  saveH();
}
function recordAttempt(won){
  if(!S||!S.counted||S.rec)return;S.rec=true;
  if(S.mode==='vegas'){stats.vegas.bank=(stats.vegas.bank||0)+S.score;save()}
  const g=H.g[gkey(S.seed,S.draw)];if(!g)return;
  g.a.push({d:Date.now(),score:won?S.score+S.bonus:S.score,time:Math.floor(S.time),moves:S.moves,won,mode:S.mode});
  g.a=g.a.slice(-25);g.last=Date.now();saveH();
}
const when=t=>new Date(t).toLocaleString('nb-NO',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function board3(g,hl,mode){
  mode=mode||(S&&S.mode)||'classic';const M=MODES[mode]||MODES.classic;
  const a=g.a.filter(x=>(x.mode||'classic')===mode).map((x,i)=>({...x,i:g.a.indexOf(x)})).sort((x,y)=>(y.won-x.won)||(M.m==='moves'?x.moves-y.moves:M.m==='score'?y.score-x.score:0)||(x.time-y.time));
  if(!a.length&&g.a.length)return '<p class="note">Ingen forsøk i «'+M.n+'» ennå.</p>';
  if(!a.length)return '<p class="note">Ingen forsøk registrert ennå.</p>';
  return '<table class="stats sb"><thead><tr><th>#</th><th>'+(M.m==='score'?(mode==='vegas'?'Resultat':'Poeng'):'')+'</th><th>Tid</th><th>Trekk</th><th>Når</th></tr></thead><tbody>'+a.slice(0,8).map((x,r)=>'<tr'+(x.i===hl?' class="me"':'')+'><td>'+(r+1)+'</td><td>'+(M.m==='score'?x.score+(mode==='vegas'?' kr':''):x.won?'Vunnet':'')+(x.won?'':' <small>(ikke ferdig)</small>')+'</td><td>'+fmt(x.time)+'</td><td>'+x.moves+'</td><td>'+when(x.d)+'</td></tr>').join('')+'</tbody></table>';
}
function showHist(){
  const f=document.querySelector('#histF input:checked').value;
  $('histWarn').hidden=!(S&&S.moves>0&&!S.won);
  const rows=H.o.map(k=>{const g=H.g[k];if(!g)return'';
    const won=g.a.filter(x=>x.won);if(f!=='all'&&(f==='won')!==won.length>0)return'';
    const best=won.length?Math.max(...won.map(x=>x.score)):null,bestM=won.length?Math.min(...won.map(x=>x.moves)):null,cur=S&&gkey(S.seed,S.draw)===k;
    return '<div class="hrow'+(cur?' cur':'')+'"><div class="hhead"><b>'+gid(g.seed)+'</b><span>'+(g.draw===3?'3 kort':'1 kort')+' · '+when(g.last)+'</span></div>'+
      (lvLine(g.seed,g.draw)?'<div class="hmeta">'+lvLine(g.seed,g.draw)+'</div>':'')+'<div class="hmeta">'+(won.length?'Vunnet '+won.length+' av '+g.a.length+' · færrest trekk '+bestM:g.a.length?'Ikke vunnet ennå · '+g.a.length+' forsøk':(cur?'Pågår nå':'Ikke fullført'))+(cur?' · <b>dette spillet</b>':'')+'</div>'+
      '<details><summary>Poengtavle</summary>'+board3(g,-1,set.mode)+'</details><button type="button" data-k="'+k+'">'+(cur?'Start på nytt':'Spill igjen')+'</button></div>'}).join('');
  $('histList').innerHTML=rows||'<p>'+(H.o.length?'Ingen spill her ennå.':'Ingen spill ennå. Spill et spill, så dukker det opp her.')+'</p>';
}
$('histF').addEventListener('change',e=>{e.stopPropagation();showHist()});
$('histList').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;const g=H.g[b.dataset.k];if(!g)return;if(S&&S.counted&&!S.won)st().streak=0;startDeal(g.seed,g.solv,g.draw);prefetch()});
/* ---------- solvable deals ---------- */
let nextDeal=null,wk=null,waiting=null,syncRun=0;
function gotDeal(d,draw){if(d!=null)nextDeal={draw,seed:d};if(waiting){const w=waiting;waiting=null;w()}else if(nextDeal&&nextDeal.draw!==set.draw){nextDeal=null;prefetch()}}
function prefetch(){
  if(!set.solvable||wk||syncRun)return;
  if(nextDeal&&nextDeal.draw===set.draw){if(waiting)gotDeal(null);return}
  const draw=set.draw;
  try{
    wk=new Worker('spill/kabal-loser.js');
    wk.onmessage=e=>{wk.terminate();wk=null;gotDeal(e.data.seed,e.data.draw)};
    wk.onerror=e=>{try{wk.terminate()}catch(_){}wk=null;if(e&&e.preventDefault)e.preventDefault();syncSearch(draw)};
    wk.postMessage({draw,limit:60000,max:80});
  }catch(_){wk=null;syncSearch(draw)}
}
function syncSearch(draw){
  const K=window.KabalSolver;if(!K){gotDeal(null);return}
  syncRun=1;let n=0;
  const tick=()=>{
    const sd=K.cryptoSeed(),r=K.solve(K.seedDeck(sd),draw,25000);n++;
    if(r.ok){syncRun=0;gotDeal(sd,draw);return}
    if(n>=80){syncRun=0;gotDeal(null);return}
    setTimeout(tick,0);
  };
  setTimeout(tick,0);
}

/* ---------- winning ---------- */
function win(){
  S.won=true;clearTimeout(autoT);
  const t=Math.floor(S.time),M=MD();
  S.bonus=S.mode==='timed'?(t>=30?Math.round(700000/t):0):M.m==='score'&&S.mode!=='vegas'?Math.max(0,600-t):0;
  const total=S.score+S.bonus,s=st(),recs=[];
  s.won++;s.played=Math.max(s.played,s.won);s.streak++;s.bestStreak=Math.max(s.bestStreak,s.streak);
  if(M.m==='score'&&(s.best==null||total>s.best)){if(s.best!=null)recs.push(S.mode==='vegas'?'Nytt beste Vegas-resultat!':'Ny poengrekord!');s.best=total}
  if(!s.least||S.moves<s.least){if(s.least&&M.m==='moves')recs.push('Færrest trekk hittil!');s.least=S.moves}
  if(!s.fast||t<s.fast){if(s.fast)recs.push('Raskeste seier!');s.fast=t}
  S.recs=recs;recordAttempt(true);save();
  snd('win');
  warmDeck();
  setTimeout(()=>cascade(),anim()?450:0);
  setTimeout(showWin,anim()?4200:300);
}
function showWin(){
  if(!S.won)return;
  const M=MD(),kr=v=>(v>0?'+':'')+v+' kr';
  $('winTxt').textContent='Du la kabalen på '+S.moves+' trekk'+(S.mode==='classic'?'.':' i «'+M.n+'».')+lvWin();
  let n;
  if(S.mode==='vegas')n=[['Resultat',kr(S.score)],['Tid',fmt(S.time)],...(set.vegasCum?[['Konto',kr(stats.vegas.bank||0)]]:[['Trekk',S.moves]])];
  else if(M.m==='moves')n=[['Trekk',S.moves],['Tid',fmt(S.time)],['Færrest hittil',st().least]];
  else if(M.m==='none')n=[['Trekk',S.moves],['Tid',fmt(S.time)]];
  else n=[['Poeng',S.score+S.bonus],['Tid',fmt(S.time)],['Tidsbonus','+'+S.bonus]];
  $('winNums').innerHTML=n.map(x=>'<div><b>'+x[1]+'</b><small>'+x[0]+'</small></div>').join('');
  $('recs').textContent=[...(S.recs||[]),'Du har vunnet '+st().won+' av '+st().played+' spill i «'+M.n+'».'].join(' ');
  const g=H.g[gkey(S.seed,S.draw)];
  $('winBoard').innerHTML=g?'<p class="note" style="margin:6px 0">Poengtavle for spill '+gid(S.seed)+' («'+M.n+'»)</p>'+board3(g,g.a.length-1,S.mode):'';
  show('win');
}
function cascade(){
  if(!anim()||!S.won)return;
  const cv=$('fx'),dpr=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight;
  cv.width=W*dpr;cv.height=H*dpr;cv.hidden=false;const cx=cv.getContext('2d');cx.scale(dpr,dpr);
  const br=board.getBoundingClientRect(),q=[];
  for(let r=12;r>=0;r--)for(let k=0;k<4;k++){const id=S.f[k][r];if(id!==undefined)q.push({id,k})}
  let cur=null,qi=0;
  casc={stop:false};const me=casc;
  const spawn=()=>{
    if(qi>=q.length)return false;
    const{id,k}=q[qi++],[fx0,fy0]=L.found(k);els[id].style.visibility='hidden';
    cur={c:cardCanvas(id,L),x:br.left+fx0,y:br.top+fy0,vx:(Math.random()<.5?-1:1)*(3+Math.random()*5),vy:-2-Math.random()*7};return true;
  };
  const frame=()=>{
    if(me.stop)return;
    if(!cur&&!spawn()){casc=null;cv.onclick=null;return}
    for(let s=0;s<2;s++){
      cur.vy+=.55;cur.x+=cur.vx;cur.y+=cur.vy;
      if(cur.y>H-L.ch){cur.y=H-L.ch;cur.vy*=-.74;if(Math.abs(cur.vy)<1.5)cur.vy=-7}
      cx.drawImage(cur.c,cur.x,cur.y,L.cw,L.ch);
      if(cur.x<-L.cw||cur.x>W){cur=null;break}
    }
    requestAnimationFrame(frame);
  };
  cv.onclick=()=>{if(!$('win').hidden)return;showWin()};
  requestAnimationFrame(frame);
}
function stopCasc(){if(casc)casc.stop=true;casc=null;const cv=$('fx');cv.hidden=true;cv.getContext('2d').clearRect(0,0,cv.width,cv.height);els.forEach(e=>e.style.visibility='')}

/* ---------- settings ---------- */
const SW={
  swDeal:[['solvable','Bare spill som kan vinnes','Hvert spill er sjekket på forhånd. Det finnes alltid en vei til seier, men den kan kreve at du angrer og prøver noe annet.']],
  swShow:[['showScore','Vis poeng'],['showTime','Vis tid'],['showMoves','Vis antall trekk']],
  swHelp:[['tap','Trykk for å flytte kort','Av: trykk først på kortet, og så der det skal'],['stokkV','Kortstokken på venstre side','Av: kortstokken ligger til høyre og essene til venstre'],['autoPlay','Legg opp sikre kort automatisk','Ess, toere og kort som ikke trengs mer på bordet'],['autoSolve','Løs automatisk når alle kort er snudd','Når alle kortene fra kortstokken er spilt og alle på bordet ligger med forsiden opp, blir resten lagt opp for deg'],['autoFinish','Ellers: vis knappen «Legg opp alle»']],
};
for(const box in SW)$(box).innerHTML=SW[box].map(([k,t,s])=>'<label class="sw"><span>'+t+(s?'<small>'+s+'</small>':'')+'</span><input type="checkbox" data-k="'+k+'"></label>').join('');
$('modes').innerHTML=MKEYS.map(k=>'<label class="mode"><input type="radio" name="mode" value="'+k+'"><b>'+MODES[k].n+'</b><small>'+MODES[k].d+'</small></label>').join('');
function syncSet(){
  document.querySelectorAll('#setm input[type=checkbox][data-k]').forEach(i=>i.checked=!!set[i.dataset.k]);
  for(const n of['mode','draw'])document.querySelectorAll('#setm input[name='+n+']').forEach(i=>i.checked=String(set[n])===i.value);
  if(!S){paintLv();return}
  const li=lvInfo(S.seed,S.draw);
  $('pending').hidden=S.won||!((S.moves>0&&(S.mode!==set.mode||S.draw!==set.draw))||(set.lvl>0&&(!li||li[0]!==set.lvl)));
  paintLv();
  $('vegasCumRow').hidden=set.mode!=='vegas';
  const sm=stats[set.mode]||blankStat(),SM=MODES[set.mode]||MODES.classic,kr=v=>(v>0?'+':'')+v+' kr';
  $('statFor').textContent='Statistikk for «'+SM.n+'»';
  const rows=[['Spill',sm.played],['Vunnet',sm.won],['Vinnprosent',sm.played?Math.round(100*sm.won/sm.played)+' %':'–']];
  if(SM.m==='score')rows.push([set.mode==='vegas'?'Beste resultat':'Beste poeng',sm.best==null?'–':set.mode==='vegas'?kr(sm.best):sm.best]);
  if(set.mode==='vegas')rows.push(['Samlet konto',kr(sm.bank||0)]);
  rows.push(['Færrest trekk',sm.least||'–'],['Raskeste seier',sm.fast?fmt(sm.fast):'–'],['Seire på rad nå',sm.streak],['Flest seire på rad',sm.bestStreak]);
  $('statBody').innerHTML=rows.map(([t,v])=>'<tr><td>'+t+'</td><td>'+v+'</td></tr>').join('');
}
// Ingen trekk er gjort ennå: del ut på nytt etter de nye valgene, uten å lukke menyen.
// Åpen kabal får alle kortene snudd, og Vegas starter på −52 kr. Byttes antall kort fra bunken, byttes også spillet
// hvis det skal kunne vinnes: et spill som er sjekket med 1 kort, er ikke sjekket med 3.
function omDel(){
  let seed=S.seed,solv=S.solv;
  if(S.draw!==set.draw&&(solv||set.solvable||set.lvl)){
    if(!set.lvl&&nextDeal&&nextDeal.draw===set.draw){seed=nextDeal.seed;nextDeal=null;solv=true}
    else{
      const d=lvData(set.draw),q=new Uint32Array(1);crypto.getRandomValues(q);
      const sd=d?lvPick(set.draw,set.lvl||1+q[0]%d.g.length):null;
      if(sd!=null){seed=sd;solv=true}else solv=false;
    }
  }
  clearSel();clearTimeout(autoT);
  deal(S.legacy?null:seed,set.draw);S.solv=!!solv;
  board.classList.add('nt');quiet=true;forsteKort(true);render();quiet=false;void board.offsetWidth;board.classList.remove('nt');
}
const onSet=e=>{
  const i=e.target;if(i.dataset.lv!=null)return;
  if(i.type==='checkbox'&&i.dataset.k)set[i.dataset.k]=i.checked;
  else if(i.name==='draw')set.draw=+i.value;else if(i.name==='mode')set.mode=i.value;else return;
  if((i.name==='mode'||i.name==='draw')&&S&&S.moves===0&&!S.won&&!busy&&(S.mode!==set.mode||S.draw!==set.draw))omDel();
  if(i.dataset.k==='autoPlay')schedAuto();
  if(i.dataset.k==='solvable'||i.name==='draw')prefetch();
  if(i.dataset.k==='tap')clearSel();
  syncSet();if(S)render();save();
};
$('applyNew').onclick=()=>{hide('setm');newGame()};
$('resetStats').onclick=()=>show('reset');
$('resYes').onclick=()=>{stats=allStats();save();hide('reset');syncSet()};
$('resNo').onclick=()=>hide('reset');
$('bUndo').onclick=undo;$('bHint').onclick=hint;$('auto').onclick=autoFinish;
$('bNew').onclick=()=>{if(busy)return;if(!S){newGame();return}$('newWarn').hidden=!(S.moves>0&&!S.won);$('nRestart').hidden=!!S.legacy;$('newId').textContent=S.legacy?'':'Dette spillet: '+gid(S.seed)+' · '+(S.draw===3?'3 kort':'1 kort')+(S.mode==='vegas'?'':lvLine(S.seed,S.draw)?' · '+lvLine(S.seed,S.draw):S.solv?' · kan vinnes':'');paintLv();show('newm')};
$('nNew').onclick=()=>{hide('newm');newGame()};
$('nRestart').onclick=()=>{if(S.counted&&!S.won)st().streak=0;startDeal(S.seed,S.solv,S.draw);prefetch()};
$('nHist').onclick=()=>{hide('newm');Spill.meny('hist')};$('nClose').onclick=()=>hide('newm');
$('winReplay').onclick=()=>{startDeal(S.seed,S.solv,S.draw);prefetch()};
$('askYes').onclick=newGame;$('askNo').onclick=()=>hide('ask');
$('bMenu').onclick=()=>Spill.meny();
$('winNew').onclick=newGame;$('winClose').onclick=()=>{hide('win');stopCasc()};
addEventListener('keydown',e=>{
  if(Spill.aktiv!=='kabal')return;
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo()}
});
let rt;const relayout=()=>{if(!S)return;clearTimeout(rt);rt=setTimeout(()=>{board.classList.add('nt');quiet=true;render();quiet=false;requestAnimationFrame(()=>board.classList.remove('nt'))},60)};
addEventListener('resize',relayout);if(sideMQ.addEventListener)sideMQ.addEventListener('change',relayout);else if(sideMQ.addListener)sideMQ.addListener(relayout);
if(window.ResizeObserver)new ResizeObserver(relayout).observe(stage);

function paintChips(){
  const m=MD(),veg=S.mode==='vegas';
  $('vScore').textContent=veg?(S.score>0?'+':'')+S.score+' kr':S.score;$('vMoves').textContent=S.moves;$('vTime').textContent=fmt(S.time);
  $('lScore').textContent=veg?'Vegas':'Poeng';
  $('cScore').hidden=!set.showScore||m.m!=='score';$('cTime').hidden=!set.showTime||S.mode==='relax';$('cMoves').hidden=!(set.showMoves||m.m==='moves');
  const bank=(stats.vegas.bank||0)+(S.counted&&!S.rec?S.score:0);
  $('cBank').hidden=!(veg&&set.vegasCum&&set.showScore);$('vBank').textContent=(bank>0?'+':'')+bank+' kr';
  $('modeTag').hidden=S.mode==='classic';$('modeTag').textContent=m.n;
  fitBar('top');
}
/* ---------- clock ---------- */
setInterval(()=>{
  if(Spill.aktiv!=='kabal'||!S||S.won||!S.counted||document.hidden||document.querySelector('.modal:not([hidden])'))return;
  S.time++;$('vTime').textContent=fmt(S.time);if(S.time%60===0||S.time<2)fitBar('top');
  if(S.mode==='timed'&&S.time%10===0){S.score=Math.max(0,S.score-2);$('vScore').textContent=S.score}
  if(S.time%20===0)save();
},1000);

document.addEventListener('visibilitychange',()=>{if(document.hidden&&S)save()});   // appen legges i bakgrunnen: lagre med en gang
/* ---------- saving ---------- */
const data=()=>({g:S,h:hist.slice(-60),st:stats,set});
function save(){try{localStorage.setItem(KEY,JSON.stringify(data()))}catch(_){}}
function load(d){
  if(!d||!d.g){try{d=JSON.parse(localStorage.getItem(KEY))}catch(_){d=null}}
  if(!d||!d.g){try{const o=JSON.parse(localStorage.getItem('kabal-v1'));if(o&&o.g){d={g:o.g,h:[],set:{draw:o.set&&o.set.draw||1}};if(o.st)stats.classic={...blankStat(),played:o.st.played||0,won:o.st.won||0}}}catch(_){}}
  return d;
}
function start(d){
  try{start0(d)}catch(e){if(window.visFeil)window.visFeil('kabal start: '+(e&&(e.stack||e.message)||e));S=null;hist=[];busy=false;quiet=false;board.classList.remove('nt');try{startDeal(null)}catch(e2){if(window.visFeil)window.visFeil('kabal nytt spill: '+(e2&&(e2.stack||e2.message)||e2))}}
}
function start0(d){
  d=load(d);
  if(d&&d.set)for(const k in DEF)if(k in d.set)set[k]=d.set[k];
  if(d&&d.st){stats=allStats();for(const m in d.st)if(stats[m])stats[m]={...blankStat(),...d.st[m]}}
  paintFaces();
  let ok=false;
  if(d&&d.g&&d.g.t){
    try{
      S={mode:'classic',score:0,time:0,streak:0,bonus:0,draw:1,...d.g};hist=Array.isArray(d.h)?d.h:[];if(S.seed==null)S.legacy=true;
      const alle=[].concat(S.stock,S.waste,...S.f,...S.t);
      if(alle.length!==52||new Set(alle).size!==52||alle.some(x=>!(x>=0&&x<52)))throw 0;      // alle 52 kort, hvert av dem én gang
      board.classList.add('nt');quiet=true;forsteKort(true);render();quiet=false;void board.offsetWidth;board.classList.remove('nt');
      if(S.won)showWin();
      ok=true;
    }catch(_){S=null;hist=[];board.classList.remove('nt');quiet=false}
  }
  if(!ok)newGame();
  setTimeout(prefetch,800);
}
$('pg-var').addEventListener('change',onSet);$('app-kabal').addEventListener('change',onSet);
let started=false;
Spill.reg({
  id:'kabal',navn:'Kabal',om:'7-kabal for én spiller',kort:'13-1',type:'solo',rot:'app',topp:'top',
  enter(){if(!started){started=true;start()}else relayout()},
  leave(){clearSel();stopCasc();['finding','ask','newm','reset','win'].forEach(hide)},
  midt:true,
  repaint(){if(!started)return;paintFaces();if(S)render()},
  innstillinger(){if(started)syncSet()}
});
})();
