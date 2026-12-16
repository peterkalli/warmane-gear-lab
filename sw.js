const CACHE='gear-lab-web-preview-11';
const FILES=['./index.html','./manifest.webmanifest','./icon.svg','./sim-import.js?v=simdb-7','./sim-gems.js?v=simdb-7','./sim-comparison.js?v=simdb-7','./sim-beta.js?v=simdb-7','./sim-worker.js?v=simdb-7','./sim-rules.js?v=simdb-7','./sim-presets.json?v=simdb-7'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(async c=>{for(const path of FILES){const request=new Request(new URL(path,self.registration.scope),{cache:'reload'});const response=await fetch(request);if(!response.ok)throw Error('Cache install HTTP '+response.status);await c.put(request,response);}}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('gear-lab-web-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(url.pathname.startsWith('/api/')||e.request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 const critical=e.request.mode==='navigate'||/\/(?:index\.html|sim-beta\.js|sim-import\.js|sim-gems\.js|sim-comparison\.js|sim-worker\.js|sim-rules\.js|sim-presets\.json)$/.test(url.pathname);
 e.respondWith(caches.open(CACHE).then(async c=>{
  const fallback=e.request.mode==='navigate'?new URL('./index.html',self.registration.scope):e.request;
  if(critical){
   try{const response=await fetch(e.request,{cache:'no-store'});if(response.ok){await c.put(fallback,response.clone());return response;}const cached=await c.match(fallback);return cached||response;}
   catch(error){const cached=await c.match(fallback);if(cached)return cached;throw error;}
  }
  return await c.match(e.request)||fetch(e.request);
 }));
});
