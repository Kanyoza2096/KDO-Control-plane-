import fs from 'node:fs'; import assert from 'node:assert/strict';
const dashboard=fs.readFileSync('src/pages/Dashboard/index.tsx','utf8');
const css=fs.readFileSync('src/styles/enterprise-refinement.css','utf8');
assert.ok(dashboard.includes('AUTHORITATIVE SITUATION'),'Mission Control identifies authoritative situation');
assert.ok(dashboard.includes('UNKNOWN'),'missing evidence remains unknown');
assert.ok(dashboard.includes('backend telemetry required'),'missing resource evidence is not replaced with fabricated values');
assert.ok(css.includes('.mc-hero { isolation: isolate; }'),'hero layering has an isolated stacking context');
assert.ok(css.includes('.mc-authority strong { overflow-wrap: anywhere; }'),'long authority values cannot overflow their cells');
console.log('P121 PASS — Mission Control hierarchy and evidence semantics remain explicit');
