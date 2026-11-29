/* KH-fb91ce4cf50a-2026 (c) KamuHavuzu. Bildirim paneli (Web Push, istege bagli). */
(function(){
var PUSH_API="https://kamuhavuzu-push.nazanamk.workers.dev";/* Cloudflare Worker adresi: https://....workers.dev */
var VAPID="BOTIyn2_y4zKPi4ku4fXKyq-Imy5a74NQIBoTq9xkThqxXdKdFm0tDxQ-PU1Ugpr_3FExPaBEaaf4dyHqWwFMOU";
if(!PUSH_API)return;
var destek=("serviceWorker" in navigator)&&("PushManager" in window)&&("Notification" in window);
var ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
var kurulu=(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone;
function b64(s){var p="=".repeat((4-s.length%4)%4),b=(s+p).replace(/-/g,"+").replace(/_/g,"/"),r=atob(b),o=new Uint8Array(r.length);for(var i=0;i<r.length;i++)o[i]=r.charCodeAt(i);return o}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){}}
var kutu=document.createElement("section");
kutu.id="krBildirim";
kutu.style.cssText="margin:0 0 22px;padding:16px;border:1px solid var(--cizgi,#d8e0ea);border-radius:16px;background:var(--kart,#fff);font-size:14px;line-height:1.5";
var hedef=document.querySelector(".kr-quick-match");
if(!hedef||!hedef.parentNode)return;
hedef.parentNode.insertBefore(kutu,hedef);
function goster(msg){kutu.querySelector(".durum").textContent=msg}
function ciz(acik){
 var d=ls("kh_duzey")||"hepsi";
 kutu.innerHTML='<b style="font-size:16px">🔔 Bildirimler</b><div style="margin:6px 0 10px;color:#5b6b7b">Ücretsiz ve isteğe bağlı. İstediğin zaman kapatabilirsin.</div>'+
 '<label style="display:block;margin:4px 0"><input type="checkbox" id="bYeni" checked> Her akşam yeni ilanlar</label>'+
 '<label style="display:block;margin:4px 0"><input type="checkbox" id="bSon" checked> Her sabah son günü yaklaşan ilanlar</label>'+
 '<label style="display:block;margin:8px 0 4px">Eğitim düzeyim: <select id="bDuzey"><option value="hepsi">Hepsi</option><option value="lise">Lise</option><option value="onlisans">Ön lisans</option><option value="lisans">Lisans</option></select></label>'+
 '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="bAc" style="padding:8px 14px;border:0;border-radius:10px;background:#173e66;color:#fff;font-weight:700;cursor:pointer">'+(acik?"Ayarları kaydet":"Bildirimleri aç")+'</button>'+(acik?'<button type="button" id="bKapat" style="padding:8px 14px;border:1px solid #c5d0dc;border-radius:10px;background:transparent;color:inherit;cursor:pointer">Kapat</button>':"")+'</div><div class="durum" style="margin-top:8px;color:#5b6b7b"></div>';
 kutu.querySelector("#bDuzey").value=d;
 kutu.querySelector("#bAc").onclick=ac;
 var k=kutu.querySelector("#bKapat");if(k)k.onclick=kapat;
 if(ios&&!kurulu)goster("iPhone'da önce siteyi 'Ana Ekrana Ekle' ile ekleyip oradan açman gerekir.");
 else if(!destek)goster("Bu tarayıcı bildirimleri desteklemiyor.");
}
function kayit(){return navigator.serviceWorker.register("sw.js").then(function(){return navigator.serviceWorker.ready})}
function ac(){
 if(!destek||(ios&&!kurulu))return;
 goster("Bekleniyor...");
 Notification.requestPermission().then(function(p){
  if(p!=="granted"){goster("İzin verilmedi. Tarayıcı ayarlarından bildirimlere izin verebilirsin.");return}
  return kayit().then(function(reg){
   return reg.pushManager.getSubscription().then(function(s){return s||reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(VAPID)})});
  }).then(function(s){
   var duzey=kutu.querySelector("#bDuzey").value;
   return fetch(PUSH_API.replace(/\/$/,"")+"/abone",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sub:s.toJSON(),yeni:kutu.querySelector("#bYeni").checked,son:kutu.querySelector("#bSon").checked,duzey:duzey})}).then(function(r){
    if(!r.ok)throw 0;ls("kh_push","1");ls("kh_duzey",duzey);ciz(true);goster("✓ Bildirimler açık.");
   });
  });
 }).catch(function(){goster("Bir sorun oluştu, daha sonra tekrar dene.")});
}
function kapat(){
 kayit().then(function(reg){return reg.pushManager.getSubscription()}).then(function(s){
  if(!s)return;
  return fetch(PUSH_API.replace(/\/$/,"")+"/sil",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({endpoint:s.endpoint})}).then(function(){return s.unsubscribe()});
 }).then(function(){ls("kh_push","0");ciz(false);goster("Bildirimler kapatıldı.")}).catch(function(){goster("Kapatılamadı, tekrar dene.")});
}
ciz(ls("kh_push")==="1");
})();
