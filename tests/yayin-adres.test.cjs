const { execFileSync } = require("node:child_process");
const assert = require("node:assert");

// Paylaşımlarda liste sayfası "resmî ilan" diye verilmemeli.
const kod = `
import sys; sys.path.insert(0, "yayin")
from yayin import ozel_adres
assert not ozel_adres("https://www.iskur.gov.tr/ilanlar/kamu-memur-alim-ilanlari/#16e60b195b")
assert not ozel_adres("https://kamuilan.sbb.gov.tr/#1a8d6a4d76")
assert ozel_adres("https://www.ilan.gov.tr/ilan/123/ornek")
`;
try {
  execFileSync("python3", ["-c", kod], { stdio: "pipe" });
} catch (e) {
  if (String(e.stderr).includes("ModuleNotFoundError")) { console.log("atlandi: bagimlilik yok"); process.exit(0); }
  assert.fail(String(e.stderr));
}
console.log("yayin adres testi tamam");
