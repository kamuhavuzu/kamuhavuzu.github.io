const ORIGIN = "https://kamuhavuzu.github.io";
function cors(origin) { return { "Access-Control-Allow-Origin": origin === ORIGIN ? ORIGIN : "null", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", "Vary": "Origin" }; }
function json(data, status, origin) { return new Response(JSON.stringify(data), { status, headers: { ...cors(origin), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } }); }
function validBucket(bucket) { return /^(40|45|50|55|60|65|70|75|80|85|90|95|100)$/.test(String(bucket)); }
export default { async fetch(request, env) {
 const origin = request.headers.get("Origin") || "";
 if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
 if (origin !== ORIGIN) return json({ error: "origin_not_allowed" }, 403, origin);
 const url = new URL(request.url); const match = url.pathname.match(/^\/(stats|event)\/([A-Za-z0-9_-]{1,120})$/);
 if (!match) return json({ error: "not_found" }, 404, origin);
 const [, action, id] = match; const stub = env.STATS_COUNTER.get(env.STATS_COUNTER.idFromName(id));
 if (action === "stats" && request.method === "GET") { const r = await stub.fetch("https://counter.local/stats"); return json(await r.json(), r.status, origin); }
 if (action === "event" && request.method === "POST") {
  let body; try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
  if (!body || !["favorite", "score"].includes(body.type) || ![-1, 1].includes(Number(body.delta))) return json({ error: "invalid_event" }, 400, origin);
  if (body.type === "score" && !validBucket(body.bucket)) return json({ error: "invalid_bucket" }, 400, origin);
  const r = await stub.fetch("https://counter.local/event", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: body.type, delta: Number(body.delta), bucket: body.bucket }) });
  return json(await r.json(), r.status, origin);
 }
 return json({ error: "method_not_allowed" }, 405, origin);
} };
export class StatsCounter {
 constructor(state) { this.state = state; }
 async fetch(request) {
  if (request.method === "GET") { const data = await this.state.storage.get("totals") || { favorites: 0, scores: {} }; const scores = {}; for (const [bucket, count] of Object.entries(data.scores || {})) if (count >= 5) scores[bucket] = count; return Response.json({ favorites: Math.max(0, data.favorites || 0), scores }); }
  if (request.method !== "POST") return Response.json({ error: "method_not_allowed" }, { status: 405 });
  const event = await request.json();
  await this.state.storage.transaction(async tx => {
   const data = await tx.get("totals") || { favorites: 0, scores: {} };
   if (event.type === "favorite") data.favorites = Math.max(0, (data.favorites || 0) + event.delta);
   else if (event.type === "score") { const key = String(event.bucket); data.scores[key] = Math.max(0, (data.scores[key] || 0) + event.delta); if (data.scores[key] === 0) delete data.scores[key]; }
   await tx.put("totals", data);
  });
  return Response.json({ ok: true });
 }
}