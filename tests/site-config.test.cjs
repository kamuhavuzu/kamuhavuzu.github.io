const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const workflow = fs.readFileSync(".github/workflows/ilan-guncelle.yml", "utf8");
const sw = fs.readFileSync("sw.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const account = fs.readFileSync("hesap.js", "utf8");

assert.match(workflow, /^\s+- cron:\s*"7,37 \* \* \* \*"?\s*$/m,
  "İlan güncelleme 30 dakikalık 7/37 dakikalarında çalışmalı");
assert.match(sw, /CACHE_NAME\s*=\s*["']kamuhavuzu-shell-v139["']/,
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


const notify = fs.readFileSync("bildirim.js", "utf8");
assert.match(notify, /function egitimProfilden[\\s\\S]*k_quick_edu[\\s\\S]*k_egitim/,
  "Bildirim eğitim düzeyini önce ortak profilden okumalı");
assert.match(notify, /function bolumProfilden[\\s\\S]*k_quick_dept[\\s\\S]*k_bolum/,
  "Bildirim bölüm bilgisini ortak profilden okumalı");
assert.match(notify, /function puan\\(\\)[\\s\\S]*k_quick_score[\\s\\S]*k_puan/,
  "Bildirim KPSS puanını ortak profilden öncelikli okumalı");
assert.match(notify, /g\\.bolum=bolumProfilden\\(\\)/,
  "Bölüm bilgisi push aboneliği payload'ına eklenmeli");
assert.match(notify, /window\\.khSenkron=function\\(\\)[\\s\\S]*egitimProfilden[\\s\\S]*ciz\\(\\)/,
  "Profil güncellenince açık bildirim ayarları yeniden çizilmeli");

console.log("Site yapılandırma ve profil senkronizasyon kontrolleri başarılı.");
