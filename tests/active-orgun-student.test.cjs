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

console.log("Aktif örgün eğitim şartı testleri başarılı.");
