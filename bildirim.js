/* KamuHavuzu bildirim ayarları
   Gizlilik: tercihler yalnızca bu cihazda saklanır. Uzaktan Web Push gönderimi kapalıdır. */
(function(){
"use strict";
var kutu=document.getElementById("zilAyar");
if(!kutu)return;
var DZ=[["hepsi","Hepsi"],["lise","Lise"],["onlisans","Ön lisans"],["lisans","Lisans"]];
var TUR=[
 ["yeni","Yeni ilanlar","Yeni eklenen ilanlar"],
 ["son","Son günü yaklaşanlar","Başvuru bitiş tarihi yaklaşan ilanlar"],
 ["uygun","Bana uygun ilanlar","Eğitim ve KPSS tercihlerinle eşleşen ilanlar"],
 ["fav","Favorilerimin son günü","Favoriye eklediğin ve süresi yaklaşan ilanlar"],
 ["oneri","Günün öne çıkan ilanları","Öne çıkan ilan önerileri"]
];
var DEFAULTS={yeni:true,son:true,uygun:false,fav:true,oneri:true};
function read(k){try{return localStorage.getItem(k)}catch(e){return null}}
function write(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function readPrefs(){var p={};try{p=JSON.parse(read("kh_tercih")||"{}")}catch(e){};Object.keys(DEFAULTS).forEach(function(k){if(typeof p[k]!=="boolean")p[k]=DEFAULTS[k]});return p}
var prefs=readPrefs(),level=read("kh_duzey")||"hepsi",busy=false,message="";
function permission(){return ("Notification" in window)?Notification.permission:"unsupported"}
function enabled(){return read("k_bildirim")==="1"&&permission()==="granted"}
function sw(k,on,disabled,label){return '<button type="button" class="kh-sw" role="switch" data-k="'+k+'" aria-checked="'+(on?"true":"false")+'" aria-label="'+esc(label)+'"'+(disabled?" disabled":"")+'></button>'}
function render(){
 var active=enabled();
 var h='<div class="kh-satir ana"><div class="kh-metin"><b>Cihaz bildirim izni</b><span>'+(active?"Açık":permission()==="denied"?"Tarayıcı ayarlarından izin verilmeli":"Kapalı")+'</span></div>'+sw("main",active,busy||permission()==="unsupported","Cihaz bildirim izni")+'</div>';
 TUR.forEach(function(x){h+='<div class="kh-satir"><div class="kh-metin"><b>'+x[1]+'</b><span>'+x[2]+'</span></div>'+sw(x[0],prefs[x[0]],busy,x[1])+'</div>'});
 h+='<div class="kh-duzey"><b>Eğitim düzeyim</b><div role="radiogroup" aria-label="Eğitim düzeyi">'+DZ.map(function(x){return '<button type="button" class="kh-chip" role="radio" data-v="'+x[0]+'" aria-checked="'+(level===x[0]?"true":"false")+'">'+x[1]+'</button>'}).join("")+'</div></div>';
 h+='<div class="kh-durum" role="status">'+esc(message||"Tercihler yalnızca bu cihazda saklanır. Uzaktan bildirim gönderimi gizlilik nedeniyle şu anda kapalıdır. Favori son gün hatırlatması site açıkken çalışabilir.")+'</div>';
 kutu.innerHTML=h;
}
function savePrefs(){write("kh_tercih",JSON.stringify(prefs))}
function setMain(on){
 if(busy)return;
 if(!on){write("k_bildirim","0");message="Cihaz bildirimleri kapatıldı.";render();return}
 if(!("Notification" in window)){message="Bu tarayıcı cihaz bildirimlerini desteklemiyor.";render();return}
 busy=true;message="Bildirim izni bekleniyor…";render();
 Notification.requestPermission().then(function(p){write("k_bildirim",p==="granted"?"1":"0");message=p==="granted"?"Cihaz bildirim izni açıldı.":"İzin verilmedi. Tarayıcı ayarlarından izin verebilirsin."}).catch(function(){write("k_bildirim","0");message="İzin isteği tamamlanamadı."}).finally(function(){busy=false;render()});
}
kutu.addEventListener("click",function(e){
 var b=e.target.closest("button");if(!b)return;
 var k=b.getAttribute("data-k"),v=b.getAttribute("data-v");
 if(k==="main"){setMain(!enabled());return}
 if(Object.prototype.hasOwnProperty.call(prefs,k)){prefs[k]=!prefs[k];savePrefs();message="Tercihin bu cihaza kaydedildi.";render();return}
 if(v){level=v;write("kh_duzey",level);message="Eğitim düzeyi bu cihaza kaydedildi.";render()}
});
render();
})();