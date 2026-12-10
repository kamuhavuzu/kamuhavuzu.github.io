/* KamuHavuzu gizlilik modu: uzaktan Web Push aktarımı kapalıdır. */
(function(){
"use strict";
var box=document.getElementById("zilAyar");
if(!box)return;
try{
 localStorage.setItem("kh_push","0");
 localStorage.removeItem("kh_son_senk");
 localStorage.removeItem("kh_tercih");
}catch(e){}
box.innerHTML='<div style="padding:14px 0;line-height:1.55"><b>Bildirim aboneliği geçici olarak kapalı</b><p style="margin:6px 0;color:var(--soluk,#64748b)">Gizliliğini korumak için cihazına ait bildirim aboneliği ve kişisel tercihlerin herhangi bir bildirim sunucusuna gönderilmiyor. İlanları ve site içi duyuruları bu sayfadan takip edebilirsin.</p><small>Tarayıcında daha önce açılmış bir bildirim aboneliği varsa bu cihazda iptal ediliyor.</small></div>';
try{
 if("serviceWorker" in navigator){
  navigator.serviceWorker.getRegistration().then(function(reg){
   if(!reg||!reg.pushManager)return null;
   return reg.pushManager.getSubscription();
  }).then(function(sub){if(sub)return sub.unsubscribe()}).catch(function(){});
 }
}catch(e){}
})();