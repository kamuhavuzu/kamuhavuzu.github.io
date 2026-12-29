const assert = require("node:assert/strict");
const fs = require("node:fs");

const workflow = fs.readFileSync(".github/workflows/kpss-browser-test.yml", "utf8");
const script = fs.readFileSync("scripts/kpss_browser_test.mjs", "utf8");
assert.match(workflow, /"tercih\/simulasyon\.html"/,
  "KPSS browser workflow must run when the real simulation page changes");
assert.doesNotMatch(workflow, /"tercih\/index\.html"/,
  "KPSS browser workflow must not watch the nonexistent tercih/index.html");
assert.match(script, /page\.goto\("http:\/\/127\.0\.0\.1:8000\/tercih\/simulasyon\.html"/,
  "KPSS browser test must open the real simulation page");
console.log("KPSS tarayıcı test yolu doğru.");
