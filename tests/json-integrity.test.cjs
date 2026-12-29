const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const root = process.cwd();
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && /\.(?:json|webmanifest)$/i.test(entry.name)) files.push(full);
  }
}
walk(root);
const errors = [];
for (const file of files) {
  try { JSON.parse(fs.readFileSync(file, "utf8")); }
  catch (e) { errors.push({ file: path.relative(root, file), error: e.message }); }
}
if (errors.length) {
  for (const e of errors) console.error(JSON.stringify(e));
}
assert.equal(errors.length, 0, "JSON / webmanifest files must all parse");
console.log("JSON bütünlüğü başarılı: " + files.length + " dosya.");
