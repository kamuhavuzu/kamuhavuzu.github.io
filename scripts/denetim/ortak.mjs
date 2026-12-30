// Denetim robotunun ortak parçaları. Robot siteyi yalnızca okur.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

export const bulgular = [];
export const calisanlar = new Set();   // hatasız tamamlanan kontroller (Issue kapatma yalnızca bunlara göre)
export const SEVIYE = ["kritik", "yuksek", "orta", "bilgi"];

export function bulgu(kontrol, onem, anahtar, baslik, ayrinti = "") {
  bulgular.push({ id: `${kontrol}:${anahtar}`, kontrol, onem, baslik, ayrinti: String(ayrinti).slice(0, 1500) });
  console.log(`BULGU [${onem}] ${baslik}`);
}

// Bir kontrolü yalıtılmış çalıştırır: biri patlarsa diğerleri devam eder, hata yutulmaz.
export async function kontrol(ad, fn) {
  try {
    await fn();
    calisanlar.add(ad);
    console.log("TAMAM", ad);
  } catch (e) {
    bulgu(ad, "yuksek", "calismadi", `Kontrol başarısız: ${ad}`, e.message.replace(/\u001b\[[0-9;]*m/g, "").split("\nCall log:")[0] + (e.message.match(/\nSayfa hatası: .*/)?.[0] || ""));
  }
}

// Ağa bağlı kontrol sorun bulursa bir kez daha çalıştırılır; yalnızca iki denemede de görülen kalır.
export async function teyitli(ad, fn, bekle = 60000) {
  const bas = bulgular.length;
  await kontrol(ad, fn);
  if (bulgular.length === bas) return;
  const ilk = new Set(bulgular.splice(bas).map(b => b.id));
  calisanlar.delete(ad);
  await new Promise(f => setTimeout(f, bekle));
  await kontrol(ad, fn);
  bulgular.push(...bulgular.splice(bas).filter(b => ilk.has(b.id) || b.onem === "bilgi"));
}

export async function sunucu(kok = process.cwd()) {
  const tur = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".ico": "image/x-icon" };
  const s = http.createServer((q, r) => {
    try {
      let p = decodeURIComponent(new URL(q.url, "http://x").pathname);
      if (p.endsWith("/")) p += "index.html";
      const dosya = path.resolve(kok, "." + p);
      if (!dosya.startsWith(kok + path.sep)) throw new Error("kök dışı");
      const govde = fs.readFileSync(dosya);
      r.writeHead(200, { "Content-Type": tur[path.extname(dosya)] || "application/octet-stream" });
      r.end(govde);
    } catch { r.writeHead(404); r.end(); }
  });
  await new Promise(f => s.listen(0, "127.0.0.1", f));
  return { adres: `http://127.0.0.1:${s.address().port}`, kapat: () => new Promise(f => s.close(f)) };
}

// Her senaryo için temiz tarayıcı. İzinli köken dışındaki her şey ve tüm GET-dışı istekler engellenir:
// hesap açılamaz, bildirim aboneliği oluşmaz, ziyaretçi sayacı şişmez.
export async function temizSayfa(tarayici, adres, { genislik = 390, yukseklik = 844 } = {}) {
  const baglam = await tarayici.newContext({ viewport: { width: genislik, height: yukseklik }, serviceWorkers: "block" });
  const sayfa = await baglam.newPage();
  const hatalar = [];
  const koken = new URL(adres).origin;
  await sayfa.route("**/*", r => {
    const q = r.request();
    return new URL(q.url()).origin === koken && q.method() === "GET" ? r.continue() : r.abort();
  });
  sayfa.on("pageerror", e => hatalar.push((e.stack || e.message).split("\n").slice(0, 3).join(" | ")));
  sayfa.on("response", r => { if (new URL(r.url()).origin === koken && r.status() >= 400) hatalar.push(`HTTP ${r.status()} ${r.url()}`); });
  sayfa.on("dialog", d => d.dismiss());
  return { sayfa, hatalar, kapat: () => baglam.close() };
}
