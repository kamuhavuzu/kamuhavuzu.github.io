(function(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.khKaynakGuven = api;
})(typeof globalThis !== "undefined" ? globalThis : null, function() {
  "use strict";
  const resmiEkler = ["gov.tr", "edu.tr", "bel.tr", "tsk.tr", "pol.tr", "k12.tr"];
  const resmiAlanlar = [
    "bddk.org.tr",
    "tse.org.tr",
    "turksat.com.tr",
    "halkbank.com.tr",
    "kariyer.ibb.istanbul"
  ];

  function normalize(host) {
    return String(host || "")
      .trim()
      .toLowerCase()
      .replace(/\\.$/, "")
      .replace(/^www\\./, "");
  }

  function eslesir(host, domain) {
    return host === domain || host.endsWith("." + domain);
  }

  function resmiAlanAdi(host) {
    const h = normalize(host);
    if (!h) return false;
    return resmiEkler.some(domain => eslesir(h, domain)) ||
      resmiAlanlar.some(domain => eslesir(h, domain));
  }

  return { resmiAlanAdi };
});
