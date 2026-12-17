(function(){
"use strict";
var status=document.getElementById("kpssGuideStatus"),files=document.getElementById("kpssGuideFiles"),positions=document.getElementById("kpssGuidePositions");
if(!status||!files||!positions)return;
fetch("data/kilavuz-2026-2.json",{cache:"no-store"}).then(function(r){if(!r.ok)throw new Error("data");return r.json()}).then(function(d){
 if(d.period!=="2026/2"||!Array.isArray(d.documents)||!Array.isArray(d.records))throw new Error("invalid");
 var c=d.education_counts||{},summary=["ortaogretim","onlisans","lisans"].map(function(k){return ({ortaogretim:"Ortaöğretim",onlisans:"Ön lisans",lisans:"Lisans"})[k]+": "+Number(c[k]||0)}).join(" · ");
 status.className="uyari";status.innerHTML="<b>KPSS-2026/2 kaynak dosyaları arşivlendi.</b><br>"+esc(d.note||"Kadro tabloları kontrol ediliyor.")+"<br><b>Ayrıştırılan kadro satırları:</b> "+esc(summary)+"<br><b>Kişisel tercih listesi:</b> "+(d.structured_positions_ready?"Kadro kayıtları hazır; uygunluk eşleştirmesi doğrulanmalı.":"Henüz hazır değil.");
 files.innerHTML="<p><b>ÖSYM duyurusu:</b> <a href='"+safe(d.announcement_url)+"' target='_blank' rel='noopener'>Resmî duyuruyu aç</a></p>"+d.documents.map(function(x){return '<p>📄 <a href="'+safe(x.url)+'" target="_blank" rel="noopener">'+esc(x.label||"ÖSYM PDF")+'</a> <span class="soluk">('+Number(x.pages||0)+' sayfa · '+Number(x.preference_code_count||0)+' tercih kodu)</span></p>'}).join("");
 positions.innerHTML=Array.isArray(d.parse_errors)&&d.parse_errors.length?"<b>Çözülmesi gereken ayrıştırma hataları:</b><ul>"+d.parse_errors.map(function(x){return "<li>"+esc(x)+"</li>"}).join("")+"</ul><p class='soluk'>Bu hatalar giderilmeden uygunluk veya atanma tahmini üretilmeyecek.</p>":"<p>Tablo ayrıştırma kontrolü tamamlandı.</p>";
}).catch(function(){status.className="uyari";status.textContent="KPSS-2026/2 veri dosyası şu an okunamıyor. Resmî tablolar doğrulanmadan tercih üretimi yapılmıyor.";files.innerHTML='<p><a href="https://www.osym.gov.tr/SinavGrubu/Menu/338" target="_blank" rel="noopener">ÖSYM KPSS duyuruları</a></p>';positions.textContent=""});
function esc(v){return String(v==null?"":v).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function safe(v){try{var u=new URL(String(v||""));return u.protocol==="https:"&&/(^|\.)osym\.gov\.tr$/i.test(u.hostname)?esc(u.href):"#"}catch(e){return "#"}}
})();
