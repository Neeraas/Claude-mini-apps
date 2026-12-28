// Lagrer selve slektstreet på enheten, så det åpner uten nett. Bildene lagres av knappen «Lagre på enheten» i siden.
// Filene ligger i IndexedDB, ikke i caches: Anettes Ess ligger på samme adresse og sletter alle andre caches når den oppdateres.
// VERSJON regnes ut av innholdet og endres når noe er endret.
const VERSJON='3b5040fa50';
const FILER=["./", "index.html", "slekt.bin", "filer.json", "manifest.webmanifest", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "fonts/alegreya-600.woff2", "fonts/alegreya-700.woff2", "fonts/alegreya-sans-400.woff2", "fonts/alegreya-sans-500.woff2", "fonts/alegreya-sans-700.woff2", "fonts/alegreya-sans-800.woff2"];
const apne=()=>new Promise((ok,no)=>{const r=indexedDB.open('slekt-skall',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=(m,f)=>apne().then(d=>new Promise((ok,no)=>{const t=d.transaction('f',m),r=f(t.objectStore('f'));t.oncomplete=()=>{d.close();ok(r&&r.result)};t.onerror=t.onabort=()=>{d.close();no(t.error)}}));
self.addEventListener('install',e=>e.waitUntil(Promise.all(FILER.map(async u=>{const r=await fetch(new Request(u,{cache:'reload'}));if(!r.ok)throw new Error(u+' '+r.status);return[u,r.headers.get('content-type')||'',await r.arrayBuffer()]}))
 .then(a=>tx('readwrite',s=>{for(const[u,t,b]of a)s.put({t,b},VERSJON+'|'+u)})).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{const k=await tx('readonly',s=>s.getAllKeys()),g=k.filter(n=>!n.startsWith(VERSJON+'|'));
 if(g.length)await tx('readwrite',s=>{for(const n of g)s.delete(n)});await self.clients.claim();
 if(g.length)for(const w of await self.clients.matchAll({type:'window'})){try{w.navigate(w.url).catch(()=>{})}catch(_){}}})().catch(()=>{})));
self.addEventListener('fetch',e=>{const q=e.request,rot=self.registration.scope,u=q.url.split(/[?#]/)[0];if(q.method!=='GET'||!u.startsWith(rot))return;
 let n=u.slice(rot.length);if(!n||(q.mode==='navigate'&&!FILER.includes(n)))n='index.html';if(!FILER.includes(n))return;
 e.respondWith(tx('readonly',s=>s.get(VERSJON+'|'+n)).catch(()=>null).then(x=>x?new Response(x.b,{headers:{'content-type':x.t}}):fetch(q)))});
