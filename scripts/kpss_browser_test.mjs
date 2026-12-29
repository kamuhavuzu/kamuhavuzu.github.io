import assert from "node:assert/strict";
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const data = JSON.parse(fs.readFileSync("tercih/data/kilavuz-2026-2.json", "utf8"));
const levels = ["ortaogretim", "onlisans", "lisans"];
const samples = {};
for (const level of levels) {
  const map = data.program_qualification_map?.[level] || {};
  let found = null;
  for (const [programCode, codes] of Object.entries(map)) {
    const codeSet = new Set((codes || []).map(String));
    const record = data.records.find(r =>
      r.education === level &&
      Number(r.quota) > 0 &&
      (r.qualification_codes || []).some(c => codeSet.has(String(c)))
    );
    if (record && data.catalogs?.programs?.[level]?.[programCode]) {
      found = {
        programCode,
        programName: data.catalogs.programs[level][programCode],
        record
      };
      break;
    }
  }
  assert.ok(found, "No real mapped ÖSYM sample for " + level);
  samples[level] = found;
}

const root = process.cwd();
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json"
};
const server = http.createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
    const relative = pathname.endsWith("/") ? pathname + "index.html" : pathname;
    const file = path.resolve(root, "." + relative);
    if (!file.startsWith(root + path.sep)) {
      res.writeHead(403); res.end("Forbidden"); return;
    }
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
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on("pageerror", e => errors.push(String(e)));
  const responses = [];
  page.on("response", r => { if (r.status() >= 400 && new URL(r.url()).hostname === "127.0.0.1" && !r.url().endsWith("/tercih/data/gecmis-kadro.json")) responses.push(r.status() + " " + r.url()); });

  await page.goto("http://127.0.0.1:8000/tercih/simulasyon.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => {
    const p = document.querySelector("#program");
    return p && p.options.length > 1 && window.KPSS_DATA_CACHE;
  }, null, { timeout: 15000 });

  const defaults = await page.evaluate(() => ({
    level: document.querySelector("#level")?.value,
    score: document.querySelector("#score")?.value,
    program: document.querySelector("#program")?.value,
    title: document.querySelector("#title")?.value,
    city: document.querySelector("#city")?.value
  }));
  assert.deepEqual(defaults, {
    level: "lisans", score: "", program: "", title: "", city: ""
  }, "current simulation must load with neutral candidate inputs");

  // Use the visible program picker for every level; the backing select is intentionally hidden.
  async function chooseProgram(level, sample) {
    await page.locator("#level").selectOption(level);
    await page.locator("#khProgramPicker").click();
    await page.locator("#khGlobalSearch").fill(sample.programCode);
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll("#khGlobalSearchResults button[data-kh-item]"))
        .some(x => x.innerText.includes("BÖLÜM")), null, { timeout: 10000 });
    const result = page.locator("#khGlobalSearchResults button[data-kh-item]")
      .filter({ hasText: sample.programName })
      .filter({ hasText: sample.programCode })
      .first();
    assert.ok(await result.count(), "official program should appear in modal search: " + sample.programCode);
    await result.click();
    await page.waitForFunction(code => document.querySelector("#program")?.value === code,
      sample.programCode, { timeout: 5000 });
    assert.equal(await page.locator("#khPickerModal").getAttribute("aria-hidden"), "true",
      "program picker should close after selection");
  }

  for (const level of levels) {
    const sample = samples[level];
    await chooseProgram(level, sample);
    await page.locator("#score").fill("80");
    await page.locator("#run").click();
    await page.waitForFunction(() => /kadro/i.test(document.querySelector("#output")?.innerText || ""),
      null, { timeout: 10000 });
    const output = await page.locator("#output").innerText();
    assert(output.includes(sample.programName), level + " output should show selected program: " + output.slice(0, 500));
    assert(/bölümüne uygun|kadro/i.test(output), level + " should calculate current eligible positions");
    assert(!output.includes("Güncel kılavuz verisi yüklenemedi"), level + " failed to load current guide data");
    assert((await page.locator("#runInfo").innerText()).length > 0, level + " should report result status");

    // City filter must preserve the chosen education/program and narrow the result.
    const cityValues = await page.locator("#city option").evaluateAll(options => options.map(o => o.value));
    const city = cityValues.includes(sample.record.city) ? sample.record.city : cityValues[1];
    assert.ok(city, "simulation should expose at least one city option");
    await page.locator("#city").selectOption(city);
    await page.locator("#run").click();
    await page.waitForFunction(() => /kadro/i.test(document.querySelector("#output")?.innerText || ""),
      null, { timeout: 10000 });
    const cityOutput = await page.locator("#output").innerText();
    assert(cityOutput.includes(city), level + " city filter should be reflected in the result");
  }

  await page.locator("#score").fill("101");
  await page.locator("#run").click();
  assert((await page.locator("#output").innerText()).includes("0–100"),
    "invalid score must be rejected with a clear message");

  await page.locator("#reset").click();
  assert.equal(await page.locator("#score").inputValue(), "");
  assert.equal(await page.locator("#program").inputValue(), "");
  assert.equal(await page.locator("#city").inputValue(), "");

  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth
  }));
  assert(mobile.scrollWidth <= mobile.width + 1,
    "simulation page must not overflow horizontally on a 390px viewport: " + JSON.stringify(mobile));

  assert.deepEqual(errors, [], "browser runtime errors: " + errors.join("; "));
  assert.deepEqual(responses, [], "local assets should load without 4xx: " + responses.join("; "));
  console.log("PASS: current KPSS simulation UI, official program picker, three education levels, city filter, validation, reset, and mobile layout.");
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
