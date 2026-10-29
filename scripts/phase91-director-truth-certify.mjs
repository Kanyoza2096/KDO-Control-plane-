import fs from 'node:fs'; import assert from 'node:assert/strict';
const s=fs.readFileSync('src/pages/Director/useDirectorSnapshot.ts','utf8'); const system=fs.readFileSync('src/pages/Director/system/useSystemSnapshot.ts','utf8'); const systemPage=fs.readFileSync('src/pages/Director/system/SystemPage.tsx','utf8');
const checks=[
 ['source timestamp parser exists',s.includes('function sourceTimestamp(')],
 ['observation timestamp is derived from returned payloads',s.includes('const timestamps = results.map(sourceTimestamp)') && !s.includes('const observedAt = Date.now()')],
 ['missing decision feed remains unknown',s.includes("decisionList === null ? 'unknown'") && s.includes('Activity cannot be inferred from a missing feed')],
 ['missing diagnostics do not imply healthy',s.includes("!diag\n        ? { status: 'unknown'")],
 ['missing capability feed remains unknown',s.includes('capList === null')],
 ['all-source failure is surfaced',s.includes('All Director evidence sources are unavailable')],
 ['refresh timer is cleaned up',s.includes('clearInterval(timer)')],
 ['system snapshot uses backend source timestamps',system.includes('sourceTimestamp(health)') && !system.includes('observedAt: Date.now()')],
 ['system engine count remains unknown when absent',system.includes("engineCount: typeof status?.engine_count === 'number' ? status.engine_count : enginesObj ? engines.length : null")],
 ['system page posture comes from backend-derived posture, not timestamp presence',systemPage.includes('status={snap.overall}') && !systemPage.includes("status={snap.observedAt ? 'healthy' : 'unknown'}")],
]; for(const [n,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${n}`);assert.ok(ok,n)}
console.log(`P91 DIRECTOR TRUTH CERTIFICATION: PASS (${checks.length} checks)`);
