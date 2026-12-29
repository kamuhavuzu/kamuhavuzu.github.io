const assert = require("node:assert/strict");
const fs = require("node:fs");
const html = fs.readFileSync("tercih/simulasyon.html", "utf8");
const script = fs.readFileSync("scripts/kpss_browser_test.mjs", "utf8");
for (const id of ["level", "score", "program", "title", "city", "run", "reset", "output", "khProgramPicker", "khPickerModal"]) {
  assert.match(html, new RegExp('id="' + id + '"'), "current simulation HTML must contain #" + id);
}
for (const id of ["#level", "#score", "#program", "#city", "#run", "#reset", "#output", "#khProgramPicker", "#khGlobalSearch"]) {
  assert.ok(script.includes(id), "browser test must exercise current UI selector " + id);
}
assert.doesNotMatch(script, /#ogr|#puan|#bolum|#autoBuild|#autoResults|#rapor/,
  "browser test must not use selectors from the retired preference page");
assert.match(script, /page\.locator\("#khProgramPicker"\)/, "browser test must use the visible program picker");
assert.doesNotMatch(script, /locator\("#program"\)\.selectOption/, "hidden backing select must not be operated as a visible control");
console.log("KPSS tarayıcı testi ile güncel arayüz sözleşmesi eşleşiyor.");
