/* KamuHavuzu uygulama arayuzu: yalnizca ana ekrandan (PWA/TWA) acilinca devreye girer. Web sitesi degismez. */
(function(){
var d=document,de=d.documentElement,ls=window.localStorage;
function ss(k,v){try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v)}catch(e){}}
var zorla=/[?&]uygulama=(\d)/.exec(location.search);
if(zorla){ss("kh_uyg_test",zorla[1])}
var acik=ss("kh_uyg_test")==="1"
 ||(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)
 ||(window.matchMedia&&matchMedia("(display-mode: fullscreen)").matches)
 ||window.navigator.standalone===true
 ||(d.referrer||"").indexOf("android-app://")===0;
if(ss("kh_uyg_test")==="0")acik=false;
if(!acik)return;
de.classList.add("uyg");try{localStorage.setItem("kh_tur_v1","1")}catch(e){}
var VIEWS=["ilan","uygun","takip","daha","sss"];
var ICON={
 ilan:'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
 uygun:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
 takip:'<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1"/><path d="m9 13 2 2 4-4.5"/>',
 fav:'<path d="M12 20.5s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7.5 2.2c0 5.7-7.5 10.3-7.5 10.3Z"/>',
 daha:'<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>'
};
function svg(k){return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICON[k]+'</svg>'}
var TABS=[["ilan","İlanlar"],["uygun","Bana uygun"],["takip","Başvurular"],["fav","Favoriler"],["daha","Daha fazla"]];
var simdi="ilan";

function gor(v,o){
 o=o||{};
 if(VIEWS.indexOf(v)<0)v="ilan";
 var onceki=simdi;simdi=v;
 de.setAttribute("data-gor",v);
 ss("kh_uyg_gor",v);
 var an=v==="sss"?"daha":v;
 [].forEach.call(d.querySelectorAll("#uygNav [data-t]"),function(b){
  var on=b.getAttribute("data-t")===an;
  b.classList.toggle("on",on);
  if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
 });
 if(!o.geri&&onceki!==v){try{history.pushState({uyg:v},"")}catch(e){}}
 if(!o.kaydirma)window.scrollTo(0,0);
}
function tikla(id){var e=d.getElementById(id);if(e)e.click()}

function kur(){
 /* Alt gezinme */
 var nav=d.createElement("nav");nav.id="uygNav";nav.setAttribute("aria-label","Uygulama menüsü");
 nav.innerHTML=TABS.map(function(t){
  return '<button type="button" data-t="'+t[0]+'"><span class="uyg-ik">'+svg(t[0])+'</span><span class="uyg-ad">'+t[1]+'</span></button>';
 }).join("");
 d.body.appendChild(nav);
 nav.addEventListener("click",function(e){
  var b=e.target.closest("[data-t]");if(!b)return;
  var t=b.getAttribute("data-t");
  if(t==="fav"){gor("ilan");setTimeout(function(){tikla("mnFav")},80);return}
  if(t===simdi&&t==="ilan"){window.scrollTo({top:0,behavior:"smooth"});return}
  gor(t);
 });

 /* Daha fazla gorunumu */
 var main=d.getElementById("ilanlar");
 var duyuru=d.querySelector(".duyuru");
 var kaynak=d.getElementById("kaynaklar");
 var daha=d.createElement("section");daha.id="uygDaha";
 function satir(ad,alt,ik,tur,hedef){
  var e=d.createElement(tur==="a"?"a":"button");
  if(tur==="a")e.href=hedef;else e.type="button";
  e.className="uyg-satir";
  e.innerHTML='<span class="uyg-satir-ik">'+ik+'</span><span class="uyg-satir-m"><b>'+ad+'</b>'+(alt?'<small>'+alt+'</small>':'')+'</span><span class="uyg-ok" aria-hidden="true">›</span>';
  if(tur==="b")e.addEventListener("click",hedef);
  return e;
 }
 function grup(baslik,ogeler){
  var g=d.createElement("div");g.className="uyg-grup";
  if(baslik){var h=d.createElement("h2");h.textContent=baslik;g.appendChild(h)}
  var k=d.createElement("div");k.className="uyg-kart";
  ogeler.forEach(function(o){k.appendChild(o)});g.appendChild(k);return g;
 }
 var E=function(s){return '<span style="font-size:19px;line-height:1">'+s+'</span>'};
 daha.appendChild(grup("Kısayollar",[
  satir("Şehirlere göre","İlanları şehre göre filtrele",E("📍"),"b",function(){gor("ilan");tikla("mnIller")}),
  satir("Takvime ekle","Son başvuru tarihlerini kaydet",E("📅"),"b",function(){tikla("mnTakvim")}),
  satir("Günün ilanı videosu","Kısa video özeti",E("▶️"),"a","videolar.html")
 ]));
 daha.appendChild(grup("Keşfet ve öğren",[
  satir("Keşfet","Kurum ve şehir sayfaları",E("🧭"),"a","kesfet/"),
  satir("Rehber","KPSS, başvuru ve ilan rehberleri",E("📘"),"a","rehber/"),
  satir("Nasıl çalışır?","Sık sorulan sorular",E("💡"),"b",function(){gor("sss")})
 ]));
 var oge=[
  satir("Bildirimler","Yeni ilan ve son gün hatırlatmaları",E("🔔"),"b",function(){tikla("btnZil")}),
  satir("Giriş yap / Hesabım","İsteğe bağlı üyelik",E("👤"),"b",function(){tikla("mnHesap")}),
  satir("Açık / koyu tema","Görünümü değiştir",E("🌓"),"b",function(){tikla("btnTema")})
 ];
 var tur=d.getElementById("mnTur");
 if(tur)oge.push(satir("Site turunu göster","Kısa tanıtım turu",E("🎯"),"b",function(){gor("ilan");tikla("mnTur")}));
 daha.appendChild(grup("Hesap ve ayarlar",oge));
 daha.appendChild(grup("Hakkında",[
  satir("Hakkımızda","KamuHavuzu nedir?",E("ℹ️"),"a","bilgi.html#hakkinda"),
  satir("Gizlilik ve KVKK","Verilerin nasıl işlendiği",E("🔒"),"a","bilgi.html#gizlilik"),
  satir("İletişim","Bize ulaş",E("✉️"),"a","bilgi.html#iletisim")
 ]));
 var not=d.createElement("p");not.className="uyg-not";
 not.textContent="KamuHavuzu resmî kurum sitesi değildir ve hiçbir kamu kurumuyla bağlantısı yoktur. Başvurunu mutlaka resmî kaynaktan yap.";
 daha.appendChild(not);
 if(main)main.insertBefore(daha,main.firstChild);
 if(kaynak&&kaynak.parentNode===main){daha.appendChild(kaynak)}

 /* Ic baglantilar: hash'e gore gorunum sec */
 function hashtan(h){
  if(!h||h==="#"||h==="#ilanlar")return "ilan";
  if(/^#krQuick|^#krQuickTitle/.test(h))return "uygun";
  if(h==="#khTrack"||h==="#khTrackTitle")return "takip";
  if(h==="#sss")return "sss";
  return null;
 }
 d.addEventListener("click",function(e){
  var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;
  var v=hashtan(a.getAttribute("href"));if(!v)return;
  e.preventDefault();gor(v);
 },true);
 window.addEventListener("hashchange",function(){var v=hashtan(location.hash);if(v)gor(v)});
 window.addEventListener("popstate",function(e){
  var v=(e.state&&e.state.uyg)||"ilan";gor(v,{geri:true,kaydirma:false});
 });
 var kayit=d.getElementById("krQuickApply");
 if(kayit)kayit.addEventListener("click",function(){
  setTimeout(function(){
   gor("ilan");
   var r=d.querySelector(".kr-results");
   if(r)window.scrollTo({top:Math.max(0,r.getBoundingClientRect().top+window.scrollY-70)});
  },60);
 });
 /* Ilan listesi ve filtre degisince ilan gorunumune don (arama kutusu vb.) */
 var ara=d.getElementById("btnAra");
 if(ara)ara.addEventListener("click",function(){gor("ilan",{kaydirma:true})});

 var bas=hashtan(location.hash)||ss("kh_uyg_gor")||"ilan";
 try{history.replaceState({uyg:"ilan"},"")}catch(e){}
 simdi="";
 gor(bas==="daha"||bas==="sss"?"ilan":bas,{geri:true,kaydirma:true});
 if(bas==="uygun"||bas==="takip")try{history.pushState({uyg:bas},"")}catch(e){}
}
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",kur);else kur();
})();
