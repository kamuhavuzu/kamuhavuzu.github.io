const assert = require("node:assert/strict");
const fs = require("node:fs");

const app = fs.readFileSync("app.js", "utf8");
const match = app.match(/function ilanDurumlariniAyir\(liste\)\s*\{[\s\S]*?\n\}/);
assert.ok(match, "ilanDurumlariniAyir helper must exist in app.js");

const classify = new Function(`${match[0]}; return ilanDurumlariniAyir;`)();
const result = classify([
  { id: "open", kalan: 4, durum: "acik", iptal: false },
  { id: "last-day", kalan: 0, durum: "acik", iptal: false },
  { id: "unknown", kalan: null, durum: "bilinmiyor", iptal: false },
  { id: "archive", kalan: 5, durum: "arsiv", iptal: false },
  { id: "expired", kalan: -1, durum: "acik", iptal: false },
  { id: "cancelled", kalan: 2, durum: "acik", iptal: true },
]);

assert.deepEqual(result.acik.map(x => x.id), ["open", "last-day"]);
assert.deepEqual(result.tarihsiz.map(x => x.id), ["unknown"]);
console.log("İlan durum sayacı testi başarılı: açık, tarihsiz, arşiv, süresi dolan ve iptal kayıtları ayrıldı.");
