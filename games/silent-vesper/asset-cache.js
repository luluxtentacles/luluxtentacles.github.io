// Bump the asset revision when replacing an unversioned art asset in place.
// Leave scripts, navigation and manifests on normal browser HTTP caching.
const prefix='silent-vesper-art-',version=prefix+'1';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope)||req.headers.has('Range')||
    !/\.(glb|gltf|bin|webp|jpg|jpeg|png|ktx2|ogg|mp3|wav|woff2|drc|wasm)$/i.test(url.pathname))return;
 if(['reload','no-store'].includes(req.cache))return;
 event.respondWith((async()=>{
   let cache;
   try{
     cache=await caches.open(version);
     const hit=await cache.match(req);
     if(hit)return hit;
   }catch{}
   const res=await fetch(req);
   if(cache&&res.status===200&&res.type==='basic'&&!res.redirected&&
      !/no-store|private/i.test(res.headers.get('Cache-Control')||'')&&
      !/text\/html/i.test(res.headers.get('Content-Type')||'')){
     event.waitUntil(cache.put(req,res.clone()).catch(()=>{}));
   }
   return res;
 })());
});
