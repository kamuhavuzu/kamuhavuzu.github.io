const assert = require("node:assert/strict");
const fs = require("node:fs");

const source = fs.readFileSync("app.js", "utf8");
const match = source.match(/function aktifOrgunOgrenciSarti\(metin\)\s*\{[\s\S]*?\n\}/);
assert.ok(match, "aktifOrgunOgrenciSarti helper must exist in app.js");

const norm = value => String(value || "")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/ı/g, "i")
  .toUpperCase();
const isRequired = new Function("norm", match[0] + "; return aktifOrgunOgrenciSarti;")(norm);

const cases = [
  ["Yükseköğretim Kurumlarında aktif örgün eğitim öğrencisi olarak kaydı bulunmamak", true],
  ["Aktif örgün eğitim öğrencisi olmamak", true],
  ["Aktif örgün eğitim kaydı bulunmamak", true],
  ["Örgün öğretim öğrencisi olmamak", true],
  ["Örgün eğitim programına kayıtlı olmamak", true],
  ["Aktif örgün eğitim öğrencisi olmamak", true],
  ["Aktif örgün öğrencisi kaydının bulunmaması", true],
  ["Öğrenci olmak", false],
  ["Üniversite mezunu olmak", false],
  ["Açıköğretim öğrencisi olmak", false],
];

for (const [text, expected] of cases) {
  assert.equal(isRequired(text), expected, "Unexpected classification: " + text);
}


const generalMatch = source.match(/function aktifOrgunGenelPozisyonKontrol\(i,d,ps\)\s*\{[\s\S]*?\n\}/);
assert.ok(generalMatch, "global position fallback helper must exist");
const globalCheck = new Function("aktifOrgunOgrenciSarti", generalMatch[0] + "; return aktifOrgunGenelPozisyonKontrol;")(isRequired);
const globalText = "Aktif örgün eğitim öğrencisi olarak kaydı bulunmamak";
assert.equal(globalCheck({ metinN: globalText }, { orgunOgrenci: "var" }, [{ zorunlu_sartlar: [] }]).ok, false,
  "a single position must fail when the candidate is an active örgün student");
assert.equal(globalCheck({ metinN: globalText }, { orgunOgrenci: "yok" }, [{ zorunlu_sartlar: [] }]).ok, true,
  "a single position must pass when the candidate has no active örgün record");
assert.equal(globalCheck({ metinN: globalText }, { orgunOgrenci: "var" }, [{ zorunlu_sartlar: [] }, { zorunlu_sartlar: [] }]).ok, null,
  "multi-position global conditions must be marked for manual review, not auto-suitable");
assert.equal(globalCheck({ metinN: globalText }, { orgunOgrenci: "var" }, [{ zorunlu_sartlar: [globalText] }, { zorunlu_sartlar: [] }]).ok, null,
  "positions without explicit extraction must remain under manual review");
assert.equal(globalCheck({ metinN: globalText }, { orgunOgrenci: "var" }, [{ zorunlu_sartlar: [globalText] }, { zorunlu_sartlar: [globalText] }]), null,
  "fully position-specific conditions should not be applied twice");

console.log("Aktif örgün eğitim şartı testleri başarılı.");
