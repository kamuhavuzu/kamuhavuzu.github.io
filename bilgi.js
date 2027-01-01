/* bilgi.html: "Bu cihazdaki verilerimi sil" düğmesi (CSP satır içi koda izin vermez). */
(function () {
  var d = document.getElementById("krVeriSil"), s = document.getElementById("krVeriSilSonuc");
  if (!d) return;
  d.addEventListener("click", async function () {
    if (!confirm("Bu cihazdaki favoriler, bilgilerin ve kayıtlı aramaların silinecek, oturumun kapanacak. Devam edilsin mi?")) return;
    d.disabled = true; s.textContent = "Siliniyor…";
    var hata = false;
    async function dene(f) { try { await f(); } catch (e) { hata = true; } }
    await dene(function () { localStorage.clear(); });
    await dene(function () { sessionStorage.clear(); });
    await dene(function () {
      document.cookie.split(";").forEach(function (c) {
        var ad = c.split("=")[0].trim();
        if (ad) document.cookie = ad + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
      });
    });
    await dene(async function () {
      if (!window.caches) return;
      for (const k of await caches.keys()) await caches.delete(k);
    });
    await dene(async function () {
      if (!navigator.serviceWorker) return;
      for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    });
    s.textContent = hata ? "Bir kısmı silinemedi; tarayıcı ayarlarından site verilerini temizle." : "✓ Bu cihazdaki veriler silindi.";
    d.disabled = false;
  });
})();
