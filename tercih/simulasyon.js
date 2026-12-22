(function(){
"use strict";
var data=window.VERI&&window.VERI.kayit;
var cities="Adana,Adıyaman,Afyonkarahisar,Ağrı,Aksaray,Amasya,Ankara,Antalya,Ardahan,Artvin,Aydın,Balıkesir,Bartın,Batman,Bayburt,Bilecik,Bingöl,Bitlis,Bolu,Burdur,Bursa,Çanakkale,Çankırı,Çorum,Denizli,Diyarbakır,Düzce,Edirne,Elazığ,Erzincan,Erzurum,Eskişehir,Gaziantep,Giresun,Gümüşhane,Hakkari,Hatay,Iğdır,Isparta,İstanbul,İzmir,Kahramanmaraş,Karabük,Karaman,Kars,Kastamonu,Kayseri,Kilis,Kırıkkale,Kırklareli,Kırşehir,Kocaeli,Konya,Kütahya,Malatya,Manisa,Mardin,Mersin,Muğla,Muş,Nevşehir,Niğde,Ordu,Osmaniye,Rize,Sakarya,Samsun,Şanlıurfa,Siirt,Sinop,Sivas,Şırnak,Tekirdağ,Tokat,Trabzon,Tunceli,Uşak,Van,Yalova,Yozgat,Zonguldak".split(",");
var $=function(id){return document.getElementById(id)},names={lisans:"Lisans",onlisans:"Ön lisans",ortaogretim:"Ortaöğretim"};
var PAGE=20,state={sections:null,filter:"hepsi"},kadroGecmis=null;
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function norm(s){return String(s||"").toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim()}
function fmt(v){return Number(v).toLocaleString("tr-TR",{minimumFractionDigits:3,maximumFractionDigits:3})}
function tcase(s){return String(s||"").toLocaleLowerCase("tr").replace(/(^|[\s\/(.-])([a-zçğıöşü])/g,function(m,a,b){return a+b.toLocaleUpperCase("tr")})}
function isEduCode(code,edu){var n=Number(code);return edu==="ortaogretim"?n>=2000&&n<=2999:edu==="onlisans"?n>=3000&&n<=3999:edu==="lisans"?n>=4000&&n<=4999:false}
$("city").innerHTML='<option value="">Tüm şehirler</option>'+cities.map(function(c){return '<option>'+c+'</option>'}).join("");
function setTitleLabels(v){$("khTitlePicker").textContent=v||"Tüm unvanlar (istersen bir unvan seç)";$("khTitleSelected").textContent=v?"Seçilen unvan: "+v:"Örn. Hemşire, Mühendis, Büro Personeli. Boş bırakırsan bölümüne uygun tüm unvanlar listelenir."}
function titles(){var level=$("level").value,src=data&&data[level]||{},all={};Object.keys(src).forEach(function(period){(src[period]||[]).forEach(function(row){all[row[0]]=1})});var arr=Object.keys(all).sort(function(a,b){return a.localeCompare(b,"tr")});$("title").innerHTML='<option value="">Tüm unvanlar</option>'+arr.map(function(t){return '<option value="'+esc(t)+'">'+esc(t)+'</option>'}).join("");setTitleLabels("")}
function programs(){var catalog=window.KPSS_DATA_CACHE&&window.KPSS_DATA_CACHE.catalogs&&window.KPSS_DATA_CACHE.catalogs.programs,level=$("level").value,rows=catalog&&catalog[level]||{},select=$("program");var list=Object.keys(rows).map(function(code){return{code:code,name:rows[code]}}).sort(function(a,b){return a.name.localeCompare(b.name,"tr")});select.innerHTML='<option value="">Mezuniyet bölümünü seç</option>'+list.map(function(x){return '<option value="'+esc(x.code)+'">'+esc(x.name)+' · '+esc(x.code)+'</option>'}).join("");$("khProgramPicker").textContent="Mezuniyet bölümünü seçmek için dokun";$("khProgramSelected").textContent="Henüz bölüm seçilmedi."}
window.addEventListener("kpssCatalogReady",programs);
/* Geçmiş puan indeksi: unvan bazında, en güncel dönem kazanır. */
function histIndex(level){var src=data&&data[level]||{},idx={};Object.keys(src).sort().forEach(function(p){(src[p]||[]).forEach(function(r){idx[norm(r[0])]={period:p,min:Number(r[2]),max:Number(r[3])}})});return idx}
function periodsText(level){var src=data&&data[level]||{};var p=Object.keys(src).sort();return p.length?"KPSS-"+p.join(", KPSS-"):"—"}
function classify(score,min,max){if(score<min)return{cls:"below",key:"zor",label:"Geçmiş en düşük puanın altında",dist:min-score};if(score<=max)return{cls:"inside",key:"orta",label:"Geçmiş puan aralığında",dist:0};return{cls:"above",key:"kolay",label:"Geçmiş en yüksek puanın üstünde",dist:score-max}}
function eligibleRecords(level,programCode){
 var d=window.KPSS_DATA_CACHE;if(!d||!Array.isArray(d.records))return null;
 var map=d.program_qualification_map&&d.program_qualification_map[level]||{},codes=(map[programCode]||[]).map(String).filter(function(c){return isEduCode(c,level)});
 if(!codes.length)return[];
 return d.records.filter(function(r){return r.education===level&&Array.isArray(r.qualification_codes)&&Number(r.quota)>0&&r.qualification_codes.some(function(c){return codes.indexOf(String(c))>=0})});
}
function kadroKey(r){return norm(r.institution)+"|"+norm(r.city)+"|"+norm(r.title)}
function build(level,score,programCode,city,title){
 var recs=eligibleRecords(level,programCode);if(recs===null)return{error:"Güncel kılavuz verisi yüklenemedi. Sayfayı yenileyip tekrar dene."};
 var totalElig=recs.length,cityCounts={};
 if(title){var t0=norm(title);recs.forEach(function(r){if(norm(r.title)===t0)cityCounts[r.city]=(cityCounts[r.city]||0)+1})}else recs.forEach(function(r){cityCounts[r.city]=(cityCounts[r.city]||0)+1});
 if(city){var c=norm(city);recs=recs.filter(function(r){return norm(r.city)===c})}
 if(title){var t=norm(title);recs=recs.filter(function(r){return norm(r.title)===t})}
 var idx=histIndex(level),kg=kadroGecmis&&kadroGecmis[level]||null,groups={};
 recs.forEach(function(r){var k=norm(r.title),g=groups[k]||(groups[k]={key:k,title:r.title,quota:0,kadros:[],cities:{}});g.quota+=Number(r.quota)||0;g.cities[r.city]=1;
  var kh=kg&&kg[kadroKey(r)];g.kadros.push({r:r,kh:kh?{min:Number(kh[0]),max:Number(kh[1]),period:kh[3]||""}:null})});
 var out={orta:[],zor:[],kolay:[],yok:[]};
 Object.keys(groups).forEach(function(k){var g=groups[k],h=idx[k],kh=g.kadros.filter(function(x){return x.kh}),range=null,source="";
  if(h){range={min:h.min,max:h.max};source="Unvan bazında · KPSS-"+h.period}
  else if(kh.length){range={min:Math.min.apply(null,kh.map(function(x){return x.kh.min})),max:Math.max.apply(null,kh.map(function(x){return x.kh.max}))};source="Kadro bazında geçmiş sonuç"}
  g.display=h?(function(){var f=null;Object.keys(data[level]||{}).forEach(function(p){(data[level][p]||[]).forEach(function(r){if(norm(r[0])===k)f=r[0]})});return f||tcase(g.title)})():tcase(g.title);
  g.kadros.sort(function(a,b){return (Number(b.r.quota)||0)-(Number(a.r.quota)||0)||String(a.r.institution).localeCompare(String(b.r.institution),"tr")});
  g.cityList=Object.keys(g.cities).sort(function(a,b){return a.localeCompare(b,"tr")});
  if(!range){out.yok.push(g);return}
  g.range=range;g.source=source;g.status=classify(score,range.min,range.max);out[g.status.key].push(g)});
 ["orta","zor","kolay"].forEach(function(s){out[s].sort(function(a,b){return a.status.dist-b.status.dist||b.quota-a.quota||a.display.localeCompare(b.display,"tr")})});
 out.yok.sort(function(a,b){return b.quota-a.quota||a.display.localeCompare(b.display,"tr")});
 return{sections:out,cityCounts:cityCounts,eligibleCount:totalElig,filteredCount:recs.length,groupCount:Object.keys(groups).length,shown:{orta:PAGE,zor:PAGE,kolay:PAGE}}
}
function kadroLine(x,score){var r=x.r,extra="";
 if(x.kh){var s=classify(score,x.kh.min,x.kh.max);extra=' · <span class="'+s.cls+'-txt">geçmiş '+fmt(x.kh.min)+'–'+fmt(x.kh.max)+' ('+s.label.toLowerCase()+')</span>'}
 return '<li>'+esc(tcase(r.institution))+' · '+esc(tcase(r.city))+(r.district&&r.district!=="TÜM İLÇELER"?' / '+esc(tcase(r.district)):'')+' · <b>'+esc(r.quota)+'</b> kadro'+extra+'</li>'}
function card(g,score){var d=score-g.range.min,lines=g.kadros.slice(0,30).map(function(x){return kadroLine(x,score)}).join(""),more=g.kadros.length>30?'<li class="muted">…ve '+(g.kadros.length-30)+' kadro daha</li>':"";
 return '<div class="result"><h3>'+esc(g.display)+'</h3><span class="status '+g.status.cls+'">'+g.status.label+'</span><p class="muted" style="margin:9px 0">2026/2 kılavuzunda <b>'+g.quota+'</b> kontenjan · '+g.kadros.length+' kadro · '+esc(g.cityList.length>4?g.cityList.length+' il':g.cityList.map(tcase).join(", "))+'</p><div class="stats"><div class="stat"><small>Geçmiş en düşük</small><b>'+fmt(g.range.min)+'</b></div><div class="stat"><small>Geçmiş en yüksek</small><b>'+fmt(g.range.max)+'</b></div><div class="stat"><small>Puanın farkı (en düşüğe göre)</small><b>'+(d>=0?"+":"")+fmt(d)+'</b></div></div><p class="muted">'+esc(g.source)+'</p><details><summary>Kadroları göster</summary><ul class="kadro-list">'+lines+more+'</ul></details></div>'}
var SEC=[["orta","Puanın geçmiş puan aralığına denk gelenler"],["zor","Puanın biraz altında kalanlar (zor)"],["kolay","Puanın üstünde kalanlar (rahat)"]];
function render(){
 var out=$("output"),b=state.sections;if(!b)return;var score=b.score,html="<h2>Karşılaştırma sonucu</h2><p class='muted'>Mezuniyet bölümü: <b>"+esc(b.programText)+"</b> · Öğrenim düzeyi: <b>"+esc(names[b.level])+"</b> · Şehir: <b>"+esc(b.city||"Tüm şehirler")+"</b>"+(b.title?" · Unvan: <b>"+esc(b.title)+"</b>":"")+" · KPSS puanı: <b>"+fmt(score)+"</b></p>";
 if(!b.eligibleCount){html+="<p>Bu bölüm için KPSS-2026/2 kılavuzunda eşleşen kadro bulunamadı. Bölümün listede olduğundan ve öğrenim düzeyinin doğru seçildiğinden emin ol.</p>";out.innerHTML=html;return}
 if(!b.filteredCount){var cc=Object.keys(b.cityCounts).sort(function(a,c){return b.cityCounts[c]-b.cityCounts[a]||a.localeCompare(c,"tr")});html+="<p class='notice'><b>"+esc(b.city?b.city+" ilinde":"Seçtiğin filtreyle")+" bölümüne uygun kadro yok.</b> Bölümüne uygun toplam "+b.eligibleCount+" kadro var"+(cc.length?"; bulunduğu iller (dokunup listele):":".")+"</p>";if(cc.length)html+="<div class='chipbar' style='position:static'>"+cc.map(function(c){return "<button type='button' class='fchip' data-city='"+esc(c)+"'>"+esc(tcase(c))+" ("+b.cityCounts[c]+")</button>"}).join("")+"<button type='button' class='fchip on' data-city=''>Tüm şehirleri göster</button></div>";out.innerHTML=html;return}
 var s=b.sections,withHist=s.orta.length+s.zor.length+s.kolay.length;
 html+="<p>Bölümüne uygun <b>"+b.filteredCount+"</b> kadro, <b>"+b.groupCount+"</b> unvan altında bulundu. <b>"+withHist+"</b> unvanın geçmiş puan verisi var, <b>"+s.yok.length+"</b> unvanın yok.</p><p class='notice'>Bölüm eşleşmesi ÖSYM nitelik kodlarına göre yapılır. Cinsiyet, yaş, askerlik, sertifika gibi özel şartlar dahil değildir; tercih etmeden önce ana tercih ekranındaki aday profiliyle ve kılavuzla kontrol et.</p>";
 html+='<div class="chipbar">'+[["hepsi","Tümü",withHist],["orta","Aralıkta",s.orta.length],["zor","Altında",s.zor.length],["kolay","Üstünde",s.kolay.length]].map(function(c){return '<button type="button" class="fchip'+(state.filter===c[0]?' on':'')+'" data-filter="'+c[0]+'">'+c[1]+' ('+c[2]+')</button>'}).join('')+'</div>';
 SEC.forEach(function(x){var arr=s[x[0]];if(!arr.length||(state.filter!=="hepsi"&&state.filter!==x[0]))return;html+="<h3 style='margin-top:18px'>"+x[1]+" ("+arr.length+")</h3>";arr.slice(0,b.shown[x[0]]).forEach(function(g){html+=card(g,score)});if(arr.length>b.shown[x[0]])html+='<button type="button" class="more" data-more="'+x[0]+'">Daha fazla göster ('+(arr.length-b.shown[x[0]])+' unvan)</button>'});
 if(!withHist)html+="<p>Bu bölümün kadrolarında geçmiş puan verisi bulunan unvan yok; puan karşılaştırması yapılamadı. Aşağıdaki unvanlar için yalnızca güncel kontenjan görünüyor.</p>";
 if(s.yok.length){html+="<details style='margin-top:16px'><summary><b>Geçmiş puan verisi olmayan unvanlar ("+s.yok.length+")</b></summary><ul class='kadro-list'>"+s.yok.slice(0,60).map(function(g){return "<li>"+esc(g.display)+" · <b>"+g.quota+"</b> kontenjan · "+g.kadros.length+" kadro</li>"}).join("")+(s.yok.length>60?"<li class='muted'>…ve "+(s.yok.length-60)+" unvan daha</li>":"")+"</ul></details>"}
 html+='<p class="muted" style="margin-top:16px">Geçmiş puanlar: '+esc(periodsText(b.level))+' yerleştirme sonuçlarının unvan bazlı özetidir (aynı unvandaki tüm kurumların en düşük/en yüksek puanı). Belirli bir kurum veya şehir için taban puan anlamına gelmez.</p><p><b>Bu bir olasılık hesabı değildir.</b> Kontenjan, aday tercihleri, nitelik şartları ve başvuranların puan dağılımı dönemden döneme değişir.</p>';
 out.innerHTML=html;
}
function run(){
 var level=$("level").value,title=$("title").value,program=$("program").value,po=$("program").selectedOptions[0],programText=po&&po.value?po.textContent:"",city=$("city").value,raw=String($("score").value||"").trim().replace(",","."),score=Number(raw),out=$("output");
 if(!raw||!Number.isFinite(score)||score<0||score>100){out.innerHTML="<h2>Karşılaştırma sonucu</h2><p>0–100 arasında geçerli bir KPSS puanı gir.</p>";return}
 if(!program){out.innerHTML="<h2>Karşılaştırma sonucu</h2><p>Önce mezuniyet bölümünü seç; uygun kadrolar bölümüne göre bulunur.</p>";return}
 var b=build(level,score,program,city,title);
 if(b.error){out.innerHTML="<h2>Karşılaştırma sonucu</h2><p>"+esc(b.error)+"</p>";return}
 state.filter="hepsi";$("runInfo").textContent=b.filteredCount?b.filteredCount+" kadro bulundu, sonuçlar aşağıda ↓":"Bu filtreyle kadro bulunamadı, ayrıntı aşağıda ↓";b.score=score;b.level=level;b.programText=programText;b.city=city;b.title=title;state.sections=b;render();
 setTimeout(function(){var y=out.getBoundingClientRect().top+window.pageYOffset-8;window.scrollTo({top:y,behavior:"smooth"})},60);
}
$("level").addEventListener("change",function(){titles();programs()});
$("title").addEventListener("change",function(){setTitleLabels($("title").value)});
$("program").addEventListener("change",function(){var o=$("program").selectedOptions[0],v=o&&o.value;$("khProgramPicker").textContent=v?o.textContent:"Mezuniyet bölümünü seçmek için dokun";$("khProgramSelected").textContent=v?"Seçilen bölüm: "+o.textContent:"Henüz bölüm seçilmedi."});
var clear=$("clearTitle");if(clear)clear.addEventListener("click",function(){$("title").value="";setTitleLabels("")});
$("output").addEventListener("click",function(e){var cb=e.target.closest&&e.target.closest("[data-city]");if(cb){var want=norm(cb.dataset.city),sel=$("city");sel.value="";Array.prototype.forEach.call(sel.options,function(o){if(want&&norm(o.value)===want)sel.value=o.value});run();return}var f=e.target.closest&&e.target.closest("[data-filter]");if(f&&state.sections){state.filter=f.dataset.filter;render();return}var m=e.target.closest&&e.target.closest("[data-more]");if(!m||!state.sections)return;state.sections.shown[m.dataset.more]+=PAGE;render()});
$("run").addEventListener("click",run);$("score").addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();run()}});
$("reset").addEventListener("click",function(){$("score").value="";$("city").value="";$("title").value="";setTitleLabels("");$("program").value="";$("khProgramPicker").textContent="Mezuniyet bölümünü seçmek için dokun";$("khProgramSelected").textContent="Henüz bölüm seçilmedi.";state.sections=null;state.filter="hepsi";$("output").innerHTML="<h2>Karşılaştırma sonucu</h2><p class='muted'>Aday bilgilerini doldurduktan sonra sonuçlar burada görüntülenecek.</p>";window.scrollTo({top:0,behavior:"smooth"})});
if(!data){$("output").innerHTML="<h2>Veri yüklenemedi</h2><p>Geçmiş sonuç dosyası okunamadı. Lütfen daha sonra tekrar dene.</p>";$("run").disabled=true}else titles();
/* Varsa kadro bazlı geçmiş sonuçlar (kurum|il|unvan): {lisans:{anahtar:[min,max,yerleşen,dönem]}} */
fetch("data/gecmis-kadro.json",{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(j){kadroGecmis=j}).catch(function(){});
})();
