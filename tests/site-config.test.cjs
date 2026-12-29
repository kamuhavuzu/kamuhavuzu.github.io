const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const workflow = fs.readFileSync(".github/workflows/ilan-guncelle.yml", "utf8");
const sw = fs.readFileSync("sw.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const account = fs.readFileSync("hesap.js", "utf8");

assert.match(workflow, /^\s+- cron:\s*"7,22,37,52 \* \* \* \*"\s*$/m,
  "İlan güncelleme 15 dakikalık 7/22/37/52 dakikalarında çalışmalı");
assert.match(sw, /CACHE_NAME\s*=\s*["']kamuhavuzu-shell-v106["']/,
  "PWA cache version must be bumped when shell assets change");

const shell = sw.match(/const SHELL\s*=\s*\[([^\]]+)\]/);
assert.ok(shell, "Service worker SHELL list must exist");
for (const item of shell[1].matchAll(/["']([^"']+)["']/g)) {
  const local = item[1].replace(/^\.\//, "").split(/[?#]/)[0];
  if (!local) continue;
  assert.ok(fs.existsSync(local) || fs.existsSync(path.join(local, "index.html")),
    "Missing PWA shell asset: " + item[1]);
}

assert.match(html, /id=["']khOrgunStudent["']/,
  "Profile must expose active formal education status");
assert.match(app, /orgunOgrenci:\s*\$\(['"]khOrgunStudent['"]\)/,
  "Profile must read active formal education status");
assert.match(app, /orgunOgrenci:\s*d\.orgunOgrenci/,
  "Profile must persist active formal education status");
assert.match(account, /["']k_aday_ek["']/,
  "Account sync must include the extended profile record");

console.log("Site yapılandırma ve profil senkronizasyon kontrolleri başarılı.");
