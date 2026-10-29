import fs from 'node:fs'; import assert from 'node:assert/strict';
const pkg=JSON.parse(fs.readFileSync('package.json','utf8')); const lock=JSON.parse(fs.readFileSync('package-lock.json','utf8')); const meta=JSON.parse(fs.readFileSync('metadata.json','utf8'));
assert.equal(pkg.version,'2.68.0'); assert.equal(lock.version,pkg.version); assert.equal(lock.packages?.['']?.version,pkg.version); assert.equal(meta.version,pkg.version);
for(let n=116;n<=119;n++){assert.ok(pkg.scripts[`test:p${n}`],`test:p${n} missing`);}
for(let n=116;n<=120;n++){assert.ok(pkg.scripts[`test:p${n}`],`test:p${n} missing`); assert.ok(fs.existsSync(`scripts/phase${n}-${({116:'command-center-ui',117:'post-draft-ui',118:'brand-truth-ui',119:'knowledge-accessibility',120:'ui-release'}[n])}-certify.mjs`),`phase ${n} script missing`);}
const report=fs.readFileSync('P116_P120_UI_EXCELLENCE_REPORT.md','utf8'); assert.ok(report.includes('Verification limits'));
console.log('P120 PASS — v2.68.0 metadata and P116–P120 certification registration aligned');
