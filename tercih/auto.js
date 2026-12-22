(function(){
"use strict";
var $=function(id){return document.getElementById(id)},chosen=[],review=[],excluded=[],catalogs={};
var dataPromise=fetch("data/kilavuz-2026-2.json",{cache:"no-store"}).then(function(r){if(!r.ok)throw Error("ÖSYM kadro verisi okunamadı (HTTP "+r.status+").");return r.json()}).then(function(d){catalogs=d.catalogs||{};window.KPSS_DATA_CACHE=d;window.KPSS_PROGRAM_MAP=d.program_qualification_map||{};refreshPrograms();updateRelevantQuestions();return d}).catch(function(e){window.KPSS_DATA_ERROR=e.message;return null});
var questionState={records:[],codes:[],labels:[]};
function fieldWrap(id){var el=$(id);return el&&(el.closest("#s1 .grid>div")||el.closest(".wizard-step-fields>div"))}
function setFieldVisible(id,visible){var w=fieldWrap(id);if(w)w.hidden=!visible}
function selectedTargetRows(){
 var edu=$("ogr").value,selected=$("bolum").value,name=selected==="__manual__"?$("bolumManual").value.trim():"",manual=codesOf($("nitelik").value);
 if(!edu)return [];
 var resolved=resolveProgramCodes(edu,name,manual,selected),codes=resolved.codes.slice();
 if(!codes.length)return [];
 return (window.KPSS_DATA_CACHE&&window.KPSS_DATA_CACHE.records||[]).filter(function(r){
  if(r.education!==edu||!Array.isArray(r.qualification_codes))return false;
  return r.qualification_codes.some(function(c){return isEduCode(String(c),edu)&&codes.indexOf(String(c))>=0});
 });
}
function updateRelevantQuestions(){
 var data=window.KPSS_DATA_CACHE,edu=$("ogr").value;
 if(!data||!edu){["cinsiyet","yas","vatandas","askerlik","guvenlik","ehliyetSiniflari","ehliyetYil","vardiya","seyahat"].forEach(function(id){setFieldVisible(id,false)});var c=$("certWrap");if(c)c.hidden=true;var d=$("dynamicCodeChecks");if(d)d.innerHTML="";var n=$("noteWrap");if(n)n.hidden=true;return;}
 var rows=selectedTargetRows(),codes={},descs=data.catalogs&&data.catalogs.special_conditions||{},qual=(data.catalogs&&data.catalogs.qualifications&&data.catalogs.qualifications[edu])||{};
 rows.forEach(function(r){(r.qualification_codes||[]).forEach(function(c){if(!isEduCode(String(c),edu))codes[String(c)]=1})});
 var keys=Object.keys(codes),texts=keys.map(function(c){return norm(descs[c]||qual[c]||"")}),all=texts.join(" ");
 var needs={
  cinsiyet:keys.some(function(c){return c==="1101"||c==="1103"})||all.indexOf("cinsiyet")>=0,
  yas:all.indexOf("yas")>=0&&/\d/.test(texts.join(" ")),
  vatandas:all.indexOf("vatandasi")>=0||all.indexOf("vatandas olmak")>=0,
  askerlik:all.indexOf("askerlik")>=0,
  guvenlik:keys.some(function(c){return ["6551","7303","7304","7774"].indexOf(c)>=0})||all.indexOf("guvenlik gorevlisi kimlik")>=0,
  ehliyetSiniflari:keys.some(function(c){return /^65(0[1-9]|1[0-7])$/.test(c)})||all.indexOf("surucu belgesi")>=0,
  ehliyetYil:keys.indexOf("6519")>=0||all.indexOf("en az 5 yildir sahip olmak")>=0,
  vardiya:keys.indexOf("7300")>=0||all.indexOf("vardiya")>=0||all.indexOf("nobet")>=0,
  seyahat:keys.indexOf("7257")>=0||all.indexOf("seyahate")>=0||all.indexOf("arazide calismaya")>=0
 };
 Object.keys(needs).forEach(function(id){setFieldVisible(id,needs[id])});
 var certMap={b:["6506"],d:["6514"],de:["6517"],src:[],guv:["6551"],op:[],ilk:[],itfaiye:["7307","7359","7776"],bil:["6225"],asc:["6205","7353"],dog:["6251"],kal:["6297"],yd:[]};
 document.querySelectorAll("#sert label").forEach(function(label){
  var input=label.querySelector("input[data-s]"),key=input&&input.dataset.s,related=certMap[key]||[];
  var visible=related.some(function(c){return !!codes[c]});
  if(["op","ilk","src","yd"].indexOf(key)>=0)visible=keys.some(function(c){var t=norm(descs[c]||qual[c]||"");return key==="op"?t.indexOf("operator belgesi")>=0:key==="ilk"?t.indexOf("ilk yardim")>=0:key==="src"?t.indexOf("src")>=0:t.indexOf("yabanci dil")>=0||/^69\d\d$/.test(c)||/^70\d\d$/.test(c)||/^71\d\d$/.test(c)});
  label.hidden=!visible;
 });
 var certWrap=$("certWrap");if(certWrap)certWrap.hidden=!Array.prototype.some.call(document.querySelectorAll("#sert label"),function(x){return !x.hidden});
 var dynamic=$("dynamicCodeChecks"),manualCodes=[];
 keys.forEach(function(c){var t=norm(descs[c]||qual[c]||"");if(!t)return;
  var recognized=(c==="1101"||c==="1103"||c==="7300"||c==="7257"||c==="6519"||c==="6551"||/^65(0[1-9]|1[0-7])$/.test(c)||["6205","6225","6251","6297"].indexOf(c)>=0||t.indexOf("askerlik")>=0||t.indexOf("vatandas")>=0||t.indexOf("cinsiyet")>=0||t.indexOf("yas")>=0||t.indexOf("guvenlik gorevlisi kimlik")>=0||t.indexOf("vardiya")>=0||t.indexOf("seyahate")>=0||t.indexOf("arazide")>=0);
  if(!recognized&&!(Number(c)>=7300&&Number(c)<=7399&&c!=="7300"))manualCodes.push({code:c,desc:descs[c]||qual[c]});
 });
 var manualOnly=keys.filter(function(c){return Number(c)>=7300&&Number(c)<=7399&&c!=="7300"}).map(function(c){return{code:c,desc:descs[c]||qual[c]||"Özel koşul açıklaması bulunamadı."}});
 if(dynamic){
  var otherHtml=manualCodes.length?'<p class="soluk"><b>Bu bölüm/programla eşleşen diğer özel şartlar</b><br>Yalnızca aşağıdaki şartları gerçekten taşıyorsan işaretle.</p>'+manualCodes.map(function(x){return '<label class="dynamic-code-option"><input type="checkbox" data-dynamic-code="'+esc(x.code)+'"> <b>'+esc(x.code)+'</b> — '+esc(x.desc)+'</label>'}).join(""):"";
  var manualHtml=manualOnly.length?'<div class="uyari"><b>ÖSYM kılavuzundan elle kontrol edilmesi gereken kurum/meslek şartları</b>'+manualOnly.map(function(x){return '<p><b>'+esc(x.code)+'</b> — '+esc(x.desc)+'</p>'}).join("")+'</div>':"";
  dynamic.innerHTML=otherHtml+manualHtml;
 }
 var noteWrap=$("noteWrap");if(noteWrap)noteWrap.hidden=!manualCodes.length&&!keys.some(function(c){return Number(c)>=7300&&Number(c)<=7399&&c!=="7300"});
 var info=$("relevantQuestions");
 if(info)info.innerHTML=rows.length?'<b>'+rows.length+' eşleşen kadro satırında</b> gerekli olabilecek sorular belirlendi. Yalnızca bu kadroların nitelik/özel koşullarında geçen alanlar gösterilir. Başka bir bölüm seçersen sorular yeniden düzenlenir.':"Bu bölüm için kılavuzda eşleşen kadro bulunamadı. Bölüm/program kodunu kontrol et; eşleşme olmadan ilgisiz sorular gösterilmeyecek.";
 questionState={records:rows,codes:keys,labels:manualCodes};
}
function refreshPrograms(){
 var list=$("bolum"),edu=$("ogr").value;if(!list)return;
 var table=(catalogs.programs&&catalogs.programs[edu])||{},keys=Object.keys(table).sort(function(a,b){return norm(table[a]).localeCompare(norm(table[b]))});
 list.dataset.programOptions=JSON.stringify(keys.map(function(code){return{code:code,name:table[code]}}));
 filterPrograms();
 $("bolumManualWrap").hidden=true;$("bolumManual").value="";
}
function filterPrograms(){
 var list=$("bolum"),search=$("bolumSearch"),info=$("bolumSearchInfo");if(!list)return;
 var all=[];try{all=JSON.parse(list.dataset.programOptions||"[]")}catch(e){}
 var q=norm(search?search.value:"");var current=list.value;
 var matches=all.filter(function(x){return !q||norm(x.name).indexOf(q)>=0||String(x.code).indexOf(q)>=0});
 list.innerHTML=(q?'<option value="">'+(matches.length?"Eşleşen bölümü seç":"Eşleşen bölüm bulunamadı")+"</option>":'<option value="">Önce öğrenim düzeyini seç / bölüm seç</option>')+
  matches.map(function(x){return '<option value="'+esc(x.code)+'"'+(x.code===current?" selected":"")+'>'+esc(x.name)+" · "+esc(x.code)+"</option>"}).join("")+
  '<option value="__manual__">Listede yok – bölümümü kendim yazacağım</option>';
 if(current&&matches.some(function(x){return x.code===current}))list.value=current;
 if(info)info.textContent=q?(matches.length?matches.length+" bölüm eşleşti. Listeden doğru programı seç.":"Eşleşme yok. Bölümün listede yoksa alttaki kendim yazacağım seçeneğini kullan."):"Bölüm adını arama kutusuna yaz; yalnızca eşleşen ÖSYM programları gösterilsin.";
}

function norm(s){return String(s||"").toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim()}
function codesOf(s){return (String(s||"").match(/\b\d{4}\b/g)||[]).filter(function(v,i,a){return a.indexOf(v)===i})}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function isEduCode(code,edu){var n=Number(code);return edu==="ortaogretim"?n>=2000&&n<=2999:edu==="onlisans"?n>=3000&&n<=3999:edu==="lisans"?n>=4000&&n<=4999:false}
function eduName(k){return{ortaogretim:"Ortaöğretim",onlisans:"Ön lisans",lisans:"Lisans"}[k]||k}
function historicalLevel(x){
 var raw=String($("puan").value||"").trim().replace(",", "."),point=Number(raw);
 if(!raw||!Number.isFinite(point)||point<0||point>100)return "veriYok";
 var history=(window.VERI&&window.VERI.kayit&&window.VERI.kayit[$("ogr").value])||{},periods=Object.keys(history).sort().reverse(),title=norm(x.r.title);
 for(var i=0;i<periods.length;i++){
  var row=(history[periods[i]]||[]).find(function(z){return norm(z[0])===title});
  if(row){if(point<Number(row[2]))return "zor";if(point<=Number(row[3]))return "orta";return "kolay";}
 }
 return "veriYok";
}
function preferencePlan(){
 var values=["bolum1","bolum2","bolum3"].map(function(id){return Math.max(0,Math.min(30,parseInt($(id).value,10)||0))});
 var total=values.reduce(function(s,n){return s+n},0),mode=$("riskSirasi").value;
 var sequence={zor_kolay:["zor","orta","kolay"],kolay_zor:["kolay","orta","zor"],hepsi_zor:["zor","zor","zor"],hepsi_orta:["orta","orta","orta"],hepsi_kolay:["kolay","kolay","kolay"]}[mode]||["zor","orta","kolay"];
 return{values:values,total:total,sequence:sequence,mode:mode};
}
function resolveProgramCodes(edu,name,manual,selectedCode){
 var found=manual.filter(function(c){return isEduCode(c,edu)}),programTable=(catalogs.programs&&catalogs.programs[edu])||{},cross=(window.KPSS_PROGRAM_MAP&&window.KPSS_PROGRAM_MAP[edu])||{},needle=norm(name),matched=[];
 if(selectedCode&&selectedCode!=="__manual__"&&programTable[selectedCode])matched.push(selectedCode);
 if(needle&&!matched.length){
  Object.keys(programTable).forEach(function(code){
   var candidate=norm(programTable[code]),label=norm(programTable[code].split(/\d/)[0]);
   if(candidate===needle||candidate.indexOf(needle)>=0||needle.indexOf(candidate)>=0||(label.length>=4&&(needle.indexOf(label)>=0||label.indexOf(needle)>=0)))matched.push(code);
  });
 }
 matched.forEach(function(programCode){
  (cross[programCode]||[]).forEach(function(qualificationCode){if(found.indexOf(qualificationCode)<0)found.push(qualificationCode)});
 });
 manual.forEach(function(code){
  if(!isEduCode(code,edu)&&(cross[code]||[]).length)(cross[code]||[]).forEach(function(q){if(found.indexOf(q)<0)found.push(q)});
 });
 return{codes:found,programCodes:matched};
}
function profileCodes(p){
 var manual=codesOf(p.ekKosulKodlari),auto=[],checked=Array.prototype.slice.call(document.querySelectorAll("#sert input[data-s]:checked")).map(function(x){return x.dataset.s});
 function add(c){if(auto.indexOf(c)<0)auto.push(c)}
 var classes=checked.filter(function(x){return ["m","a1","a2","a","b1","b","be","c1","c1e","c","ce","d1","d1e","d","de","f","g"].indexOf(x)>=0});
 String(p.ehliyetSiniflari||"").toLowerCase().split(/[,; ]+/).forEach(function(x){x=x.trim();if(x&&classes.indexOf(x)<0)classes.push(x)});
 if(p.guvenlik==="silahsiz"||p.guvenlik==="silahli")add("6551");
 Object.keys(catalogs.special_conditions||{}).forEach(function(code){
  var desc=String(catalogs.special_conditions[code]||""),t=norm(desc);
  var driver=desc.match(/\b(M|A1|A2|A|B1|B|BE|C1|C1E|C|CE|D1|D1E|D|DE|F|G)\s*Sınıfı\s*Sürücü\s*Belgesi/i);
  if(driver&&classes.indexOf(driver[1].toLowerCase())>=0)add(code);
  if(t.indexOf("en az 5 yildir sahip olmak")>=0&&p.ehliyetYil==="evet")add(code);
  if(t.indexOf("src")>=0&&checked.indexOf("src")>=0)add(code);
  if(t.indexOf("ozel guvenlik gorevlisi kimlik karti")>=0&&checked.indexOf("guv")>=0)add(code);
  if(t.indexOf("is makinesi operator")>=0&&checked.indexOf("op")>=0)add(code);
  if(t.indexOf("ilk yardim")>=0&&checked.indexOf("ilk")>=0)add(code);
  if(t.indexOf("itfaiye")>=0&&checked.indexOf("itfaiye")>=0)add(code);
  if(t.indexOf("bilgisayar isletmenligi")>=0&&checked.indexOf("bil")>=0)add(code);
  if(t.indexOf("ascilik sertifikasi")>=0&&checked.indexOf("asc")>=0)add(code);
  if(t.indexOf("dogalgaz kalorifer atesciligi")>=0){if(checked.indexOf("dog")>=0)add(code)}
  else if(t.indexOf("kalorifer atesciligi")>=0&&checked.indexOf("kal")>=0)add(code);
 });
 if(checked.indexOf("b")>=0)add("6506");
 if(checked.indexOf("bil")>=0)add("6225");
 return{manual:manual,auto:auto,checked:checked,classes:classes};
}
function evaluateCode(code,p,ctx){
 var desc=(catalogs.special_conditions&&catalogs.special_conditions[code])||
          (catalogs.qualifications&&catalogs.qualifications[p.ogr]&&catalogs.qualifications[p.ogr][code])||"";
 var t=norm(desc),age=Number(p.yas);
 if(/^73\d\d$/.test(code)&&code!=="7300")return{state:"unknown",why:"Bu 73xx kodu ayrıntılı özel başvuru koşulu içerir; tüm alt şartlar otomatik doğrulanamıyor.",desc:desc};
 if(code==="7300"){
  if(!p.vardiya)return{state:"unknown",why:"Vardiyalı çalışma şartı için yanıt verilmedi.",desc:desc};
  return{state:p.vardiya==="evet"?"yes":"no",why:"Vardiyalı çalışma şartı karşılaştırıldı.",desc:desc};
 }
 if(ctx.auto.indexOf(code)>=0){
  if(code==="6551"&&p.guvenlik==="yok")return{state:"no",why:"Özel güvenlik kimlik kartı bulunmadığı belirtildi.",desc:desc};
  return{state:"yes",why:"Profildeki bilgiyle eşleşti.",desc:desc};
 }
 if(code==="1101"||t.indexOf("erkek")>=0&&t.indexOf("cinsiyet")>=0){
  if(!p.cinsiyet)return{state:"unknown",why:"Cinsiyet bilgisi belirtilmedi.",desc:desc};
  return{state:p.cinsiyet==="erkek"?"yes":"no",why:p.cinsiyet==="erkek"?"Cinsiyet koşulu eşleşti.":"Bu kadro erkek aday koşulu içeriyor.",desc:desc};
 }
 if(code==="1103"||t.indexOf("kadin")>=0&&t.indexOf("cinsiyet")>=0){
  if(!p.cinsiyet)return{state:"unknown",why:"Cinsiyet bilgisi belirtilmedi.",desc:desc};
  return{state:p.cinsiyet==="kadin"?"yes":"no",why:p.cinsiyet==="kadin"?"Cinsiyet koşulu eşleşti.":"Bu kadro kadın aday koşulu içeriyor.",desc:desc};
 }
 if(t.indexOf("vatandasi")>=0||t.indexOf("vatandas olmak")>=0){
  if(!p.vatandas)return{state:"unknown",why:"Vatandaşlık bilgisi belirtilmedi.",desc:desc};
  return{state:p.vatandas==="evet"?"yes":"no",why:p.vatandas==="evet"?"Vatandaşlık koşulu eşleşti.":"Vatandaşlık koşulu karşılanmıyor.",desc:desc};
 }
 if(t.indexOf("yas")>=0&&/\d/.test(desc)){
  var inclusive=desc.match(/(\d{1,2})\s*yaşından\s*büyük\s*olmamak/i);
  var m=desc.match(/(\d{1,2})\s*yaşını\s*doldurmamış/i)||desc.match(/(\d{1,2})\s*yaşından\s*gün\s*almamış/i);
  var min=desc.match(/en az\s*(\d{1,2})\s*yaş/i)||desc.match(/(\d{1,2})\s*yaşını\s*doldurmuş/i);
  if(!p.yas)return{state:"unknown",why:"Yaş sınırı var; adayın yaşı belirtilmedi.",desc:desc};
  if(m)return{state:age<Number(m[1])?"yes":"no",why:age<Number(m[1])?"Yaş koşulu eşleşti.":"Yaş sınırı karşılanmıyor.",desc:desc};
  if(inclusive)return{state:age<=Number(inclusive[1])?"yes":"no",why:age<=Number(inclusive[1])?"Azami yaş koşulu eşleşti.":"Azami yaş sınırı karşılanmıyor.",desc:desc};
  if(min)return{state:age>=Number(min[1])?"yes":"no",why:age>=Number(min[1])?"Asgari yaş koşulu eşleşti.":"Asgari yaş koşulu karşılanmıyor.",desc:desc};
 }
 if(t.indexOf("askerlik")>=0){
  if(!p.askerlik)return{state:"unknown",why:"Askerlik bilgisi belirtilmedi.",desc:desc};
  if(t.indexOf("yapmis")>=0){var militaryOK=t.indexOf("muaf")>=0?(p.askerlik==="yapildi"||p.askerlik==="muaf"):p.askerlik==="yapildi";return{state:militaryOK?"yes":"no",why:"Askerlik şartı aday bilgisiyle karşılaştırıldı.",desc:desc};}
  if(t.indexOf("ilisigi bulunmamak")>=0||t.indexOf("ilisigi olmamak")>=0)return{state:(p.askerlik==="yapildi"||p.askerlik==="muaf"||p.askerlik==="tecilli")?"yes":"no",why:"Askerlikle ilişik şartı aday bilgisiyle karşılaştırıldı.",desc:desc};
 }
 if(t.indexOf("vardiya")>=0||t.indexOf("nobet")>=0||t.indexOf("gece calismasi")>=0){
  if(!p.vardiya)return{state:"unknown",why:"Vardiyalı çalışma tercihi belirtilmedi.",desc:desc};
  return{state:p.vardiya==="evet"?"yes":"no",why:"Vardiyalı çalışma şartı karşılaştırıldı.",desc:desc};
 }
 if(t.indexOf("seyahat")>=0||t.indexOf("arazi")>=0||t.indexOf("saha calismasi")>=0){
  if(!p.seyahat)return{state:"unknown",why:"Seyahat/arazi çalışma tercihi belirtilmedi.",desc:desc};
  return{state:p.seyahat==="evet"?"yes":"no",why:"Seyahat/arazi çalışma şartı karşılaştırıldı.",desc:desc};
 }
 if(t.indexOf("ozel guvenlik kimlik")>=0||t.indexOf("guvenlik gorevlisi kimlik")>=0){
  if(!p.guvenlik||p.guvenlik==="yok")return{state:p.guvenlik==="yok"?"no":"unknown",why:"Özel güvenlik kimlik kartı bilgisi eksik veya yok.",desc:desc};
  if(t.indexOf("silahli")>=0&&p.guvenlik!=="silahli")return{state:"no",why:"Silahlı kimlik kartı şartı karşılanmıyor.",desc:desc};
  return{state:"yes",why:"Özel güvenlik kimlik kartı bilgisi eşleşti.",desc:desc};
 }
 var driver=desc.match(/\b(M|A1|A2|A|B1|B|BE|C1E|C1|C|CE|D1E|D1|D|DE|F|G)\s*Sınıfı\s*Sürücü\s*Belgesi/i);
 if(driver){if(!ctx.classes.length)return{state:"unknown",why:"Sürücü belgesi sınıfı bilgisi belirtilmedi.",desc:desc};var hasClass=ctx.classes.indexOf(driver[1].toLowerCase())>=0;return{state:hasClass?"yes":"no",why:hasClass?"İstenen sürücü belgesi sınıfı mevcut.":"İstenen sürücü belgesi sınıfı profilde bulunmuyor.",desc:desc};}
 if(t.indexOf("en az 5 yildir")>=0&&t.indexOf("surucu belgesi")>=0){if(!p.ehliyetYil)return{state:"unknown",why:"Ehliyet sahiplik süresi belirtilmedi.",desc:desc};return{state:p.ehliyetYil==="evet"?"yes":"no",why:"Ehliyet sahiplik süresi karşılaştırıldı.",desc:desc};}
 if(t.indexOf("src")>=0&&ctx.checked.indexOf("src")>=0)return{state:"yes",why:"SRC belgesi bildirildi.",desc:desc};
 if(t.indexOf("is makinesi operator")>=0&&ctx.checked.indexOf("op")>=0)return{state:"yes",why:"İş makinesi operatör belgesi bildirildi.",desc:desc};
 if(t.indexOf("ilk yardim")>=0)return{state:ctx.checked.indexOf("ilk")>=0?"yes":"unknown",why:"İlk yardım belgesi kontrolü.",desc:desc};
 if(t.indexOf("itfaiye")>=0)return{state:ctx.checked.indexOf("itfaiye")>=0?"yes":"unknown",why:"İtfaiye belgesi kontrolü.",desc:desc};
 if(t.indexOf("ascilik sertifikasi")>=0)return{state:ctx.checked.indexOf("asc")>=0?"yes":"unknown",why:"Aşçılık sertifikası kontrolü.",desc:desc};
 if(t.indexOf("dogalgaz kalorifer atesciligi")>=0)return{state:ctx.checked.indexOf("dog")>=0?"yes":"unknown",why:"Doğalgaz kalorifer ateşçiliği sertifikası kontrolü.",desc:desc};
 if(t.indexOf("kalorifer atesciligi")>=0)return{state:ctx.checked.indexOf("kal")>=0?"yes":"unknown",why:"Kalorifer ateşçiliği sertifikası kontrolü.",desc:desc};
 if(t.indexOf("b sinifi surucu")>=0||t.indexOf("b sinif")>=0&&t.indexOf("surucu")>=0){
  return{state:ctx.auto.indexOf("6506")>=0?"yes":"unknown",why:"B sınıfı sürücü belgesi kontrolü.",desc:desc};
 }
 if(t.indexOf("bilgisayar isletmen")>=0||t.indexOf("meb onayli")>=0&&t.indexOf("bilgisayar")>=0){
  return{state:ctx.auto.indexOf("6225")>=0?"yes":"unknown",why:"MEB onaylı bilgisayar sertifikası kontrolü.",desc:desc};
 }
 if(ctx.manual.indexOf(code)>=0)return{state:"yes",why:"Aday bu kodu karşıladığını beyan etti; kod açıklamasında otomatik doğrulanabilen bir profil şartı bulunmadı.",desc:desc};
 return{state:"unknown",why:desc?"Bu koşul profil alanlarından otomatik doğrulanamadı.":"ÖSYM kod açıklaması veri kataloğunda bulunamadı; kılavuzdan kontrol edilmeli.",desc:desc};
}
function codeInfo(code,p,ctx){return{code:code,result:evaluateCode(code,p,ctx)}}
function card(x,i,mode){
 var r=x.r,desc=x.extra.map(function(c){var z=x.checks[c];return '<li><b>'+esc(c)+'</b>: '+esc(z.result.desc||z.result.why)+' <span class="soluk">('+esc(z.result.why)+')</span></li>'}).join("");
 var status=mode==="eligible"?"Profil bilgileriyle doğrulanabildi.":mode==="excluded"?"Profil bilgileriyle uyuşmuyor.":"Aday bilgisi eksik veya otomatik doğrulanamıyor.";
 var number=String(i+1).padStart(2,"0");
 return '<article class="auto-card osym-pref"><div class="osym-pref-top"><span class="osym-pref-label">TERCİH SIRASI</span><strong class="osym-pref-number">'+number+'</strong><span class="osym-pref-code-label">ÖSYM TERCİH KODU</span><code class="osym-pref-code">'+esc(r.program_code)+'</code></div><div class="osym-pref-body"><div class="osym-pref-title"><span>'+esc(r.institution)+'</span><h3>'+esc(r.title)+'</h3></div><div class="osym-pref-facts"><div><small>ŞEHİR</small><b>'+esc(r.city)+(r.district?" / "+esc(r.district):"")+'</b></div><div><small>KONTENJAN</small><b>'+Number(r.quota)+' kişi</b></div><div><small>İSTİHDAM</small><b>'+esc(r.employment_type||"-")+'</b></div></div><details class="osym-pref-details"><summary>Kadro ve nitelik ayrıntılarını görüntüle</summary><div class="osym-pref-detail-content"><p><b>Kurum:</b> '+esc(r.institution)+'</p><p><b>Teşkilat:</b> '+esc(r.organization||"-")+'</p><p><b>Eşleşen öğrenim kodu:</b> '+esc(x.hit.join(", "))+'</p><p><b>Diğer özel koşul kodları:</b> '+esc(x.extra.join(", ")||"Yok")+'</p><div class="auto-warn"><b>'+status+'</b>'+(desc?'<ul>'+desc+'</ul>':"")+'</div></div></details>'+(mode==="eligible"?'<div class="auto-order"><button data-move="up" data-i="'+i+'" '+(i===0?"disabled":"")+'>↑ Yukarı</button><button data-move="down" data-i="'+i+'" '+(i===chosen.length-1?"disabled":"")+'>↓ Aşağı</button><button data-remove="'+i+'">Listeden çıkar</button></div>':"")+'</div></article>';
}
function render(){
 var out="",lastSection=-1;
 chosen.forEach(function(x,i){
  if(x.section!==lastSection){var plan=preferencePlan(),labels={zor:"Zor · geçmiş puan aralığının altında",orta:"Orta · geçmiş puan aralığında",kolay:"Kolay · geçmiş puan aralığının üstünde"};out+='<section class="auto-group"><h3>'+ (x.section+1)+'. Bölüm — '+labels[x.level]+'</h3><p class="soluk">'+plan.values[x.section]+' tercih hedefi</p></section>';lastSection=x.section;}
  out+=card(x,i,"eligible");
 });
 if(review.length)out+='<h3>Ek koşul bilgisi eksik / inceleme gerekli</h3><p class="soluk">Bunlar doğrulanmış tercih önerisi değildir. Her kodun ÖSYM açıklamasını kontrol et.</p>'+review.map(function(x,i){return card(x,i,"review")}).join("");
 if(excluded.length)out+='<h3>Profil koşuluyla uyuşmayan kadrolar</h3>'+excluded.slice(0,15).map(function(x,i){return card(x,i,"excluded")}).join("");
 if(chosen.length)out='<div class="osym-list-heading"><div><span>KPSS-2026/2</span><h3>ÖSYM tercih listesi</h3><p>Tercih sıralamanı yukarı ve aşağı butonlarıyla düzenleyebilirsin.</p></div><strong>'+chosen.length+' <small>tercih</small></strong></div>'+out;
 $("autoResults").innerHTML=out||'<p class="soluk">Bu profile göre doğrulanabilir kadro bulunamadı. Mezuniyet programı ve aday koşullarını kontrol et.</p>';
}
function showInputError(ids,message){
 $("autoKpss").style.display="block";
 document.querySelectorAll("#s1 .input-error,#autoKpss .input-error").forEach(function(el){el.classList.remove("input-error");el.removeAttribute("aria-invalid")});
 document.querySelectorAll("#s1 .input-error-label,#autoKpss .input-error-label").forEach(function(el){el.classList.remove("input-error-label")});
 var first=null;(Array.isArray(ids)?ids:[ids]).forEach(function(id){var el=$(id);if(el){el.classList.add("input-error");el.setAttribute("aria-invalid","true");if(!first)first=el;var label=document.querySelector('label[for="'+id+'"]');if(label)label.classList.add("input-error-label")}});
 $("autoSummary").innerHTML='<div class="validation-alert" role="alert" aria-live="assertive"><strong>⚠️ Eksik veya hatalı bilgi!</strong><p>'+esc(message)+'</p><p>Lütfen kırmızı ile işaretlenen alanı düzeltip tekrar deneyin.</p></div>';
 if(first){first.scrollIntoView({behavior:"smooth",block:"center"});first.focus({preventScroll:true})}
}
function clearInputErrors(){document.querySelectorAll("#autoKpss .input-error").forEach(function(el){el.classList.remove("input-error");el.removeAttribute("aria-invalid")});document.querySelectorAll("#autoKpss .input-error-label").forEach(function(el){el.classList.remove("input-error-label")});var a=$("autoSummary");if(a&&a.querySelector(".validation-alert"))a.textContent="";}
function build(){
 chosen=[];review=[];excluded=[];clearInputErrors();
 var edu=$("ogr").value,selectedProgram=$("bolum").value,name=selectedProgram==="__manual__"?$("bolumManual").value.trim():"",manual=codesOf($("nitelik").value),wanted=String($("il").value||"").split(",").map(norm).filter(Boolean),plan=preferencePlan(),limit=30;
 if(!edu){showInputError("ogr","Öğrenim düzeyini seçmedin. Ortaöğretim, ön lisans veya lisans seçeneklerinden birini seç.");return}
 if(plan.total!==30){showInputError(["bolum1","bolum2","bolum3"],"Üç bölümün tercih sayıları toplamı 30 olmalı. Şu an toplam: "+plan.total+". Sayıları düzelterek toplamı 30 yap.");return}
 var scoreRaw=String($("puan").value||"").trim(),scoreValue=Number(scoreRaw.replace(",", "."));if(!scoreRaw||!Number.isFinite(scoreValue)||scoreValue<0||scoreValue>100){showInputError("puan","Geçerli bir KPSS puanı girmedin. 0 ile 100 arasında puan yaz.");return}
 if((!selectedProgram||selectedProgram==="__manual__"&&!name)&&!manual.length){showInputError(selectedProgram==="__manual__"?"bolumManual":"bolum","Mezuniyet programını seçmedin. Listeden bölümünü seç; listede yoksa “Bölümümü kendim yazacağım” seçeneğini seçip bölüm adını yaz.");return}
 $("autoKpss").style.display="block";$("autoSummary").textContent="ÖSYM kadroları ve aday koşulları taranıyor…";
 dataPromise.then(function(d){
  if(!d)throw Error(window.KPSS_DATA_ERROR||"ÖSYM kadro verisi okunamadı.");
  if(d.period!=="2026/2"||!Array.isArray(d.records)||d.structured_positions_ready!==true||Number(d.record_count)!==d.records.length)throw Error("ÖSYM kılavuz verisi doğrulanamadı; güvenli tercih listesi oluşturulmadı.");
  catalogs=d.catalogs||{};window.KPSS_PROGRAM_MAP=d.program_qualification_map||{};
  var dynamicCodes=Array.prototype.slice.call(document.querySelectorAll("[data-dynamic-code]:checked")).map(function(x){return x.dataset.dynamicCode});var p={ogr:edu,ekKosulKodlari:[$("ekKosulKodlari").value].concat(dynamicCodes).join(","),cinsiyet:$("cinsiyet").value,yas:$("yas").value,vatandas:$("vatandas").value,askerlik:$("askerlik").value,guvenlik:$("guvenlik").value,vardiya:$("vardiya").value,seyahat:$("seyahat").value,ehliyetSiniflari:$("ehliyetSiniflari").value,ehliyetYil:$("ehliyetYil").value};
  var resolved=resolveProgramCodes(edu,name,manual,selectedProgram),codes=resolved.codes,generic={ortaogretim:"2001",onlisans:"3001",lisans:"4001"}[edu];
  if(generic&&codes.indexOf(generic)<0)codes.push(generic);
  var ctx=profileCodes(p),base=d.records.filter(function(r){return r.education===edu&&r.program_code&&r.institution&&r.title&&r.city&&Array.isArray(r.qualification_codes)&&r.qualification_codes.length&&Number(r.quota)>0});
  var matches=base.map(function(r){
   var all=r.qualification_codes.map(String),ed=all.filter(function(c){return isEduCode(c,edu)}),extra=all.filter(function(c){return !isEduCode(c,edu)}),hit=ed.filter(function(c){return codes.indexOf(c)>=0});
   if(!hit.length)return null;
   var checks={},yes=[],unknown=[],no=[];
   extra.forEach(function(c){var result=evaluateCode(c,p,ctx);checks[c]={result:result};if(result.state==="yes")yes.push(c);else if(result.state==="no")no.push(c);else unknown.push(c)});
   return{r:r,hit:hit,ed:ed,extra:extra,checks:checks,yes:yes,unknown:unknown,no:no};
  }).filter(Boolean);
  var eligible=matches.filter(function(x){return !x.no.length&&!x.unknown.length}).map(function(x){x.level=historicalLevel(x);return x}).sort(sortRows),used={};
  chosen=[];
  for(var section=0;section<3;section++){
   var wantedLevel=plan.sequence[section],pool=eligible.filter(function(x){return x.level===wantedLevel&&!used[x.r.program_code]});
   pool.slice(0,plan.values[section]).forEach(function(x){used[x.r.program_code]=1;x.section=section;chosen.push(x)});
  }
  review=matches.filter(function(x){return !x.no.length&&x.unknown.length}).sort(sortRows).slice(0,40);
  excluded=matches.filter(function(x){return x.no.length}).sort(sortRows);
  render();
  var q=chosen.reduce(function(s,x){return s+Number(x.r.quota)},0),programCount=resolved.programCodes.length,qualificationCount=codes.filter(function(c){return c!==generic}).length,sectionCounts=[0,0,0];chosen.forEach(function(x){sectionCounts[x.section]++});
  var warning=programCount?(qualificationCount?"Resmî program kataloğunda "+programCount+" program kodu eşleşti ve "+qualificationCount+" nitelik koduna bağlandı.":"Program kataloğunda eşleşti ancak karşılık gelen nitelik kodu bulunamadı; yalnızca genel öğrenim kodlu kadrolar değerlendirildi."):qualificationCount?"Girilen nitelik kodları kullanıldı; program adı katalogda eşleşmedi.":"Mezuniyet programın resmî program kataloğunda eşleşmedi; yalnızca genel öğrenim koduyla açılan kadrolar değerlendirildi.";
  $("autoSummary").innerHTML="<b>"+base.length+" "+eduName(edu)+" kadro satırı kontrol edildi.</b><br>Mezuniyet programı için eşleşen kodlar: "+esc(codes.join(", "))+".<br><b>"+chosen.length+" doğrulanabilir kadro</b> bulundu (kontenjan toplamı "+q+"). Bölüm dağılımı: "+sectionCounts.join(" + ")+" / hedef "+plan.values.join(" + ")+". "+(chosen.length<30?"Bazı bölümlerde geçmiş puan karşılaştırması yapılabilen yeterli uygun kadro bulunamadı; sayı uydurulmadı.":"")+"<br>"+review.length+" kadroda eksik / otomatik doğrulanamayan koşul var; "+excluded.length+" kadro profil bilgisiyle uyuşmuyor.<br><span class='soluk'>"+esc(warning)+" Bölüm sınıflandırması yalnızca unvan bazlı geçmiş puan aralığına dayanır; yerleşme olasılığı veya garanti değildir. Geçmiş verisi bulunmayan kadrolar zorluk gruplarına eklenmez.</span>";
  var resultArea=$("autoResults");if(resultArea)resultArea.scrollIntoView({behavior:"smooth",block:"start"});
 }).catch(function(e){$("autoSummary").textContent=e.message;$("autoResults").innerHTML=""});
}

function initWizard(){
 var shell=$("kpssWizard"),grid=document.querySelector("#s1 .grid"),steps=8,current=0;
 if(!shell||!grid)return;
 var groups=[
  ["ogr"],
  ["puan","sira"],
  ["bolum"],
  ["nitelik","ekKosulKodlari"],
  ["cinsiyet","yas","vatandas","askerlik","guvenlik"],
  ["ehliyetSiniflari","ehliyetYil","vardiya","seyahat"],
  ["il","limit"],
  []
 ];
 groups.forEach(function(ids,index){
  ids.forEach(function(id){var el=$(id);if(!el)return;var wrap=el.closest("#s1 .grid>div")||el.closest("#autoKpss .auto-plan")||el.closest("#autoKpss label")||el.parentElement;if(wrap)$("wizardStep"+index).appendChild(wrap)});
 });
 var certWrap=$("certWrap");if(certWrap)$("wizardStep5").appendChild(certWrap);
 var dynamic=$("dynamicCodeChecks");if(dynamic)$("wizardStep5").appendChild(dynamic);
 var noteWrap=$("noteWrap");if(noteWrap)$("wizardStep5").appendChild(noteWrap);

 var plan=document.querySelector("#autoKpss .auto-plan");if(plan)$("wizardStep7").appendChild(plan);
 var build=$("autoBuild");if(build){build.textContent="Profilime göre gerçek kadroları getir";build.hidden=true;$("wizardStep7").appendChild(build)}
 var names=["Öğrenim düzeyini seç","KPSS puanını gir","Mezuniyet bölümünü seç","Nitelik kodlarını belirt","Kişisel koşullarını belirt","Mesleğine özel belgeler ve şartlar","Tercih edeceğin illeri seç","30 tercih dağılımını belirle"];
 function show(index,direction){
  current=Math.max(0,Math.min(steps-1,index));var dir=direction||1;
  while((current===4||current===5)&&!Array.prototype.some.call($("wizardStep"+current).children,function(x){return !x.hidden&&x.textContent.trim()})&&current>0&&current<steps-1)current+=dir;
  for(var i=0;i<steps;i++)$("wizardStep"+i).hidden=i!==current;
  $("wizardStepName").textContent=names[current];$("wizardStepCount").textContent=(current+1)+" / "+steps;
  $("wizardProgress").firstElementChild.style.width=((current+1)/steps*100)+"%";
  $("wizardBack").hidden=current===0;
  $("wizardNext").hidden=current===steps-1;
  $("autoBuild").hidden=current!==steps-1;
  if(current===steps-1){$("autoBuild").style.display="block";$("autoBuild").classList.add("btn","auto-build-btn")}
  var first=$("wizardStep"+current).querySelector("input,select");if(first&&current!==0)first.focus({preventScroll:true});
 }
 function validate(index){
  if(index===0&&!$("ogr").value){showInputError("ogr","Önce öğrenim düzeyini seçmelisin.");return false}
  if(index===1){var v=String($("puan").value||"").trim(),n=Number(v.replace(",","."));if(!v||!Number.isFinite(n)||n<0||n>100){showInputError("puan","0 ile 100 arasında geçerli bir KPSS puanı gir.");return false}}
  if(index===2){var p=$("bolum").value,m=$("bolumManual").value.trim(),codes=codesOf($("nitelik").value);if((!p||p==="__manual__"&&!m)&&!codes.length){showInputError(p==="__manual__"?"bolumManual":"bolum","Bölümünü seç veya listede yoksa kendin yaz. Nitelik kodu girdiysen bu alanı atlayabilirsin.");return false}}
  return true;
 }
 $("wizardNext").addEventListener("click",function(){if(validate(current))show(current+1,1)});
 $("wizardBack").addEventListener("click",function(){show(current-1,-1)});
 $("ogr").addEventListener("change",function(){refreshPrograms()});
 show(0);
}

function sortRows(a,b){
 var wanted=String($("il").value||"").split(",").map(norm).filter(Boolean);
 var score=function(x){return wanted.some(function(w){return norm(x.r.city).indexOf(w)>=0})?1:0};
 return score(b)-score(a)||Number(b.r.quota)-Number(a.r.quota)||a.r.program_code.localeCompare(b.r.program_code);
}

$("bolum").addEventListener("change",function(){var manual=this.value==="__manual__";$("bolumManualWrap").hidden=!manual;if(manual)$("bolumManual").focus();updateRelevantQuestions()});
$("bolumSearch").addEventListener("input",function(){filterPrograms()});
["nitelik","bolumManual"].forEach(function(id){$(id).addEventListener("input",updateRelevantQuestions)});
$("ogr").addEventListener("change",function(){updateRelevantQuestions()});
$("autoBuild").addEventListener("click",build);
["ogr","puan","bolum","bolumManual","bolum1","bolum2","bolum3"].forEach(function(id){var el=$(id);if(el)el.addEventListener("input",clearInputErrors),el.addEventListener("change",clearInputErrors)});
$("autoClear").addEventListener("click",function(){chosen=[];review=[];excluded=[];$("autoResults").innerHTML="";$("autoSummary").textContent="Liste temizlendi."});
["bolum1","bolum2","bolum3","riskSirasi"].forEach(function(id){$(id).addEventListener("change",function(){var p=preferencePlan();$("dagilimToplam").textContent="Toplam: "+p.total+" / 30";$("dagilimToplam").style.color=p.total===30?"#087f78":"#c94b58"})});
$("autoResults").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;var i=Number(b.dataset.i);if(b.dataset.remove!==undefined){chosen.splice(Number(b.dataset.remove),1);render()}else if(b.dataset.move==="up"&&i>0){var a=chosen[i];chosen[i]=chosen[i-1];chosen[i-1]=a;render()}else if(b.dataset.move==="down"&&i<chosen.length-1){var z=chosen[i];chosen[i]=chosen[i+1];chosen[i+1]=z;render()}});
initWizard();
updateRelevantQuestions();
window.KHAutoReport=function(){var main=chosen.map(function(x,i){var r=x.r,labels={zor:"Zor",orta:"Orta",kolay:"Kolay"};return (i+1)+". ["+(x.section+1)+". Bölüm / "+labels[x.level]+"] "+r.institution+" — "+r.title+" | "+r.city+" | Kontenjan: "+r.quota+" | Tercih kodu: "+r.program_code+" | Nitelik kodları: "+r.qualification_codes.join(", ")}).join("\n");var pending=review.map(function(x){return x.r.program_code+" "+x.r.institution+" — "+x.r.title+" | Kontrol edilecek: "+x.unknown.join(", ")}).join("\n");return "UYGUNLUK KONTROLÜ TAMAMLANAN KADROLAR\n"+(main||"Henüz doğrulanmış kadro yok.")+"\n\nEK KOŞUL İNCELEMESİ GEREKENLER\n"+(pending||"Yok.")};
})();