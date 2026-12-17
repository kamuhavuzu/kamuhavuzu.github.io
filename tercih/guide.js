(function(){
"use strict";
var status=document.getElementById("kpssGuideStatus");
var files=document.getElementById("kpssGuideFiles");
var positions=document.getElementById("kpssGuidePositions");
if(!status||!files||!positions)return;
var current=null;
fetch("data/kilavuz-2026-2.json",{cache:"no-store"})
.then(function(r){if(!r.ok)throw new Error("not-published");return r.json()})
.then(function(data){
 if(data.period!=="2026/2"||!Array.isArray(data.documents)||data.documents.length!==3||!Array.isArray(data.records))throw new Error("invalid-data");
 var levels=data.documents.map(function(d){return d.education;}).sort().join(",");
 if(levels!=="lisans,onlisans,ortaogretim")throw new Error("incomplete-education-tables");
 current=data;
 status.className="uyari";
 status.innerHTML="<b>ÖSYM KPSS-2026/2 kılavuz PDF'leri bulundu.</b><br>"+esc(data.note||"Kaynak PDF'leri otomatik kontrol edildi.")+"<br><b>Yapılandırılmış kadro verisi:</b> "+(data.structured_positions_ready?"Üç öğrenim düzeyinde doğrulandı":"Henüz tüm öğrenim düzeylerinde doğrulanmadı");
 files.innerHTML="<p><b>ÖSYM duyurusu:</b> <a href='"+safeUrl(data.announcement_url)+"' target='_blank' rel='noopener'>Resmî duyuruyu aç</a></p>"+data.documents.map(function(d){return '<p>📄 <a href="'+safeUrl(d.url)+'" target="_blank" rel="noopener">'+esc(d.label||"ÖSYM kılavuz PDF")+'</a> <span class="soluk">('+Number(d.pages||0)+' sayfa'+(d.preference_code_count?' · '+Number(d.preference_code_count)+' tercih kodu':'')+')</span></p>'}).join("");
 render();
})
.catch(function(){
 status.className="uyari";
 status.textContent="KPSS-2026/2 kılavuz PDF'leri henüz otomatik arşive alınmadı. ÖSYM duyuruları 15 dakikada bir kontrol ediliyor. Resmî durumu ÖSYM sayfasından da kontrol edebilirsin.";
 files.innerHTML='<p><a href="https://www.osym.gov.tr/" target="_blank" rel="noopener">ÖSYM ana sayfası</a> · <a href="https://osym.gov.tr/BasinDuyuru/Index" target="_blank" rel="noopener">ÖSYM duyuruları</a></p>';
});
["ogr","nitelik","il"].forEach(function(id){var el=document.getElementById(id);if(el){el.addEventListener("input",render);el.addEventListener("change",render)}});
function val(id){var el=document.getElementById(id);return el?el.value.trim():""}
function codes(s){return (s.match(/\d{3,4}/g)||[])}
function esc(v){return String(v==null?"":v).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function safeUrl(v){var s=String(v||"");try{var u=new URL(s);return u.protocol==="https:"&&/(^|\.)osym\.gov\.tr$/i.test(u.hostname)?esc(s):"#"}catch(e){return "#"}}
positions.addEventListener("click",function(e){
 var b=e.target.closest("button[data-add]");if(!b||!current)return;
 var r=current.records[Number(b.dataset.add)];
 if(window.KHAddPosition&&window.KHAddPosition(r)){b.textContent="Eklendi ✓";b.disabled=true}
});
function render(){
 if(!current)return;
 if(!current.structured_positions_ready){
  positions.innerHTML='<p class="soluk">Üç öğrenim düzeyindeki kadro tablolarının tamamı doğrulanmadan otomatik kadro eşleşmesi gösterilmiyor. Resmî PDF bağlantılarını açıp şartları doğrudan kontrol et.</p>';return;
 }
 if(!Array.isArray(current.records)||!current.records.length){
  positions.innerHTML='<p class="soluk">ÖSYM PDF arşivi hazır; kadro satırları henüz güvenilir biçimde ayrıştırılamadı. Sistem yanlış kadro üretmemek için otomatik eşleşme göstermiyor.</p>';return;
 }
 var edu=val("ogr")||"lisans",profile=codes(val("nitelik")),wanted=val("il").toLocaleLowerCase("tr");
 var all=current.records.filter(function(r){return r.education===edu&&(!wanted||wanted.split(",").some(function(x){return !x.trim()||String(r.city||"").toLocaleLowerCase("tr").includes(x.trim())}))});
 var exact=[],partial=[];
 all.forEach(function(r){
  var req=(r.qualification_codes||[]).map(String),missing=req.filter(function(x){return profile.indexOf(x)<0}),matched=req.filter(function(x){return profile.indexOf(x)>=0});
  var item={r:r,missing:missing,index:current.records.indexOf(r)};
  if(profile.length&&req.length&&missing.length===0)exact.push(item);
  else if(profile.length&&matched.length)partial.push(item);
 });
 var visible=profile.length?exact.concat(partial):all.map(function(r){return{r:r,missing:[],index:current.records.indexOf(r)}}); 
 positions.innerHTML='<h3>KPSS-2026/2 güncel kadroları ('+all.length+')</h3>'+
  '<p class="soluk">'+(profile.length?exact.length+' kayıtta yazdığın kodların tamamı listelenmiş; '+partial.length+' kayıtta kısmi örtüşme var. Bu sonuç resmî uygunluk kararı değildir.':"Nitelik kodu girmediğin için öğrenim düzeyi ve şehir filtresine uyan kadrolar listeleniyor.")+
  ' '+(current.structured_positions_ready?"Üç öğrenim düzeyi için tablo verisi doğrulandı.":"Veri kısmi olabilir; tüm öğrenim düzeyleri doğrulanmadı.")+'</p>'+
  visible.slice(0,100).map(function(x){
   var r=x.r,full=profile.length&&x.missing.length===0;
   return '<article class="blok"><div class="blok-bas"><b>'+esc(r.title)+'</b><span class="rozet '+(full?"r-kesin":"r-yok")+'">'+(full?"Kodların tamamı tabloda":profile.length?"Kısmi kod örtüşmesi":"Kod karşılaştırılmadı")+'</span></div><div style="padding:10px 12px"><b>'+esc(r.institution)+'</b> · '+esc(r.city)+'<br>Tercih kodu: <b>'+esc(r.program_code)+'</b> · Kontenjan: '+Number(r.quota||0)+'<br>Nitelik kodları: '+esc((r.qualification_codes||[]).join(", "))+(profile.length&&x.missing.length?'<br><span class="soluk">Profilinde bulunmayan kodlar: '+esc(x.missing.join(", "))+'</span>':"")+'<p><button class="btn ikinci" type="button" data-add="'+x.index+'">Tercih listeme ekle</button></p></div></article>';
  }).join("")+(visible.length>100?'<p class="soluk">İlk 100 kayıt gösteriliyor. Şehir veya nitelik kodu alanını daraltarak listeyi küçültebilirsin.</p>':"")+
  (!visible.length?'<p class="soluk">Bu öğrenim ve şehir filtresinde kodlarınla örtüşen kadro bulunamadı. Kodların ve filtrelerin doğruluğunu kontrol et.</p>':"");
}
})();
