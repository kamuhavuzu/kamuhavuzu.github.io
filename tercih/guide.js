(function(){
"use strict";
var status=document.getElementById("kpssGuideStatus"),files=document.getElementById("kpssGuideFiles"),positions=document.getElementById("kpssGuidePositions");
if(!status||!files||!positions)return;
fetch("data/kilavuz-2026-2.json",{cache:"no-store"}).then(function(r){if(!r.ok)throw new Error("data");return r.json()}).then(function(d){
 if(d.period!=="2026/2"||!Array.isArray(d.documents)||!Array.isArray(d.records))throw new Error("invalid");
 var levels=["ortaogretim","onlisans","lisans"],names={ortaogretim:"Ortaöğretim",onlisans:"Ön lisans",lisans:"Lisans"};
 var counts={},quotas={},bad=0,total=0;
 levels.forEach(function(k){counts[k]=0;quotas[k]=0});
 d.records.forEach(function(r){
  if(!r||!levels.includes(r.education))return;
  counts[r.education]++;
  var q=Number(r.quota);
  if(Number.isFinite(q)&&q>0)quotas[r.education]+=q;else bad++;
  if(!r.program_code||!r.institution||!r.title||!r.city)bad++;
 });
 var recordTotal=levels.reduce(function(s,k){return s+counts[k]},0);
 var quotaTotal=levels.reduce(function(s,k){return s+quotas[k]},0);
 var expected={ortaogretim:184,onlisans:656,lisans:982};
 var expectedQuota={ortaogretim:568,onlisans:1030,lisans:2180};
 var verified=recordTotal===1822&&quotaTotal===3778&&!bad&&levels.every(function(k){return counts[k]===expected[k]&&quotas[k]===expectedQuota[k]})&&d.structured_positions_ready===true;
 var summary=levels.map(function(k){return names[k]+": "+counts[k].toLocaleString("tr-TR")+" kadro / "+quotas[k].toLocaleString("tr-TR")+" kontenjan"}).join(" · ");
 status.className=verified?"uyari":"uyari";
 status.innerHTML="<b>KPSS-2026/2 resmî kadro tabloları</b><br><b>"+recordTotal.toLocaleString("tr-TR")+" farklı kadro satırı</b> · <b>"+quotaTotal.toLocaleString("tr-TR")+" kişilik toplam kontenjan</b><br>"+esc(summary)+"<br><span class='soluk'>Kadro satırı ile alınacak personel sayısı farklıdır: bir kadro satırında birden fazla kontenjan bulunabilir.</span><br><b>Veri kontrolü:</b> "+(verified?"Üç öğrenim düzeyinin satır ve kontenjan toplamları kayıtlarla eşleşiyor.":"Toplamlar beklenen değerlerle eşleşmedi; tercih uygunluğu üretilmemelidir.");
 files.innerHTML="<p><b>ÖSYM duyurusu:</b> <a href='"+safe(d.announcement_url)+"' target='_blank' rel='noopener'>Resmî duyuruyu aç</a></p>"+d.documents.map(function(x){return '<p>📄 <a href="'+safe(x.url)+'" target='_blank' rel='noopener">'+esc(x.label||"ÖSYM PDF")+'</a> <span class="soluk">('+Number(x.pages||0)+' sayfa · '+Number(x.preference_code_count||0).toLocaleString("tr-TR")+' tercih kodu)</span></p>'}).join("");
 positions.innerHTML="<b>Kadro verisi:</b> "+recordTotal.toLocaleString("tr-TR")+" satır.<br><b>Kontenjan toplamı:</b> "+quotaTotal.toLocaleString("tr-TR")+" kişi."+((Array.isArray(d.parse_errors)&&d.parse_errors.length)||!verified?"<p class='soluk'>Kontrol uyarıları: "+esc((d.parse_errors||[]).join(" · ")||"Beklenen satır/kontenjan toplamı doğrulanamadı.")+"</p>":"<p class='soluk'>Bu sayılar kadro ve kontenjan toplamıdır; adayın kişisel uygunluğu ayrıca nitelik kodları ve özel koşullarla değerlendirilmelidir.</p>");
}).catch(function(){status.className="uyari";status.textContent="KPSS-2026/2 veri dosyası şu an okunamıyor. Resmî tablolar doğrulanmadan tercih üretimi yapılmıyor.";files.innerHTML='<p><a href="https://www.osym.gov.tr/SinavGrubu/Menu/338" target="_blank" rel="noopener">ÖSYM KPSS duyuruları</a></p>';positions.textContent=""});
function esc(v){return String(v==null?"":v).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function safe(v){try{var u=new URL(String(v||""));return u.protocol==="https:"&&/(^|\.)osym\.gov\.tr$/i.test(u.hostname)?esc(u.href):"#"}catch(e){return "#"}}
})();