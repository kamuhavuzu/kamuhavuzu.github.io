const assert = require("node:assert/strict");
const fs = require("node:fs");
const workflow = fs.readFileSync(".github/workflows/ilan-guncelle.yml", "utf8");
assert.match(workflow, /cron:\s*"7,37 \* \* \* \*"/, "full scan should run every 30 minutes");
assert.match(workflow, /timeout-minutes:\s*28/, "full scan should stop before the next scheduled cycle");
assert.doesNotMatch(workflow, /cron:\s*"7,22,37,52 \* \* \* \*"/, "15-minute overlapping schedule must not return");
console.log("İlan motoru zamanlayıcı aralığı ve üst süre testi başarılı.");
