/* KH-fb91ce4cf50a-2026 © KamuHavuzu. Tüm hakları saklıdır. */
/* Reklam kodu yalnızca kullanıcı açıkça kabul ederse yüklenir. */
(function(){
 var K='k_cerez',v=null, reklamYuklu=false;
 try{v=localStorage.getItem(K)}catch(e){}
 var base=document.currentScript?document.currentScript.src.replace(/cerez\.js.*$/,''):'';
 var reklamSayfasi=location.pathname==='/' || /\/index\.html$/.test(location.pathname);
 var AD_CLIENT='ca-pub-4496520761412964';
 function reklamYukle(){
  if(!reklamSayfasi||reklamYuklu||document.getElementById('kh-adsense'))return;
  reklamYuklu=true;
  var s=document.createElement('script');
  s.id='kh-adsense';s.async=true;
  s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+AD_CLIENT;
  s.crossOrigin='anonymous';
  document.head.appendChild(s);
 }
 if(v==='kabul')reklamYukle();
 function kaydet(x){try{localStorage.setItem(K,x)}catch(e){}}
 function kapat(){var b=document.getElementById('krCerez');if(b)b.remove()}
 function goster(){
  if(document.getElementById('krCerez'))return;
  var d=document.createElement('div');d.id='krCerez';d.setAttribute('role','dialog');d.setAttribute('aria-label','Çerez tercihi');
  d.style.cssText='position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483000;background:#fff;color:#13233a;border:1px solid #cfd9e6;border-radius:14px;padding:14px 16px;box-shadow:0 10px 40px rgba(0,0,0,.3);font:14px/1.45 system-ui,Arial,sans-serif;max-width:560px;margin:0 auto';
  d.innerHTML='<b>Çerez tercihin</b><p style="margin:6px 0 10px">KamuHavuzu, Google AdSense reklam kodunu yalnızca kabul edersen yükler. “Yalnızca gerekli” seçeneğinde reklam kodu yüklenmez. Ayrıntılar: <a href="'+base+'bilgi.html#cerez" style="color:#174d7a;font-weight:700">Çerez politikası</a>.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="krCerezK" style="flex:1;min-width:130px;background:#173e66;color:#fff;border:0;border-radius:9px;padding:10px;font-weight:700;cursor:pointer">Kabul et</button><button type="button" id="krCerezR" style="flex:1;min-width:130px;background:#eef2f7;color:#173e66;border:0;border-radius:9px;padding:10px;font-weight:700;cursor:pointer">Yalnızca gerekli</button></div>';
  document.body.appendChild(d);
  document.getElementById('krCerezK').onclick=function(){kaydet('kabul');v='kabul';reklamYukle();kapat()};
  document.getElementById('krCerezR').onclick=function(){
   var once=v;kaydet('red');v='red';kapat();
   if(once==='kabul'&&reklamYuklu)location.reload();
  };
 }
 window.krCerezAc=goster;
 function hazir(){
  if(v!=='kabul'&&v!=='red')setTimeout(goster,600);
  var a=document.getElementById('krCerezDegis');if(a)a.onclick=goster;
  var s=document.getElementById('krVeriSil');
  if(s)s.onclick=function(){
   if(!confirm('Bu cihazdaki tüm KamuHavuzu verileri (favoriler, KPSS bilgileri, tercihler) silinsin mi?'))return;
   try{localStorage.clear();sessionStorage.clear()}catch(e){}
   if(window.caches)caches.keys().then(function(k){k.forEach(function(x){caches.delete(x)})});
   var m=document.getElementById('krVeriSilSonuc');if(m)m.textContent='Bu cihazdaki veriler silindi.';
  };
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',hazir);else hazir();

 var OK=['kamuhavuzu.github.io','localhost','127.0.0.1'];
 if(location.protocol!=='file:'&&OK.indexOf(location.hostname)<0){
  document.addEventListener('DOMContentLoaded',function(){
   var b=document.createElement('div');
   b.style.cssText='position:sticky;top:0;z-index:2147483647;background:#b3261e;color:#fff;padding:12px 16px;font:700 15px/1.4 system-ui,Arial,sans-serif;text-align:center';
   b.innerHTML='⚠ Bu sayfa KamuHavuzu’nun izinsiz bir kopyası olabilir. Orijinal site: <a href="https://kamuhavuzu.github.io" style="color:#ffd23f">kamuhavuzu.github.io</a>';
   document.body.insertBefore(b,document.body.firstChild);
  });
 }
})();