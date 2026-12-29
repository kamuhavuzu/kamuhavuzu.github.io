const CACHE_NAME="kamuhavuzu-shell-v106";
const SHELL=["./","./index.html","./bilgi.html","./videolar.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./logo-simge.png","./badge-96.png","./acilis.js?v=1","./kaynak-guven.js","./app.js","./hesap.js","./bildirim.js","./basvuru-takip.js","./tur.js","./uygulama.css","./yenitasarim.css?v=3","./ortak-tema.css?v=1","./uygulama.js","./kesfet/index.html","./rehber/index.html","./tercih/simulasyon.html","./tercih/app.js","./tercih/auto.js","./tercih/guide.js","./tercih/data.js","./tercih/data/kilavuz-2026-2.json"];
self.addEventListener("install",event=>{
 event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",event=>{
 const req=event.request;
 if(req.method!=="GET")return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 if(url.pathname.endsWith("/ilanlar.json")||url.pathname.endsWith("/ilanlar-site.json")||url.pathname.endsWith("/bildirimler.json")||url.pathname.endsWith("/videolar.json")||url.pathname.endsWith("/kurslar.json")){
  const key="./"+url.pathname.split("/").pop();
  // Önbellek varsa hemen sun; yeni veri ağdan arka planda indirilip önbelleğe yazılır.
  const cachePromise=caches.open(CACHE_NAME);
  const network=cachePromise.then(cache=>fetch(req,{cache:"no-store"}).then(res=>{
   if(res.ok)return cache.put(key,res.clone()).then(()=>res);
   return res;
  })).catch(()=>null);
  event.waitUntil(network);
  event.respondWith(cachePromise.then(async cache=>{
   const cached=await cache.match(key);
   if(cached)return cached;
   return (await network)||new Response("Veri şu an alınamıyor.",{status:503});
  }));
  return;
 }
 if(url.pathname.endsWith("/tercih/data/kilavuz-2026-2.json")){
  const key="./tercih/data/kilavuz-2026-2.json";
  event.respondWith(fetch(req,{cache:"no-store"}).then(res=>{
   if(res.ok){const copy=res.clone();caches.open(CACHE_NAME).then(cache=>cache.put(key,copy));return res;}
   return caches.match(key).then(cached=>cached||res);
  }).catch(()=>caches.match(key).then(cached=>cached||new Response("KPSS verisi şu an alınamıyor.",{status:503}))));
  return;
 }
 if(url.pathname.endsWith(".js")){
  event.respondWith(fetch(req).then(res=>{
   if(res.ok){const copy=res.clone();caches.open(CACHE_NAME).then(cache=>cache.put(req,copy));}
   return res;
  }).catch(()=>caches.match(req)));
  return;
 }
 if(req.mode==="navigate"){
  const sayfa=url.pathname.endsWith("/")?url.pathname+"index.html":url.pathname;
  const anahtar="."+sayfa;
  event.respondWith(fetch(req).then(res=>{
   if(res.ok){const copy=res.clone();caches.open(CACHE_NAME).then(cache=>cache.put(anahtar,copy));}
   return res;
  }).catch(async()=>{
   return (await caches.match(req))||(await caches.match(anahtar))||(await caches.match("./index.html"))||new Response("Bu sayfa çevrimdışı kullanılamıyor.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
  }));
  return;
 }
 event.respondWith(caches.match(req).then(cached=>cached||fetch(req).then(res=>{
  if(res.ok&&res.type==="basic"){const copy=res.clone();caches.open(CACHE_NAME).then(cache=>cache.put(req,copy));}
  return res;
 })));
});
self.addEventListener("push",event=>{
 let d={};try{d=event.data?event.data.json():{}}catch(e){}
 event.waitUntil(self.registration.showNotification(d.baslik||"KamuHavuzu",{body:d.govde||"",icon:"./logo-simge.png?v=5",badge:"./badge-96.png","./acilis.js?v=1",tag:d.tag||("kh-"+Date.now()),renotify:true,data:{url:d.url||"./"}}));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 const u=(event.notification.data&&event.notification.data.url)||"./";
 event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>{
  for(const c of l){if("focus" in c){return c.focus().then(w=>(w&&"navigate" in w?w.navigate(u):w)).catch(()=>clients.openWindow(u));}}
  return clients.openWindow(u);}));
});
