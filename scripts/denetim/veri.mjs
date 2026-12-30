// İlan verisi ve kaynak sağlığı. Yalnızca okur; hiçbir kaydı değiştirmez.
import { bulgu } from "./ortak.mjs";

export function guncellikDenetimi(veri, simdi = new Date()) {
  const yas = (simdi - new Date(veri?.guncelleme || veri?.son_kontrol)) / 60000;
  if (!(yas <= 100)) bulgu("guncellik", "kritik", "eski", "İlan verisi güncel değil", `Son güncelleme: ${veri?.guncelleme || "yok"}`);
}

export function veriDenetimi(veri, simdi = new Date()) {
  const ilanlar = veri?.ilanlar;
  if (!Array.isArray(ilanlar) || !ilanlar.length) return bulgu("veri", "kritik", "bos", "İlan listesi boş veya bozuk");
  const bugun = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(simdi);
  const aktif = ilanlar.filter(i => !["arsiv", "iptal", "kaldirildi"].includes(i.durum) && !i.iptal);
  const ekle = (onem, anahtar, baslik, liste) => liste.length && bulgu("veri", onem, anahtar, `${baslik} (${liste.length})`,
    liste.slice(0, 10).map(i => `- ${i.id} | ${i.institution} | ${String(i.title).slice(0, 90)} | ${i.link}`).join("\n"));
  ekle("yuksek", "eksik-alan", "Başlık, kurum veya geçerli bağlantı eksik", aktif.filter(i => !i.title || !i.institution || !/^https?:\/\//.test(i.link || "")));
  ekle("yuksek", "suresi-dolmus", "Süresi dolduğu halde aktif", aktif.filter(i => i.deadline && i.deadline.slice(0, 10) < bugun));
  const gorulen = new Map(), kopya = [];
  for (const i of aktif) {
    // Aynı unvan farklı şehir/ilçe/kontenjan veya ayrı İŞKUR ilan numarasıyla ayrı bir kadrodur.
    const k = [i.institution, String(i.title).toLocaleLowerCase("tr").replace(/[^\p{L}\p{N}]/gu, ""), i.deadline, i.city, i.quota, i.department, i.iskur_ilce, i.iskur_ilan_no].join("|");
    gorulen.has(k) ? kopya.push(i) : gorulen.set(k, i);
  }
  ekle("orta", "mukerrer", "Mükerrer adayı (tüm ayırt edici alanlar aynı)", kopya);
  ekle("orta", "kurum-adi", "Kurum adına tarih karışmış", aktif.filter(i => /^\d{1,2} \p{L}+ 20\d\d /u.test(i.institution || "")));
  ekle("bilgi", "tarihsiz", "Son başvuru tarihi olmayan", aktif.filter(i => !i.deadline));
  const bozuk = Object.entries(veri.kaynaklar || {}).filter(([, v]) => ["hata", "eski"].includes(v?.durum));
  if (bozuk.length) bulgu("veri", "orta", "kaynaklar", `Taranamayan veya eski kaynak (${bozuk.length})`,
    bozuk.map(([n, v]) => `- ${n}: ${v.durum}`).join("\n"));
}
