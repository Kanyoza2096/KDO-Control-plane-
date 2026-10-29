import fs from 'node:fs'; import assert from 'node:assert/strict';
const pkg=JSON.parse(fs.readFileSync('package.json','utf8')); const lock=JSON.parse(fs.readFileSync('package-lock.json','utf8')); const meta=JSON.parse(fs.readFileSync('metadata.json','utf8'));
assert.equal(pkg.version,'2.68.0'); assert.equal(lock.version,pkg.version); assert.equal(lock.packages?.['']?.version,pkg.version); assert.equal(meta.version,pkg.version);
for(let n=121;n<=124;n++){assert.ok(pkg.scripts[`test:p${n}`],`test:p${n} missing`); assert.ok(fs.existsSync(`scripts/phase${n}-${({121:'mission-control-hierarchy',122:'director-refresh-truth',123:'subsystem-accessibility',124:'responsive-consistency'}[n])}-certify.mjs`),`phase ${n} script missing`);}
assert.ok(fs.existsSync('P121_P125_UI_EXCELLENCE_REPORT.md'),'phase report missing');
console.log('P125 PASS — v2.68.0 metadata and P121–P125 release evidence are registered');
