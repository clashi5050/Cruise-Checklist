// Network first; fall back to the saved copy of the page when offline.
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open("packing-v1").then(c=>c.add("/")))});
self.addEventListener("activate",e=>e.waitUntil(clients.claim()));
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.pathname.startsWith("/api/"))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open("packing-v1").then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match("/"))));
});
