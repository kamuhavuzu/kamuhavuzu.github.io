// Kullanıcı gibi test: her senaryo temiz profille başlar ve beklenen sonucu doğrular.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { bulgu, kontrol, sunucu, temizSayfa } from "./ortak.mjs";

export async function arayuzDenetimi() {
  const srv = await sunucu();
  const tarayici = await chromium.launch();
  const senaryo = (ad, fn, ayar) => kontrol(ad, async () => {
    const o = await temizSayfa(tarayici, srv.adres, ayar);
    try {
      await o.sayfa.goto(srv.adres + "/", { waitUntil: "domcontentloaded" });
      await o.sayfa.waitForSelector("#liste .ilan", { timeout: 30000 });
      // İlk ziyaret turu: gerçek kullanıcı gibi "Atla" ile kapat.
      await o.sayfa.locator(".kt-atla").first().click({ timeout: 6000 }).catch(() => {});
      await fn(o.sayfa);
      assert.equal(o.hatalar.length, 0, "Sayfa hatası: " + o.hatalar[0]);
    } catch (e) {
      throw new Error(e.message + (o.hatalar[0] ? "\nSayfa hatası: " + o.hatalar[0] : ""));
    } finally { await o.kapat(); }
  });
  const sonuc = p => p.evaluate(() => listele.son.length);
  const ara = async (p, metin) => { await p.locator("#q").fill(metin); await p.locator("#btnAra").click(); await p.waitForTimeout(350); return sonuc(p); };
  const filtreAc = async p => { if (!(await p.locator("#krQuickCity").isVisible())) await p.locator("#mobilFiltre").click(); };

  try {
    await senaryo("tum-ilanlar-gorunur", async p => {
      const toplam = await sonuc(p);
      for (let i = 0; i < 300; i++) {
        const once = await p.locator("#liste .ilan").count();
        if (once >= toplam) break;
        await p.locator("#btnDaha").evaluate(b => b.click());
        assert.ok(await p.locator("#liste .ilan").count() > once, `"Daha fazla göster" ${once}/${toplam} ilanda takıldı`);
      }
      assert.equal(await p.locator("#liste .ilan").count(), toplam);
    });
    await senaryo("arama-turkce", async p => {
      const kucuk = await ara(p, "izmir"), buyuk = await ara(p, "İZMİR");
      assert.equal(kucuk, buyuk, `"izmir" ${kucuk}, "İZMİR" ${buyuk} sonuç veriyor`);
      assert.equal(await ara(p, "zzqxyokboyleilan"), 0, "Anlamsız arama sonuç döndürüyor");
      assert.ok(await ara(p, "") > 0, "Arama temizlenince liste geri gelmiyor");
    });
    await senaryo("sehir-filtresi", async p => {
      const once = await sonuc(p);
      await filtreAc(p);
      const sehir = await p.locator("#krQuickCity option").evaluateAll(os => os.map(o => o.value).find(v => v === "Ankara") || os[1]?.value);
      await p.locator("#krQuickCity").selectOption(sehir);
      await p.locator("#btnTamam").click();
      await p.waitForTimeout(350);
      const yanlis = await p.evaluate(s => listele.son.filter(i => !i.ai?.pozisyonlar?.length && norm(i.city) !== norm(s)).map(i => `${i.id} ${i.city}`), sehir);
      assert.deepEqual(yanlis.slice(0, 5), [], `${sehir} filtresinde başka şehir ilanı var`);
      assert.ok(await sonuc(p) <= once, "Filtre sonuç sayısını artırdı");
      await filtreAc(p);
      await p.locator("#btnTemizle").click();
      await p.waitForTimeout(350);
      assert.equal(await sonuc(p), once, "Temizle sonrası liste eski haline dönmüyor");
    });
    await senaryo("siralama-son-basvuru", async p => {
      await p.locator("#fSira").selectOption("yakin");
      await p.waitForTimeout(350);
      const k = await p.evaluate(() => listele.son.map(i => i.kalan ?? 99999));
      const bozuk = k.findIndex((v, i) => i && v < k[i - 1]);
      assert.equal(bozuk, -1, `Sıralama ${bozuk}. ilanda bozuluyor (${k[bozuk - 1]} → ${k[bozuk]} gün)`);
    });
    await senaryo("ilan-detayi", async p => {
      const adet = Math.min(await p.locator("#liste .ilan").count(), 30);
      for (let n = 0; n < adet; n++) {
        const kart = p.locator("#liste .ilan").nth(n);
        const baslik = (await kart.locator(".baslik").innerText()).replace("⏳ Yakında açılacak", "").trim();
        await kart.locator(".baslik").evaluate(e => e.click());
        assert.equal(await p.locator("#modal").isVisible(), true, "Detay açılmadı: " + baslik);
        assert.ok((await p.locator("#modalIc").innerText()).toLocaleLowerCase("tr").includes(baslik.toLocaleLowerCase("tr").slice(0, 25)), "Detayda başka ilan var: " + baslik);
        assert.ok(await p.locator('#modalIc a[href^="http"]').count() > 0, "Kaynak bağlantısı yok: " + baslik);
        await p.keyboard.press("Escape");
        await p.locator("#modal").waitFor({ state: "hidden", timeout: 3000 }).catch(() => assert.fail("Detay kapanmıyor: " + baslik));
        await p.waitForTimeout(150); // kapanış tarayıcı geçmişini eşzamansız geri alır
      }
    });
    await senaryo("favori-kalici", async p => {
      const d = p.locator("#liste .fav").first(), id = await d.getAttribute("data-fav");
      await d.click();
      await p.reload();
      await p.waitForSelector("#liste .ilan");
      assert.ok(await p.evaluate(id => JSON.parse(localStorage.getItem("k_fav") || "[]").includes(id), id), "Favori yenilemeden sonra kayboldu");
    });
    await senaryo("bildirim-paneli-ve-tema", async p => {
      await p.locator("#btnZil").click();
      assert.equal(await p.locator("#zilPanel").isVisible(), true);
      await p.locator("#zilKapat").click();
      assert.equal(await p.locator("#zilPanel").isVisible(), false);
      const tema = () => p.locator("html").getAttribute("data-tema");
      const once = await tema();
      await p.locator("#btnTema").click();
      assert.notEqual(await tema(), once, "Tema düğmesi etkisiz");
    });
    for (const genislik of [360, 390, 768, 1440]) {
      await senaryo(`tasma-${genislik}`, async p => {
        const fazla = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(fazla <= 1, `${genislik}px genişlikte ${fazla}px yatay taşma`);
      }, { genislik });
    }
    // Alt sayfalar: açılma, hata, taşma, yerel bağlantılar
    const gez = (dir, on = "") => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
      e.isDirectory() ? (["node_modules", ".git", "yayin", "social", "android", "docs"].includes(e.name) ? [] : gez(path.join(dir, e.name), on + e.name + "/"))
        : e.name.endsWith(".html") ? [on + e.name] : []);
    await kontrol("alt-sayfalar", async () => {
      for (const rota of gez(process.cwd()).filter(r => r !== "index.html")) {
        const o = await temizSayfa(tarayici, srv.adres);
        try {
          await o.sayfa.goto(`${srv.adres}/${rota}`, { waitUntil: "load", timeout: 30000 });
          await o.sayfa.waitForTimeout(500); // sonradan yapılan istekler ve hatalar için
          const fazla = await o.sayfa.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          if (fazla > 1) bulgu("alt-sayfalar", "orta", "tasma:" + rota, `Mobil taşma: ${rota} (${fazla}px)`);
          const js = o.hatalar.filter(h => !h.startsWith("HTTP "));
          if (js.length) bulgu("alt-sayfalar", "yuksek", "hata:" + rota, `Sayfa hatası: ${rota}`, js[0]);
          else if (o.hatalar.length) bulgu("alt-sayfalar", "orta", "istek:" + rota, `Eksik dosya isteği: ${rota}`, o.hatalar[0].replace(srv.adres, ""));
        } finally { await o.kapat(); }
      }
    });
  } finally {
    await tarayici.close();
    await srv.kapat();
  }
}
