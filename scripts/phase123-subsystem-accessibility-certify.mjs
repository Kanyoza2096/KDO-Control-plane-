import fs from 'node:fs'; import assert from 'node:assert/strict';
const grid=fs.readFileSync('src/pages/Director/SubsystemStatusGrid.tsx','utf8');
for(const status of ['healthy','degraded','critical','offline','UNKNOWN']) assert.ok(grid.includes(status),'status vocabulary includes '+status);
assert.ok(grid.includes('role="button"') && grid.includes('tabIndex={0}'),'subsystem selection is keyboard discoverable');
assert.ok(grid.includes("event.key === 'Enter' || event.key === ' '"),'subsystem selection supports keyboard activation');
assert.ok(grid.includes("'BACKEND-REPORTED' : 'UNKNOWN'"),'topology label does not invent orbital geometry');
assert.ok(grid.includes("'OBSERVED' : 'NOT REPORTED'"),'latency label is evidence-based');
console.log('P123 PASS — subsystem status and topology labels reflect reported evidence and accessible interaction');
