const assert = require("node:assert/strict");
const fs = require("node:fs");
const workflow = fs.readFileSync(".github/workflows/kpss-browser-test.yml", "utf8");
const script = fs.readFileSync("scripts/kpss_browser_test.mjs", "utf8");
assert.match(workflow, /"tercih\/simulasyon\.html"/);
assert.doesNotMatch(workflow, /"tercih\/index\.html"/);
assert.match(script, /page\.goto\("http:\/\/127\.0\.0\.1:8000\/tercih\/simulasyon\.html"/);
console.log("KPSS tarayıcı testi rota doğrulaması başarılı.");
