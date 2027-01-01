/* KH-fb91ce4cf50a-2026 (c) KamuHavuzu. İsteğe bağlı hesap: giriş, tercih/favori senkronu, şifre sıfırlama, hesap silme. */
(function(){
var API="https://kamuhavuzu-hesap.nazanamk.workers.dev";/* Cloudflare Worker adresi */
if(!API)return;
var KEYS=["k_egitim","k_bolum","k_tur","k_puan","k_sehir","k_kurum","k_calisma","k_kaynak","k_ehliyet","k_cip","k_fav","k_manuel","k_gorulen","k_compare","k_saved_searches","k_basvuru","k_aday_ek","k_quick_edu","k_quick_city","k_quick_score","k_quick_dept"];
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return null}
function api(yol,metot,govde,keep){
 var h={"Content-Type":"application/json"},t=ls("kh_oturum");if(t)h.Authorization="Bearer "+t;
 return fetch(API.replace(/\/$/,"")+yol,{method:metot,headers:h,body:govde?JSON.stringify(govde):undefined,keepalive:!!keep}).then(function(r){return r.json().catch(function(){return{}}).then(function(j){j._durum=r.status;return j})});
}
function anlik(){var o={};KEYS.forEach(function(k){var v=ls(k);if(v!==null)o[k]=v});return o}
var son=JSON.stringify(anlik()),mesgul=false;
function oturumKapandi(){ls("kh_oturum",null);ls("kh_eposta",null);ls("kh_senk_t",null);dugme()}
function yukle(){/* sunucudaki tercihleri al; sunucu daha yeniyse uygula */
 if(!ls("kh_oturum"))return Promise.resolve();
 return api("/veri","GET").then(function(j){
  if(j._durum===401){oturumKapandi();return}
  if(j._durum!==200)return;
  var t=parseInt(ls("kh_senk_t")||"0",10);
  if(j.veri&&j.guncelleme>t){
   KEYS.forEach(function(k){if(typeof j.veri[k]==="string")ls(k,j.veri[k])});
   ls("kh_senk_t",String(j.guncelleme));
   location.reload();return;
  }
  if(!j.veri)return gonder(true);
 }).catch(function(){});
}
function gonder(zorla,keep){
 if(!ls("kh_oturum")||mesgul)return Promise.resolve();
 var s=JSON.stringify(anlik());if(!zorla&&s===son)return Promise.resolve();
 mesgul=true;
 return api("/veri","PUT",{veri:anlik()},keep).then(function(j){
  if(j._durum===401)oturumKapandi();
  else if(j._durum===200){son=s;ls("kh_senk_t",String(j.guncelleme))}
 }).catch(function(){}).then(function(){mesgul=false});
}
setInterval(function(){gonder(false)},5000);
document.addEventListener("visibilitychange",function(){if(document.visibilityState==="hidden")gonder(false,true)});

/* ---------- arayüz ---------- */
var st=document.createElement("style");
st.textContent=".khH-ov{position:fixed;inset:0;z-index:2147482000;background:rgba(10,20,35,.55);display:flex;align-items:center;justify-content:center;padding:14px}"+
".khH{background:var(--kart,#fff);color:var(--yazi,#13233a);border:1px solid var(--cizgi,#d8e0ea);border-radius:16px;max-width:440px;width:100%;max-height:92vh;overflow:auto;padding:18px;font:14px/1.5 system-ui,Arial,sans-serif;box-shadow:0 14px 50px rgba(0,0,0,.35)}"+
".khH h2{margin:0 0 4px;font-size:18px}.khH p{margin:6px 0}.khH .alt{color:#5b6b7b;font-size:13px}"+
".khH input[type=email],.khH input[type=password]{width:100%;box-sizing:border-box;padding:10px;margin:4px 0 8px;border:1px solid var(--cizgi,#c5d0dc);border-radius:9px;font:inherit;background:var(--zemin,#fff);color:inherit}"+
".khH label.o{display:flex;gap:8px;align-items:flex-start;margin:7px 0;font-size:13px}.khH label.o input{margin-top:3px}"+
".khH button{font:inherit;cursor:pointer;border-radius:10px;padding:9px 14px;font-weight:700}"+
".khH .b1{background:#173e66;color:#fff;border:0}.khH .b1[disabled]{opacity:.45;cursor:not-allowed}"+
".khH .b2{background:transparent;color:inherit;border:1px solid #c5d0dc}.khH .b3{background:#b3261e;color:#fff;border:0}"+
".khH .sek{display:flex;gap:6px;margin:10px 0}.khH .sek button{flex:1;padding:8px}.khH .sek .ac{background:#173e66;color:#fff;border:0}.khH .sek .pa{background:transparent;border:1px solid #c5d0dc;color:inherit}"+
".khH .ms{min-height:20px;font-weight:700;margin-top:8px}.khH .ms.h{color:#b3261e}.khH .ms.t{color:#1a7f4b}"+
"#mnHesap{background:#2563eb;color:#fff;border:0;border-radius:10px;height:36px;padding:0 12px;font:700 13.5px system-ui,Arial,sans-serif;cursor:pointer;white-space:nowrap}#mnHesap:hover{background:#1d4ed8}"+
"#btnZil{color:#f5b301;background:rgba(245,179,1,.16)}#btnZil:hover{background:rgba(245,179,1,.28)}"+
".khH .lnk{background:none;border:0;padding:0;color:#174d7a;text-decoration:underline;font-weight:600}";
st.textContent+=".khH button{min-height:44px}"+
":root[data-tema=koyu] .khH .lnk,:root[data-tema=koyu] .khH a{color:#8fd0ff}:root[data-tema=koyu] .khH .alt{color:#b6c6d3}:root[data-tema=koyu] .khH .ms.h{color:#ff9b93}:root[data-tema=koyu] .khH .ms.t{color:#7fe0a8}"+
"@media(prefers-color-scheme:dark){:root:not([data-tema=acik]) .khH .lnk,:root:not([data-tema=acik]) .khH a{color:#8fd0ff}:root:not([data-tema=acik]) .khH .alt{color:#b6c6d3}}";
document.head.appendChild(st);

/* Masaüstü erişilebilirlik ve kontrast düzeltmeleri */
st.textContent +=
".khH input[type=email],.khH input[type=password]{color:#111827!important;-webkit-text-fill-color:#111827!important;background:#fff!important;caret-color:#111827!important}"+
".khH input::placeholder{color:#667085!important;opacity:1}"+
".khH input[type=email]:focus,.khH input[type=password]:focus{outline:3px solid rgba(37,99,235,.22);outline-offset:1px;border-color:#2563eb!important}"+
".kr-yeni .sosyal a{color:#173e66!important;background:#edf3f9!important;border:1px solid #d9e4ef;box-shadow:0 1px 3px rgba(16,42,76,.08)}"+

".kr-yeni .sosyal a:hover,.kr-yeni .sosyal a:focus-visible{color:#102a4c!important;background:#f5c84c!important;border-color:#e3b72f;transform:translateY(-2px)}"+
".kr-yeni .sosyal a:focus-visible{outline:3px solid rgba(37,99,235,.35);outline-offset:3px}";

var ov=null;
function kapat(){if(ov){ov.remove();ov=null}document.removeEventListener("keydown",esc)}
function esc(e){if(e.key==="Escape")kapat()}
function ac(html){kapat();ov=document.createElement("div");ov.className="khH-ov";ov.innerHTML='<div class="khH" role="dialog" aria-modal="true" aria-label="Hesap">'+html+'</div>';
 ov.addEventListener("mousedown",function(e){if(e.target===ov)kapat()});document.body.appendChild(ov);document.addEventListener("keydown",esc);return ov.firstChild}
function q(k,s){return k.querySelector(s)}
function msg(k,m,tur){var e=q(k,".ms");e.textContent=m||"";e.className="ms"+(tur?" "+tur:"")}
var HATA="Bağlantı kurulamadı. Biraz sonra tekrar dene.";
var BILGI='bilgi.html#gizlilik';

function girisEkrani(sek){
 var k=ac('<h2>Hesap</h2><p class="alt">İsteğe bağlı. Üye olmadan da siteyi kullanabilirsin. Üye olursan puan, bölüm ve favorilerin her girişte hazır gelir.</p>'+
  '<div class="sek"><button type="button" class="'+(sek==="giris"?"ac":"pa")+'" data-s="giris">Giriş yap</button><button type="button" class="'+(sek==="kayit"?"ac":"pa")+'" data-s="kayit">Üye ol</button></div>'+
  '<label for="khE">E-posta</label><input type="email" id="khE" autocomplete="email" maxlength="254">'+
  '<label for="khS">Şifre'+(sek==="kayit"?' (en az 8 karakter)':'')+'</label><input type="password" id="khS" autocomplete="'+(sek==="kayit"?"new-password":"current-password")+'" maxlength="200">'+
  '<label class="o"><input type="checkbox" id="khGoster"> Şifreyi göster</label>'+
  (sek==="kayit"?'<label class="o"><input type="checkbox" id="khR1"><span><a href="'+BILGI+'" target="_blank" rel="noopener">Aydınlatma metnini</a> okudum. E-posta adresimin, bölüm/puan/sertifika bilgilerimin ve favori ilanlarımın hesabımın oluşturulması ve site deneyiminin bana göre hazırlanması amacıyla işlenmesine açık rıza veriyorum.</span></label>'+
   '<label class="o"><input type="checkbox" id="khR2"><span>Verilerimin hizmetin sunulması amacıyla yurt dışında bulunan altyapı ve e-posta hizmet sağlayıcılarına aktarılmasına açık rıza veriyorum.</span></label>'+
   '<p class="alt">“Üye ol” düğmesi iki kutu işaretlenince açılır.</p><p class="alt">Rızanı dilediğin zaman hesabını silerek geri alabilirsin. Ad, T.C. kimlik no, doğum tarihi istenmez.</p>':
   '<p><button type="button" class="lnk" id="khUnut">Şifremi unuttum</button></p>')+
  '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="b1" id="khGo">'+(sek==="kayit"?"Üye ol":"Giriş yap")+'</button><button type="button" class="b2" id="khIptal">Vazgeç</button></div><div class="ms" aria-live="polite"></div>');
 var bs=k.querySelectorAll(".sek button");for(var i=0;i<bs.length;i++)bs[i].onclick=function(){girisEkrani(this.getAttribute("data-s"))};
 q(k,"#khIptal").onclick=kapat;
 q(k,"#khGoster").onchange=function(){q(k,"#khS").type=this.checked?"text":"password"};
 var go=q(k,"#khGo");
 if(sek==="kayit"){var r1=q(k,"#khR1"),r2=q(k,"#khR2");go.disabled=true;var gunc=function(){go.disabled=!(r1.checked&&r2.checked)};r1.onchange=gunc;r2.onchange=gunc}
 else q(k,"#khUnut").onclick=function(){unuttum(q(k,"#khE").value)};
 function gonderForm(){
  var e=q(k,"#khE").value.trim(),s=q(k,"#khS").value;
  if(!e||!s){msg(k,"E-posta ve şifre yaz.","h");return}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)){msg(k,"E-posta adresi eksik görünüyor.","h");return}
  if(sek==="kayit"&&s.length<8){msg(k,"Şifre en az 8 karakter olmalı.","h");return}
  go.disabled=true;msg(k,"Bekleniyor...");
  var g={eposta:e,sifre:s};if(sek==="kayit"){g.riza1=q(k,"#khR1").checked;g.riza2=q(k,"#khR2").checked}
  api(sek==="kayit"?"/kayit":"/giris","POST",g).then(function(j){
   if(j.dogrulama){msg(k,j.mesaj,"t");return}
   if(!j.token){msg(k,j.hata||HATA,"h");go.disabled=false;return}
   girildi(k,j.token,e);
  }).catch(function(){msg(k,HATA,"h");go.disabled=false});
 }
 go.onclick=gonderForm;
 q(k,"#khS").onkeydown=function(e){if(e.key==="Enter"&&!go.disabled)gonderForm()};
 q(k,"#khE").focus();
}
function girildi(k,token,eposta){
 ls("kh_oturum",token);ls("kh_eposta",eposta);ls("kh_senk_t","0");
 msg(k,"✓ Giriş yapıldı.","t");
 api("/veri","GET").then(function(v){
  if(v.veri){ls("kh_senk_t",String(v.guncelleme));KEYS.forEach(function(x){if(typeof v.veri[x]==="string")ls(x,v.veri[x])});location.reload()}
  else gonder(true).then(function(){kapat();dugme()});
 }).catch(function(){kapat();dugme()});
}
function dogrulaEkrani(tok){
 var k=ac('<h2>E-postanı doğrula</h2><label for="khS">Üye olurken belirlediğin şifre</label><input type="password" id="khS" autocomplete="current-password" maxlength="200">'+
  '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="b1" id="khGo">Hesabımı aç</button><button type="button" class="b2" id="khIptal">Vazgeç</button></div><div class="ms" aria-live="polite"></div>');
 q(k,"#khIptal").onclick=kapat;
 var go=q(k,"#khGo");
 go.onclick=function(){
  var s=q(k,"#khS").value;if(!s){msg(k,"Şifreni yaz.","h");return}
  go.disabled=true;msg(k,"Bekleniyor...");
  api("/dogrula","POST",{token:tok,sifre:s}).then(function(j){
   if(!j.token){msg(k,j.hata||HATA,"h");go.disabled=false;return}
   try{history.replaceState(null,"",location.pathname+location.hash)}catch(e){}
   girildi(k,j.token,j.eposta);
  }).catch(function(){msg(k,HATA,"h");go.disabled=false});
 };
}
function unuttum(e0){
 var k=ac('<h2>Şifremi unuttum</h2><p class="alt">Kayıtlı e-posta adresine şifre sıfırlama bağlantısı göndeririz.</p><label for="khE">E-posta</label><input type="email" id="khE" autocomplete="email" maxlength="254">'+
  '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="b1" id="khGo">Bağlantı gönder</button><button type="button" class="b2" id="khGeri">Geri</button></div><div class="ms" aria-live="polite"></div>');
 q(k,"#khE").value=e0||"";q(k,"#khGeri").onclick=function(){girisEkrani("giris")};
 q(k,"#khGo").onclick=function(){
  var e=q(k,"#khE").value.trim();if(!e){msg(k,"E-posta yaz.","h");return}
  msg(k,"Bekleniyor...");
  api("/sifre-sifirla-iste","POST",{eposta:e}).then(function(j){msg(k,j.mesaj||j.hata||HATA,j.ok?"t":"h")}).catch(function(){msg(k,HATA,"h")});
 };
}
function sifirlaEkrani(tok){
 var k=ac('<h2>Yeni şifre belirle</h2><label for="khS">Yeni şifre (en az 8 karakter)</label><input type="password" id="khS" autocomplete="new-password" maxlength="200">'+
  '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="b1" id="khGo">Şifreyi kaydet</button><button type="button" class="b2" id="khIptal">Vazgeç</button></div><div class="ms" aria-live="polite"></div>');
 q(k,"#khIptal").onclick=kapat;
 q(k,"#khGo").onclick=function(){
  var s=q(k,"#khS").value;if(s.length<8){msg(k,"Şifre en az 8 karakter olmalı.","h");return}
  msg(k,"Bekleniyor...");
  api("/sifre-sifirla","POST",{token:tok,sifre:s}).then(function(j){
   if(j.ok){try{history.replaceState(null,"",location.pathname+location.hash)}catch(e){}girisEkrani("giris");msg(ov.firstChild,"✓ Şifren değişti. Yeni şifrenle giriş yapabilirsin.","t")}
   else msg(k,j.hata||HATA,"h");
  }).catch(function(){msg(k,HATA,"h")});
 };
}
function hesapEkrani(){
 var k=ac('<h2>Hesabım</h2><p></p><p class="alt">Bölüm, puan ve favorilerin bu hesapta saklanır; her girişte otomatik gelir. Ad, T.C. kimlik no, doğum tarihi saklanmaz.</p>'+
  '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="b1" id="khCik">Çıkış yap</button><button type="button" class="b2" id="khKapat">Kapat</button></div>'+
  '<hr style="border:0;border-top:1px solid var(--cizgi,#d8e0ea);margin:14px 0"><p><button type="button" class="lnk" id="khSilAc">Hesabımı ve verilerimi sil</button></p><div id="khSilKutu" hidden>'+
  '<p class="alt">Bu işlem geri alınamaz. Onaylamak için şifreni yaz.</p><input type="password" id="khS" autocomplete="current-password" maxlength="200"><button type="button" class="b3" id="khSil">Kalıcı olarak sil</button></div><div class="ms" aria-live="polite"></div>');
 k.querySelectorAll("p")[0].textContent=ls("kh_eposta")||"";
 q(k,"#khKapat").onclick=kapat;
 q(k,"#khCik").onclick=function(){gonder(false).then(function(){return api("/cikis","POST",{})}).catch(function(){}).then(function(){oturumKapandi();kapat()})};
 q(k,"#khSilAc").onclick=function(){q(k,"#khSilKutu").hidden=false};
 q(k,"#khSil").onclick=function(){
  var s=q(k,"#khS").value;if(!s){msg(k,"Şifreni yaz.","h");return}
  msg(k,"Bekleniyor...");
  api("/hesap-sil","POST",{sifre:s}).then(function(j){
   if(j.ok){oturumKapandi();ac('<h2>Hesabın silindi</h2><p>Hesabın ve sunucudaki tüm verilerin kalıcı olarak silindi. Bu cihazdaki tercihlerin duruyor; istersen Bilgi sayfasından onları da silebilirsin.</p><button type="button" class="b1" id="khTamam">Tamam</button>');q(ov,"#khTamam").onclick=kapat}
   else msg(k,j.hata||HATA,"h");
  }).catch(function(){msg(k,HATA,"h")});
 };
}
var btn=null;
function dugme(){if(btn)btn.textContent=ls("kh_oturum")?"Hesabım":"Giriş yap"}
function kur(){
 // Hesap düğmesini mevcut katalog menüsüne ekle; masaüstü ve mobilde aynı yerden erişilsin.
 var menu=document.querySelector("header .menu-katalog .menu");
 if(menu){btn=document.createElement("button");btn.type="button";btn.id="mnHesap";menu.insertBefore(btn,document.getElementById("sosyal")||null);
  btn.onclick=function(){menu.closest("details").open=false;ls("kh_oturum")?hesapEkrani():girisEkrani("giris")};dugme()}
 var m=location.search.match(/[?&]sifirla=([^&]+)/);
 if(m)sifirlaEkrani(decodeURIComponent(m[1]));
 var d=location.search.match(/[?&]dogrula=([^&]+)/);
 if(d)dogrulaEkrani(decodeURIComponent(d[1]));
 yukle();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",kur);else kur();
})();
