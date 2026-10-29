import fs from 'node:fs'; import assert from 'node:assert/strict';
const header=fs.readFileSync('src/pages/Director/DirectorHeader.tsx','utf8');
assert.ok(header.includes("taskCount = Array.isArray(taskCollection) ? taskCollection.length : null"),'unrecognized or failed task payload is not treated as zero');
assert.ok(header.includes("tasks ${taskCount === null ? 'UNKNOWN' : taskCount}"),'refresh message reports unknown task count explicitly');
assert.ok(header.includes('Director refresh partial'),'partial source failures are visible');
assert.ok(header.includes('Promise.allSettled'),'one source failure does not hide other successful source results');
console.log('P122 PASS — Director refresh does not convert missing task evidence into zero');
