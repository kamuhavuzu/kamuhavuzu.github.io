/* KamuHavuzu uygulama arayuzu: yalnizca ana ekrandan (PWA/TWA) acilinca devreye girer. Web sitesi degismez. */
(function(){
var d=document,de=d.documentElement,ls=window.localStorage;
function ss(k,v){try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v)}catch(e){}}
var zorla=/[?&]uygulama=(\d)/.exec(location.search);
if(zorla){ss("kh_uyg_test",zorla[1])}
var acik=ss("kh_uyg_test")==="1"
 ||(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)
 ||(window.matchMedia&&matchMedia("(display-mode: fullscreen)").matches)
 ||window.navigator.standalone===true
 ||(d.referrer||"").indexOf("android-app://")===0;
if(ss("kh_uyg_test")==="0")acik=false;
if(!acik)return;
de.classList.add("uyg");try{localStorage.setItem("kh_tur_v1","1")}catch(e){}
var VIEWS=["ilan","uygun","takip","profil","kurs","daha","sss"];
var ICON={
 ilan:'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
 uygun:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
 takip:'<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1"/><path d="m9 13 2 2 4-4.5"/>',
 fav:'<path d="M12 20.5s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7.5 2.2c0 5.7-7.5 10.3-7.5 10.3Z"/>',
 profil:'<circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20c.9-3.6 3.8-5.6 7.2-5.6s6.3 2 7.2 5.6"/>',
 kurs:'<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6.5c2.5-2 5.5-2 8-1v13c-2.5-1-5.5-1-8 1-2.5-2-5.5-2-8-1Z"/><path d="M12 6.5v13"/>',
 daha:'<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>'
};
function svg(k){return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICON[k]+'</svg>'}
var TABS=[["ilan","İlanlar"],["uygun","Bana uygun"],["takip","Başvurular"],["profil","Profil"],["daha","Daha fazla"]];
var simdi="ilan";

function gor(v,o){
 o=o||{};
 if(VIEWS.indexOf(v)<0)v="ilan";
 var onceki=simdi;simdi=v;
 de.setAttribute("data-gor",v);
 ss("kh_uyg_gor",v);
 var an=(v==="sss"||v==="kurs")?"daha":v;
 [].forEach.call(d.querySelectorAll("#uygNav [data-t]"),function(b){
  var on=b.getAttribute("data-t")===an;
  b.classList.toggle("on",on);
  if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
 });
 if(!o.geri&&onceki!==v){try{history.pushState({uyg:v},"")}catch(e){}}
 if(!o.kaydirma)window.scrollTo(0,0);
}
function tikla(id){var e=d.getElementById(id);if(e)e.click()}

function kur(){
 /* Alt gezinme */
 var nav=d.createElement("nav");nav.id="uygNav";nav.setAttribute("aria-label","Uygulama menüsü");
 nav.innerHTML=TABS.map(function(t){
  return '<button type="button" data-t="'+t[0]+'"><span class="uyg-ik">'+svg(t[0])+'</span><span class="uyg-ad">'+t[1]+'</span></button>';
 }).join("");
 d.body.appendChild(nav);
 nav.addEventListener("click",function(e){
  var b=e.target.closest("[data-t]");if(!b)return;
  var t=b.getAttribute("data-t");
  if(t==="profil"){gor("profil");if(window.khUygProfilAc)window.khUygProfilAc();return}
  if(t===simdi&&t==="ilan"){window.scrollTo({top:0,behavior:"smooth"});return}
  gor(t);
 });

 /* Daha fazla gorunumu */
 var main=d.getElementById("ilanlar");
 var duyuru=d.querySelector(".duyuru");
 var kaynak=d.getElementById("kaynaklar");

 /* "Bana uygun" formu web'de filtre panelinin içinde; uygulamada o panel gizli olduğu için formu dışarı al. */
 var qm=d.querySelector(".kr-quick-match"),fk=d.querySelector(".kr-filter-card");
 if(main&&qm&&fk&&fk.parentNode===main){
  var sar=d.createElement("div");sar.className="kr-filter-card uyg-form";sar.appendChild(qm);main.insertBefore(sar,fk);
  var kd=d.getElementById("krQuickApply"),ks=d.getElementById("krQuickReset");
  if(kd)kd.hidden=false; if(ks)ks.hidden=false;
 }
 var daha=d.createElement("section");daha.id="uygDaha";
 function satir(ad,alt,ik,tur,hedef){
  var e=d.createElement(tur==="a"?"a":"button");
  if(tur==="a")e.href=hedef;else e.type="button";
  e.className="uyg-satir";
  e.innerHTML='<span class="uyg-satir-ik">'+ik+'</span><span class="uyg-satir-m"><b>'+ad+'</b>'+(alt?'<small>'+alt+'</small>':'')+'</span><span class="uyg-ok" aria-hidden="true">›</span>';
  if(tur==="b")e.addEventListener("click",hedef);
  return e;
 }
 function grup(baslik,ogeler){
  var g=d.createElement("div");g.className="uyg-grup";
  if(baslik){var h=d.createElement("h2");h.textContent=baslik;g.appendChild(h)}
  var k=d.createElement("div");k.className="uyg-kart";
  ogeler.forEach(function(o){k.appendChild(o)});g.appendChild(k);return g;
 }
 var E=function(s){return '<span style="font-size:19px;line-height:1">'+s+'</span>'};
 daha.appendChild(grup("Kısayollar",[
  satir("Şehirlere göre","İlanları şehre göre filtrele",E("📍"),"b",function(){gor("ilan");tikla("mnIller")}),
  satir("KPSS şartı görünmüyor","KPSS aramayan ilanlar",E("🆓"),"b",function(){gor("ilan");setTimeout(function(){if(typeof sekmeAc==="function")sekmeAc("sartsiz")},80)}),
  satir("Favorilerim","Kaydettiğin ilanlar",E("❤️"),"b",function(){gor("ilan");setTimeout(function(){tikla("mnFav")},80)}),
  satir("Ücretsiz kurslar","Halk eğitimi merkezi kursları",E("🎓"),"b",function(){gor("kurs");if(window.khUygKursAc)window.khUygKursAc()}),
  satir("Takvime ekle","Son başvuru tarihlerini kaydet",E("📅"),"b",function(){tikla("mnTakvim")}),
  satir("Günün ilanı videosu","Kısa video özeti",E("▶️"),"a","videolar.html")
 ]));
 daha.appendChild(grup("Keşfet ve öğren",[
  satir("Keşfet","Kurum ve şehir sayfaları",E("🧭"),"a","kesfet/"),
  satir("Rehber","KPSS, başvuru ve ilan rehberleri",E("📘"),"a","rehber/"),
  satir("Tercih Simülasyonu","30 tercihini planla",E("🤖"),"a","tercih/simulasyon.html"),
  satir("Kariyer Rehberi","Meslek rehberleri",E("🎓"),"a","https://kamuhavuzurehber.github.io/"),
  satir("Topluluk","Soru sor, cevapla",E("💬"),"a","https://kamuhavuzu-topluluk.nazanamk.workers.dev/"),
  satir("Nasıl çalışır?","Sık sorulan sorular",E("💡"),"b",function(){gor("sss")}),
  satir("Sık sorulan 28 soru","KPSS süresi, yaş sınırı, 4/B hakları",E("❓"),"a","rehber/kamu-alimi-merak-edilenler.html"),
  satir("Sınav takvimi 2027","KPSS, ALES, MEB-AGS tarihleri",E("🗓️"),"a","rehber/sinav-takvimi-2027.html"),
      satir("Memuriyet şartları","26 soru: mülakat, bekçi, infaz",E("📋"),"a","rehber/memuriyet-sartlari-sorular.html"),
  satir("Sözleşmeliden geçiş","4/B personel kurum değiştirme",E("🔁"),"a","rehber/sozlesmeliden-sozlesmeliye-gecis.html")
 ]));
 var oge=[
  satir("Bildirimler","Yeni ilan ve son gün hatırlatmaları",E("🔔"),"b",function(){setTimeout(function(){tikla("btnZil")},0)}),
  satir("Giriş yap / Hesabım","İsteğe bağlı üyelik",E("👤"),"b",function(){tikla("mnHesap")}),
  satir("Açık / koyu tema","Görünümü değiştir",E("🌓"),"b",function(){tikla("btnTema")})
 ];
 daha.appendChild(grup("Hesap ve ayarlar",oge));
 daha.appendChild(grup("Hakkında",[
  satir("Hakkımızda","KamuHavuzu nedir?",E("ℹ️"),"a","bilgi.html#hakkinda"),
  satir("Gizlilik ve KVKK","Verilerin nasıl işlendiği",E("🔒"),"a","bilgi.html#gizlilik"),
  satir("İletişim","Bize ulaş",E("✉️"),"a","bilgi.html#iletisim")
 ]));
 var not=d.createElement("p");not.className="uyg-not";
 not.textContent="KamuHavuzu resmî kurum sitesi değildir ve hiçbir kamu kurumuyla bağlantısı yoktur. Başvurunu mutlaka resmî kaynaktan yap.";
 daha.appendChild(not);
 if(main)main.insertBefore(daha,main.firstChild);
 if(kaynak&&kaynak.parentNode===main){daha.appendChild(kaynak)}


 /* ===== Uygulamaya ozel: basvuru sekli + aciklanan sonuclar filtreleri ===== */
 var FK="kh_uyg_f",F={b:[],s:false};
 try{var _f=JSON.parse(ls.getItem(FK)||"{}");if(_f&&_f.b)F.b=_f.b.filter(function(x){return["online","sahsen","eposta"].indexOf(x)>=0});F.s=!!_f.s}catch(e){}
 function nz(x){return typeof norm==="function"?norm(x):String(x||"").toUpperCase()}
 function bsek(i){
  if(i._bs)return i._bs;
  var t=i.metinN||nz((i.title||"")+" "+(i.description||"")),r=[];
  if(i.basvuru_link||(i.basvuru_adresleri&&i.basvuru_adresleri.length)||/ONLINE|INTERNET|E-DEVLET|KARIYER KAPI|CEVRIMICI|ELEKTRONIK ORTAM|HTTPS?:\/\//.test(t))r.push("online");
  if(/SAHSEN|ELDEN|BIZZAT|POSTA ILE|KARGO|DILEKCE|EVRAKLARI TESLIM/.test(t))r.push("sahsen");
  if(i.basvuru_tur==="eposta"||i.basvuru_eposta||/E-?POSTA|@/.test(t))r.push("eposta");
  return(i._bs=r);
 }
 function sonucMu(i){if(i.sonuc_ilani)return true;return i._sn!==undefined?i._sn:(i._sn=/SONUC|YEDEK ADAY|YEDEK SIRADAN|KAZANAN|BASARILI OLAN|YERLES/.test(nz(i.title||"")))}
 window.khUygSonuc=function(){return F.s};
 window.khUygEk=function(i){
  if(F.s&&!sonucMu(i))return false;
  if(F.b.length){var b=bsek(i);if(!F.b.some(function(k){return b.indexOf(k)>=0}))return false}
  return true;
 };
 var fBar=d.createElement("div");fBar.id="uygFiltre";
 var sek=d.getElementById("sekmeler");
 if(sek&&sek.parentNode)sek.parentNode.insertBefore(fBar,sek);
 function fKaydet(){try{ls.setItem(FK,JSON.stringify(F))}catch(e){}}
 function fCiz(){
  /* Her sayı, o düğmeye basınca "Açık ilanlar"da listelenecek ilan sayısıdır (listeyle aynı süzgeç). */
  var hazir=typeof tum!=="undefined"&&tum.length&&typeof uygun==="function"&&typeof sekmeGecer==="function";
  function say(gecici){
   if(!hazir)return 0;
   var eski=F;F=gecici;
   try{var dd=durum(),bg=new Date();bg.setHours(0,0,0,0);return tum.filter(function(i){return uygun(i,dd)&&sekmeGecer(i,dd,bg,"hepsi")}).length}
   finally{F=eski}
  }
  function n(k){return say({b:[k],s:F.s})}
  var sn=say({b:F.b,s:true});
  var T=[["online","💻 Online"],["sahsen","🏢 Şahsen / elden"],["eposta","✉️ E-posta"]];
  fBar.innerHTML='<div class="uyg-fe">Başvuru şekli</div><div class="uyg-fc">'+T.map(function(t){
   return '<button type="button" class="uyg-ch'+(F.b.indexOf(t[0])>=0?" on":"")+'" data-b="'+t[0]+'">'+t[1]+(hazir?' <b>'+n(t[0])+'</b>':'')+'</button>'
  }).join("")+'<button type="button" class="uyg-ch uyg-ch-s'+(F.s?" on":"")+'" data-s="1">📢 Açıklanan sonuçlar'+(hazir?' <b>'+sn+'</b>':'')+'</button></div>';
 }
 fBar.addEventListener("click",function(e){
  var b=e.target.closest("button");if(!b)return;
  if(b.hasAttribute("data-s"))F.s=!F.s;
  else{var k=b.getAttribute("data-b"),x=F.b.indexOf(k);if(x>=0)F.b.splice(x,1);else F.b.push(k)}
  fKaydet();fCiz();if(typeof yenidenCiz==="function")yenidenCiz();
 });
 fCiz();
 var _bk=0,_bt=setInterval(function(){_bk++;if(typeof tum!=="undefined"&&tum.length){fCiz();clearInterval(_bt)}else if(_bk>60)clearInterval(_bt)},500);
 if(F.b.length||F.s)setTimeout(function(){if(typeof yenidenCiz==="function")yenidenCiz()},900);

 /* ===== Profil sekmesi (yalnizca bu cihazda saklanir) ===== */
 var PK="kh_uyg_profil",P={ad:"",soyad:"",foto:"",sert:[],tecrube:[]};
 try{var _p=JSON.parse(ls.getItem(PK)||"{}");for(var _k in P)if(_p&&_p[_k]!==undefined)P[_k]=_p[_k]}catch(e){}
 function pKaydet(){try{ls.setItem(PK,JSON.stringify(P))}catch(e){}}
 function esc(x){return String(x==null?"":x).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
 function Q(id){return d.getElementById(id)}
 function opts(id,bos){var s=Q(id);return s?[].map.call(s.options,function(o){return'<option value="'+esc(o.value)+'">'+esc(o.textContent)+'</option>'}).join(""):""}
 var pv=d.createElement("section");pv.id="uygProfil";
 pv.innerHTML=
  '<div class="uyg-pk"><div class="uyg-av" id="pvAv"></div><div class="uyg-pk-m"><b id="pvAd">Profilini oluştur</b><small>Sana özel ilanlar için bilgilerini ekle</small>'+
  '<div class="uyg-pk-b"><label class="uyg-btn">Fotoğraf<input type="file" id="pvFoto" accept="image/*" hidden></label><button type="button" class="uyg-btn uyg-btn-s" id="pvFotoSil">Kaldır</button></div></div></div>'+
  '<div class="uyg-form"><h3>Kişisel bilgiler</h3>'+
  '<div class="uyg-iki"><label>Ad<input id="pvAdi" maxlength="40" autocomplete="off"></label><label>Soyad<input id="pvSoyad" maxlength="40" autocomplete="off"></label></div>'+
  '<label>Yaşadığın şehir<select id="pvSehir">'+opts("krQuickCity")+'</select></label>'+
  '<div class="uyg-iki"><label>Eğitim düzeyi<select id="pvEdu">'+opts("krQuickEdu")+'</select></label><label>Yaş<input id="pvYas" type="number" inputmode="numeric" min="15" max="70"></label></div>'+
  '<label>Bölümün<input id="pvBolum" maxlength="80"></label>'+
  '<div class="uyg-iki"><label>KPSS puanın<input id="pvPuan" type="number" inputmode="decimal" step="0.01" min="0" max="100"></label><label>Sürücü belgesi<select id="pvEhl">'+opts("krQuickLicense")+'</select></label></div>'+
  '<div class="uyg-iki"><label>SGK günün<input id="pvSgk" type="number" inputmode="numeric" min="0"></label><label>Staj günün<input id="pvStaj" type="number" inputmode="numeric" min="0"></label></div>'+
  '<h3>Sertifikalar</h3><div class="uyg-ekle"><input id="pvSertG" maxlength="60" placeholder="Örn. ECDL, SRC, İlkyardım"><button type="button" class="uyg-btn" id="pvSertEkle">Ekle</button></div><div class="uyg-lst" id="pvSert"></div>'+
  '<h3>Tecrübeler</h3><div class="uyg-ekle"><input id="pvTecG" maxlength="60" placeholder="Görev / alan"><input id="pvTecY" type="number" inputmode="numeric" min="0" max="50" placeholder="Yıl" style="max-width:70px"><button type="button" class="uyg-btn" id="pvTecEkle">Ekle</button></div><div class="uyg-lst" id="pvTec"></div>'+
  '<button type="button" class="uyg-satir uyg-bel" id="pvBel"><span class="uyg-satir-m"><b>Belgelerim ve ek bilgilerim</b><small>Ehliyet sınıfı, sertifika belgeleri, engelli/öğrenci durumu</small></span><span class="uyg-ok">›</span></button>'+
  '<button type="button" class="uyg-ana" id="pvKaydet">Kaydet ve bana özel ilanları getir</button>'+
  '<p class="uyg-not">Bu bilgiler yalnızca bu cihazda saklanır, sunucuya gönderilmez. T.C. kimlik no gibi bilgiler istenmez.</p></div>'+
  '<div class="uyg-form"><h3>Sana özel ilanlar</h3><div id="pvOzel" class="uyg-ozel"></div></div>';
 if(main)main.insertBefore(pv,main.firstChild);
 function pDoldur(){
  function v(id,x){var e=Q(id);if(e)e.value=x==null?"":x}
  var ql=function(id){var e=Q(id);return e?e.value:""};
  v("pvAdi",P.ad);v("pvSoyad",P.soyad);v("pvSehir",ql("krQuickCity"));v("pvEdu",ql("krQuickEdu"));v("pvYas",ql("krQuickAge"));
  v("pvBolum",ql("krQuickDept"));v("pvPuan",ql("krQuickScore"));v("pvEhl",ql("krQuickLicense"));v("pvSgk",ql("krQuickSgk"));v("pvStaj",ql("krQuickIntern"));
  pCiz();
 }
 function pCiz(){
  var ad=(P.ad+" "+P.soyad).trim();
  Q("pvAd").textContent=ad||"Profilini oluştur";
  var av=Q("pvAv");
  av.innerHTML=P.foto?'<img alt="" src="'+esc(P.foto)+'">':'<span>'+esc((ad||"?").charAt(0).toUpperCase())+'</span>';
  Q("pvSert").innerHTML=P.sert.map(function(x,i){return'<span class="uyg-ch on">'+esc(x)+' <button type="button" data-ds="'+i+'" aria-label="Sil">×</button></span>'}).join("");
  Q("pvTec").innerHTML=P.tecrube.map(function(x,i){return'<span class="uyg-ch on">'+esc(x.u)+(x.y?' · '+esc(x.y)+' yıl':'')+' <button type="button" data-dt="'+i+'" aria-label="Sil">×</button></span>'}).join("");
 }
 function pUygula(){
  function set(id,val){var e=Q(id);if(e){e.value=val;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))}}
  set("krQuickCity",Q("pvSehir").value);set("krQuickEdu",Q("pvEdu").value);set("krQuickAge",Q("pvYas").value);
  set("krQuickDept",Q("pvBolum").value);set("krQuickScore",Q("pvPuan").value);set("krQuickLicense",Q("pvEhl").value);
  set("krQuickSgk",Q("pvSgk").value);set("krQuickIntern",Q("pvStaj").value);
  if(typeof hizliProfilDoldur==="function"){var o=window.ilanlaraKaydir;window.ilanlaraKaydir=function(){};try{hizliProfilDoldur()}finally{window.ilanlaraKaydir=o}}
 }
 function pOzel(){
  var box=Q("pvOzel");if(!box)return;
  if(typeof tum==="undefined"||!tum.length){box.innerHTML='<p class="uyg-not">İlanlar yükleniyor…</p>';return}
  var dd=durum(),sehir=Q("pvSehir").value;
  var kel=[].concat(P.sert,P.tecrube.map(function(x){return x.u}),[Q("pvBolum").value]).join(" ").split(/[\s,\/]+/).map(nz).filter(function(w){return w.length>=4});
  var L=tum.filter(function(i){return !i.iptal&&(i.kalan===null||i.kalan===undefined||i.kalan>=0)&&uygun(i,dd)}).map(function(i){
   var p=0;if(sehir&&sehirUyar(i.city,sehir))p+=3;
   kel.forEach(function(w){if((i.metinN||"").indexOf(w)>=0)p+=2});
   if(i.kalan!==null&&i.kalan!==undefined&&i.kalan<=7)p+=1;
   var ps=i.ai&&Array.isArray(i.ai.pozisyonlar)?i.ai.pozisyonlar:[];
   var durum="kontrol";
   if(ps.length&&typeof pozisyonDurumlari==="function"){
    var ds=pozisyonDurumlari(i,dd)||[];
    if(ds.some(function(x){return x.durum==="uygun"}))durum="uygun";
   }
   return{i:i,p:p,durum:durum}
  }).sort(function(a,b){return (a.durum==="uygun"?0:1)-(b.durum==="uygun"?0:1)||b.p-a.p});
  var kesin=L.filter(function(x){return x.durum==="uygun"}).length;
  var kontrol=L.length-kesin;
  if(!L.length){box.innerHTML='<p class="uyg-not">Şimdilik eşleşen ilan bulunamadı. Profil bilgilerini ve ilanların özel şartlarını kontrol et.</p>';return}
  box.innerHTML='<p class="uyg-not">🟢 Pozisyon şartları eşleşen: <b>'+kesin+'</b> · 🟡 Ayrıntılı kontrol gereken: <b>'+kontrol+'</b>. Bilgisi eksik ilanlar kesin uygun olarak gösterilmez.</p>'+
   L.slice(0,12).map(function(x){var i=x.i,oz=window.khPozisyonOzetText?window.khPozisyonOzetText(i):"",etiket=x.durum==="uygun"?"🟢 Pozisyon şartları eşleşiyor":"🟡 İlan şartlarını kontrol et";return'<button type="button" class="uyg-oz" data-id="'+esc(i.id)+'"><b>'+esc(i.title)+'</b><small>'+esc(i.institution)+(i.city?' · '+esc(i.city):'')+(i.kalan!=null?' · '+i.kalan+' gün kaldı':'')+'</small><small class="uyg-pos-summary">'+etiket+'</small>'+(oz?'<small class="uyg-pos-summary">'+esc(oz)+'</small>':'')+'</button>'}).join("");
 }
 pv.addEventListener("input",function(e){
  var id=e.target.id;
  if(id==="pvAdi"){P.ad=e.target.value.trim();pKaydet();pCiz()}
  else if(id==="pvSoyad"){P.soyad=e.target.value.trim();pKaydet();pCiz()}
 });
 pv.addEventListener("keydown",function(e){
  if(e.key!=="Enter")return;
  var id=e.target.id,dugme=id==="pvSertG"?"pvSertEkle":(id==="pvTecG"||id==="pvTecY")?"pvTecEkle":"";
  if(dugme){e.preventDefault();Q(dugme).click()}
 });
 pv.addEventListener("change",function(e){
  if(e.target.id!=="pvFoto"||!e.target.files||!e.target.files[0])return;
  var fr=new FileReader();fr.onload=function(){var im=new Image();im.onload=function(){
   var c=d.createElement("canvas"),z=256;c.width=c.height=z;var m=Math.min(im.width,im.height),cx=c.getContext("2d");
   cx.drawImage(im,(im.width-m)/2,(im.height-m)/2,m,m,0,0,z,z);
   try{P.foto=c.toDataURL("image/jpeg",.82)}catch(x){return}pKaydet();pCiz()};im.src=fr.result};
  fr.readAsDataURL(e.target.files[0]);e.target.value="";
 });
 pv.addEventListener("click",function(e){
  var b=e.target.closest("button");if(!b)return;
  if(b.id==="pvFotoSil"){P.foto="";pKaydet();pCiz()}
  else if(b.id==="pvSertEkle"){var t=Q("pvSertG").value.trim();if(t&&P.sert.length<30){P.sert.push(t);Q("pvSertG").value="";pKaydet();pCiz()}}
  else if(b.id==="pvTecEkle"){var u=Q("pvTecG").value.trim();if(u&&P.tecrube.length<30){P.tecrube.push({u:u,y:Q("pvTecY").value});Q("pvTecG").value="";Q("pvTecY").value="";pKaydet();pCiz()}}
  else if(b.hasAttribute("data-ds")){P.sert.splice(+b.getAttribute("data-ds"),1);pKaydet();pCiz();pOzel()}
  else if(b.hasAttribute("data-dt")){P.tecrube.splice(+b.getAttribute("data-dt"),1);pKaydet();pCiz();pOzel()}
  else if(b.id==="pvBel")gor("uygun");
  else if(b.id==="pvKaydet"){
   var pn=Q("pvPuan");
   if(pn.validity.badInput||(pn.value!==""&&(+pn.value<0||+pn.value>100))){b.textContent="KPSS puanı 0–100 arasında olmalı";pn.focus();setTimeout(function(){b.textContent="Kaydet ve bana özel ilanları getir"},2200);return}
   pUygula();pKaydet();pOzel();b.textContent="Kaydedildi ✓";setTimeout(function(){b.textContent="Kaydet ve bana özel ilanları getir"},1600)}
  else if(b.classList.contains("uyg-oz")&&typeof modalAc==="function")modalAc(b.getAttribute("data-id"));
 });
 pDoldur();
 window.khUygProfilAc=function(){pDoldur();pOzel()};


 /* ===== Ilan sayfasinda sart-sart uygunluk karti ===== */
 d.addEventListener("click",function(e){
  if(!e.target.closest||!e.target.closest("[data-uyg-profil]"))return;
  if(typeof modalKapat==="function")modalKapat();
  gor("profil");if(window.khUygProfilAc)window.khUygProfilAc();
 });

 /* ===== Halk egitimi kurslari (kurslar.json) ===== */
 var kv=d.createElement("section");kv.id="uygKurs";
 kv.innerHTML='<div class="uyg-form"><h3>Ücretsiz kurslar</h3><p class="uyg-not" style="text-align:left;margin:0 0 10px">Ücretsiz çevrim içi HEMBA kursları. Şehrindeki yüz yüze halk eğitimi kursları için e-Yaygın düğmesine dokun.</p>'+
  '<div class="uyg-iki"><label>Şehir<select id="kuSehir">'+opts("krQuickCity")+'</select></label><label>Ara<input id="kuAra" placeholder="Kurs adı"></label></div><div class="uyg-lst" style="margin-top:10px"><a class="uyg-btn" target="_blank" rel="noopener noreferrer" href="https://e-yaygin.meb.gov.tr/pageKurslar.aspx">e-Yaygın kursları</a><a class="uyg-btn uyg-btn-s" target="_blank" rel="noopener noreferrer" href="https://www.hemba.gov.tr/">HEMBA (e-Devlet onaylı sertifika)</a></div></div><div id="kuLst" class="uyg-ozel"></div><div id="kuDet" class="uyg-kd" hidden></div>';
 if(main)main.insertBefore(kv,main.firstChild);
 var KU=null;
 function kuYukle(cb){if(KU)return cb();fetch("kurslar.json",{cache:"no-cache"}).then(function(r){return r.ok?r.json():{kurslar:[]}}).catch(function(){return{kurslar:[]}}).then(function(j){KU=(j&&j.kurslar)||[];cb()})}
 function tr(t){return t?String(t).split("-").reverse().join("."):""}
 function kuCiz(){
  var sh=Q("kuSehir").value,q=nz(Q("kuAra").value.trim()),L=(KU||[]).filter(function(k){return(!sh||k.online||k.il===sh)&&(!q||nz(k.baslik+" "+(k.kurum||"")).indexOf(q)>=0)});
  Q("kuLst").innerHTML=L.length?L.slice(0,80).map(function(k){return'<button type="button" class="uyg-oz" data-k="'+esc(k.id)+'"><b>'+esc(k.baslik)+'</b><small>'+esc(k.kurum||"")+(k.online?' · 💻 Online':(k.il?' · '+esc(k.il)+(k.ilce?' / '+esc(k.ilce):''):''))+(k.kontenjan?(k.kayitli!=null?' · '+Math.max(0,k.kontenjan-k.kayitli)+' boş yer':' · '+k.kontenjan+' kişilik'):'')+'</small></button>'}).join(""):'<p class="uyg-not">Bu filtrede kurs bulunamadı ya da kurs verisi henüz eklenmedi.</p>';
 }
 window.khUygKursAc=function(){var s=Q("kuSehir");if(s&&!s.value){var c=Q("krQuickCity");if(c)s.value=c.value}kuYukle(kuCiz)};
 kv.addEventListener("input",function(e){if(e.target.id==="kuAra")kuCiz()});
 kv.addEventListener("change",function(e){if(e.target.id==="kuSehir")kuCiz()});
 kv.addEventListener("click",function(e){
  var b=e.target.closest("button");if(!b)return;
  var det=Q("kuDet");
  if(b.hasAttribute("data-kapat")){det.hidden=true;return}
  var id=b.getAttribute("data-k");if(!id)return;
  var k=(KU||[]).filter(function(x){return String(x.id)===id})[0];if(!k)return;
  var S=(k.online?[["💻","Çevrim içi · her yerden"],["🏫",k.kurum]]:[["📍",[k.il,k.ilce].filter(Boolean).join(" / ")],["🏫",k.bina||k.kurum],["🎓","Öğrenim: "+(k.ogrenim||"Belirtilmemiş")],["🧑","Yaş: "+(k.yas_min||18)+" – "+(k.yas_max||"Üst sınır yok")],
   ["📅","Başlangıç: "+tr(k.baslangic)],["🏁","Bitiş: "+tr(k.bitis)],["🗓️","Ders günleri: "+(k.gunler||"-")],["👥",(k.kontenjan||"?")+" kişilik"+(k.kayitli!=null?" · "+k.kayitli+" kayıtlı · "+Math.max(0,(k.kontenjan||0)-k.kayitli)+" boş yer":"")]]);
  if(k.sure_saat)S.push(["⏱️",k.sure_saat+" saat"]);
  det.innerHTML='<div class="uyg-kd-i"><button type="button" class="uyg-btn uyg-btn-s" data-kapat>← Geri</button><h2>'+esc(k.baslik)+'</h2><p class="uyg-not" style="text-align:left">'+esc(k.kurum||"")+'</p>'+
   '<div class="uyg-lst"><span class="uyg-ch on">'+(k.ucretsiz===false?"Ücretli":"Ücretsiz")+'</span>'+(k.online?'<span class="uyg-ch">Online · e-Devlet':(k.yuzyuze===false?'<span class="uyg-ch">Uzaktan</span>':'<span class="uyg-ch">Yüz yüze</span>'))+(k.online?"</span>":"")+'</div>'+
   '<ul class="uyg-kl">'+S.map(function(x){return'<li><span>'+x[0]+'</span>'+esc(x[1])+'</li>'}).join("")+'</ul>'+(k.aciklama?'<p>'+esc(k.aciklama)+'</p>':'')+
   (/^https:\/\//.test(k.basvuru_link||"")?'<a class="uyg-ana" style="display:block;text-align:center;text-decoration:none" target="_blank" rel="noopener noreferrer" href="'+esc(k.basvuru_link)+'">Kurumun başvuru sayfasını aç</a>':'')+'</div>';
  det.hidden=false;det.scrollTop=0;
 });
 /* Ic baglantilar: hash'e gore gorunum sec */
 function hashtan(h){
  if(!h||h==="#"||h==="#ilanlar")return "ilan";
  if(/^#krQuick|^#krQuickTitle/.test(h))return "uygun";
  if(h==="#khTrack"||h==="#khTrackTitle")return "takip";
  if(h==="#sss")return "sss";
  if(h==="#profil")return "profil";
  if(h==="#kurs")return "kurs";
  return null;
 }
 d.addEventListener("click",function(e){
  var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;
  var v=hashtan(a.getAttribute("href"));if(!v)return;
  e.preventDefault();gor(v);
 },true);
 window.addEventListener("hashchange",function(){var v=hashtan(location.hash);if(v)gor(v)});
 window.addEventListener("popstate",function(e){
  var v=(e.state&&e.state.uyg)||"ilan";gor(v,{geri:true,kaydirma:false});
 });
 /* "Benim özetim" kutuları listeyi ya da takip panelini açar; görünümü de oraya geçir. */
 d.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("[data-oz]");if(!b)return;
  var a=b.getAttribute("data-oz");
  if(a==="takip")gor("takip");else if(a!=="puan")gor("ilan");
 },true);
 /* Çevrimdışı uyarısı: her sekmede görünür. */
 var cd=d.createElement("p");cd.id="uygCevrimdisi";cd.setAttribute("role","status");
 cd.textContent="📴 Çevrimdışısın. Kayıtlı ilanlar gösteriliyor; güncel olmayabilir.";
 d.body.appendChild(cd);
 function ag(){cd.hidden=navigator.onLine!==false}
 window.addEventListener("online",ag);window.addEventListener("offline",ag);ag();
 var kayit=d.getElementById("krQuickApply");
 if(kayit)kayit.addEventListener("click",function(){
  setTimeout(function(){
   gor("ilan");
   var r=d.querySelector(".kr-results");
   if(r)window.scrollTo({top:Math.max(0,r.getBoundingClientRect().top+window.scrollY-70)});
  },60);
 });
 /* Ilan listesi ve filtre degisince ilan gorunumune don (arama kutusu vb.) */
 var ara=d.getElementById("btnAra");
 if(ara)ara.addEventListener("click",function(){gor("ilan",{kaydirma:true})});

 /* Boş adres parçası "ilan" sayılmasın; yoksa sayfa yenilenince açık sekme unutulur. */
 var bas=(location.hash&&hashtan(location.hash))||ss("kh_uyg_gor")||"ilan";
 try{history.replaceState({uyg:"ilan"},"")}catch(e){}
 simdi="";
 gor(bas==="daha"||bas==="sss"?"ilan":bas,{geri:true,kaydirma:true});
 if(bas==="uygun"||bas==="takip"||bas==="profil"||bas==="kurs")try{history.pushState({uyg:bas},"")}catch(e){}
 if(bas==="profil"&&window.khUygProfilAc)window.khUygProfilAc();
 if(bas==="kurs"&&window.khUygKursAc)window.khUygKursAc();
}
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",kur);else kur();
})();
