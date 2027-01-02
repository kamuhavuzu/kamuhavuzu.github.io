import assert from "node:assert/strict";
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const root = process.cwd();
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2"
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
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", e => errors.push(String(e)));
  // İlk ziyaret turu zamanlamaya bağlı açılıp tıklamaları kapatıyor; bu testte görülmüş say.
  await page.addInitScript(() => { document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = ".kt-ov,.kt-tip{display:none!important}"; document.head.append(st); }); });
  await page.goto("http://127.0.0.1:8000/", { waitUntil: "domcontentloaded" });
  await page.locator("#khOrgunStudent").waitFor({ state: "attached", timeout: 15000 });
  await page.waitForFunction(() => document.querySelectorAll("#liste .ilan").length > 0,
    null, { timeout: 25000 });

  const listingCount = await page.locator("#liste .ilan").count();
  assert.ok(listingCount > 0, "homepage must render real listing cards from ilanlar-site.json");

  const menu = page.locator("details.menu-katalog");
  // Bölüm 7: seçim yapınca liste "Uygula"ya basmadan güncellenir; uygulamada "Bana uygun" boş olmaz
  const appPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await appPage.goto(new URL("?uygulama=1", page.url()).href, { waitUntil: "domcontentloaded" });
  await appPage.locator("#liste .ilan").first().waitFor({ state: "attached" });
  await appPage.getByText("Bana uygun", { exact: true }).last().click();
  await appPage.locator("#krQuickEdu").waitFor({ state: "visible" });
  await appPage.locator("#krQuickScore").fill("75");
  await appPage.waitForFunction(() => /^\d+$/.test(document.querySelector("#sekmeler [data-sekme=uygun] b")?.textContent || ""), null, { timeout: 5000 });
  await appPage.locator("#krQuickReset").click();
  await appPage.close();

  // Bölüm 8: karşılaştırma çubuğu ekranda görünür kalır
  await page.locator("#liste .btn-karsilastir").first().click();
  const dock = await page.locator(".kr-compare-dock").boundingBox();
  assert.ok(dock && dock.y + dock.height <= 845 && dock.y > 600, "compare bar should stick to the bottom");
  await page.locator("#btnKarsilastirmaTemizle").click();
  assert.equal(await page.locator(".kr-compare-dock").count(), 0);

  // Bölüm 9: giriş formu eksik e-postayı sunucuya göndermeden söyler
  await page.locator("details.menu-katalog > summary").click();
  await page.locator("#mnHesap").click();
  await page.locator("#khE").fill("abc");
  await page.locator("#khS").fill("12345678");
  await page.locator("#khGo").click();
  assert.match(await page.locator(".khH .ms").innerText(), /eksik/);
  await page.locator("#khGoster").check();
  assert.equal(await page.locator("#khS").getAttribute("type"), "text");
  await page.keyboard.press("Escape");

  // Bölüm 10: takip edilen ilan panelden açılır
  await page.locator("#liste article.ilan h3").first().click();
  await page.locator("#khTrackStatus").selectOption("plan");
  await page.keyboard.press("Escape");
  await page.locator("#khTrackList [data-kh-open]").first().click();
  assert.equal(await page.locator("#modal").isVisible(), true, "tracked listing should open");
  await page.locator("#khTrackStatus").selectOption("");
  await page.keyboard.press("Escape");

  // Bölüm 5: ilan kartı
  const firstCard = page.locator("#liste article.ilan").first();
  await firstCard.focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("#modal").isVisible(), true, "Enter on a card should open details");
  const applyBox = await page.locator("#modalIc .m-aksiyon .btn-ana").boundingBox();
  assert.ok(applyBox && applyBox.y < 700, "apply button should be visible without scrolling");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#liste article.ilan .fav").first().getAttribute("aria-pressed"), "false", "favourite state must be announced");

  // Bölüm 4: arşivdeki ilan açık listeye sızmamalı
  const undatedOpen = await page.evaluate(async () => {
    const data = await (await fetch("ilanlar-site.json")).json();
    return data.ilanlar.filter(i => !i.deadline && i.durum !== "arsiv").length;
  });
  const undatedShown = Number(await page.locator("#sekmeler [data-sekme=tarihsiz] b").innerText());
  assert.ok(undatedShown <= undatedOpen, `undated tab shows ${undatedShown}, data has ${undatedOpen} non-archived`);

  // Bölüm 3: sayaçlar ve çipler
  for (const [box, tab] of [["sAcik", "hepsi"], ["sBugun", "son"]]) {
    assert.equal(await page.locator("#" + box).innerText(), await page.locator(`#sekmeler [data-sekme=${tab}] b`).innerText(),
      box + " counter must match its tab");
  }

  // Bölüm 2: arama ve indir
  await page.fill("#q", "hemşire");
  await page.waitForFunction(() => /^[1-9]/.test(document.querySelector("#sekmeler")?.textContent.match(/Açık ilanlar\s*(\d+)|Yakında açılacak\s*(\d+)|Arşiv\s*(\d+)/)?.slice(1).find(Boolean) || "")
    || document.querySelectorAll("#liste .ilan, #liste [data-ara-sekme]").length > 0, null, { timeout: 5000 });
  await page.fill("#q", "qqqqzzz");
  await page.waitForFunction(() => document.querySelectorAll("#liste .ilan").length === 0, null, { timeout: 5000 });
  await page.fill("#q", "");
  await page.waitForFunction(() => document.querySelectorAll("#liste .ilan").length > 0, null, { timeout: 5000 });
  await page.locator("#khIndirAna").click();
  await page.locator("#khKur button").click();
  assert.equal(await page.locator("#khKur").count(), 0, "install help should close");

  // Bölüm 1: üst çubuk ve menü
  await page.locator("details.menu-katalog > summary").click();
  await page.keyboard.press("Escape");
  assert.equal(await menu.evaluate(el => el.open), false, "Escape should close the menu");
  await page.locator("details.menu-katalog > summary").click();
  await page.mouse.click(5, 700);
  assert.equal(await menu.evaluate(el => el.open), false, "outside tap should close the menu");
  const temaOnce = await page.evaluate(() => document.documentElement.dataset.tema || "");
  await page.locator("#btnTema").click();
  assert.notEqual(await page.evaluate(() => document.documentElement.dataset.tema), temaOnce, "theme button should switch theme");
  await page.locator("#btnTema").click();
  await page.locator("details.menu-katalog > summary").click();
  assert.equal(await menu.evaluate(el => el.open), true, "mobile menu should open");
  await menu.locator('a[href="#ilanlar"]').click();
  assert.equal(await menu.evaluate(el => el.open), false, "mobile menu should close after navigation");

  await page.locator("#mobilFiltre").click();
  assert.equal(await page.locator("#filtrePanel").evaluate(el => el.classList.contains("acik")), true,
    "mobile filter panel should open");
  await page.locator("#khMore > summary").click();
  await page.locator("#khOgrenim").selectOption("orgun");
  await page.waitForFunction(() =>
    JSON.parse(localStorage.getItem("k_aday_ek") || "{}").orgunOgrenci === "var",
    null, { timeout: 5000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator("#khOrgunStudent").waitFor({ state: "attached" });
  assert.equal(await page.locator("#khOrgunStudent").inputValue(), "var",
    "active örgün student profile should persist after reload");
  assert.equal(await page.locator("#khOgrenim").inputValue(), "orgun",
    "visible student status should reflect the saved profile");

  await page.locator("#btnZil").click();
  assert.equal(await page.locator("#zilPanel").evaluate(el => !el.hidden), true,
    "notification panel should open");
  await page.locator("#zilKapat").click();
  assert.equal(await page.locator("#zilPanel").evaluate(el => el.hidden), true,
    "notification panel should close");
  await page.locator("#btnTema").click();
  const theme = await page.locator("html").getAttribute("data-tema");
  assert.ok(["acik", "koyu"].includes(theme), "theme toggle should set a valid theme");

  const mobile = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth
  }));
  assert(mobile.scrollWidth <= mobile.width + 1,
    "homepage must not overflow horizontally on a 390px viewport: " + JSON.stringify(mobile));
  assert.deepEqual(errors, [], "homepage browser runtime errors: " + errors.join("; "));

  // Regresyon: tazece açılan sayfada (profil boş) listenin tamamı hatasız çizilmeli.
  const fresh = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  const all = await fresh.newPage();
  const listErrors = [];
  all.on("pageerror", e => listErrors.push(String(e)));
  await all.route(u => !u.href.startsWith("http://127.0.0.1:8000/"), r => r.abort());
  await all.goto("http://127.0.0.1:8000/", { waitUntil: "domcontentloaded" });
  await all.waitForFunction(() => document.querySelectorAll("#liste .ilan").length > 0, null, { timeout: 25000 });
  const total = Number((await all.locator("#ozet").innerText()).match(/^(\d+) ilan/)?.[1]);
  assert.ok(total > 0, "result summary should report the listing count");
  for (let i = 0; i < 200; i++) {
    const before = await all.locator("#liste .ilan").count();
    if (before >= total) break;
    await all.locator("#btnDaha").evaluate(b => b.click());
    assert.deepEqual(listErrors, [], "listing render errors: " + listErrors[0]);
    assert.ok(await all.locator("#liste .ilan").count() > before, "show-more did not add cards at " + before);
  }
  assert.equal(await all.locator("#liste .ilan").count(), total, "every listing should be reachable");
  assert.deepEqual(listErrors, [], "listing render errors: " + listErrors[0]);
  await all.locator("#btnZil").click();
  await all.locator("#zilSekGelen").click();
  assert.ok((await all.locator("#zilKapat").boundingBox()).height >= 44, "notification close button must be 44px");
  const unread = await all.locator("#zilSayi").isVisible();
  assert.equal(await all.locator("#zilHepsi").isDisabled(), !unread, "mark-all is only enabled with unread items");
  if (unread) { await all.locator("#zilHepsi").click(); assert.equal(await all.locator("#zilHepsi").isDisabled(), true); }
  assert.deepEqual(listErrors, [], "notification errors: " + listErrors[0]);
  assert.ok(!(await all.locator("#sss").innerText()).includes("İncele"), "help text must not name a button that does not exist");
  await all.goto("http://127.0.0.1:8000/bilgi.html", { waitUntil: "domcontentloaded" });
  await all.evaluate(() => localStorage.setItem("k_fav", "[1]"));
  all.once("dialog", d => d.accept());
  await all.locator("#krVeriSil").click();
  await all.waitForFunction(() => document.querySelector("#krVeriSilSonuc").textContent.includes("silindi"));
  assert.equal(await all.evaluate(() => localStorage.length), 0, "delete-my-data must clear this device");
  await all.goto("http://127.0.0.1:8000/?uygulama=1", { waitUntil: "domcontentloaded" });
  await all.locator("#uygNav [data-t=profil]").click();
  assert.equal(await all.locator("#pvFoto").isVisible(), false, "raw file input must stay hidden");
  await all.locator("#uygNav [data-t=daha]").click();
  assert.equal(await all.evaluate(() => document.documentElement.dataset.gor), "daha");
  await all.evaluate(() => sessionStorage.clear());
  await all.goto("http://127.0.0.1:8000/?uygulama=1", { waitUntil: "domcontentloaded" });
  await all.waitForFunction(() => document.querySelector("#uygFiltre [data-b=online] b"));
  const chipCount = Number(await all.locator("#uygFiltre [data-b=online] b").innerText());
  await all.locator("#uygFiltre [data-b=online]").click();
  await all.waitForTimeout(600);
  assert.equal(parseInt(await all.locator("#ozet").innerText(), 10), chipCount, "app filter chip count must match the list");
  await all.locator("#uygFiltre [data-b=online]").click();
  await all.evaluate(() => { localStorage.removeItem("kh_uyg_f"); sessionStorage.clear(); });
  await all.goto("http://127.0.0.1:8000/?uygulama=1", { waitUntil: "domcontentloaded" });
  await all.waitForFunction(() => document.querySelector("#uygFiltre [data-b=online] b"));
  await all.locator("#uygNav [data-t=uygun]").click();
  await all.locator("#krQuickScore").fill("72");
  await all.locator("#khOzet [data-oz=uygun]").click();
  assert.equal(await all.evaluate(() => document.documentElement.dataset.gor), "ilan", "summary box must open the list view");
  await all.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await all.goto("http://127.0.0.1:8000/?uygulama=1", { waitUntil: "domcontentloaded" });
  await all.locator("#uygNav [data-t=takip]").click();
  await all.reload({ waitUntil: "domcontentloaded" });
  await all.locator("#uygNav").waitFor();
  assert.equal(await all.evaluate(() => document.documentElement.dataset.gor), "takip", "reload must keep the open tab");
  await all.evaluate(() => sessionStorage.clear());
  await all.goto("http://127.0.0.1:8000/?uygulama=1", { waitUntil: "domcontentloaded" });
  await all.locator("#uygNav [data-t=profil]").click();
  await all.locator("#pvSertG").fill("SRC");
  await all.locator("#pvSertG").press("Enter");
  assert.equal(await all.locator("#pvSert .uyg-ch").count(), 1, "Enter must add the certificate");
  await all.locator("#pvPuan").fill("172");
  await all.locator("#pvKaydet").click();
  assert.match(await all.locator("#pvKaydet").innerText(), /0–100/, "an impossible score must be rejected");
  assert.equal(await all.evaluate(() => yalnizAkademik("X Üniversitesi Öğretim Üyesi Alım İlanı") && !yalnizAkademik("Öğretim Elemanı ve İdari Personel Alımı")), true);
  await all.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await all.goto("http://127.0.0.1:8000/?uygulama=1", { waitUntil: "domcontentloaded" });
  await all.locator("#uygNav").waitFor();
  assert.equal(await all.locator("#uygCevrimdisi").isVisible(), false);
  await all.evaluate(() => { Object.defineProperty(navigator, "onLine", { configurable: true, get: () => false }); dispatchEvent(new Event("offline")); });
  assert.equal(await all.locator("#uygCevrimdisi").isVisible(), true, "offline notice must show in the app");
  await all.evaluate(() => sessionStorage.clear());
  await all.goto("http://127.0.0.1:8000/", { waitUntil: "domcontentloaded" });
  await all.waitForFunction(() => typeof tum !== "undefined" && tum.length);
  assert.equal(await all.evaluate(() => listeAdresi("https://kamuilan.sbb.gov.tr/#fbe5640419") && !listeAdresi("https://www.ilan.gov.tr/ilan/123/x")), true);
  const listOnly = await all.evaluate(() => { const i = tum.find(x => listeAdresi(x.link) && !x.basvuru_link); if (!i) return null; modalAc(i.id); return document.querySelector("#modalIc .m-aksiyon").innerText; });
  if (listOnly) assert.ok(!listOnly.includes("Resmî ilanı aç"), "a list page must not be labelled as the listing itself");
  // İl süzgeci: Türkiye geneli ve çok illi ilanlar da eşleşmeli
  const ilSonuc = await all.evaluate(() => [sehirUyar('Türkiye geneli', 'Bursa'), sehirUyar('Gaziantep, Adıyaman, Kilis', 'Kilis'), sehirUyar('ANKARA', 'Ankara'), sehirUyar('Konya', 'Ankara'), sehirUyar('', 'Ankara')]);
  assert.deepEqual(ilSonuc, [true, true, true, false, false]);
  /* Profil degisince bildirim panelindeki egitim hemen guncellenmeli */
  for (const [secim, beklenen] of [["Lisans", "Lisans"], ["Ön Lisans", "Ön lisans"]]) {
    await all.evaluate((v) => { const e = document.getElementById("krQuickEdu"); e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); }, secim);
    await all.waitForFunction((b) => document.querySelector("#zilAyar .kh-duzey b + div b")?.textContent === b, beklenen, { timeout: 5000 });
  }
  await fresh.close();
  console.log("PASS: homepage listings, mobile menu, filter panel, active örgün profile persistence, notifications, theme toggle, and 390px layout.");
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
