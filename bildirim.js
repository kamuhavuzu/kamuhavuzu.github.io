/* KH-fb91ce4cf50a-2026 (c) KamuHavuzu. Bildirim ayarlari (Web Push, istege bagli): zil panelindeki "Ayarlar" sekmesi. */
(function(){
var PUSH_API="https://kamuhavuzu-push.nazanamk.workers.dev";/* Cloudflare Worker adresi: https://....workers.dev */
var VAPID="BAj2M7YP5nJctp1F0PtKICpeBFjqyXVV9WI26gMGupwo2HzV2EhBdqZFKPyfn4BhYEBaB4B3SOlQK1fmmSdcOFs";
if(!PUSH_API)return;
var kutu=document.getElementById("zilAyar");
if(!kutu)return;
var destek=("serviceWorker" in navigator)&&("PushManager" in window)&&("Notification" in window);
var ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
var kurulu=(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone;
function b64(s){var p="=".repeat((4-s.length%4)%4),b=(s+p).replace(/-/g,"+").replace(/_/g,"/"),r=atob(b),o=new Uint8Array(r.length);for(var i=0;i<r.length;i++)o[i]=r.charCodeAt(i);return o}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
var DZ=[["hepsi","Hepsi"],["lise","Lise"],["onlisans","Ön lisans"],["lisans","Lisans"]];
var TUR=[
 ["yeni","Yeni ilanlar","Her akşam 18:00, o gün eklenen ilanlar"],
 ["son","Son günü yaklaşanlar","Her sabah 09:00, bugün ve yarın bitenler"],
 ["uygun","Bana uygun ilanlar","Eğitim düzeyine ve KPSS puanına uyan yeni ilanlar"],
 ["fav","Favorilerimin son günü","Favori ilanın bitmeden 2 gün önce hatırlatır"],
 ["oneri","Günün öne çıkan ilanları","Gün içinde birkaç öneri, günde en fazla 5 bildirim"]];
var VARSAYILAN={yeni:true,son:true,uygun:false,fav:false,oneri:true};
function tercihOku(){
 var o={},t=null;try{t=JSON.parse(ls("kh_tercih")||"null")}catch(e){}
 Object.keys(VARSAYILAN).forEach(function(k){o[k]=(t&&typeof t[k]==="boolean")?t[k]:VARSAYILAN[k]});return o}
function egitimProfilden(){
 var v=String(ls("k_quick_edu")||ls("k_egitim")||"").toLocaleLowerCase("tr-TR");
 if(/ortaöğretim|ortaogretim|lise/.test(v))return "lise";
 if(/ön lisans|önlisans|on lisans|onlisans/.test(v))return "onlisans";
 if(/lisans/.test(v))return "lisans";
 return "";
}
function bolumProfilden(){
 var v=String(ls("k_quick_dept")||"").trim();
 if(!v||/^tümü$/i.test(v))v=String(ls("k_bolum")||"").trim();
 return /^tümü$/i.test(v)?"":v.slice(0,80);
}
function puan(){var v=parseFloat(String(ls("k_quick_score")||ls("k_puan")||"").replace(",","."));return v>0&&v<=100?v:0}
function turProfilden(){
 var v=String(ls("k_tur")||"").trim().toUpperCase();
 if(/^[A-Z0-9]{1,6}$/.test(v))return v;
 var e=egitimProfilden();return e==="onlisans"?"P93":e==="lise"?"P94":e==="lisans"?"P3":"";
}
var T=tercihOku(),D=egitimProfilden()||ls("kh_duzey")||"hepsi",acik=ls("kh_push")==="1",mesaj="",mesgul=false;
function favler(){try{return JSON.parse(ls("k_fav")||"[]").map(String).slice(0,80)}catch(e){return[]}}
function sw(k,on,dis,ad){return '<button type="button" class="kh-sw" role="switch" data-k="'+k+'" aria-checked="'+(on?"true":"false")+'" aria-label="'+esc(ad)+'"'+(dis?" disabled":"")+'></button>'}
function durumMetni(){
 if(mesaj)return mesaj;
 if(ios&&!kurulu)return "iPhone'da önce siteyi 'Ana Ekrana Ekle' ile ekleyip oradan açman gerekir.";
 if(!destek)return "Bu tarayıcı bildirimleri desteklemiyor.";
 return acik?"✓ Bildirimler açık. İstediğin zaman kapatabilirsin.":"Ücretsiz ve isteğe bağlı. Açınca istediklerini seçebilirsin."}
function ciz(){
 var engel=!destek||(ios&&!kurulu)||mesgul;
 var h='<div class="kh-satir ana"><div class="kh-metin"><b>Bildirimleri al</b><span>'+(acik?"Açık":"Kapalı")+'</span></div>'+sw("ana",acik,engel,"Bildirimleri al")+'</div>';
 TUR.forEach(function(x){
  h+='<div class="kh-satir"><div class="kh-metin"><b>'+x[1]+'</b><span>'+x[2]+'</span></div>'+sw(x[0],T[x[0]],!acik||mesgul,x[1])+'</div>';
  if(x[0]==="uygun"&&acik&&T.uygun){var p=puan(),b=bolumProfilden(),t=turProfilden();h+='<div class="kh-puan"><label>KPSS puanım</label>'+(p?'<b>'+String(p).replace(".",",")+(t?' · '+esc(t):"")+'</b><span>Profilinden otomatik alındı</span>':'<input id="khPuan" type="number" inputmode="decimal" min="0" max="100" step="0.01" placeholder="Örn. 78,50"><span>Puanını profilinde kaydet veya buraya gir.</span>')+'</div><div class="kh-puan"><label>Bölümüm</label><b>'+(b?esc(b):"Profilinde bölüm belirtilmemiş")+'</b><span>'+(b?"Profilinden otomatik alındı":"Bölüm bilgisi eklediğinde otomatik kullanılır.")+'</span></div>'}
 });
 var pe=egitimProfilden();if(pe){var ad={lise:"Lise / Ortaöğretim",onlisans:"Ön lisans",lisans:"Lisans"}[pe];h+='<div class="kh-duzey"><b>Eğitim düzeyim</b><div class="kh-puan"><b>'+ad+'</b><span>Profilinden otomatik alındı</span></div></div>'}else{h+='<div class="kh-duzey"><b>Eğitim düzeyim</b><div role="radiogroup" aria-label="Eğitim düzeyi">'+DZ.map(function(z){return '<button type="button" class="kh-chip" role="radio" data-v="'+z[0]+'" aria-checked="'+(D===z[0]?"true":"false")+'"'+(acik?"":" disabled")+'>'+z[1]+'</button>'}).join("")+'</div></div>'}
 h+='<div class="kh-durum" role="status">'+esc(durumMetni())+'</div>';
 kutu.innerHTML=h}
function gecici(m){mesaj=m;ciz();setTimeout(function(){if(mesaj===m){mesaj="";ciz()}},3500)}
function kayit(){return navigator.serviceWorker.register("sw.js").then(function(){return navigator.serviceWorker.ready})}
function govde(s){
 var g={sub:s.toJSON(),yeni:T.yeni,son:T.son,uygun:T.uygun,fav:T.fav,oneri:T.oneri,duzey:egitimProfilden()||D};
 if(T.uygun){g.puan=puan();g.tur=turProfilden();g.bolum=bolumProfilden()}/* puan ve favoriler yalnizca ilgili secenek aciksa gonderilir */
 if(T.fav)g.favIds=favler();
 return g}
function gonderSunucu(s){return fetch(PUSH_API.replace(/\/$/,"")+"/abone",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(govde(s))}).then(function(r){if(!r.ok)throw 0;var g=govde(s);delete g.sub;ls("kh_son_senk",JSON.stringify(g))})}
function ac(){
 if(!destek||(ios&&!kurulu))return;
 mesgul=true;mesaj="Bekleniyor...";ciz();
 Notification.requestPermission().then(function(p){
  if(p!=="granted"){mesgul=false;gecici("İzin verilmedi. Tarayıcı ayarlarından bildirimlere izin verebilirsin.");return}
  return kayit().then(function(reg){
   return reg.pushManager.getSubscription().then(function(s){var k=b64(VAPID);function yeni(){return reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k})}if(s&&s.options&&s.options.applicationServerKey){var a=new Uint8Array(s.options.applicationServerKey),ok=a.length===k.length;for(var i=0;ok&&i<a.length;i++)if(a[i]!==k[i])ok=false;if(!ok)return s.unsubscribe().then(yeni)}return s||yeni()});
  }).then(gonderSunucu).then(function(){ls("kh_push","1");ls("k_bildirim","1");ls("kh_duzey",D);ls("kh_tercih",JSON.stringify(T));acik=true;mesgul=false;mesaj="";ciz()});
 }).catch(function(){mesgul=false;gecici("Bir sorun oluştu, daha sonra tekrar dene.")});
}
function kapat(){
 mesgul=true;ciz();
 kayit().then(function(reg){return reg.pushManager.getSubscription()}).then(function(s){
  if(!s)return;
  return fetch(PUSH_API.replace(/\/$/,"")+"/sil",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({endpoint:s.endpoint})}).then(function(r){if(!r.ok)throw new Error("Abonelik sunucudan silinemedi");return s.unsubscribe()}).then(function(ok){if(ok===false)throw new Error("Tarayıcı aboneliği kapatılamadı")});
 }).then(function(){ls("kh_push","0");ls("k_bildirim","0");ls("kh_son_senk","");acik=false;mesgul=false;gecici("Bildirimler kapatıldı.")}).catch(function(){mesgul=false;gecici("Kapatılamadı, tekrar dene.")});
}
var zaman=null;
function senkron(hemen){
 if(!acik||!destek)return;
 clearTimeout(zaman);
 zaman=setTimeout(function(){
  kayit().then(function(reg){return reg.pushManager.getSubscription()}).then(function(s){
   if(!s)return;
   var g=govde(s);delete g.sub;
   if(!hemen&&ls("kh_son_senk")===JSON.stringify(g))return;/* degisiklik yoksa sunucuya gitme */
   return gonderSunucu(s).then(function(){if(hemen)gecici("✓ Kaydedildi")});
  }).catch(function(){if(hemen)gecici("Kaydedilemedi, tekrar dene.")});
 },hemen?200:1500);
}
window.khSenkron=function(){var e=egitimProfilden();if(e){D=e;ls("kh_duzey",e)}ciz();senkron(false)};
function puanKaydet(v){
 v=parseFloat(String(v).replace(",","."));
 var s=v>0&&v<=100?String(v):"";
 ls("k_puan",s);ls("k_quick_score",s);
 ["fPuan","krQuickScore"].forEach(function(id){var e=document.getElementById(id);if(e){e.value=s;try{e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))}catch(x){}}});
 ciz();senkron(true)}
kutu.addEventListener("click",function(e){
 e.stopPropagation();/* panel yeniden cizilince hedef DOM'dan kalkar; dis tiklama sanilip panel kapanmasin */
 var b=e.target.closest("button");if(!b||b.disabled||mesgul)return;
 var k=b.getAttribute("data-k"),v=b.getAttribute("data-v");
 if(k==="ana"){acik?kapat():ac();return}
 if(k&&T.hasOwnProperty(k)){T[k]=!T[k];ls("kh_tercih",JSON.stringify(T));ciz();senkron(true);return}
 if(v){D=v;ls("kh_duzey",D);ciz();senkron(true)}
});
kutu.addEventListener("change",function(e){if(e.target&&e.target.id==="khPuan")puanKaydet(e.target.value)});
ciz();
if(destek)navigator.serviceWorker.getRegistration().then(function(reg){return reg?reg.pushManager.getSubscription():null}).then(function(s){var g=!!s&&Notification.permission==="granted";if(g!==acik){acik=g;ls("kh_push",g?"1":"0");ciz()}if(g)senkron(false)}).catch(function(){});
})();
