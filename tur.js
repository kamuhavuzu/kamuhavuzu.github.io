(function(){
"use strict";
var K="kh_tur_v1",G="kh_tur_gorulen";
var ESKI=["hesap","zil","yukle","video","ara","filtre","fav"]; // eski turdaki adımlar: eski kullanıcıya tekrar gösterilmez
function ls(k){try{return localStorage.getItem(k)}catch(e){return null}}
function ss(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function gorulen(){var a=null;try{a=JSON.parse(ls(G)||"null")}catch(e){}if(!Array.isArray(a))a=ls(K)?ESKI.slice():[];return a}
// hizli:1 -> ilk girişteki kısa tur. Sıra sayfadaki yerleşime göre.
var STEPS=[
 {id:"hesap",s:"#mnHesap",top:1,t:"Giriş yap / üye ol",d:"Favorilerin ve bildirim ayarların hesabına kaydolur, telefonda ve bilgisayarda aynı kalır."},
 {id:"zil",s:"#btnZil",top:1,hizli:1,t:"Bildirimleri aç",d:"Yeni ilan çıkınca ya da son başvuru günü yaklaşınca sana haber verelim."},
 {id:"yukle",s:"header details > summary",top:1,t:"Menü ve uygulama",d:"Menüden Takvime ekle, KPSS Tercih Analizi ve “Uygulamayı yükle” seçeneklerine ulaşırsın. Ana ekrana ekleyince site uygulama gibi açılır."},
 {id:"video",s:"#khVideoBtn",top:1,t:"Günün ilanı videosu",d:"Öne çıkan ilanı kısa bir videoyla öğrenebilirsin."},
 {id:"ara",s:"#q",hizli:1,t:"İlan ara",d:"Kurum, unvan veya şehir yaz; örneğin “zabıta” ya da “Ankara”."},
 {id:"puan",s:".kr-quick-match",hizli:1,t:"Sana uygun ilanları bul",d:"Eğitim, bölüm ve KPSS puanını gir; uygun ilanları renklerle gösterelim. Bilgiler tarayıcında hesaplanır."},
 {id:"tercih",s:"#btnRehber",ac:1,top:1,hizli:1,t:"KPSS Tercih Analizi",d:"Merkezi atama tercihlerini planla: puanını, bölümünü ve sertifikalarını gir, 30 tercihini zor, orta ve kesin diye değerlendir. Son karar sende."},
 {id:"iller",s:"#mnIller",ac:1,top:1,t:"Şehirlere göre ilanlar",d:"Yaşamak istediğin ili seç, sadece o şehirdeki alımları gör."},
 {id:"takip",s:".detay",hizli:1,t:"Başvurularını takip et",d:"İlanın detayını aç, “Başvurularımda takip et” ile ekle. Durumunu sayfadaki Başvurularım bölümünden izlersin."},
 {id:"filtre",s:".kr-stats",t:"Hızlı filtreler",d:"Son günü yaklaşan, yakında açılacak ve yeni eklenen ilanlara buradan tek dokunuşla ulaş."},
 {id:"fav",s:".fav",t:"Favoriye ekle",d:"Yıldıza dokun, ilanı kaydet. Favorilerine menüden tekrar ulaşırsın."},
 {id:"karsilastir",s:".btn-karsilastir",t:"İlanları karşılaştır",d:"“Karşılaştır”a dokunarak en fazla 3 ilanı yan yana koy."}
];
var ov,hole,tip,idx=0,list=[],cur=null,mod="tam",tx=0,ty=0;
function mobil(){return innerWidth<=640}
function css(){
 if(document.getElementById("khTurCss"))return;
 var s=document.createElement("style");s.id="khTurCss";
 s.textContent=".kt-ov{position:fixed;inset:0;z-index:99990;pointer-events:auto;touch-action:none}"+
 ".kt-hole{position:fixed;border-radius:14px;box-shadow:0 0 0 9999px rgba(7,18,46,.72);border:2px solid #f5b000;transition:all .25s ease;pointer-events:none}"+
 ".kt-tip{position:fixed;z-index:99991;width:min(340px,calc(100vw - 24px));background:#fff;color:#0f172a;border-radius:16px;padding:14px 16px;box-shadow:0 12px 40px rgba(0,0,0,.4);font:500 15px/1.45 Inter,system-ui,sans-serif;touch-action:none}"+
 ".kt-tip b{display:block;font-size:17px;margin-bottom:4px}"+
 ".kt-tip p{margin:0 0 12px;color:#334155}"+
 ".kt-ar{position:absolute;width:16px;height:16px;background:#fff;transform:rotate(45deg);border-radius:3px}"+
 ".kt-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}"+
 ".kt-nok{display:flex;align-items:center;gap:5px;margin-right:auto;min-height:44px}"+
 ".kt-nok i{display:block;width:7px;height:7px;border-radius:99px;background:#cbd5e1;transition:all .2s}"+
 ".kt-nok i.on{width:20px;background:#1d4ed8}"+
 ".kt-tip button{font:700 14px Inter,system-ui,sans-serif;border:0;border-radius:10px;padding:0 16px;min-height:44px;min-width:44px;cursor:pointer}"+
 ".kt-atla,.kt-geri{background:#eef2f7;color:#334155}.kt-ileri{background:#1d4ed8;color:#fff}.kt-tam{background:#fff;color:#1d4ed8;border:2px solid #1d4ed8!important;width:100%;margin-top:2px}"+
 "@media(max-width:640px){.kt-tip{left:12px!important;right:12px;top:auto!important;bottom:max(12px,env(safe-area-inset-bottom));width:auto}.kt-ar{display:none}}";
 document.head.appendChild(s);
}
function vis(el){if(!el)return false;var r=el.getBoundingClientRect();return r.width>4&&r.height>4&&getComputedStyle(el).visibility!=="hidden"&&!el.hidden}
function bul(sel){var a=document.querySelectorAll(sel);for(var i=0;i<a.length;i++)if(vis(a[i]))return a[i];return null}
function isaretle(){var g=gorulen();STEPS.forEach(function(s){if(g.indexOf(s.id)<0)g.push(s.id)});ss(G,JSON.stringify(g));ss(K,"1")}
function menuAc(ac){var d=document.querySelector("header details");if(d)d.open=!!ac}
function bitir(){menuAc(false);isaretle();if(ov){ov.remove();tip.remove();ov=null}cur=null;window.removeEventListener("resize",yer);window.removeEventListener("scroll",yer,true);document.removeEventListener("keydown",tus)}
function tus(e){if(e.key==="Escape")bitir();else if(e.key==="Enter"||e.key==="ArrowRight")ileri();else if(e.key==="ArrowLeft")geri()}
function ileri(){idx++;goster(1)}
function geri(){if(idx>0){idx--;goster(-1)}}
function yer(){
 if(!cur||!ov)return;var r=cur.getBoundingClientRect(),p=6,vh=innerHeight,vw=innerWidth;
 var ust=Math.max(r.top,0),alt=Math.min(r.bottom,vh);if(alt-ust<8){ust=r.top;alt=r.bottom}
 hole.style.left=(r.left-p)+"px";hole.style.top=(ust-p)+"px";hole.style.width=(r.width+2*p)+"px";hole.style.height=(alt-ust+2*p)+"px";
 var ar=tip.querySelector(".kt-ar");
 if(mobil()){tip.style.left="";tip.style.top="";if(ar)ar.style.display="none";return}
 if(ar)ar.style.display="";
 var th=tip.offsetHeight,tw=tip.offsetWidth,alta=(r.bottom+th+34<vh)||(r.top-th-34<0);
 var y=alta?r.bottom+p+14:r.top-p-14-th;var x=Math.min(Math.max(12,r.left+r.width/2-tw/2),vw-tw-12);
 tip.style.left=x+"px";tip.style.top=Math.max(8,y)+"px";
 var ax=Math.min(Math.max(18,r.left+r.width/2-x-8),tw-34);
 ar.style.left=ax+"px";ar.style[alta?"top":"bottom"]="-7px";ar.style[alta?"bottom":"top"]="auto";
}
function kaydir(st){
 if(st.top){window.scrollTo({top:0,behavior:"auto"});return}
 if(!mobil()){cur.scrollIntoView({block:"center",behavior:"auto"});return}
 // mobilde açıklama kartı altta durur; öğeyi başlığın hemen altına getir
 var h=document.querySelector("header.ust"),hh=h?h.offsetHeight:56;
 var y=cur.getBoundingClientRect().top+window.pageYOffset-hh-14;
 window.scrollTo({top:Math.max(0,y),behavior:"auto"});
}
function goster(yon){
 if(idx<0)idx=0;
 if(idx>=list.length){bitir();return}
 var st=list[idx];menuAc(!!st.ac);cur=bul(st.s);
 if(!vis(cur)){if(yon<0&&idx>0)idx--;else{yon=1;idx++}return goster(yon)}
 kaydir(st);
 var son=idx===list.length-1,nok="";
 for(var i=0;i<list.length;i++)nok+='<i'+(i===idx?' class="on"':'')+'></i>';
 tip.innerHTML='<div class="kt-ar"></div><b></b><p></p><div class="kt-row"><span class="kt-nok" role="img"></span><button type="button" class="kt-geri">Geri</button><button type="button" class="kt-atla">Atla</button><button type="button" class="kt-ileri"></button></div>'+(son&&mod==="hizli"?'<button type="button" class="kt-tam">Tüm özellikleri gör</button>':'');
 tip.querySelector("b").textContent=st.t;tip.querySelector("p").textContent=st.d;
 var n=tip.querySelector(".kt-nok");n.innerHTML=nok;n.setAttribute("aria-label","Adım "+(idx+1)+" / "+list.length);
 tip.querySelector(".kt-ileri").textContent=son?"Bitir":"İleri";
 tip.querySelector(".kt-atla").onclick=bitir;tip.querySelector(".kt-ileri").onclick=ileri;tip.querySelector(".kt-geri").onclick=geri;
 tip.querySelector(".kt-atla").style.display=son?"none":"";
 tip.querySelector(".kt-geri").style.display=idx===0?"none":"";
 var tam=tip.querySelector(".kt-tam");if(tam)tam.onclick=function(){bitir();setTimeout(function(){basla("tam")},80)};
 setTimeout(yer,60);yer();
 try{tip.querySelector(".kt-ileri").focus({preventScroll:true})}catch(e){}
}
function secim(m){
 var g=gorulen();
 return STEPS.filter(function(s){
  if(m==="hizli"&&!s.hizli)return false;
  if(m==="yeni"&&g.indexOf(s.id)>-1)return false;
  return s.ac?!!document.querySelector(s.s):!!bul(s.s);
 });
}
function dokunBas(e){var t=e.changedTouches[0];tx=t.clientX;ty=t.clientY}
function dokunBit(e){var t=e.changedTouches[0],dx=t.clientX-tx,dy=t.clientY-ty;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5){if(dx<0)ileri();else geri()}}
function basla(m){
 if(ov)return;
 css();mod=m||"tam";idx=0;list=secim(mod);
 if(!list.length)return;
 window.scrollTo({top:0,behavior:"auto"});
 ov=document.createElement("div");ov.className="kt-ov";hole=document.createElement("div");hole.className="kt-hole";ov.appendChild(hole);
 tip=document.createElement("div");tip.className="kt-tip";tip.setAttribute("role","dialog");tip.setAttribute("aria-label","Site turu");tip.setAttribute("aria-live","polite");
 document.body.appendChild(ov);document.body.appendChild(tip);
 ov.addEventListener("click",function(e){e.stopPropagation()});
 ov.addEventListener("touchstart",dokunBas,{passive:true});ov.addEventListener("touchend",dokunBit,{passive:true});
 tip.addEventListener("touchstart",dokunBas,{passive:true});tip.addEventListener("touchend",dokunBit,{passive:true});
 window.addEventListener("resize",yer);window.addEventListener("scroll",yer,true);document.addEventListener("keydown",tus);
 goster(1);
}
window.khTurBaslat=function(m){basla(m||"tam")};
function otomatik(){
 if(/[?&]ilan=/.test(location.search))return;
 if(document.documentElement.classList.contains("uyg"))return; // uygulama gorunumunde otomatik tur menuyu acik birakiyordu
 var ilk=!ls(K),g=gorulen();
 if(!ilk&&!STEPS.some(function(s){return g.indexOf(s.id)<0}))return; // yeni adım yoksa sessiz
 var m=ilk?"hizli":"yeni",etkilesim=false,iv=null;
 // Kullanıcı aramaya, filtreye veya sayfaya dokunduysa sonradan tur açıp etkileşimi kesme.
 var olaylar=["pointerdown","touchstart","keydown","input","scroll"];
 function temizle(){olaylar.forEach(function(e){document.removeEventListener(e,kullanici,e=== "scroll"?true:true)})}
 function kullanici(){etkilesim=true;if(iv)clearInterval(iv);temizle()}
 olaylar.forEach(function(e){document.addEventListener(e,kullanici,{once:true,capture:true,passive:true})});
 var n=0;iv=setInterval(function(){
  n++;if(n>40){clearInterval(iv);temizle();return}
  if(etkilesim){clearInterval(iv);temizle();return}
  if(document.getElementById("krCerez"))return;           // çerez penceresi kapanınca başla
  if(!bul(".fav"))return;               // ilan kartları yüklenince
  clearInterval(iv);
  setTimeout(function(){if(!etkilesim&&secim(m).length){temizle();basla(m)}},600);
 },500);
}
function menu(){
 var b=document.getElementById("mnTur");
 if(!b||b.dataset.turBound==="1")return;
 b.dataset.turBound="1";
 b.addEventListener("click",function(e){
  e.preventDefault();e.stopPropagation();
  var d=b.closest("details.menu-katalog");if(d)d.open=false;
  setTimeout(function(){
   try{
    if(ov)bitir();
    basla("tam");
    if(!ov)console.warn("Site turu için görünür adım bulunamadı.");
   }catch(err){console.error("Site turu açılamadı",err)}
  },250);
 });
}

if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){menu();otomatik()});else{menu();otomatik()}
})();
