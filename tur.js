(function(){
"use strict";
var K="kh_tur_v1";
function ls(){try{return localStorage.getItem(K)}catch(e){return null}}
function ss(){try{localStorage.setItem(K,"1")}catch(e){}}
var STEPS=[
 {s:"#mnHesap",top:1,t:"Giriş yap / üye ol",d:"Favorilerin ve bildirim ayarların hesabına kaydolur, telefonda ve bilgisayarda aynı kalır."},
 {s:"#btnZil",top:1,t:"Bildirimleri aç",d:"Yeni ilan çıkınca ya da son başvuru günü yaklaşınca sana haber verelim."},
 {s:"header details > summary",top:1,t:"Uygulama gibi yükle",d:"Menüden “Uygulamayı yükle”ye dokun (ya da tarayıcı menüsünden “Ana ekrana ekle”). Site telefonunda uygulama gibi açılır."},
 {s:"#khVideoBtn",top:1,t:"Günün ilanı videosu",d:"Öne çıkan ilanı kısa bir videoyla öğrenebilirsin."},
 {s:"#q",t:"İlan ara",d:"Kurum, unvan veya şehir yaz; örneğin “zabıta” ya da “Ankara”."},
 {s:".kr-stats",t:"Hızlı filtreler",d:"Son günü yaklaşan, yakında açılacak ve yeni eklenen ilanlara buradan tek dokunuşla ulaş."},
 {s:".fav",t:"Favoriye ekle",d:"Yıldıza dokun, ilanı kaydet. Favorilerine menüden tekrar ulaşırsın."}
];
var ov,hole,tip,idx=0,list=[],cur=null;
function css(){
 if(document.getElementById("khTurCss"))return;
 var s=document.createElement("style");s.id="khTurCss";
 s.textContent=".kt-ov{position:fixed;inset:0;z-index:99990;pointer-events:auto}"+
 ".kt-hole{position:fixed;border-radius:14px;box-shadow:0 0 0 9999px rgba(7,18,46,.72);border:2px solid #f5b000;transition:all .25s ease;pointer-events:none}"+
 ".kt-tip{position:fixed;z-index:99991;width:min(320px,calc(100vw - 24px));background:#fff;color:#0f172a;border-radius:16px;padding:14px 16px;box-shadow:0 12px 40px rgba(0,0,0,.4);font:500 15px/1.45 Inter,system-ui,sans-serif}"+
 ".kt-tip b{display:block;font-size:17px;margin-bottom:4px}"+
 ".kt-tip p{margin:0 0 12px;color:#334155}"+
 ".kt-ar{position:absolute;width:16px;height:16px;background:#fff;transform:rotate(45deg);border-radius:3px}"+
 ".kt-row{display:flex;align-items:center;gap:8px}"+
 ".kt-sy{font-size:13px;color:#64748b;margin-right:auto}"+
 ".kt-tip button{font:700 14px Inter,system-ui,sans-serif;border:0;border-radius:10px;padding:9px 14px;cursor:pointer}"+
 ".kt-atla{background:#eef2f7;color:#334155}.kt-ileri{background:#1d4ed8;color:#fff}";
 document.head.appendChild(s);
}
function bul(sel){var a=document.querySelectorAll(sel);for(var i=0;i<a.length;i++)if(vis(a[i]))return a[i];return null}
function vis(el){if(!el)return false;var r=el.getBoundingClientRect();return r.width>4&&r.height>4&&getComputedStyle(el).visibility!=="hidden"&&!el.hidden}
function bitir(){ss();if(ov){ov.remove();tip.remove();ov=null}window.removeEventListener("resize",yer);window.removeEventListener("scroll",yer,true);document.removeEventListener("keydown",tus)}
function tus(e){if(e.key==="Escape")bitir();else if(e.key==="Enter"||e.key==="ArrowRight")ileri()}
function ileri(){idx++;goster()}
function yer(){
 if(!cur)return;var r=cur.getBoundingClientRect(),p=6;
 hole.style.left=(r.left-p)+"px";hole.style.top=(r.top-p)+"px";hole.style.width=(r.width+2*p)+"px";hole.style.height=(r.height+2*p)+"px";
 var vh=innerHeight,vw=innerWidth,th=tip.offsetHeight,tw=tip.offsetWidth,alta=(r.bottom+th+34<vh)||(r.top-th-34<0);
 var y=alta?r.bottom+p+14:r.top-p-14-th;var x=Math.min(Math.max(12,r.left+r.width/2-tw/2),vw-tw-12);
 tip.style.left=x+"px";tip.style.top=Math.max(8,y)+"px";
 var ar=tip.querySelector(".kt-ar");var ax=Math.min(Math.max(18,r.left+r.width/2-x-8),tw-34);
 ar.style.left=ax+"px";ar.style[alta?"top":"bottom"]="-7px";ar.style[alta?"bottom":"top"]="auto";
}
function goster(){
 if(idx>=list.length){bitir();return}
 var st=list[idx];cur=bul(st.s);
 if(!vis(cur)){idx++;return goster()}
 if(st.top)window.scrollTo({top:0,behavior:"instant"});else cur.scrollIntoView({block:"center",behavior:"instant"});
 var son=idx===list.length-1;
 tip.innerHTML='<div class="kt-ar"></div><b></b><p></p><div class="kt-row"><span class="kt-sy"></span><button type="button" class="kt-atla">Atla</button><button type="button" class="kt-ileri"></button></div>';
 tip.querySelector("b").textContent=st.t;tip.querySelector("p").textContent=st.d;
 tip.querySelector(".kt-sy").textContent=(idx+1)+" / "+list.length;
 tip.querySelector(".kt-ileri").textContent=son?"Bitir":"İleri";
 tip.querySelector(".kt-atla").onclick=bitir;tip.querySelector(".kt-ileri").onclick=ileri;
 tip.querySelector(".kt-atla").style.display=son?"none":"";
 setTimeout(yer,60);yer();
}
function basla(){
 css();idx=0;list=STEPS.filter(function(s){return bul(s.s)});
 if(!list.length)return;
 window.scrollTo({top:0,behavior:"instant"});
 ov=document.createElement("div");ov.className="kt-ov";hole=document.createElement("div");hole.className="kt-hole";ov.appendChild(hole);
 tip=document.createElement("div");tip.className="kt-tip";tip.setAttribute("role","dialog");tip.setAttribute("aria-label","Site turu");
 document.body.appendChild(ov);document.body.appendChild(tip);
 ov.addEventListener("click",function(e){e.stopPropagation()});
 window.addEventListener("resize",yer);window.addEventListener("scroll",yer,true);document.addEventListener("keydown",tus);
 goster();
}
window.khTurBaslat=basla;
function otomatik(){
 if(ls())return;
 if(/[?&]ilan=/.test(location.search))return;
 var n=0,iv=setInterval(function(){
  n++;if(n>40){clearInterval(iv);return}
  if(document.getElementById("krCerez"))return;           // çerez penceresi kapanınca başla
  if(!bul(".fav"))return;               // ilan kartları yüklenince
  clearInterval(iv);setTimeout(basla,600);
 },500);
}
function menu(){
 var nav=document.getElementById("mnTakvim");if(!nav||document.getElementById("mnTur"))return;
 var b=document.createElement("button");b.type="button";b.id="mnTur";b.textContent="Site turunu göster";
 b.onclick=function(){var d=nav.closest("details");if(d)d.open=false;basla()};
 nav.parentNode.insertBefore(b,nav.nextSibling);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){menu();otomatik()});else{menu();otomatik()}
})();
