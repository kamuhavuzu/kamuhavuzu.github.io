// KamuHavuzu bildirim servisi (Cloudflare Worker + KV).
// Yalnızca anonim bildirim adresini ve seçilen tercihleri saklar. Ad, e-posta, konum vb. toplamaz.
// Gerekli: KV bağlantısı adı "PUSH", gizli değişken "PUSH_TOKEN".
const IZINLI_ORIGIN = ["https://kamuhavuzu.github.io"];
const IZINLI_PUSH = [/(^|\.)fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];
const DUZEYLER = ["hepsi", "lise", "onlisans", "lisans"];
const OMUR = 60 * 60 * 24 * 180; // 180 gün, abonelik her kayıtta yenilenir

const cors = (req) => {
  const o = req.headers.get("Origin") || "";
  const h = { "Vary": "Origin", "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type,Authorization" };
  if (IZINLI_ORIGIN.includes(o)) h["Access-Control-Allow-Origin"] = o;
  return h;
};
const json = (req, obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...cors(req) } });

async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 40);
}
function endpointGecerli(ep) {
  try {
    const u = new URL(ep);
    return u.protocol === "https:" && ep.length < 1000 && IZINLI_PUSH.some((r) => r.test(u.hostname));
  } catch { return false; }
}
function yetkili(req, env) {
  const a = req.headers.get("Authorization") || "";
  return !!env.PUSH_TOKEN && a === "Bearer " + env.PUSH_TOKEN;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
    try {
      if (url.pathname === "/abone" && req.method === "POST") {
        if (!IZINLI_ORIGIN.includes(req.headers.get("Origin") || "")) return json(req, { hata: "izin yok" }, 403);
        const d = await req.json();
        const s = d && d.sub;
        if (!s || !endpointGecerli(s.endpoint) || !s.keys || !s.keys.p256dh || !s.keys.auth ||
            String(s.keys.p256dh).length > 200 || String(s.keys.auth).length > 100) return json(req, { hata: "gecersiz abonelik" }, 400);
        const duzey = DUZEYLER.includes(d.duzey) ? d.duzey : "hepsi";
        const kayit = { sub: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } },
          yeni: d.yeni !== false, son: d.son !== false, duzey, t: Date.now() };
        const anahtar = "s:" + (await sha(s.endpoint));
        await env.PUSH.put(anahtar, JSON.stringify(kayit), { expirationTtl: OMUR });
        return json(req, { ok: true });
      }
      if (url.pathname === "/sil" && req.method === "POST") {
        if (!IZINLI_ORIGIN.includes(req.headers.get("Origin") || "")) return json(req, { hata: "izin yok" }, 403);
        const d = await req.json();
        if (!d || !endpointGecerli(d.endpoint)) return json(req, { hata: "gecersiz" }, 400);
        await env.PUSH.delete("s:" + (await sha(d.endpoint)));
        return json(req, { ok: true });
      }
      if (url.pathname === "/liste" && req.method === "GET") {
        if (!yetkili(req, env)) return json(req, { hata: "yetkisiz" }, 401);
        const out = [];
        let cursor;
        do {
          const r = await env.PUSH.list({ prefix: "s:", cursor });
          for (const k of r.keys) {
            const v = await env.PUSH.get(k.name, "json");
            if (v) out.push({ anahtar: k.name, ...v });
          }
          cursor = r.list_complete ? undefined : r.cursor;
        } while (cursor);
        return json(req, { abone: out });
      }
      if (url.pathname === "/temizle" && req.method === "POST") {
        if (!yetkili(req, env)) return json(req, { hata: "yetkisiz" }, 401);
        const d = await req.json();
        const liste = Array.isArray(d.anahtarlar) ? d.anahtarlar.slice(0, 500) : [];
        for (const a of liste) if (typeof a === "string" && a.startsWith("s:")) await env.PUSH.delete(a);
        return json(req, { silinen: liste.length });
      }
      if (url.pathname === "/" ) return json(req, { servis: "kamuhavuzu-bildirim", durum: "calisiyor" });
      return json(req, { hata: "bulunamadi" }, 404);
    } catch (e) {
      return json(req, { hata: "sunucu hatasi" }, 500);
    }
  },
};
