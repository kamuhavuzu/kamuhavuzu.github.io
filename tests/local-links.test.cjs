const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const root = process.cwd();
const htmlFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".html")) htmlFiles.push(full);
  }
}
walk(root);

const missing = [];
for (const file of htmlFiles) {
  const source = fs.readFileSync(file, "utf8");
  const base = path.dirname(path.relative(root, file));
  for (const match of source.matchAll(/\b(?:src|href)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    const raw = (match[1] ?? match[2] ?? "").trim();
    if (!raw || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(raw)) continue;
    let pathname = raw.split(/[?#]/, 1)[0];
    if (!pathname) continue;
    try { pathname = decodeURIComponent(pathname); } catch {}
    let relative = pathname.startsWith("/")
      ? pathname.slice(1)
      : path.join(base, pathname);
    relative = path.normalize(relative);
    if (relative === ".") relative = "index.html";
    if (relative.endsWith(path.sep)) relative = path.join(relative, "index.html");
    const target = path.resolve(root, relative);
    if (!target.startsWith(root + path.sep) && target !== path.join(root, "index.html")) {
      missing.push({ file: path.relative(root, file), ref: raw, reason: "path escapes repository" });
      continue;
    }
    if (!fs.existsSync(target) && !fs.existsSync(path.join(target, "index.html"))) {
      missing.push({ file: path.relative(root, file), ref: raw, resolved: path.relative(root, target) });
    }
  }
}
if (missing.length) {
  console.error("Eksik yerel HTML bağlantıları:");
  for (const item of missing.slice(0, 100)) console.error(JSON.stringify(item));
  if (missing.length > 100) console.error("... ve " + (missing.length - 100) + " diğer kayıt");
  process.exit(1);
}
console.log("Yerel HTML bağlantıları başarılı: " + htmlFiles.length + " HTML dosyası tarandı.");
