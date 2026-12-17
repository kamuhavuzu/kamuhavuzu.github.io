(function(){
"use strict";
var V=window.VERI||{},$=function(id){return document.getElementById(id)};
var OGR={lisans:"Lisans",onlisans:"Ön lisans",ortaogretim:"Ortaöğretim"};
var SERT=[["b","B sınıfı ehliyet"],["d","D sınıfı ehliyet"],["de","DE sınıfı ehliyet"],["src","SRC belgesi"],["guv","Özel güvenlik kimlik kartı"],["op","İş makinesi operatör belgesi"],["ilk","İlk yardım belgesi"],["itfaiye","İtfaiye belgesi"],["bil","MEB onaylı bilgisayar işletmenliği sertifikası"],["asc","MEB onaylı aşçılık sertifikası"],["dog","MEB onaylı doğalgaz kalorifer ateşçiliği sertifikası"],["kal","MEB onaylı kalorifer ateşçiliği sertifikası"],["yd","Yabancı dil belgesi"]];
var HAZIR={dengeli:["zor","zor","orta","orta","kesin","kesin"],cesur:["zor","zor","zor","orta","orta","kesin"],guvenli:["zor","orta","orta","kesin","kesin","kesin"]};
var AD={zor:"Altında",orta:"Aralıkta",kesin:"Üstünde"};
var ST={plan:HAZIR.dengeli.slice(),p:{ogr:"",puan:"",sira:"",bolum:"",nitelik:"",ekKosulKodlari:"",cinsiyet:"",yas:"",vatandas:"",askerlik:"",guvenlik:"",vardiya:"",seyahat:"",ehliyetSiniflari:"",ehliyetYil:"",il:"",limit:"30",not:"",sert:[]},l:[],b:{}};
try{var old=JSON.parse(localStorage.getItem("khr_durum_v2")||"null");if(old&&old.p&&Array.isArray(old.l)){ST=old;ST.plan=ST.plan||HAZIR.dengeli.slice();ST.p.nitelik=ST.p.nitelik||"";ST.p.ekKosulKodlari=ST.p.ekKosulKodlari||"";["cinsiyet","yas","vatandas","askerlik","guvenlik","vardiya","seyahat","ehliyetSiniflari","ehliyetYil"].forEach(function(k){ST.p[k]=ST.p[k]||""});ST.p.sert=ST.p.sert||[];ST.l.forEach(function(x){x.kod=x.kod||"";x.nit=x.nit||""})}}catch(e){}
function save(){try{localStorage.setItem("khr_durum_v2",JSON.stringify(ST))}catch(e){}}
function score(s){var v=String(s==null?"":s).trim().replace(",",".");if(!/^\d{1,3}(?:\.\d{1,5})?$/.test(v))return null;var n=Number(v);return n>=0&&n<=100?n:null}
function fmt(n){return Number(n).toFixed(2).replace(".",",")}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function puanTuru(){return ST.p.ogr==="lisans"?"P3":ST.p.ogr==="onlisans"?"P93":ST.p.ogr==="ortaogretim"?"P94":""}
function rows(){return V.kayit&&V.kayit[ST.p.ogr]||{}}
function unvanlar(){var seen={};Object.keys(rows()).forEach(function(period){(rows()[period]||[]).forEach(function(r){seen[r[0]]=1})});return Object.keys(seen).sort(function(a,b){return a.localeCompare(b,"tr")})}
function periodsFor(title){var out=[];Object.keys(rows()).sort().reverse().forEach(function(period){(rows()[period]||[]).forEach(function(r){if(r[0]===title)out.push({d:period,kont:r[1],min:r[2],max:r[3]})})});return out}
function compare(row){var p=score(ST.p.puan);if(p===null||!row.u||row.u==="__diger")return null;var history=periodsFor(row.u);if(!history.length)return null;var r=history[0],lv=p<r.min?"zor":p<=r.max?"orta":"kesin";return{lv:lv,d:r.d,kont:r.kont,min:r.min,max:r.max,history:history,metin:r.d+" verisinde bu unvan grubundaki "+r.kont+" yerleştirme kaydı için en küçük–en büyük puan "+fmt(r.min)+"–"+fmt(r.max)+". Senin puanın bu unvan aralığının "+(lv==="zor"?"altında":lv==="orta"?"içinde":"üstünde")+". Bu unvan toplamıdır; kurum/il/kadro kodu karşılaştırması değildir."}}
function status(row){if(row.m)return row.m;var t=compare(row);return t?t.lv:null}
function profile(){
 var p=ST.p;$("ogr").value=p.ogr;$("puan").value=p.puan;$("sira").value=p.sira;$("bolum").value=p.bolum;$("nitelik").value=p.nitelik;$("ekKosulKodlari").value=p.ekKosulKodlari||"";["cinsiyet","yas","vatandas","askerlik","guvenlik","vardiya","seyahat","ehliyetSiniflari","ehliyetYil"].forEach(function(k){if($(k))$(k).value=p[k]||""});$("il").value=p.il;$("limit").value=p.limit;$("not").value=p.not;$("puanTuru").textContent=puanTuru()?"("+puanTuru()+")":"(Öğrenim düzeyini seç)";
 $("sert").innerHTML=SERT.map(function(x){return '<label><input type="checkbox" data-s="'+x[0]+'"'+(p.sert.indexOf(x[0])>=0?" checked":"")+'> '+x[1]+'</label>'}).join("");
 $("kaynak").textContent=V.kaynak||"Kaynak bilgisi belirtilmemiş";
 var resmi=V.resmi2026_1||{},donemler=Object.keys(rows()).sort();
 $("rekabet").innerHTML="Puan türü: "+esc(puanTuru())+". Otomatik unvan karşılaştırma verisi: "+esc(donemler.join(", "))+". Bu veriler yerleşme olasılığı değil, unvan bazında geçmiş puan aralığıdır. Resmî KPSS-2026/1 tabloları: "+
  '<a href="'+esc(resmi.onlisans||"#")+'" target="_blank" rel="noopener noreferrer">Ön lisans</a> · '+
  '<a href="'+esc(resmi.lisans||"#")+'" target="_blank" rel="noopener noreferrer">Lisans</a> · '+
  '<a href="'+esc(resmi.ortaogretim||"#")+'" target="_blank" rel="noopener noreferrer">Ortaöğretim</a> · '+
  '<a href="'+esc(resmi.duyuru||"#")+'" target="_blank" rel="noopener noreferrer">ÖSYM duyurusu</a>. 2026/2 sonuç tablosu ÖSYM listesinde henüz görünmüyor.';
}
function rowEmpty(){return{u:"",x:"",k:"",m:"",kod:"",nit:""}}
function options(selected){return '<option value="">Unvan seç…</option>'+unvanlar().map(function(x){return '<option value="'+esc(x)+'"'+(x===selected?" selected":"")+'>'+esc(x)+'</option>'}).join("")+'<option value="__diger"'+(selected==="__diger"?" selected":"")+'>Diğer / elle yaz</option>'}
function plan(){
 var lim=Math.max(1,Math.min(30,parseInt(ST.p.limit,10)||30)),count=Math.ceil(lim/5);
 ST.plan=ST.plan||HAZIR.dengeli.slice();while(ST.plan.length<count)ST.plan.push("kesin");ST.plan.length=count;
 $("plan").innerHTML=ST.plan.map(function(v,i){var first=i*5+1,last=Math.min(lim,i*5+5);return '<div class="plan-sat"><b>Satır '+first+"–"+last+'</b><span class="seg">'+["zor","orta","kesin"].map(function(k){return '<button type="button" data-a="plan" data-n="'+i+'" data-v="'+k+'" class="'+(v===k?"on "+k:"")+'">'+AD[k]+'</button>'}).join("")+'</span></div>'}).join("");
}
function renderList(){
 var html="",n=ST.l.length;
 if(!n)html='<p class="soluk">Henüz araştırma satırı yok. “+ Tercih ekle” ile kendin ekleyebilir veya yukarıdaki taslağı oluşturabilirsin.</p>';
 ST.l.forEach(function(r,i){
  var t=compare(r),v=status(r),badge=v?'<span class="rozet r-'+v+'">'+(r.m?"Elle seçildi: ":"")+AD[v]+'</span>':'<span class="rozet r-yok">Veri yok</span>';
  var info=t?esc(t.metin):(r.u==="__diger"?"Bu unvan için geçmiş veri yok.":(r.u?"Bu unvan için puan verisi yok veya puan girilmedi.":""));
  html+='<div class="satir"><div class="no">'+(i+1)+'</div><div class="satir-icerik"><select data-a="u" data-i="'+i+'">'+options(r.u)+'</select>'+
   (r.u==="__diger"?'<input data-a="k" data-i="'+i+'" placeholder="Unvanı yaz" value="'+esc(r.k)+'" style="margin-top:6px">':"")+
   '<input data-a="x" data-i="'+i+'" placeholder="Kurum / il (güncel kılavuzdan)" value="'+esc(r.x)+'" style="margin-top:6px">'+
   '<input data-a="kod" data-i="'+i+'" placeholder="ÖSYM tercih / kadro kodu" value="'+esc(r.kod)+'" style="margin-top:6px">'+
   '<input data-a="nit" data-i="'+i+'" placeholder="Bu kadronun nitelik kodları" value="'+esc(r.nit)+'" style="margin-top:6px">'+
   '<div class="alt">'+badge+' '+info+'</div>'+
   (r.u==="__diger"?'<div class="seg" style="margin-top:6px">'+["zor","orta","kesin"].map(function(k){return '<button type="button" data-a="man" data-i="'+i+'" data-v="'+k+'" class="'+(r.m===k?"on "+k:"")+'">'+AD[k]+'</button>'}).join("")+'</div>':"")+
   '</div><div class="ok"><button type="button" data-a="up" data-i="'+i+'" title="Yukarı">↑</button><button type="button" data-a="down" data-i="'+i+'" title="Aşağı">↓</button><button type="button" data-a="del" data-i="'+i+'" title="Sil">✕</button></div></div>';
 });
 $("liste").innerHTML=html;analysis();
}
function advice(){
 var n=ST.l.length,limit=Math.max(1,Math.min(30,parseInt(ST.p.limit,10)||30)),lv=ST.l.map(status),counts={zor:0,orta:0,kesin:0,yok:0},out=[];
 lv.forEach(function(x){counts[x||"yok"]++});
 if(score(ST.p.puan)===null)out.push(["u","0–100 arasında geçerli KPSS puanı gir."]);
 if(!n)return{counts:counts,out:out};
 out.push(["u","Tercih sırasını geçmiş puan etiketlerine göre değil, gerçekten istediğin kurum ve illere göre belirle."]);
 if(counts.yok)out.push(["u",counts.yok+" satırda geçmiş puan karşılaştırması yapılamıyor."]);
 if(n<limit)out.push(["u",n+" araştırma satırı var. Tercih hakkının tamamını doldurmak zorunda değilsin; yalnızca gerçekten istediğin ve şartlarını taşıdığın kadroları ekle."]);
 var seen={};ST.l.forEach(function(r){if(!r.u)return;var key=(r.kod||r.u+"|"+(r.x||"").toLowerCase()).trim();if(seen[key])out.push(["u","Benzer kadro/unvan kaydı tekrar ediyor: "+esc(r.u)+". Aynı unvan farklı kurumlarda geçerli olabilir; kodları karşılaştır."]);seen[key]=1});
 if(ST.l.some(function(r){return !r.kod||!r.nit}))out.push(["h","Bazı satırlarda gerçek kadro kodu veya nitelik kodu eksik. Güncel ÖSYM kılavuzuyla kontrol etmeden tercih listene aktarma."]);
 if(ST.l.some(function(r){return r.u==="__diger"}))out.push(["u","Elle eklediğin unvanlar için geçmiş puan verisi yok; bunları ayrıca araştır."]);
 return{counts:counts,out:out};
}
function analysis(){
 var a=advice(),c=a.counts,n=ST.l.length;if(!n){$("analiz").textContent="Araştırma satırı eklediğinde karşılaştırma ve kontrol notları burada görünür.";return}
 var html='<div class="say"><div><b style="color:var(--zor)">'+c.zor+'</b>Geçmiş aralığın altında</div><div><b style="color:var(--orta)">'+c.orta+'</b>Geçmiş aralıkta</div><div><b style="color:var(--kesin)">'+c.kesin+'</b>Geçmiş aralığın üstünde</div><div><b style="color:var(--yok)">'+c.yok+'</b>Veri yok</div></div>';
 html+='<p class="soluk">Bunlar olasılık veya yerleşme tahmini değildir. Yalnızca unvan bazlı geçmiş puan aralığına göre konumunu gösterir. Gerçek uygunluk, kadro ve nitelik kodu kontrolü yapılmamaktadır.</p>';
 html+=a.out.map(function(x){return '<div class="sorun '+(x[0]==="h"?"":"u")+'">'+(x[0]==="h"?"⛔ ":"⚠️ ")+x[1]+'</div>'}).join("");
 $("analiz").innerHTML=html;
}
function titleOf(r){return r.u==="__diger"?(r.k||"Elle girilen unvan"):r.u||"Unvan seçilmedi"}
function report(){
 var p=ST.p,lines=ST.l.map(function(r,i){var t=compare(r);return (i+1)+". "+titleOf(r)+(r.x?" | "+r.x:"")+(r.kod?" | Tercih kodu: "+r.kod:"")+(r.nit?" | Nitelik kodları: "+r.nit:"")+" | "+(status(r)?AD[status(r)]:"Veri yok")+(t?" | "+t.metin:"")}).join("\n");
 var cert=p.sert.map(function(c){var x=SERT.filter(function(z){return z[0]===c})[0];return x?x[1]:c}).join(", ")||"Belirtilmedi";
 return "KAMUHAVUZU KPSS TERCİH ANALİZİ (resmî değildir; yerleşme garantisi/olasılığı vermez)\nÖğrenim: "+OGR[p.ogr]+" | Puan türü: "+puanTuru()+" | Puan: "+(p.puan||"-")+" | Sıralama: "+(p.sira||"-")+"\nMezuniyet programı: "+(p.bolum||"-")+ " | Mezuniyet/nitelik kodları: "+(p.nitelik||"-")+" | Karşıladığı özel koşul kodları: "+(p.ekKosulKodlari||"-")+" | İller: "+(p.il||"-")+"\nCinsiyet: "+(p.cinsiyet||"-")+" | Yaş: "+(p.yas||"-")+" | Vatandaşlık: "+(p.vatandas||"-")+" | Askerlik: "+(p.askerlik||"-")+" | Güvenlik kimlik kartı: "+(p.guvenlik||"-")+" | Vardiya: "+(p.vardiya||"-")+" | Seyahat/arazi: "+(p.seyahat||"-")+" | Ehliyet sınıfları: "+(p.ehliyetSiniflari||"-")+" | Ehliyet süresi 5 yıl: "+(p.ehliyetYil||"-")+"\nBelgeler: "+cert+" | Not: "+(p.not||"-")+"\n\nVERİ KAPSAMI\nOtomatik geçmiş puan karşılaştırması şu dönemleri kullanır: "+Object.keys(rows()).sort().join(", ")+". Veriler unvan bazında toplu aralıktır; kurum, il ve tercih kodu düzeyinde yerleşme olasılığı göstermez. Resmî KPSS-2026/1 tabloları araç içindeki bağlantılardan ayrıca açılabilir.\n\nOTOMATİK ÖSYM KADRO LİSTESİ\n"+(window.KHAutoReport?window.KHAutoReport():"Henüz otomatik liste oluşturulmadı.")+"\n\nARAŞTIRMA LİSTESİ\n"+(lines||"Henüz satır yok")+"\n\nKONTROL NOTU\n"+advice().out.map(function(x){return "- "+x[1].replace(/<[^>]+>/g,"")}).join("\n")+"\n\nGeçmiş puan aralıkları geleceği garanti etmez. Güncel ÖSYM kılavuzundaki tüm koşulları kontrol et; tercih sırasını gerçek önceliğine göre belirle.";
}
function copy(t,btn){var old=btn.textContent;function done(){btn.textContent="Kopyalandı ✓";setTimeout(function(){btn.textContent=old},1400)}if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,function(){fallback(t,done)});else fallback(t,done)}
function fallback(t,done){var x=document.createElement("textarea");x.value=t;document.body.appendChild(x);x.select();try{document.execCommand("copy");done()}catch(e){}x.remove()}
function build(){
 var p=score(ST.p.puan),limit=Math.max(1,Math.min(30,parseInt(ST.p.limit,10)||30)),all={zor:[],orta:[],kesin:[]},chosen={},result=[],fallbacks=0;
 if(p===null){$("olusturNot").textContent="Önce 0–100 arasında geçerli KPSS puanını gir.";return}
 unvanlar().forEach(function(u){var r={u:u},t=compare(r);if(t){var interest=ST.p.bolum&&u.toLocaleLowerCase("tr").indexOf(ST.p.bolum.toLocaleLowerCase("tr"))>=0?2:1;all[t.lv].push({u:u,interest:interest,range:t})}});
 Object.keys(all).forEach(function(k){all[k].sort(function(a,b){return b.interest-a.interest||b.range.kont-a.range.kont})});
 for(var block=0;block<Math.ceil(limit/5);block++){
  var desired=ST.plan[block]||"kesin",order=desired==="zor"?["zor","orta","kesin"]:desired==="orta"?["orta","kesin","zor"]:["kesin","orta","zor"];
  var pool=[];order.forEach(function(k){all[k].forEach(function(x){if(!chosen[x.u]&&!pool.some(function(y){return y.u===x.u}))pool.push(x)})});
  var amount=Math.min(5,limit-block*5);
  for(var j=0;j<amount&&j<pool.length;j++){var item=pool[j];chosen[item.u]=1;result.push({u:item.u,x:"",k:"",m:"",kod:"",nit:""})}
  if(pool.length<amount)fallbacks++;
 }
 ST.l=result;ST.b={};save();renderList();
 $("olusturNot").textContent=result.length+" farklı unvan araştırma satırı oluşturuldu. Bunlar gerçek ÖSYM tercihleri değildir; gerçek kadro/kurum/il kodlarını ve nitelik şartlarını güncel kılavuzdan sen eklemelisin."+(fallbacks?" Bazı gruplarda yeterli farklı unvan bulunmadığı için liste 30 satıra tamamlanmadı.":"");
 $("s2b").scrollIntoView({behavior:"smooth"});
}
document.addEventListener("input",function(e){
 var t=e.target,fields={ogr:"ogr",puan:"puan",sira:"sira",bolum:"bolum",nitelik:"nitelik",ekKosulKodlari:"ekKosulKodlari",cinsiyet:"cinsiyet",yas:"yas",vatandas:"vatandas",askerlik:"askerlik",guvenlik:"guvenlik",vardiya:"vardiya",seyahat:"seyahat",ehliyetSiniflari:"ehliyetSiniflari",ehliyetYil:"ehliyetYil",il:"il",limit:"limit",not:"not"};
 if(fields[t.id]){ST.p[fields[t.id]]=t.value;if(t.id==="ogr"){ST.l=[];profile();plan()}if(t.id==="limit")plan();if(t.id==="puan")t.setCustomValidity(score(t.value)===null&&t.value.trim()?"0 ile 100 arasında geçerli puan gir.":"");save();renderList();return}
 if(t.dataset&&t.dataset.s){var at=ST.p.sert.indexOf(t.dataset.s);if(t.checked&&at<0)ST.p.sert.push(t.dataset.s);if(!t.checked&&at>=0)ST.p.sert.splice(at,1);save();return}
 if(t.dataset&&t.dataset.i!==undefined){var row=ST.l[Number(t.dataset.i)];if(!row)return;var key=t.dataset.a==="x"?"x":t.dataset.a==="kod"?"kod":t.dataset.a==="nit"?"nit":t.dataset.a==="k"?"k":"";if(key){row[key]=t.value;save()}}
});
document.addEventListener("change",function(e){var t=e.target;if(["cinsiyet","yas","vatandas","askerlik","guvenlik","vardiya","seyahat","ehliyetSiniflari","ehliyetYil"].indexOf(t.id)>=0){ST.p[t.id]=t.value;save();return}if(t.dataset&&t.dataset.a==="u"){var r=ST.l[Number(t.dataset.i)];if(r){r.u=t.value;r.m="";save();renderList()}}});
document.addEventListener("click",function(e){
 var b=e.target.closest("button[data-a]");if(!b)return;var a=b.dataset.a,i=Number(b.dataset.i),row=ST.l[i];
 if(a==="plan"){ST.plan[Number(b.dataset.n)]=b.dataset.v;save();plan();return}
 if(a==="up"&&i>0){var z=ST.l[i];ST.l[i]=ST.l[i-1];ST.l[i-1]=z}
 else if(a==="down"&&i<ST.l.length-1){var z2=ST.l[i];ST.l[i]=ST.l[i+1];ST.l[i+1]=z2}
 else if(a==="del")ST.l.splice(i,1);
 else if(a==="man"&&row)row.m=row.m===b.dataset.v?"":b.dataset.v;
 else return;save();renderList();
});
$("ekle").onclick=function(){var lim=Math.max(1,Math.min(30,parseInt(ST.p.limit,10)||30));if(ST.l.length>=lim){alert("Araştırma satırı sınırına ulaştın ("+lim+").");return}ST.l.push(rowEmpty());save();renderList()};
$("temizle").onclick=function(){if(confirm("Araştırma listesi temizlensin mi?")){ST.l=[];ST.b={};save();renderList()}};
$("olustur").onclick=build;
document.addEventListener("click",function(e){var h=e.target.closest("[data-hazir]");if(h){ST.plan=HAZIR[h.dataset.hazir].slice();save();plan()}});
$("onay").onchange=function(){["rapor","yaz","ai"].forEach(function(id){$(id).disabled=!$("onay").checked})};
$("rapor").onclick=function(){var t=report();$("cikti").hidden=false;$("cikti").textContent=t;copy(t,$("rapor"))};
$("ai").onclick=function(){var t="Sen KPSS tercih listesi kontrolünde yardımcı ol. Geçmiş puanları yerleşme olasılığı gibi sunma; kadro kodu ve nitelik kodları eksikse bunu açıkça belirt. Adayın gerçek tercih sırasını kendi önceliğine göre koru. Resmî kılavuz olmadan uygunluk iddiasında bulunma.\n\n"+report();$("cikti").hidden=false;$("cikti").textContent=t;$("aiNot").hidden=false;copy(t,$("ai"))};
$("yaz").onclick=function(){$("cikti").hidden=false;$("cikti").textContent=report();window.print()};
window.KHAddPosition=function(r){
 if(!r)return false;
 var lim=Math.max(1,Math.min(30,parseInt(ST.p.limit,10)||30));
 if(ST.l.length>=lim){alert("Tercih listesi sınırına ulaştın ("+lim+").");return false}
 var title=String(r.title||"").trim();
 var known=unvanlar().find(function(x){return x.toLocaleLowerCase("tr")===title.toLocaleLowerCase("tr")});
 ST.l.push({u:known||"__diger",x:[r.institution,r.city].filter(Boolean).join(" / "),k:known?"":title,m:"",kod:String(r.program_code||""),nit:(r.qualification_codes||[]).join(", ")});
 save();renderList();
 var section=$("s2b");if(section)section.scrollIntoView({behavior:"smooth"});
 return true;
};
profile();plan();renderList();
})();