(function(){
"use strict";
var $=function(id){return document.getElementById(id)},chosen=[];
var MAP=[{c:"3249",n:["bilgisayar programlama","bilgisayar programciligi","computer programming"]},{c:"3248",n:["bilgisayar teknolojisi","bilgisayar teknolojileri"]}];
function norm(s){return String(s||"").toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim()}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function build(){
 var edu=$("ogr").value, name=norm($("bolum").value),codes=String($("nitelik").value||"").match(/\d{4}/g)||[],limit=Math.max(1,Math.min(30,Number($("limit").value)||30));
 MAP.forEach(function(m){if(m.n.some(function(n){return name.indexOf(norm(n))>=0})&&codes.indexOf(m.c)<0)codes.push(m.c)});if(edu==="onlisans"&&codes.indexOf("3001")<0)codes.push("3001");
 if(!name&&!codes.length){$("autoSummary").textContent="Mezuniyet programını veya resmî nitelik kodunu gir.";return}
 $("autoSummary").textContent="ÖSYM'nin gerçek kadro kayıtları taranıyor…";
 fetch("data/kilavuz-2026-2.json",{cache:"no-store"}).then(function(r){if(!r.ok)throw Error("Kılavuz verisi okunamadı");return r.json()}).then(function(d){
 if(d.period!=="2026/2"||!Array.isArray(d.records))throw Error("Resmî kadro verisi doğrulanamadı.");
 var base=d.records.filter(function(r){return r.education===edu&&r.program_code&&r.institution&&r.title&&r.city&&Array.isArray(r.qualification_codes)&&r.qualification_codes.length&&Number(r.quota)>0});
 var found=base.map(function(r){var hit=r.qualification_codes.filter(function(c){return codes.indexOf(String(c))>=0});if(!hit.length)return null;return{r:r,hit:hit,other:r.qualification_codes.filter(function(c){return hit.indexOf(c)<0}),confirmed:false}}).filter(Boolean);
 var wanted=norm($("il").value);found.sort(function(a,b){return Number(b.hit.some(function(c){return c!=="3001"}))-Number(a.hit.some(function(c){return c!=="3001"}))||Number(norm(b.r.city).indexOf(wanted)>=0)-Number(norm(a.r.city).indexOf(wanted)>=0)||Number(b.r.quota)-Number(a.r.quota)});
 chosen=found.slice(0,limit);render();
 var quota=found.reduce(function(s,x){return s+Number(x.r.quota)},0);
 $("autoSummary").innerHTML="<b>"+base.length+" "+eduName(edu)+" kadro satırı tarandı.</b><br>Girilen mezuniyet/nitelik kodlarıyla "+found.length+" gerçek kadro satırı eşleşti. Eşleşen kadroların kontenjan toplamı: "+quota+".<br><b>Listede "+chosen.length+" gerçek tercih kodu var.</b> "+(chosen.length<limit?"30'a tamamlamak için sahte kayıt eklenmedi.":"")+"<br><span class='soluk'>Aday puanı: "+esc($("puan").value||"girilmedi")+". Geçmiş puanlardan yerleşme olasılığı veya zor/orta/kesin sınıfı çıkarılmadı.</span><br><b>Uyarı:</b> Bu bir mezuniyet kodu eşleşmesidir; diğer nitelik kodları ve özel koşulların uygunluğu otomatik doğrulanmış değildir. Her kartı ÖSYM kılavuzuyla kontrol et.";
 }).catch(function(e){$("autoSummary").textContent=e.message;$("autoResults").innerHTML=""});
}
function eduName(k){return{ortaogretim:"Ortaöğretim",onlisans:"Ön lisans",lisans:"Lisans"}[k]||k}
function render(){$("autoResults").innerHTML=chosen.map(function(x,i){var r=x.r;return '<article class="auto-card"><h3>'+ (i+1)+'. '+esc(r.institution)+' — '+esc(r.title)+'</h3><div class="auto-meta"><b>'+esc(r.city)+(r.district?" / "+esc(r.district):"")+'</b> · Kontenjan: <b>'+Number(r.quota)+'</b> · Tercih kodu: <b>'+esc(r.program_code)+'</b></div><div class="auto-meta">'+esc(r.employment_type||"")+' · '+esc(r.organization||"")+'</div><div class="auto-meta">Eşleşen kod: <b>'+esc(x.hit.join(", "))+'</b> · Diğer nitelik kodları: <b>'+esc(x.other.join(", ")||"Yok")+'</b></div><div class="auto-warn">Diğer kodların açıklamasını ve özel koşulları resmî kılavuzdan doğrulamadan bu kadroyu kesin uygun kabul etme.</div><div class="auto-order"><button data-move="up" data-i="'+i+'" '+(i===0?"disabled":"")+'>↑ Yukarı</button><button data-move="down" data-i="'+i+'" '+(i===chosen.length-1?"disabled":"")+'>↓ Aşağı</button><button data-remove="'+i+'">Listeden çıkar</button><label style="display:inline-flex;align-items:center;gap:5px;margin:0"><input type="checkbox" data-confirm="'+i+'" '+(x.confirmed?"checked":"")+' style="width:auto"> Diğer koşulları kılavuzdan kontrol ettim</label></div></article>'}).join("")}
$("autoBuild").addEventListener("click",build);
$("autoClear").addEventListener("click",function(){chosen=[];$("autoResults").innerHTML="";$("autoSummary").textContent="Liste temizlendi."});
$("autoResults").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;var i=Number(b.dataset.i);if(b.dataset.remove!==undefined){chosen.splice(Number(b.dataset.remove),1);render()}else if(b.dataset.move==="up"&&i>0){var a=chosen[i];chosen[i]=chosen[i-1];chosen[i-1]=a;render()}else if(b.dataset.move==="down"&&i<chosen.length-1){var z=chosen[i];chosen[i]=chosen[i+1];chosen[i+1]=z;render()}});
$("autoResults").addEventListener("change",function(e){if(e.target.dataset.confirm!==undefined)chosen[Number(e.target.dataset.confirm)].confirmed=e.target.checked});
})();