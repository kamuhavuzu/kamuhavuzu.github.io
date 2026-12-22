(function(){
"use strict";
var data=window.VERI&&window.VERI.kayit;
var cities="Adana,Adıyaman,Afyonkarahisar,Ağrı,Aksaray,Amasya,Ankara,Antalya,Ardahan,Artvin,Aydın,Balıkesir,Bartın,Batman,Bayburt,Bilecik,Bingöl,Bitlis,Bolu,Burdur,Bursa,Çanakkale,Çankırı,Çorum,Denizli,Diyarbakır,Düzce,Edirne,Elazığ,Erzincan,Erzurum,Eskişehir,Gaziantep,Giresun,Gümüşhane,Hakkari,Hatay,Iğdır,Isparta,İstanbul,İzmir,Kahramanmaraş,Karabük,Karaman,Kars,Kastamonu,Kayseri,Kilis,Kırıkkale,Kırklareli,Kırşehir,Kocaeli,Konya,Kütahya,Malatya,Manisa,Mardin,Mersin,Muğla,Muş,Nevşehir,Niğde,Ordu,Osmaniye,Rize,Sakarya,Samsun,Şanlıurfa,Siirt,Sinop,Sivas,Şırnak,Tekirdağ,Tokat,Trabzon,Tunceli,Uşak,Van,Yalova,Yozgat,Zonguldak".split(",");
var $=function(id){return document.getElementById(id)}, names={lisans:"Lisans",onlisans:"Ön lisans",ortaogretim:"Ortaöğretim"};
$("city").innerHTML=cities.map(function(c){return '<option>'+c+'</option>'}).join("");
function titles(){var level=$("level").value,src=data&&data[level]||{},all={};Object.keys(src).forEach(function(period){(src[period]||[]).forEach(function(row){all[row[0]]=1})});var arr=Object.keys(all).sort(function(a,b){return a.localeCompare(b,"tr")});$("title").innerHTML=arr.map(function(t){return '<option value="'+esc(t)+'">'+esc(t)+'</option>'}).join("")||'<option value="">Bu düzeyde geçmiş veri yok</option>'}
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function fmt(v){return Number(v).toLocaleString("tr-TR",{minimumFractionDigits:3,maximumFractionDigits:3})}
function run(){
 var level=$("level").value,title=$("title").value,city=$("city").value,score=Number(String($("score").value).replace(",",".")),out=$("output");
 if(!title){out.innerHTML="<h2>Karşılaştırma sonucu</h2><p>Bu öğrenim düzeyinde karşılaştırılabilir geçmiş unvan verisi bulunamadı.</p>";return}
 if(!$("score").value||!Number.isFinite(score)||score<0||score>100){out.innerHTML="<h2>Karşılaştırma sonucu</h2><p>0–100 arasında geçerli bir KPSS puanı gir.</p>";return}
 var periods=data&&data[level]||{},found=[];
 ["2025/1","2025/2"].forEach(function(p){var r=(periods[p]||[]).find(function(x){return x[0]===title});if(r)found.push({period:p,quota:r[1],min:Number(r[2]),max:Number(r[3])})});
 var html="<h2>"+esc(title)+" · "+esc(names[level])+"</h2><p class='muted'>Tercih şehri: <b>"+esc(city)+"</b> · Aday puanı: <b>"+fmt(score)+"</b></p><p class='notice'>Şehir tercihin kaydedildi; fakat gösterilen geçmiş veriler şehir toplamı değil, Türkiye genelindeki aynı unvanın toplu sonuçlarıdır.</p>";
 if(!found.length){html+="<p>Seçilen unvan için 2025/1 veya 2025/2 veri setinde karşılaştırılabilir sonuç bulunamadı. Bu nedenle puan değerlendirmesi üretmedik.</p>";out.innerHTML=html;return}
 found.forEach(function(r){var delta=score-r.min,cls=score<r.min?"below":score<=r.max?"inside":"above",label=score<r.min?"Geçmiş en düşük puanın altında":score<=r.max?"Geçmiş puan aralığında":"Geçmiş en yüksek puanın üstünde";
 html+='<div class="result"><h3>KPSS-'+r.period+' yerleştirmesi</h3><div class="stats"><div class="stat"><small>Kontenjan</small><b>'+r.quota+'</b></div><div class="stat"><small>En düşük puan</small><b>'+fmt(r.min)+'</b></div><div class="stat"><small>En yüksek puan</small><b>'+fmt(r.max)+'</b></div></div><span class="status '+cls+'">'+label+'</span><p class="muted">Aday puanı ile geçmiş en düşük puan farkı: <b>'+(delta>=0?"+":"")+fmt(delta)+'</b></p></div>';
 });
 html+='<p class="muted">Kaynak: KamuHavuzu içinde tutulan ÖSYM KPSS-2025/1 ve KPSS-2025/2 unvan bazlı özet veri seti. Tek tek kurum/şehir sonuçlarını temsil etmez.</p><p><b>Bu bir olasılık hesabı değildir.</b> Kontenjan, aday tercihleri, nitelik şartları ve başvuranların puan dağılımı dönemden döneme değişir.</p>';
 out.innerHTML=html;
}
$("level").addEventListener("change",titles);$("run").addEventListener("click",run);
if(!data){$("output").innerHTML="<h2>Veri yüklenemedi</h2><p>Geçmiş sonuç dosyası okunamadı. Lütfen daha sonra tekrar dene.</p>";$("run").disabled=true}else titles();
})();