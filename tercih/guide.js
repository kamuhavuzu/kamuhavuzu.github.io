(function(){
"use strict";
var status=document.getElementById("kpssGuideStatus");
var files=document.getElementById("kpssGuideFiles");
if(!status||!files)return;
fetch("data/kilavuz-2026-2.json",{cache:"no-store"})
.then(function(r){if(!r.ok)throw new Error("not-published");return r.json()})
.then(function(data){
 if(data.period!=="2026/2"||!Array.isArray(data.documents))throw new Error("invalid-data");
 status.className="uyari";
 status.innerHTML="<b>ÖSYM kılavuz PDF'leri bulundu ve kaynak kontrolünden geçti.</b><br>Bu aşamada belgeler arşivlendi; kadro satırları, mezuniyet/nitelik kodu eşleştirmesi ve otomatik uygunluk kontrolü henüz hazır değil. Bu nedenle aşağıdaki bağlantılar bilgilendirme amaçlıdır; analiz sonucu gibi değerlendirilmemelidir.";
 files.innerHTML="<p><b>ÖSYM duyurusu:</b> <a href='"+safe(data.announcement_url)+"' target='_blank' rel='noopener'>Resmî duyuruyu aç</a></p>"+data.documents.map(function(d){return '<p>📄 <a href="'+safe(d.url)+'" target="_blank" rel="noopener">'+esc(d.label||"ÖSYM kılavuz PDF")+'</a> <span class="soluk">('+Number(d.pages||0)+' sayfa · '+Number(d.preference_code_count||0)+' tercih kodu kontrol edildi)</span></p>'}).join("");
})
.catch(function(){
 status.className="uyari";
 status.textContent="KPSS-2026/2 kılavuz PDF'leri henüz otomatik arşive alınmadı. ÖSYM duyuruları 15 dakikada bir kontrol ediliyor. Resmî durumu ÖSYM sayfasından da kontrol edebilirsin.";
 files.innerHTML='<p><a href="https://www.osym.gov.tr/" target="_blank" rel="noopener">ÖSYM ana sayfası</a> · <a href="https://osym.gov.tr/BasinDuyuru/Index" target="_blank" rel="noopener">ÖSYM duyuruları</a></p>';
});
function safe(v){return String(v||"").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}
function esc(v){return safe(v)}
})();
