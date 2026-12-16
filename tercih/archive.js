(function(){
"use strict";
var box=document.getElementById("arsivDurum"),out=document.getElementById("arsivSonuc");
if(!box||!out)return;
var data=null;
fetch("data/2025-2-compact.json",{cache:"force-cache"}).then(function(r){if(!r.ok)throw new Error("archive unavailable");return r.json()}).then(function(d){
 if(!Array.isArray(d.records)||d.records.length!==1808)throw new Error("archive validation failed");
 data=d;render();
}).catch(function(){box.textContent="2025/2 geçmiş kadro verisi şu anda yüklenemedi. Sayfayı yenileyerek tekrar deneyebilirsin.";});
["ogr","nitelik","il","puan"].forEach(function(id){var el=document.getElementById(id);if(el){el.addEventListener("input",render);el.addEventListener("change",render)}});
function val(id){var el=document.getElementById(id);return el?el.value.trim():""}
function codes(s){return (s.match(/\d{3,4}/g)||[])}
function score(s){var n=Number(String(s).replace(",", "."));return s&&Number.isFinite(n)&&n>=0&&n<=100?n:null}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function render(){
 if(!data)return;
 var profile=codes(val("nitelik")),edu=val("ogr")||"lisans",wanted=val("il").toLocaleLowerCase("tr"),p=score(val("puan"));
 if(!profile.length){
  box.textContent="Kod taraması yapabilmek için Profil bölümündeki “Mezuniyet / nitelik kodların” alanına diplomandaki ve sahip olduğun diğer uygunluk kodlarını gir. Kodları bilmiyorsan bu bölüm kesin uygunluk iddiası üretmez.";
  out.innerHTML="";return;
 }
 var rows=data.records.filter(function(r){return r.education===edu&&(!wanted||wanted.split(",").some(function(x){return !x.trim()||r.city.toLocaleLowerCase("tr").includes(x.trim())}))});
 var exact=[],partial=[];
 rows.forEach(function(r){
  var req=(r.qualification_codes||[]).map(String),missing=req.filter(function(x){return profile.indexOf(x)<0}),matched=req.filter(function(x){return profile.indexOf(x)>=0});
  var item={r:r,missing:missing,matched:matched};
  if(req.length&&missing.length===0)exact.push(item);
  else if(matched.length)partial.push(item);
 });
 exact.sort(function(a,b){return (b.r.quota||0)-(a.r.quota||0)||a.r.city.localeCompare(b.r.city,"tr")});
 partial.sort(function(a,b){return a.missing.length-b.missing.length||(b.matched.length-a.matched.length)});
 box.className="uyari";
 box.innerHTML="<b>"+exact.length+" tam kod eşleşmesi</b> · "+partial.length+" kısmi eşleşme · "+rows.length+" geçmiş kadro tarandı. Bu sonuç yalnızca kodların metinsel örtüşmesidir. Nitelik kodlarının alternatif/gruplu anlamlarını çözmez; sertifika, cinsiyet, yaş, askerlik ve diğer koşulları doğrulamaz. Resmî uygunluk kararı değildir.";
 var html="";
 if(exact.length){
  html+="<h3>Girilen kodların tamamının bulunduğu geçmiş kadrolar</h3>";
  html+=exact.slice(0,80).map(function(x){return card(x,p,false)}).join("");
 }else html+='<p class="soluk">Girilen kodların tamamını isteyen geçmiş kadro bulunamadı. Kodlarının doğruluğunu ve ek şartları kontrol et.</p>';
 if(partial.length){
  html+='<details><summary>Kısmi eşleşmeler ('+partial.length+')</summary>'+partial.slice(0,30).map(function(x){return card(x,p,true)}).join("")+'</details>';
 }
 out.innerHTML=html;
}
function card(x,p,partial){
 var r=x.r,scoreText="Geçmiş taban puan: "+(r.min_score==null?"bilinmiyor":Number(r.min_score).toFixed(3).replace(".",","))+" · tavan: "+(r.max_score==null?"bilinmiyor":Number(r.max_score).toFixed(3).replace(".",","));
 var scoreState="";
 if(p!==null&&r.min_score!=null){scoreState=p<r.min_score?"Puanın geçmiş tabanın altında":p<=r.max_score?"Puanın geçmiş aralıkta":"Puanın geçmiş tavanın üstünde";}
 return '<article class="blok"><div class="blok-bas"><b>'+esc(r.title)+'</b><span class="rozet '+(partial?"r-yok":"r-kesin")+'">'+(partial?"Bazı kodlar örtüşüyor":"Listelenen kodlar girildi")+'</span></div><div style="padding:10px 12px"><b>'+esc(r.institution)+'</b> · '+esc(r.city)+'<br>Tercih kodu: <b>'+esc(r.code)+'</b> · Kontenjan: '+Number(r.quota||0)+'<br>İstenen nitelik kodları: '+esc((r.qualification_codes||[]).join(", "))+'<br>'+esc(scoreText)+(scoreState?" · "+esc(scoreState):"")+(partial?'<br><span class="soluk">Eksik kodlar: '+esc(x.missing.join(", "))+'</span>':"")+'<p class="soluk">Kaynak: ÖSYM KPSS-2025/2 yerleştirme verisi. Geçmiş puan, bu dönemdeki kadronun sonucu olup yeni dönem için taban puan tahmini değildir.</p></div></article>';
}
})();
