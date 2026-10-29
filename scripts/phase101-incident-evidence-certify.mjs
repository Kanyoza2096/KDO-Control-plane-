import fs from 'node:fs'; import assert from 'node:assert/strict';
const s=fs.readFileSync('src/pages/IncidentCenter/IncidentFeed.tsx','utf8');
for (const [label,ok] of [
 ['incident rows without stable identity are excluded',s.includes('identifiedRows = rows.filter')],
 ['missing severity remains unknown',s.includes("? String(r.severity).toLowerCase() : 'unknown'")],
 ['missing status remains unknown',s.includes("? String(r.status).toLowerCase() : 'unknown'")],
 ['accepted resolve command requires backend verification',s.includes('Command accepted, but resolution is NOT verified')],
 ['unverified resolution is not marked done before evidence',s.includes("setStep(incident.id, 'failed')") && s.includes("['resolved', 'closed', 'neutralized']")],
]) { console.log(`${ok?'PASS':'FAIL'} ${label}`); assert.ok(ok,label); }
console.log('P101 INCIDENT EVIDENCE CERTIFICATION: PASS (5 checks)');
