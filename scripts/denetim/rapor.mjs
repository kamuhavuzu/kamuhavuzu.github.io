// Rapor ve Issue yönetimi: hata başına tek Issue, tekrar yorum yok, düzelince kapanır.
import { execFileSync } from "node:child_process";
import { SEVIYE } from "./ortak.mjs";

export function raporMetni(bulgular, calisanlar) {
  const sirali = [...bulgular].sort((a, b) => SEVIYE.indexOf(a.onem) - SEVIYE.indexOf(b.onem));
  return `# KamuHavuzu denetim raporu\n\nTamamlanan kontrol: ${calisanlar.size} · Bulgu: ${bulgular.length}\n\n` +
    (sirali.map(b => `## [${b.onem}] ${b.baslik}\n${b.ayrinti ? "```\n" + b.ayrinti.replaceAll("```", "'''") + "\n```\n" : ""}`).join("\n") || "Bulgu yok.\n");
}

const isaret = id => `<!-- kh-denetim:${id} -->`;

export function issuePlani(bulgular, calisanlar, aciklar, sinir = 5) {
  const onemli = bulgular.filter(b => b.onem === "kritik" || b.onem === "yuksek");
  const ac = onemli.filter(b => !aciklar.some(a => a.body?.includes(isaret(b.id)))).slice(0, sinir);
  // Yalnızca bu çalışmada tamamlanan kontrolün artık görülmeyen bulgusu kapatılır.
  const kapat = aciklar.filter(a => {
    const id = a.body?.match(/<!-- kh-denetim:(.+?) -->/)?.[1];
    return id && calisanlar.has(id.split(":")[0]) && !bulgular.some(b => b.id === id);
  });
  return { ac, kapat };
}

export function issueUygula(bulgular, calisanlar, calisma) {
  const gh = (...a) => execFileSync("gh", a, { encoding: "utf8" });
  try { gh("label", "create", "denetim", "--color", "B60205"); } catch { /* etiket zaten var */ }
  const aciklar = JSON.parse(gh("issue", "list", "--label", "denetim", "--state", "open", "--limit", "200", "--json", "number,body"));
  const { ac, kapat } = issuePlani(bulgular, calisanlar, aciklar);
  for (const b of ac) gh("issue", "create", "--label", "denetim", "--title", `[denetim:${b.onem}] ${b.baslik.slice(0, 120)}`,
    "--body", `${isaret(b.id)}\n\n\`\`\`\n${b.ayrinti.replaceAll("```", "'''")}\n\`\`\`\n\nÇalışma: ${calisma}`);
  for (const a of kapat) gh("issue", "close", String(a.number), "--comment", `Son denetimde görülmedi, kapatılıyor: ${calisma}`);
}
