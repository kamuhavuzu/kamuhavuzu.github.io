// Rapor ve ortak Issue havuzu (kurallar: docs/ortak-sorun-takibi.md).
// Sorun başına tek Issue; yeniden test sonucu aynı Issue'ya yazılır; robot Issue kapatmaz.
import { execFileSync } from "node:child_process";
import { SEVIYE } from "./ortak.mjs";

export function raporMetni(bulgular, calisanlar) {
  const sirali = [...bulgular].sort((a, b) => SEVIYE.indexOf(a.onem) - SEVIYE.indexOf(b.onem));
  return `# KamuHavuzu denetim raporu\n\nTamamlanan kontrol: ${calisanlar.size} · Bulgu: ${bulgular.length}\n\n` +
    (sirali.map(b => `## [${b.onem}] ${b.baslik}\n${b.ayrinti ? "```\n" + b.ayrinti.replaceAll("```", "'''") + "\n```\n" : ""}`).join("\n") || "Bulgu yok.\n");
}

const isaret = id => `<!-- kh-denetim:${id} -->`;
const testIsareti = durum => `<!-- kh-test:${durum} -->`;
// Depo herkese açık: yalnızca robotun ve depo sahibinin kayıtlarına güvenilir.
const GUVENILIR = ["github-actions", "app/github-actions", "19ynsemre05"];
const guvenilir = x => GUVENILIR.includes(x?.author?.login);
// Tek ölçümle kalıcı sayılamayacak bulgular otomatik Issue olmaz.
const GECICI = new Set(["veri:kaynaklar", "canli:yavas"]);

const BILGI = {
  canli: ["canlı site, scripts/denetim/canli.mjs", "Canlı site HTTP 200 ile açılır, ilanlar hatasız görünür.", "node scripts/denetim/calistir.mjs nobet"],
  guncellik: ["ilanlar-site.json, .github/workflows/ilan-guncelle.yml", "İlan verisi en çok 100 dakikalık olur.", "node scripts/denetim/calistir.mjs nobet"],
  veri: ["ilanlar-site.json (kaynağı: motor deposu)", "Aktif ilanlarda eksik, süresi dolmuş, mükerrer veya bozuk alan olmaz.", "node scripts/denetim/calistir.mjs veri"],
  baglanti: ["ilanlar-site.json içindeki başvuru bağlantıları", "Aktif ilan bağlantıları 404/410 vermez.", "node scripts/denetim/calistir.mjs tam"],
  arayuz: ["index.html, app.js (senaryo: scripts/denetim/arayuz.mjs)", "Senaryo sayfa hatası olmadan tamamlanır.", "node scripts/denetim/calistir.mjs arayuz"],
};

export function issueBaslik(b) {
  return `[CHATGPT-İNCELEME] [${b.onem}] ${b.baslik.slice(0, 120)}`;
}

export function issueGovde(b, calisma) {
  const [dosya, beklenen, komut] = BILGI[b.id.split(":")[0]] || BILGI.arayuz;
  return `${isaret(b.id)}
**Bulan:** KamuHavuzu denetim robotu (Claude tarafında hazırlandı)

**Önem:** ${b.onem}

**Etkilenen dosya/kaynak:** ${dosya}

**Beklenen davranış:** ${beklenen}

**Mevcut davranış:** ${b.baslik}

**Tekrar üretme:** depo kökünde \`${komut}\`

**Kanıt:** ${calisma}
\`\`\`
${b.ayrinti.replaceAll("```", "'''") || "(ek ayrıntı yok)"}
\`\`\``;
}

export function issuePlani(bulgular, calisanlar, kayitlar, sinir = 5) {
  const bizim = kayitlar.filter(guvenilir);
  const kimlik = a => a.body?.match(/<!-- kh-denetim:(.+?) -->/)?.[1];
  const ac = bulgular.filter(b => ["kritik", "yuksek", "orta"].includes(b.onem) && !GECICI.has(b.id))
    .filter(b => !bizim.some(a => kimlik(a) === b.id))
    .sort((a, b) => SEVIYE.indexOf(a.onem) - SEVIYE.indexOf(b.onem)).slice(0, sinir);
  // Yeniden test: yalnızca kontrol bu turda tamamlandıysa ve sonuç değiştiyse yazılır.
  const yorum = [];
  for (const a of bizim) {
    const id = kimlik(a);
    if (!id || !calisanlar.has(id.split(":")[0])) continue;
    const son = (a.comments || []).filter(guvenilir)
      .map(c => c.body?.match(/<!-- kh-test:(gorundu|gorulmedi) -->/)?.[1]).filter(Boolean).at(-1) || "gorundu";
    const simdi = bulgular.some(b => b.id === id) ? "gorundu" : "gorulmedi";
    const acilacak = simdi === "gorundu" && a.state === "CLOSED" && a.stateReason !== "NOT_PLANNED";
    if (simdi !== son || acilacak) yorum.push({ number: a.number, durum: simdi, yenidenAc: acilacak });
  }
  return { ac, yorum };
}

const calistir = (...a) => execFileSync("gh", a, { encoding: "utf8" });

export function issueUygula(bulgular, calisanlar, calisma, gh = calistir) {
  try { gh("label", "create", "denetim", "--color", "B60205"); } catch { /* etiket zaten var */ }
  const kayitlar = JSON.parse(gh("issue", "list", "--label", "denetim", "--state", "all", "--limit", "500",
    "--json", "number,body,state,stateReason,author,comments"));
  const { ac, yorum } = issuePlani(bulgular, calisanlar, kayitlar);
  for (const b of ac) gh("issue", "create", "--label", "denetim", "--title", issueBaslik(b), "--body", issueGovde(b, calisma));
  for (const y of yorum) {
    if (y.yenidenAc) gh("issue", "reopen", String(y.number));
    gh("issue", "comment", String(y.number), "--body", `${testIsareti(y.durum)}\n**Yeniden test (denetim robotu):** ` +
      (y.durum === "gorulmedi" ? "sorun bu çalışmada görülmedi." : "sorun hâlâ/yeniden görülüyor.") + `\n${calisma}`);
  }
}
