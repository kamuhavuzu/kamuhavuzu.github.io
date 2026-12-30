// Başvuru bağlantıları. Yalnızca kesin kopukluk (404/410) hata sayılır; engel ve zaman aşımı "doğrulanamadı".
import { bulgu } from "./ortak.mjs";

export async function baglantiDenetimi(veri, { sinir = 150, getir = fetch, gun = Math.floor(Date.now() / 864e5) } = {}) {
  const tumu = [...new Set(veri.ilanlar.filter(i => !["arsiv", "iptal", "kaldirildi"].includes(i.durum))
    .map(i => i.basvuru_link || i.link).filter(u => /^https?:\/\//.test(u || "")))].sort();
  // Her gün farklı bir dilim: birkaç günde tamamı denetlenir.
  const dilim = Math.max(1, Math.ceil(tumu.length / sinir));
  const liste = tumu.filter((_, n) => n % dilim === gun % dilim);
  const kopuk = [], belirsiz = [];
  let n = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (n < liste.length) {
      const u = liste[n++];
      try {
        const r = await getir(u, { redirect: "follow", signal: AbortSignal.timeout(15000), headers: { "User-Agent": "KamuHavuzu-Denetim/1.0" } });
        await r.body?.cancel();
        if ([404, 410].includes(r.status)) kopuk.push(`- ${r.status} ${u}`);
        else if (!r.ok) belirsiz.push(u);
      } catch { belirsiz.push(u); }
    }
  }));
  if (kopuk.length) bulgu("baglanti", "yuksek", "kopuk", `Kopuk başvuru bağlantısı (${kopuk.length})`, kopuk.slice(0, 20).join("\n"));
  bulgu("baglanti", "bilgi", "ozet", `Bağlantı: ${tumu.length} adresten ${liste.length} denendi, ${kopuk.length} kopuk, ${belirsiz.length} doğrulanamadı`);
}
