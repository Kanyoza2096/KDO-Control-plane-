import fs from 'node:fs'; import assert from 'node:assert/strict';
const pkg=JSON.parse(fs.readFileSync('package.json','utf8')); const lock=JSON.parse(fs.readFileSync('package-lock.json','utf8')); const meta=JSON.parse(fs.readFileSync('metadata.json','utf8'));
assert.equal(lock.version,pkg.version); assert.equal(lock.packages[''].version,pkg.version); assert.equal(meta.version,pkg.version);
for(const f of ['scripts/phase101-incident-evidence-certify.mjs','scripts/phase102-meta-status-truth-certify.mjs','scripts/phase103-topology-identity-certify.mjs','scripts/phase104-missing-telemetry-certify.mjs']) assert.ok(fs.existsSync(f),`${f} missing`);
for(const name of ['test:p101','test:p102','test:p103','test:p104']) assert.ok(pkg.scripts[name],`${name} missing`);
console.log(`PASS release metadata aligned at ${pkg.version}`); console.log('PASS P101-P104 truth gates and scripts registered'); console.log('P105 INTELLIGENCE/OPERATIONS RELEASE CERTIFICATION: PASS (2 groups)');
