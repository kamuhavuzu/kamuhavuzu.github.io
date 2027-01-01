/* Uygulama acilis ekrani: yalnizca ana ekrandan/APK'dan acilinca, oturumda bir kez. */
(function(){
  try{
    var dene=/[?&]acilis=1/.test(location.search);
    var uyg=matchMedia('(display-mode: standalone)').matches||navigator.standalone||/^android-app:/.test(document.referrer);
    if(!dene&&(!uyg||sessionStorage.getItem('kh_acilis')))return;
    sessionStorage.setItem('kh_acilis','1');
    var mesajlar=[
      ['👤','Hesap açmayı unutma','Favori ilanların hesabında saklansın.'],
      ['🔔','Bildirimleri açmayı unutma','Yeni ilanları ve son başvuru günlerini kaçırma.'],
      ['📲','Bizi takip etmeyi unutma','Instagram, TikTok ve YouTube: kamuhavuzu'],
      ['🤝','Arkadaşına da gönder','İş arayan bir tanıdığın da haberdar olsun.'],
      ['✅','Resmî kaynaktan kontrol et','Başvurmadan önce ilanın aslını mutlaka oku.']
    ];
    /* ilk giriste hesap mesaji, sonra sirayla */
    var n=0;try{n=+localStorage.getItem('kh_acilis_sira')||0;localStorage.setItem('kh_acilis_sira',n+1);}catch(e){}
    var m=mesajlar[n%mesajlar.length];
    var k=document.createElement('div');
    k.id='khAcilis';k.setAttribute('role','status');
    k.innerHTML='<style>#khAcilis{position:fixed;inset:0;z-index:2147483647;background:#226359;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;font-family:system-ui,sans-serif;transition:opacity .35s;cursor:pointer}'+
      '#khAcilis img{width:min(72vw,320px);height:auto;border-radius:24px}#khAcilis .ad{font-size:30px;font-weight:800;margin:4px 0 22px}#khAcilis .ad i{font-style:normal;color:#a5e7d8}'+
      '#khAcilis .kart{background:#fff;color:#173d39;border-radius:18px;padding:16px 20px;max-width:340px;width:100%;box-shadow:0 10px 30px rgba(0,0,0,.25)}#khAcilis .kart b{display:block;font-size:18px;margin-bottom:4px}#khAcilis .kart span{font-size:14px}'+
      '#khAcilis small{margin-top:18px;opacity:.75}</style>'+
      '<img src="icon-512.png?v=4" alt=""><div class="ad">Kamu<i>Havuzu</i></div>'+
      '<div class="kart"><b>'+m[0]+' '+m[1]+'</b><span>'+m[2]+'</span></div><small>Geçmek için dokun</small>';
    document.body.appendChild(k);
    var kapat=function(){k.style.opacity='0';setTimeout(function(){k.remove();},350);};
    k.addEventListener('click',kapat);
    setTimeout(kapat,1800);
  }catch(e){}
})();
