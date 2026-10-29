import fs from 'node:fs'; import assert from 'node:assert/strict';
const s=fs.readFileSync('src/pages/MetaEngine/EngineStats.tsx','utf8');
for (const [label,ok] of [
 ['missing meta status does not default to healthy',s.includes("payload.status ?? payload.state ?? '—'")],
 ['incident feed absence remains unknown',s.includes("openIncidents == null ? '—'")],
 ['diagnosis availability comes from backend query',s.includes("useBackendQuery(['meta', 'diagnoses']")],
 ['diagnosis count does not hardcode ready',s.includes("diagnosisList == null ? 'unknown'" )],
]) { console.log(`${ok?'PASS':'FAIL'} ${label}`); assert.ok(ok,label); }
console.log('P102 META STATUS TRUTH CERTIFICATION: PASS (4 checks)');
