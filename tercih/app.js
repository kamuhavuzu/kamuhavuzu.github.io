(function(){
"use strict";
var V=window.VERI, $=function(i){return document.getElementById(i)};
var OGR={lisans:"Lisans",onlisans:"Ön lisans",ortaogretim:"Ortaöğretim"};
var SERT=[["b","B sınıfı ehliyet"],["d","D sınıfı ehliyet"],["e","E sınıfı ehliyet"],["src","SRC belgesi"],["guv","Özel güvenlik sertifikası"],["op","İş makinesi operatör belgesi"],["ilk","İlk yardım / itfaiye belgesi"],["bil","Bilgisayar işletmenliği belgesi"],["yd","Yabancı dil belgesi"],["ask","Askerlik yapıldı / muaf"]];
var IPUCU={"Şoför":["d","e","src"],"Koruma ve Güvenlik Görevlisi":["guv"],"Güvenlik Görevlisi":["guv"],"İş Makinesi Sürücüsü":["op"],"İtfaiyeci":["ilk"],"Köprü Operatörü":["op"]};
var HAZIR={dengeli:["zor","zor","orta","orta","kesin","kesin"],cesur:["zor","zor","zor","orta","orta","kesin"],guvenli:["zor","orta","orta","kesin","kesin","kesin"]};
var ST={plan:HAZIR.dengeli.slice(),p:{ogr:"lisans",puan:"",sira:"",bolum:"",il:"",limit:"30",not:"",sert:[]},l:[],b:{}};
try{var k=JSON.parse(localStorage.getItem("khr_durum")||"null");if(k&&k.p&&k.l){ST=k;if(!ST.plan)ST.plan=HAZIR.dengeli.slice()}}catch(e){}
function kaydet(){try{localStorage.setItem("khr_durum",JSON.stringify(ST))}catch(e){}}
function num(s){var n=parseFloat(String(s||"").replace(",","."));return isFinite(n)?n:null}
function f(n){return n.toFixed(2).replace(".",",")}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
var AD={zor:"Zor",orta:"Orta",kesin:"Kesin"};

function unvanlar(o){var s={},kay=V.kayit[o]||{};Object.keys(kay).forEach(function(d){kay[d].forEach(function(r){s[r[0]]=1})});return Object.keys(s).sort(function(a,b){return a.localeCompare(b,"tr")})}
function kayit(o,u){var kay=V.kayit[o]||{},d=Object.keys(kay).sort().reverse(),out=[];d.forEach(function(x){kay[x].forEach(function(r){if(r[0]===u)out.push({d:x,kont:r[1],min:r[2],max:r[3]})})});return out}
function tahmin(row){
  var puan=num(ST.p.puan);if(puan==null||!row.u||row.u==="__diger")return null;
  var kk=kayit(ST.p.ogr,row.u);if(!kk.length)return null;var r=kk[0],R=r.max-r.min,lv;
  if(R<3){lv=puan>=r.max+1?"kesin":puan>=r.min-.5?"orta":"zor"}
  else{var p=(puan-r.min)/R;lv=puan<r.min?"zor":p<.3?"zor":p<.7?"orta":"kesin"}
  if(r.kont<=3&&lv==="kesin")lv="orta";
  var kisa=r.kont<=3?" Kontenjan çok az ("+r.kont+"), küçük bir puan farkı sonucu değiştirir.":"";
  return{lv:lv,d:r.d,kont:r.kont,min:r.min,max:r.max,metin:r.d+" döneminde "+r.kont+" kontenjanda "+f(r.min)+" – "+f(r.max)+" puan arası yerleşildi."+kisa+(kk[1]?" ("+kk[1].d+": "+f(kk[1].min)+" – "+f(kk[1].max)+")":"")}
}
function etkin(row){if(row.m)return row.m;var t=tahmin(row);return t?t.lv:null}

function profil(){
  var p=ST.p;$("ogr").value=p.ogr;$("puan").value=p.puan;$("sira").value=p.sira;$("bolum").value=p.bolum;$("il").value=p.il;$("limit").value=p.limit;$("not").value=p.not;
  $("sert").innerHTML=SERT.map(function(s){return '<label><input type="checkbox" data-s="'+s[0]+'"'+(p.sert.indexOf(s[0])>-1?" checked":"")+'> '+s[1]+'</label>'}).join("");
  $("kaynak").textContent=V.kaynak;rekabet();
}
function rekabet(){var a=V.aday[ST.p.ogr];$("rekabet").textContent="Bilgi: KPSS-2025/2'de "+OGR[ST.p.ogr]+" düzeyinde "+a[0].toLocaleString("tr")+" aday tercih yaptı, "+a[1].toLocaleString("tr")+" kontenjan vardı (kontenjan başına yaklaşık "+Math.round(a[0]/a[1])+" aday)."}
document.addEventListener("input",function(e){
  var t=e.target,m={ogr:"ogr",puan:"puan",sira:"sira",bolum:"bolum",il:"il",limit:"limit",not:"not"};
  if(m[t.id]){ST.p[m[t.id]]=t.value;if(t.id==="limit")plan();if(t.id==="ogr"){ST.l.forEach(function(r){r.u="";r.m=""});rekabet()}kaydet();ciz();return}
  if(t.dataset&&t.dataset.s){var i=ST.p.sert.indexOf(t.dataset.s);if(t.checked&&i<0)ST.p.sert.push(t.dataset.s);if(!t.checked&&i>-1)ST.p.sert.splice(i,1);kaydet();ciz();return}
  if(t.dataset&&t.dataset.i!=null){var r=ST.l[+t.dataset.i];if(t.dataset.a==="u"){r.u=t.value;kaydet();ciz()}else if(t.dataset.a==="x"){r.x=t.value;kaydet()}else if(t.dataset.a==="k"){r.k=t.value;kaydet()}}
});
function bos(){return{u:"",x:"",k:"",m:""}}
$("ekle").onclick=function(){var lim=Math.max(1,parseInt(ST.p.limit)||30);if(ST.l.length>=lim){alert("Tercih sınırına ulaştın ("+lim+"). Sınırı kılavuza göre yukarıdan değiştirebilirsin.");return}ST.l.push(bos());kaydet();ciz()};
$("temizle").onclick=function(){if(confirm("Tüm tercih listesi silinsin mi?")){ST.l=[];ST.b={};kaydet();ciz()}};

document.addEventListener("click",function(e){
  var b=e.target.closest("button[data-a]");if(!b)return;var a=b.dataset.a,i=+b.dataset.i;
  if(a==="yukari"&&i>0){var t=ST.l[i];ST.l[i]=ST.l[i-1];ST.l[i-1]=t}
  else if(a==="asagi"&&i<ST.l.length-1){var t2=ST.l[i];ST.l[i]=ST.l[i+1];ST.l[i+1]=t2}
  else if(a==="sil"){ST.l.splice(i,1)}
  else if(a==="man"){var r=ST.l[i];r.m=(r.m===b.dataset.v)?"":b.dataset.v}
  else if(a==="blok"){ST.b[b.dataset.n]=(ST.b[b.dataset.n]===b.dataset.v)?"":b.dataset.v}
  else return;
  kaydet();ciz();
});

function secenekler(sec){var u=unvanlar(ST.p.ogr);return '<option value="">Unvan seç…</option>'+u.map(function(x){return '<option'+(x===sec?" selected":"")+'>'+esc(x)+'</option>'}).join("")+'<option value="__diger"'+(sec==="__diger"?" selected":"")+'>Diğer (listede yok)</option>'}
function segm(cls,sel,i,a,v){return '<button data-a="'+a+'" data-i="'+i+'" data-v="'+v+'" class="'+(sel===v?"on "+v:"")+'">'+AD[v]+'</button>'}

function ciz(){
  var h="",n=ST.l.length,bl=Math.max(1,Math.ceil(n/5));
  if(!n)h='<p class="soluk">Henüz tercih yok. “+ Tercih ekle”ye bas.</p>';
  for(var b=0;b<bl&&n;b++){
    var bs=b*5,be=Math.min(n,bs+5);
    h+='<div class="blok"><div class="blok-bas"><b>Tercih '+(bs+1)+" – "+be+'</b><span class="soluk">Bu grup sence nasıl?</span><span class="seg">'+["zor","orta","kesin"].map(function(v){return '<button data-a="blok" data-n="'+b+'" data-v="'+v+'" class="'+(ST.b[b]===v?"on "+v:"")+'">'+AD[v]+'</button>'}).join("")+'</span></div>';
    for(var i=bs;i<be;i++){
      var r=ST.l[i],t=tahmin(r),lv=etkin(r);
      var rz=lv?'<span class="rozet r-'+lv+'">'+AD[lv]+(r.m?" (senin)":"")+'</span>':'<span class="rozet r-yok">Veri yok</span>';
      var alt=t?esc(t.metin):(r.u==="__diger"?"Bu unvan için veri yok; zorluğu kendin seç:":(r.u?"Puan girince tahmin görünür.":""));
      var ip=IPUCU[r.u];if(ip&&!ip.some(function(x){return ST.p.sert.indexOf(x)>-1}))alt+=" ⚠ Bu unvanda genellikle ek belge/sertifika şartı olur; kılavuzdan kontrol et.";
      h+='<div class="satir"><div class="no">'+(i+1)+'</div><div><select data-a="u" data-i="'+i+'">'+secenekler(r.u)+'</select>'
       +'<input data-a="x" data-i="'+i+'" placeholder="Kurum / il notu (isteğe bağlı)" value="'+esc(r.x)+'" style="margin-top:6px">'
       +'<div class="alt">'+rz+' '+alt+'</div>'
       +((r.u==="__diger")?'<input data-a="k" data-i="'+i+'" placeholder="Unvan adını yaz" value="'+esc(r.k)+'" style="margin-top:6px"><span class="seg" style="margin-top:6px">'+["zor","orta","kesin"].map(function(v){return segm("",r.m,i,"man",v)}).join("")+'</span>':'')
       +'</div><div class="ok"><button data-a="yukari" data-i="'+i+'" title="Yukarı">↑</button><button data-a="asagi" data-i="'+i+'" title="Aşağı">↓</button><button data-a="sil" data-i="'+i+'" title="Sil">✕</button></div></div>';
    }
    h+='</div>';
  }
  $("liste").innerHTML=h;analiz();
}

function adTercih(r){return r.u==="__diger"?(r.k||"(adsız)"):(r.u||"(seçilmedi)")}
function sonuc(){
  var puan=num(ST.p.puan),S=[],n=ST.l.length,lim=Math.max(1,parseInt(ST.p.limit)||30);
  var lv=ST.l.map(etkin),say={zor:0,orta:0,kesin:0,yok:0};lv.forEach(function(x){say[x||"yok"]++});
  if(puan==null)S.push(["u","KPSS puanını gir; tahminler puanla hesaplanır."]);
  if(!n)return{S:S,say:say,lv:lv,n:n,lim:lim};
  var ilkK=lv.indexOf("kesin");
  if(ilkK>-1&&ilkK<n-1){var alt=lv.slice(ilkK+1).filter(function(x){return x&&x!=="kesin"}).length;
    if(alt>0)S.push(["h",(ilkK+1)+". tercihin “kesin”. Bundan sonra gelen "+(n-ilkK-1)+" tercih, kesin olana yerleşemezsen devreye girer; yani <b>büyük olasılıkla hiç işlemez</b>. Daha çok istediğin yerleri kesin olanın <b>üstüne</b>, kesin olanları en alta al."])}
  if(n>=3&&say.kesin===0&&say.yok<n)S.push(["h","Listende hiç <b>kesin</b> tercih yok. Puanın hiçbirine yetmezse hiçbir yere yerleşemeyebilirsin; sona daha güvenli seçenekler ekle."]);
  var son=lv.slice(-5).filter(Boolean);
  if(n>=5&&son.length&&son.every(function(x){return x==="zor"}))S.push(["h","Son 5 tercihin tamamı “zor”. Liste güvenli bir şekilde bitmiyor."]);
  var top=lv.slice(0,5).filter(Boolean);
  if(n>=5&&top.length>=3&&top.every(function(x){return x==="kesin"}))S.push(["u","İlk 5 tercihin hepsi “kesin”. Hayalindeki daha zor yerleri üste koymayı düşün; kesin olanlar zaten aşağıda da seni bekler."]);
  if(n<lim)S.push(["u","Tercih hakkın "+lim+"; "+(lim-n)+" hak boş. Kullanılmayan her hak kaçırılmış bir fırsattır (kılavuzdaki sınırı kontrol et)."]);
  var gor={};ST.l.forEach(function(r){var a=adTercih(r)+"|"+(r.x||"").trim().toLowerCase();if(r.u&&gor[a])S.push(["u","“"+esc(adTercih(r))+"” aynı kurum notuyla birden fazla kez yazılmış olabilir."]);gor[a]=1});
  var bl=Math.ceil(n/5);
  for(var b=0;b<bl;b++){var inan=ST.b[b];if(!inan)continue;var g=lv.slice(b*5,b*5+5).filter(Boolean);if(!g.length)continue;
    var sk={zor:0,orta:1,kesin:2},ort=g.reduce(function(a,x){return a+sk[x]},0)/g.length,veri=ort<.67?"zor":ort<1.34?"orta":"kesin";
    if(veri!==inan)S.push(["u",(b*5+1)+"–"+Math.min(n,b*5+5)+". grubu sen “"+AD[inan].toLowerCase()+"” görüyorsun; veri “"+AD[veri].toLowerCase()+"” gösteriyor."])}
  if(S.length===0&&say.yok<n)S.push(["i","Listede belirgin bir sıra hatası görünmüyor. Yine de kılavuzdaki şartları ve kurum/il kontenjanlarını tek tek kontrol et."]);
  if(say.yok>0&&n>0)S.push(["u",say.yok+" tercih için veri/zorluk bilgisi yok; bunlar analize tam yansımadı."]);
  return{S:S,say:say,lv:lv,n:n,lim:lim};
}
function analiz(){
  var s=sonuc(),n=s.n;
  if(!n){$("analiz").innerHTML="Puanını ve en az bir tercih ekle.";return}
  var tpl=function(c,v){return v?'<i style="width:'+(100*v/n)+'%;background:var(--'+c+')"></i>':""};
  var h='<div class="say"><div><b style="color:var(--zor)">'+s.say.zor+'</b>Zor</div><div><b style="color:var(--orta)">'+s.say.orta+'</b>Orta</div><div><b style="color:var(--kesin)">'+s.say.kesin+'</b>Kesin</div><div><b style="color:var(--yok)">'+s.say.yok+'</b>Veri yok</div></div>';
  h+='<div class="bar">'+tpl("zor",s.say.zor)+tpl("orta",s.say.orta)+tpl("kesin",s.say.kesin)+tpl("yok",s.say.yok)+'</div>';
  h+='<p class="soluk">Sağlıklı bir liste genelde yukarıdan aşağıya <b>zor → orta → kesin</b> akar ve sonunda güvenli seçenekler bulunur. Bu bir genel kuraldır, senin önceliklerin ve kılavuz şartları belirleyicidir.</p>';
  h+=s.S.map(function(x){return '<div class="sorun '+x[0].replace("h","")+(x[0]==="i"?" iyi":"")+'">'+(x[0]==="h"?"⛔ ":x[0]==="i"?"✅ ":"⚠️ ")+x[1]+'</div>'}).join("");
  $("analiz").innerHTML=h;
}
function metinSonuc(){return sonuc().S.map(function(x){return "- "+x[1].replace(/<[^>]+>/g,"")}).join("\n")||"- (uyarı yok)"}
function raporMetni(){
  var p=ST.p,s=ST.l.map(function(r,i){var t=tahmin(r),lv=etkin(r);return (i+1)+". "+adTercih(r)+(r.x?" ("+r.x+")":"")+" – "+(lv?AD[lv]:"veri yok")+(t?" | "+t.metin:"")}).join("\n");
  var sert=p.sert.map(function(c){return(SERT.filter(function(x){return x[0]===c})[0]||[0,c])[1]}).join(", ")||"belirtilmedi";
  return "KAMUHAVUZU TERCİH REHBERİ RAPORU (tahmindir, resmî değildir)\nÖğrenim: "+OGR[p.ogr]+" | Puan: "+(p.puan||"-")+" | Sıralama: "+(p.sira||"-")+"\nBölüm: "+(p.bolum||"-")+" | İller: "+(p.il||"-")+"\nSertifika/belge: "+sert+(p.not?"\nÖzel şart notu: "+p.not:"")+"\n\nTERCİH LİSTEM\n"+s+"\n\nUYARILAR\n"+metinSonuc()+"\n\nTüm sorumluluk adaya aittir. Güncel ÖSYM kılavuzunu kontrol et.";
}
function istem(){
  return "Sen deneyimli bir KPSS merkezi atama tercih danışmanısın. Aşağıdaki aday bilgisi ve tercih listesi, ÖSYM'nin KPSS-2025/1 ve 2025/2 yerleştirme özet verisine dayanan bir araçtan geldi (kurum/il bazlı taban puan yoktur).\n"
  +"Görevin: 1) Listenin sırasını (isteme sırası, zor→orta→kesin akışı, güvenli son tercihler) değerlendir, 2) boşa gidebilecek tercihleri bul, 3) hangi tercihleri yukarı/aşağı almayı önerirsin ve neden, 4) kılavuzda mutlaka kontrol edilmesi gereken şartları (sertifika, askerlik, cinsiyet, sağlık, ek şartlar) hatırlat. Kesin yerleşme vaadi verme; emin olmadığın yerde bunu söyle. Kısa ve madde madde yaz.\n\n"+raporMetni();
}
function kopya(t,btn){var ok=function(){var o=btn.textContent;btn.textContent="Kopyalandı ✓";setTimeout(function(){btn.textContent=o},1500)};
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,function(){fallback(t,ok)})}else fallback(t,ok)}
function fallback(t,ok){var a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy");ok()}catch(e){}a.remove()}
$("onay").onchange=function(){["rapor","yaz","ai"].forEach(function(i){$(i).disabled=!$("onay").checked})};
$("rapor").onclick=function(){var t=raporMetni();$("cikti").hidden=false;$("cikti").textContent=t;kopya(t,$("rapor"))};
$("ai").onclick=function(){var t=istem();$("cikti").hidden=false;$("cikti").textContent=t;$("aiNot").hidden=false;kopya(t,$("ai"))};
$("yaz").onclick=function(){$("cikti").hidden=false;$("cikti").textContent=raporMetni();window.print()};

var BOLUM=[[/m[üu]hendis/i,["Mühendis"]],[/mimar/i,["Mimar"]],[/hem[sş]ire/i,["Hemşire","Sağlık Memuru","Sağlık Teknikeri"]],[/ebe/i,["Ebe"]],[/sa[gğ]l[ıi]k|tıp|t[ıi]bbi|acil|anestezi|laboratuvar|radyoloji|odyoloji/i,["Sağlık Teknikeri","Sağlık Memuru","Hemşire","Odyolog","Biyolog"]],[/fizyoterapi/i,["Fizyoterapist"]],[/diyet|beslenme/i,["Diyetisyen"]],[/veteriner/i,["Veteriner","Veteriner Hekim","Veteriner Sağlık Teknisyeni"]],[/hukuk|avukat/i,["Avukat","İcra Memuru","Dava Takip Memuru"]],[/psikoloji/i,["Psikolog"]],[/kimya/i,["Kimyager"]],[/biyoloji/i,["Biyolog"]],[/[sş]ehir|b[öo]lge plan/i,["Şehir Plancısı"]],[/k[üu]t[üu]phane|bilgi ve belge/i,["Kütüphaneci"]],[/muhasebe|maliye|i[sş]letme|iktisat|ekonomi|bankac[ıi]l[ıi]k|finans|y[öo]netim/i,["Muhasebeci","Veznedar","Tahsildar","Merkezi Satınalma Uzman Yrd.","Memur","Büro Personeli"]],[/bilgisayar|yaz[ıi]l[ıi]m|bilgi[sş]im|programc[ıi]|veri/i,["Programcı","Bilgisayar İşletmeni","Veri Hazırlama ve Kontrol İşletmeni"]],[/grafik|g[öo]rsel/i,["Grafiker"]],[/mütercim|[çc]eviri|dil/i,["Mütercim"]],[/sekreter|b[üu]ro|[öo]nb[üu]ro/i,["Sekreter","Büro Personeli","Memur"]],[/teknik|elektrik|elektronik|makine|in[sş]aat|harita|otomotiv|mekatronik/i,["Tekniker","Teknisyen","Diğer Teknik Hizmet Personeli","Mühendis"]],[/itfaiye/i,["İtfaiyeci"]],[/g[üu]venlik/i,["Koruma ve Güvenlik Görevlisi","Güvenlik Görevlisi"]]];
var GENEL=["Memur","Büro Personeli","Destek Personeli","Koruma ve Güvenlik Görevlisi","Hizmetli","Bilgisayar İşletmeni","Veri Hazırlama ve Kontrol İşletmeni","Şoför"];
function ilgi(u){var b=ST.p.bolum||"",sk=0;BOLUM.forEach(function(x){if(x[0].test(b)&&x[1].indexOf(u)>-1)sk=Math.max(sk,3)});if(sk===0&&GENEL.indexOf(u)>-1)sk=1;if(sk===0&&!b.trim())sk=1;return sk}
function plan(){
  var n=Math.max(1,Math.ceil((parseInt(ST.p.limit)||30)/5));while(ST.plan.length<n)ST.plan.push("kesin");ST.plan.length=n;
  $("plan").innerHTML=ST.plan.map(function(v,i){var a=i*5+1,z=Math.min((parseInt(ST.p.limit)||30),i*5+5);return '<div class="plan-sat"><b>Tercih '+a+" – "+z+'</b><span class="seg">'+["zor","orta","kesin"].map(function(t){return '<button data-a="plan" data-n="'+i+'" data-v="'+t+'" class="'+(v===t?"on "+t:"")+'">'+AD[t]+'</button>'}).join("")+'</span></div>'}).join("");
}
function olustur(){
  var puan=num(ST.p.puan),not=$("olusturNot");
  if(puan==null){not.textContent="Önce 1. adımda KPSS puanını yaz.";return}
  var lim=Math.max(1,parseInt(ST.p.limit)||30),us=unvanlar(ST.p.ogr),hav={zor:[],orta:[],kesin:[]};
  us.forEach(function(u){var t=tahmin({u:u});if(!t)return;var sk=ilgi(u);if(sk===0)return;
    if(t.lv==="zor"&&puan<t.min-6)return;
    hav[t.lv].push({u:u,sk:sk,reach:puan-t.min,kont:t.kont})});
  hav.zor.sort(function(a,b){return b.sk-a.sk||b.reach-a.reach});
  hav.orta.sort(function(a,b){return b.sk-a.sk||b.kont-a.kont});
  hav.kesin.sort(function(a,b){return b.sk-a.sk||b.kont-a.kont});
  var yeni=[],kul={},tekrar=0,yedek=0,sira={zor:["zor","orta","kesin"],orta:["orta","kesin","zor"],kesin:["kesin","orta","zor"]};
  for(var bl=0;bl*5<lim;bl++){
    var lv=ST.plan[bl]||"kesin",havuz=[];
    sira[lv].some(function(k){if(hav[k].length){havuz=hav[k];if(k!==lv)yedek++;return true}});
    if(!havuz.length)break;
    var adet=Math.min(5,lim-bl*5),blk={};
    var adaylar=havuz.slice().sort(function(a,b){return (kul[a.u]||0)-(kul[b.u]||0)||b.sk-a.sk});
    if(adaylar.length<adet){sira[lv].forEach(function(k){hav[k].forEach(function(c){if(!adaylar.some(function(z){return z.u===c.u})&&adaylar.length<adet*2){adaylar.push(c);yedek++}})})}
    for(var s=0;s<adet;s++){
      var c=adaylar.filter(function(x){return !blk[x.u]})[0],x2="";
      if(!c){c=adaylar[s%adaylar.length]}
      if(kul[c.u]){tekrar++;x2="Farklı kurum/il seç ("+(kul[c.u]+1)+")"}
      kul[c.u]=(kul[c.u]||0)+1;blk[c.u]=1;yeni.push({u:c.u,x:x2,k:"",m:""})}}
  ST.l=yeni;ST.b={};ST.plan.forEach(function(v,i){ST.b[i]=v});
  kaydet();ciz();
  not.textContent=ST.l.length+" tercih oluşturuldu."+(tekrar?" Aynı unvan farklı kurum/il için tekrar yazıldı; her satırda kılavuzdan kurum/il seçmen gerekir (kurum/il bazlı taban puanımız henüz yok)."+"":"")+(yedek?" Bazı gruplarda istediğin zorlukta unvan çıkmadı, en yakın zorluktan dolduruldu.":"")+" Aşağıda inceleyip ↑↓ ile değiştirebilirsin.";
  var el=$("s2b");if(el.scrollIntoView)el.scrollIntoView({behavior:"smooth"});
}
$("olustur").onclick=olustur;
document.addEventListener("click",function(e){var h=e.target.closest("[data-hazir]");if(h){ST.plan=HAZIR[h.dataset.hazir].slice();kaydet();plan();return}
  var b=e.target.closest('button[data-a="plan"]');if(b){ST.plan[+b.dataset.n]=b.dataset.v;kaydet();plan()}});
profil();plan();ciz();
})();
