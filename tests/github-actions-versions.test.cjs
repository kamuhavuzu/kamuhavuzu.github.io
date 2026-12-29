const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const dir = ".github/workflows";
const files = fs.readdirSync(dir).filter(x => x.endsWith(".yml"));
const all = files.map(x => fs.readFileSync(path.join(dir, x), "utf8")).join("\n");
assert.doesNotMatch(all, /actions\/(?:checkout|setup-python|setup-node|cache|upload-artifact)@v(?:4|5)/,
  "Deprecated Node 20-era GitHub Actions versions must not return");
for (const [action, version] of [["checkout","v7"],["setup-python","v7"],["setup-node","v7"],["cache","v6"],["upload-artifact","v7"]]) {
  if (all.includes("actions/" + action + "@")) assert.ok(all.includes("actions/" + action + "@" + version), action + " must use " + version);
}
console.log("GitHub Actions sürüm kontrolü başarılı.");
