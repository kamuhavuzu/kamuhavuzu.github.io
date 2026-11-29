import w from "./worker.js";
import assert from "node:assert";
const store = new Map();
const env = { PUSH_TOKEN: "gizli",
  PUSH: { async put(k, v) { store.set(k, v); }, async get(k, t) { const v = store.get(k); return v && t === "json" ? JSON.parse(v) : v; },
    async delete(k) { store.delete(k); }, async list({ prefix }) { return { keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }; } } };
const O = "https://kamuhavuzu.github.io";
const call = (p, m = "GET", body, h = {}) => w.fetch(new Request("https://x.workers.dev" + p, { method: m, body: body && JSON.stringify(body), headers: { Origin: O, "Content-Type": "application/json", ...h } }), env);
const sub = { endpoint: "https://fcm.googleapis.com/fcm/send/abc", keys: { p256dh: "PK", auth: "AK" } };
let r = await call("/abone", "POST", { sub, yeni: true, son: false, duzey: "lise" }); assert.equal(r.status, 200);
r = await call("/abone", "POST", { sub: { ...sub, endpoint: "https://evil.example.com/x" } }); assert.equal(r.status, 400);
r = await call("/abone", "POST", { sub }, { Origin: "https://evil.com" }); assert.equal(r.status, 403);
r = await call("/liste"); assert.equal(r.status, 401);
r = await call("/liste", "GET", undefined, { Authorization: "Bearer yanlis" }); assert.equal(r.status, 401);
r = await call("/liste", "GET", undefined, { Authorization: "Bearer gizli" }); const l = await r.json();
assert.equal(l.abone.length, 1); assert.equal(l.abone[0].duzey, "lise"); assert.equal(l.abone[0].son, false);
r = await call("/abone", "POST", { sub, duzey: "x" }); r = await call("/liste", "GET", undefined, { Authorization: "Bearer gizli" }); const l2 = await r.json();
assert.equal(l2.abone.length, 1); assert.equal(l2.abone[0].duzey, "hepsi");
r = await call("/temizle", "POST", { anahtarlar: [l2.abone[0].anahtar] }, { Authorization: "Bearer gizli" }); assert.equal((await r.json()).silinen, 1);
assert.equal(store.size, 0);
await call("/abone", "POST", { sub }); r = await call("/sil", "POST", { endpoint: sub.endpoint }); assert.equal(store.size, 0);
r = await call("/"); assert.equal(r.status, 200);
console.log("worker testleri OK");
