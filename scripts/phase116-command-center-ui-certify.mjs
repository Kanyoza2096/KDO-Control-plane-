import fs from 'node:fs'; import assert from 'node:assert/strict';
const dashboard=fs.readFileSync('src/pages/Dashboard/index.tsx','utf8');
assert.ok(dashboard.includes('AUTHORITATIVE SITUATION'),'command center identifies its evidence role');
assert.ok(dashboard.includes("'UNKNOWN'"),'unknown system state remains explicit');
assert.ok(dashboard.includes('Observed metric history'),'metric history is labelled as observed');
assert.ok(dashboard.includes('Topology schema not reported'),'missing topology has an explicit empty state');
console.log('P116 PASS — command-center source labels preserve unknown and observed evidence states');
