/* KamuHavuzu gizlilik modu: reklam/analiz çerezi veya üçüncü taraf izleme kodu yüklenmez. */
(function(){
"use strict";
window.krCerezAc=function(){
 var old=document.getElementById("krGizlilikBilgi");if(old)old.remove();
 var d=document.createElement("div");d.id="krGizlilikBilgi";
 d.style.cssText="position:fixed;inset:auto 12px 12px;z-index:2147483000;max-width:560px;margin:auto;background:#fff;color:#13233a;border:1px solid #cfd9e6;border-radius:14px;padding:16px;box-shadow:0 10px 40px rgba(0,0,0,.25);font:14px/1.5 system-ui,Arial,sans-serif";
 d.innerHTML="<b>Gizlilik tercihi</b><p>Şu anda KamuHavuzu reklam veya davranış takibi kodu yüklemiyor. Profil ve favori bilgilerin bu cihazın tarayıcısında tutuluyor.</p><button type='button' style='background:#173e66;color:#fff;border:0;border-radius:8px;padding:9px 14px;font-weight:700'>Kapat</button>";
 d.querySelector("button").onclick=function(){d.remove()};document.body.appendChild(d);
};
document.addEventListener("DOMContentLoaded",function(){
 var a=document.getElementById("krCerezDegis");if(a)a.onclick=window.krCerezAc;
});
})();