// Yayındaki site: açılıyor mu, ilanlar görünüyor mu, ne kadar sürede.
import { chromium } from "playwright";
import { bulgu, temizSayfa } from "./ortak.mjs";

export async function canliDenetim(adres = "https://kamuhavuzu.github.io") {
  const r = await fetch(`${adres}/ilanlar-site.json?d=${Date.now()}`, { signal: AbortSignal.timeout(45000) });
  if (!r.ok) throw new Error("İlan verisi indirilemedi: HTTP " + r.status);
  const veri = await r.json();
  const tarayici = await chromium.launch();
  try {
    const o = await temizSayfa(tarayici, adres);
    const basla = Date.now();
    const y = await o.sayfa.goto(adres + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
    if (y.status() !== 200) bulgu("canli", "kritik", "http", "Ana sayfa HTTP " + y.status());
    await o.sayfa.waitForSelector("#liste .ilan", { timeout: 60000 });
    const sure = Date.now() - basla;
    await o.sayfa.waitForTimeout(2000);
    if (sure > 8000) bulgu("canli", "orta", "yavas", "Canlı sitede ilanlar geç görünüyor", `${sure} ms`);
    if (o.hatalar.length) bulgu("canli", "kritik", "js", "Canlı sitede sayfa hatası", o.hatalar.slice(0, 5).join("\n"));
  } finally { await tarayici.close(); }
  return veri;
}
