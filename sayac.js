/* Alt sayfalar icin cerezsiz ziyaret sayaci. Ana sayfadaki sayacla ayni kurallar. */
(function () {
  try {
    if (location.hostname !== "kamuhavuzu.github.io") return;
    try { if (localStorage.getItem("kh_ben") === "1") return; } catch (e) {}
    var ref = document.referrer;
    var k = new URLSearchParams(location.search).get("k");
    if (k === "instagram" || k === "tiktok") ref = "https://" + k + ".com/";
    fetch("https://kamuhavuzu-push.nazanamk.workers.dev/say", { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
      body: JSON.stringify({ sayfa: location.pathname, ref: ref }) }).catch(function () {});
  } catch (e) {}
})();
