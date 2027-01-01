(function(){
"use strict";
var input=document.getElementById("khGlobalSearch"),box=document.getElementById("khGlobalSearchResults"),modal=document.getElementById("khPickerModal");
if(!input||!box||!modal)return;
var data=null,items=[],timer=null,selected=null;
function norm(s){return String(s||"").toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim()}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function add(type,title,detail,edu,code,extra){items.push({type:type,title:title,detail:detail||"",edu:edu||"",code:code||"",extra:extra||""})}
function build(d){
 data=d;window.KPSS_DATA_CACHE=window.KPSS_DATA_CACHE||d;items=[];
 var names={lisans:"Lisans",onlisans:"Ön lisans",ortaogretim:"Ortaöğretim"};
 Object.keys(d.catalogs.programs||{}).forEach(function(edu){Object.keys(d.catalogs.programs[edu]||{}).forEach(function(code){add("program",d.catalogs.programs[edu][code],names[edu]+" · Program kodu "+code,edu,code)})});
 Object.keys(d.catalogs.qualifications||{}).forEach(function(edu){Object.keys(d.catalogs.qualifications[edu]||{}).forEach(function(code){add("condition",d.catalogs.qualifications[edu][code],"Nitelik kodu "+code+" · "+names[edu],edu,code)})});
 Object.keys(d.catalogs.special_conditions||{}).forEach(function(code){var desc=d.catalogs.special_conditions[code],n=norm(desc),type=/sertifika|belge|ehliyet|diploma|kurs|operat|ilk yardim|yabanci dil/.test(n)?"certificate":"condition";add(type,desc,"Özel koşul kodu "+code,"",code)});
 var hist=window.VERI&&window.VERI.kayit||{};
 Object.keys(hist).forEach(function(edu){Object.keys(hist[edu]||{}).forEach(function(period){(hist[edu][period]||[]).forEach(function(r){add("profession",r[0],names[edu]+" · Geçmiş yerleştirme "+period,edu,"",r[0])})})});window.dispatchEvent(new Event("kpssCatalogReady"));
 (d.records||[]).forEach(function(r){add("profession",r.title,(r.institution||"")+" · "+(r.city||"")+" · "+names[r.education]+" · "+(r.quota||0)+" kontenjan",r.education,r.program_code,r)});
}
function render(){
 var q=norm(input.value);if(!q){box.innerHTML='<p class="soluk">Bölüm, meslek, sertifika veya şart adı/kodu yaz.</p>';return}
 if(!data){box.innerHTML='<p class="soluk">ÖSYM katalogları yükleniyor…</p>';return}
 var words=q.split(" "),ranked=items.map(function(x){var t=norm(x.title+" "+x.detail+" "+x.code),score=t===q?100:t.indexOf(q)===0?80:t.indexOf(q)>=0?60:0;if(!score&&words.length>1&&words.every(function(w){return t.indexOf(w)>=0}))score=40;return{item:x,score:score}}).filter(function(x){return x.score>0}).sort(function(a,b){return b.score-a.score||a.item.title.localeCompare(b.item.title,"tr")});
 var groups=[["program","Bölümler / mezuniyet programları"],["profession","Meslekler / unvanlar"],["certificate","Sertifika / belge / ehliyet şartları"],["condition","Nitelik ve özel koşullar"]];
 var html="",total=ranked.length;
 groups.forEach(function(g){var arr=ranked.filter(function(x){return x.item.type===g[0]}).slice(0,12);if(!arr.length)return;
 html+='<div class="kh-search-group"><h3>'+g[1]+' ('+arr.length+(ranked.filter(function(x){return x.item.type===g[0]}).length>12?"+":"") +')</h3>';
 arr.forEach(function(x){var a=x.item;html+='<button type="button" class="kh-search-item" data-kh-item="'+items.indexOf(a)+'"><b><span class="kh-search-tag">'+(a.type==="program"?"BÖLÜM":a.type==="profession"?"UNVAN":a.type==="certificate"?"BELGE":"ŞART")+'</span>'+esc(a.title)+'</b><small>'+esc(a.detail)+'</small></button>'});
 html+='</div>'});
 if(!html)html='<p class="soluk">Bu ifadeyle eşleşme bulunamadı. Daha kısa bir kelime veya kod deneyebilirsin.</p>';
 box.innerHTML='<p class="soluk">'+total.toLocaleString("tr-TR")+' eşleşme bulundu; her kategoride en fazla 12 sonuç gösteriliyor.</p>'+html;
}
function choose(x){
 var detail='<div class="kh-search-detail"><b>'+esc(x.title)+'</b><p>'+esc(x.detail)+'</p>';
 if(x.type==="condition"||x.type==="certificate")detail+='<p><b>Önemli:</b> Bu açıklama şartın içeriğini gösterir; adayın bu şartı taşıdığı anlamına gelmez. Kılavuzdaki tam metni ve belge geçerliliğini kontrol et.</p>';
 if(x.type==="program")detail+='<p>Program kodunu ve mezuniyet adını diploma/kılavuz üzerinden doğrula.</p>';
 if(x.type==="profession"&&x.extra&&typeof x.extra==="object")detail+='<p>Tercih kodu: '+esc(x.extra.program_code)+' · Kontenjan: '+esc(x.extra.quota)+'</p>';
 if(x.type==="profession"&&document.getElementById("title")){var lv0=document.getElementById("level");if(lv0&&x.edu&&lv0.value!==x.edu){lv0.value=x.edu;lv0.dispatchEvent(new Event("change",{bubbles:true}))}var t=document.getElementById("title");if(!Array.prototype.some.call(t.options,function(o){return o.value===x.title})){var opt=document.createElement("option");opt.value=x.title;opt.textContent=x.title+" · güncel kılavuz";t.appendChild(opt)}t.value=x.title;t.dispatchEvent(new Event("change",{bubbles:true}));var label=document.getElementById("khTitleSelected");if(label)label.textContent="Seçilen unvan: "+x.title;var picker=document.getElementById("khTitlePicker");if(picker)picker.textContent=x.title;closeModal();return}
 if(x.type==="profession"&&document.getElementById("autoResults")){detail+='<p>Bu unvanla eşleşen güncel kadrolar ana tercih ekranındaki gerçek kadro listesinde kontrol edilir.</p>';}
 if(x.type==="program"&&document.getElementById("program")){var level=document.getElementById("level"),p=document.getElementById("program"),attempt=0;if(level&&x.edu){level.value=x.edu;level.dispatchEvent(new Event("change",{bubbles:true}));}function applySimProgram(){attempt++;var option=Array.prototype.find.call(p.options,function(o){return String(o.value)===String(x.code)});if(option){p.value=String(x.code);p.dispatchEvent(new Event("change",{bubbles:true}));var label=document.getElementById("khProgramSelected");if(label)label.textContent="Seçilen bölüm: "+x.title+" · Program kodu "+x.code;var picker=document.getElementById("khProgramPicker");if(picker)picker.textContent=x.title+" · Program kodu "+x.code;closeModal();return}if(attempt<20)setTimeout(applySimProgram,100);else{var old=box.querySelector(".kh-search-detail");if(old)old.insertAdjacentHTML("beforeend","<p>Bu bölüm seçilen öğrenim düzeyinin kataloğunda bulunamadı.</p>");}}setTimeout(applySimProgram,120)}
 if(x.type==="program"&&document.getElementById("bolum")){var edu=document.getElementById("ogr"),s=document.getElementById("bolumSearch"),b=document.getElementById("bolum"),attempt=0;if(edu&&x.edu&&b){edu.value=x.edu;edu.dispatchEvent(new Event("change",{bubbles:true}));function applyProgram(){attempt++;if(s){s.value="";s.dispatchEvent(new Event("input",{bubbles:true}))}var option=Array.prototype.find.call(b.options,function(o){return String(o.value)===String(x.code)});if(option){b.value=String(x.code);b.dispatchEvent(new Event("change",{bubbles:true}));var info=document.getElementById("bolumSearchInfo");if(info)info.textContent="Seçilen bölüm: "+x.title+" · Program kodu "+x.code;closeModal();b.scrollIntoView({behavior:"smooth",block:"center"});return}if(attempt<20){setTimeout(applyProgram,100)}else{var info=document.getElementById("bolumSearchInfo");if(info)info.textContent="Bu program seçilen öğrenim düzeyinin listesinde bulunamadı. Öğrenim düzeyini ve program kodunu kontrol et.";}}setTimeout(applyProgram,100)}}
 if((x.type==="condition"||x.type==="certificate")&&document.getElementById("ekKosulKodlari")){var el=document.getElementById("ekKosulKodlari");detail+='<p>İlgili kod: <b>'+esc(x.code)+'</b>. Kodu yalnızca şartı gerçekten karşılıyorsan aday profiline kendin ekle.</p>';var field=document.getElementById("ekKosulKodlari");field.scrollIntoView({behavior:"smooth",block:"center"});}
 if(x.type==="program"&&!document.getElementById("bolum")&&!document.getElementById("program"))detail+='<p><a href="./?ara='+encodeURIComponent(x.title)+'">Ana tercih ekranında bu bölümü aç →</a></p>';
 if(x.type==="profession"&&!document.getElementById("title"))detail+='<p><a href="./?ara='+encodeURIComponent(x.title)+'">Ana tercih ekranında bu unvanı ara →</a></p>';
 detail+='</div>';var old=box.querySelector(".kh-search-detail");if(old)old.remove();box.insertAdjacentHTML("beforeend",detail);
}
function openModal(){modal.classList.add("open");modal.setAttribute("aria-hidden","false");document.body.classList.add("kh-modal-lock");input.value="";box.innerHTML="<p>Aramak istediğin bölüm, meslek, sertifika veya kodu yaz.</p>";input.focus();render()}
function closeModal(){modal.classList.remove("open");modal.setAttribute("aria-hidden","true");document.body.classList.remove("kh-modal-lock")}
document.querySelectorAll("[data-kh-open]").forEach(function(b){b.addEventListener("click",openModal)});
modal.querySelectorAll("[data-kh-close]").forEach(function(b){b.addEventListener("click",closeModal)});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&modal.classList.contains("open"))closeModal()});
input.addEventListener("input",function(){clearTimeout(timer);timer=setTimeout(render,90)});
box.addEventListener("click",function(e){var b=e.target.closest("[data-kh-item]");if(!b)return;var x=items[Number(b.dataset.khItem)];if(x)choose(x)});
fetch("data/kilavuz-2026-2.json",{cache:"no-store"}).then(function(r){if(!r.ok)throw Error("catalog");return r.json()}).then(build).then(render).catch(function(){box.innerHTML='<p class="soluk">ÖSYM bölüm ve koşul kataloğu yüklenemedi. Ana tercih ekranındaki bölüm listesi ve kılavuz bağlantılarını kullan.</p>'});
var params=new URLSearchParams(location.search),prefill=params.get("ara");if(prefill){input.value=prefill;setTimeout(render,300)}
})();

/* Dönem uyarısı yalnızca yazıldığı kılavuz için geçerlidir; robot yeni döneme geçince gizlenir. */
(function(){var u=document.getElementById("khDonem"),n=0;if(!u)return;var t=setInterval(function(){var d=window.KPSS_DATA_CACHE;if(d&&d.period){if(d.period!==u.dataset.period)u.hidden=true;clearInterval(t)}else if(++n>60)clearInterval(t)},500)})();
