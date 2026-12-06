/* KamuHavuzu: yalnızca toplam kayıtlı üye sayısını gösterir. */
(function () {
  var alan = document.getElementById("sUyeler");
  if (!alan) return;
  fetch("https://kamuhavuzu-hesap.nazanamk.workers.dev/istatistik", {
    method: "GET", mode: "cors", credentials: "omit", cache: "no-store"
  }).then(function (r) {
    if (!r.ok) throw new Error("Sayaç alınamadı");
    return r.json();
  }).then(function (j) {
    var n = Number(j.uye_sayisi);
    if (!Number.isSafeInteger(n) || n < 0) throw new Error("Geçersiz sayaç");
    alan.textContent = new Intl.NumberFormat("tr-TR").format(n);
    alan.setAttribute("aria-label", n + " kayıtlı üye");
  }).catch(function () {
    alan.textContent = "—";
    alan.setAttribute("aria-label", "Üye sayısı şu an alınamıyor");
  });
})();