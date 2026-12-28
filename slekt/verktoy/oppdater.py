# Legger bilder inn i slektstreet og oppdaterer oversikten over hva som kan lagres på enheten.
# Bruk: python3 slekt/verktoy/oppdater.py [mappe med bilder ...]
# Bare bilder som treet bruker, tas med. De kjennes igjen på innholdet, så filnavnene i mappen spiller ingen rolle.
import sys,os,json,hashlib,shutil
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); L=json.load(open(R+'/verktoy/liste.json')); K={p[2:18]:p for p in L}; ny=0
os.makedirs(R+'/i',exist_ok=True)
for m in sys.argv[1:]:
    for d,_,fs in os.walk(m):
        for f in fs:
            p=os.path.join(d,f)
            if not f.lower().endswith(('.jpg','.jpeg','.webp')): continue
            u=K.get(hashlib.sha256(open(p,'rb').read()).hexdigest()[:16])
            if u and not os.path.exists(R+'/'+u): shutil.copy(p,R+'/'+u); ny+=1
har={p:v for p,v in L.items() if os.path.exists(R+'/'+p)}
json.dump(har,open(R+'/filer.json','w'),separators=(',',':'))
skall=['./','index.html','slekt.bin','filer.json','manifest.webmanifest']+sorted('icons/'+x for x in os.listdir(R+'/icons'))+sorted('fonts/'+x for x in os.listdir(R+'/fonts'))
v=hashlib.sha256(b''.join(open(R+'/'+f,'rb').read() for f in skall[1:])).hexdigest()[:10]
open(R+'/sw.js','w').write(r'''// Lagrer selve slektstreet på enheten, så det åpner uten nett. Bildene lagres av knappen «Lagre på enheten» i siden.
// Filene ligger i IndexedDB, ikke i caches: Anettes Ess ligger på samme adresse og sletter alle andre caches når den oppdateres.
// VERSJON regnes ut av innholdet og endres når noe er endret.
const VERSJON='@V@';
const FILER=@F@;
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
'''.replace('@V@',v).replace('@F@',json.dumps(skall)))
print(f'{ny} nye bilder. {len(har)} av {len(L)} er på plass. Mangler {len(L)-len(har)}.')
