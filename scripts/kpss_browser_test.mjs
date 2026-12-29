import assert from "node:assert/strict";
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const data = JSON.parse(fs.readFileSync("tercih/data/kilavuz-2026-2.json", "utf8"));
const expected = {
  ortaogretim: { rows: 184, quota: 568 },
  onlisans: { rows: 656, quota: 1030 },
  lisans: { rows: 982, quota: 2180 }
};
assert.equal(data.period, "2026/2");
assert.equal(data.structured_positions_ready, true);
assert.equal(data.record_count, data.records.length);
assert.equal(data.records.length, 1822);
for (const [level, exp] of Object.entries(expected)) {
  const rows = data.records.filter(x => x.education === level);
  assert.equal(rows.length, exp.rows, level + " row count");
  assert.equal(rows.reduce((s, x) => s + Number(x.quota), 0), exp.quota, level + " quota");
  assert(rows.every(x => x.program_code && x.institution && x.title && x.city && x.qualification_codes?.length));
  assert.equal(new Set(rows.map(x => x.program_code)).size, rows.length, level + " duplicate preference codes");
  assert(Object.keys(data.catalogs?.programs?.[level] || {}).length > 0, level + " official program catalog missing");
  assert(Object.keys(data.catalogs?.qualifications?.[level] || {}).length > 0, level + " qualification descriptions missing");
}
assert(Object.keys(data.catalogs?.special_conditions || {}).length > 0, "special-condition catalog missing");

const root = process.cwd();
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".css": "text/css; charset=utf-8" };
const server = http.createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
    const relative = pathname.endsWith("/") ? pathname + "index.html" : pathname;
    const file = path.resolve(root, "." + relative);
    if (!file.startsWith(root)) { res.writeHead(403); res.end("Forbidden"); return; }
    const body = fs.readFileSync(file);
    res.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404); res.end("Not found");
  }
});
await new Promise(resolve => server.listen(8000, "127.0.0.1", resolve));
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(String(e)));
  await page.goto("http://127.0.0.1:8000/tercih/simulasyon.html", { waitUntil: "networkidle" });
  const defaults = await page.evaluate(() => ({
    education: document.querySelector("#ogr").value,
    score: document.querySelector("#puan").value,
    program: document.querySelector("#bolum").value
  }));
  assert.deepEqual(defaults, { education: "", score: "", program: "" }, "page must not prefill personal data");
  for (const [level, exp] of Object.entries(expected)) {
    await page.locator("#ogr").selectOption(level);
    await page.waitForFunction(() => document.querySelector("#bolum").options.length > 2, null, { timeout: 10000 });
    assert.equal(await page.locator("#bolum option").count(), Object.keys(data.catalogs.programs[level]).length + 2, level + " program dropdown must contain every official program plus manual entry");
    const mappedProgramCode = Object.keys(data.program_qualification_map[level] || {})[0];
    const programName = data.catalogs.programs[level][mappedProgramCode];
    assert(programName, level + " mapped sample program name missing");
    await page.locator("#bolum").selectOption(mappedProgramCode);
    await page.locator("#puan").fill("80");
    await page.locator("#autoBuild").click();
    await page.waitForTimeout(1000);
    const summary = await page.locator("#autoSummary").innerText();
    assert(summary.includes("kadro satırı kontrol edildi"), level + " build did not complete. Summary: " + summary + " | program options: " + await page.locator("#bolum option").count() + " | runtime: " + errors.join("; "));
    assert(summary.includes(String(exp.rows)), level + " scan count missing: " + summary);
    assert(summary.includes("program kodu eşleşti"), level + " official program-code crosswalk was not used: " + summary);
    assert(await page.locator("#autoResults").locator("article").count() > 0, level + " no matched/review cards");
    assert((await page.locator("#autoResults").innerText()).includes("ÖSYM tercih kodu"), level + " cards lack official preference codes");
    await page.locator("#onay").check();
    await page.locator("#rapor").click();
    const report = await page.locator("#cikti").innerText();
    assert(report.includes("OTOMATİK ÖSYM KADRO LİSTESİ"), level + " generated positions are missing from the report");
    assert(report.includes("UYGUNLUK KONTROLÜ TAMAMLANAN KADROLAR"), level + " automatic candidate results were not included in the report");
    await page.evaluate(() => localStorage.removeItem("khr_durum_v2"));
    await page.reload({ waitUntil: "networkidle" });
  }
  // Synthetic associate-degree profile: gender, security ID, and MEB certificate checks.
  await page.locator("#ogr").selectOption("onlisans");
  await page.locator("#bolum").selectOption("__manual__");
  await page.locator("#bolumManual").fill("İnsan Kaynakları");
  await page.locator("#cinsiyet").selectOption("erkek");
  await page.locator("#guvenlik").selectOption("silahsiz");
  await page.locator("#ekKosulKodlari").fill("7303");
  await page.locator('#sert input[data-s="bil"]').check();
  await page.locator("#puan").fill("80");
  await page.locator("#autoBuild").click();
  await page.waitForTimeout(1000);
  let specialText = await page.locator("#autoResults").innerText();
  assert(specialText.includes("202010234"), "MEB computer-operator certificate was not applied to the matching position");
  assert(specialText.includes("7303") && specialText.includes("73xx kodu ayrıntılı özel başvuru koşulu içerir"), "manual entry must not bypass the detailed 73xx review");
  await page.locator("#cinsiyet").selectOption("kadin");
  await page.locator("#ekKosulKodlari").fill("7303,1101");
  await page.locator("#autoBuild").click();
  await page.waitForTimeout(1000);
  specialText = await page.locator("#autoResults").innerText();
  assert(specialText.includes("Bu kadro erkek aday koşulu içeriyor."), "gender mismatch was not excluded");

  // Synthetic high-school profile: B-license match and mismatch.
  await page.locator("#ogr").selectOption("ortaogretim");
  const hsProgramCode = Object.keys(data.program_qualification_map.ortaogretim)[0];
  await page.locator("#bolum").fill(data.catalogs.programs.ortaogretim[hsProgramCode]);
  await page.locator("#ehliyetSiniflari").fill("B");
  await page.locator("#autoBuild").click();
  await page.waitForTimeout(1000);
  let licenseText = await page.locator("#autoResults").innerText();
  assert(licenseText.includes("102010710") && licenseText.includes("6506"), "B-license requirement did not match the declared B class");
  await page.locator("#ehliyetSiniflari").fill("D");
  await page.locator("#ekKosulKodlari").fill("6506");
  await page.locator("#autoBuild").click();
  await page.waitForTimeout(1000);
  licenseText = await page.locator("#autoResults").innerText();
  assert(licenseText.includes("İstenen sürücü belgesi sınıfı profilde bulunmuyor"), "a mismatched driver-license class was not rejected");
  assert.deepEqual(errors, [], "browser runtime errors: " + errors.join("; "));
  console.log("PASS: all three education levels, real official records, neutral defaults, and browser matching.");
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
