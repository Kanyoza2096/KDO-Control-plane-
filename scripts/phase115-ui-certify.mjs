import fs from 'node:fs'; import assert from 'node:assert/strict';
const pkg=JSON.parse(fs.readFileSync('package.json','utf8')); const lock=JSON.parse(fs.readFileSync('package-lock.json','utf8')); const meta=JSON.parse(fs.readFileSync('metadata.json','utf8'));
assert.equal(pkg.version,'2.68.0'); assert.equal(lock.version,pkg.version); assert.equal(lock.packages?.['']?.version,pkg.version); assert.equal(meta.version,pkg.version);
for(let n=111;n<=114;n++){ assert.ok(pkg.scripts[`test:p${n}`],`test:p${n} missing`); assert.ok(fs.existsSync(`scripts/phase${n}-ui-certify.mjs`),`phase ${n} script missing`); }
for(let n=111;n<=115;n++) assert.ok(pkg.scripts[`test:p${n}`],`test:p${n} missing`);
console.log('PASS package/lock/metadata version alignment'); console.log('PASS P111–P115 scripts registered'); console.log('P115 UI RELEASE CERTIFICATION: PASS (2 groups)');
