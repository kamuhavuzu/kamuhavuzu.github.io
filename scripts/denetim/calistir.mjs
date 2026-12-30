// Kullanım: node scripts/denetim/calistir.mjs nobet|arayuz|veri|tam
import fs from "node:fs";
import { bulgular, calisanlar, kontrol, teyitli } from "./ortak.mjs";
import { raporMetni, issueUygula } from "./rapor.mjs";

const mod = process.argv[2] || "tam";
if (!["nobet", "arayuz", "veri", "tam"].includes(mod)) throw new Error("Bilinmeyen mod: " + mod);
let veri;
if (mod === "nobet" || mod === "tam") {
  const { canliDenetim } = await import("./canli.mjs");
  const { veriDenetimi, guncellikDenetimi } = await import("./veri.mjs");
  await teyitli("canli", async () => { veri = await canliDenetim(); });
  if (veri) await kontrol("guncellik", async () => guncellikDenetimi(veri));
  // Ayrıntılı veri kalitesi yalnızca günlük tam denetimde.
  if (veri && mod === "tam") await kontrol("veri", async () => veriDenetimi(veri));
}
if (mod === "veri") {
  const { veriDenetimi } = await import("./veri.mjs");
  veri = JSON.parse(fs.readFileSync("ilanlar-site.json", "utf8"));
  await kontrol("veri", async () => veriDenetimi(veri));
}
if (mod === "tam" && veri) {
  const { baglantiDenetimi } = await import("./baglanti.mjs");
  await teyitli("baglanti", () => baglantiDenetimi(veri));
}
if (mod === "arayuz" || mod === "tam") {
  const { arayuzDenetimi } = await import("./arayuz.mjs");
  await arayuzDenetimi();
}

const rapor = raporMetni(bulgular, calisanlar);
fs.writeFileSync("denetim-raporu.md", rapor);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, rapor);
if (process.env.ISSUE_YAZ === "1") issueUygula(bulgular, calisanlar, process.env.CALISMA_URL || "yerel");
const ciddi = bulgular.filter(b => b.onem === "kritik" || b.onem === "yuksek").length;
console.log(`Bitti: ${bulgular.length} bulgu, ${ciddi} ciddi.`);
process.exit(ciddi ? 1 : 0);
