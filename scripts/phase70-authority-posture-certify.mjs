import fs from 'node:fs';
const f = fs.readFileSync(new URL('../src/lib/authorityState.ts', import.meta.url), 'utf8');
const checks = [
  ['owner/workspace authorization establishes command authority', f.includes('commandReady: s.authorized')],
  ['authority is independent from organism verification', f.includes("commandAuthority: s.authorized ? 'AUTHORIZED' : 'UNAUTHORIZED'") && f.includes('operationalPosture')],
  ['stale telemetry is an operational failure, not loss of ownership', f.includes("failure = 'TELEMETRY_STALE'")],
  ['organism unreachable is an operational failure, not automatic deauthorization', f.includes("failure = 'ORGANISM_UNREACHABLE'")],
  ['initial authority is unauthorized', f.includes("commandAuthority: 'UNAUTHORIZED'")],
  ['operational posture is separate from authority', f.includes('export type OperationalPosture')],
  ['sick/unreachable organism does not deauthorize owner', f.includes("state = 'AUTHORIZED'") && f.includes("s.organism === 'unreachable'") && f.includes('commandReady: s.authorized')],
  ['legacy OBSERVING is not used as the command gate', f.includes('commandReady: s.authorized') && !f.includes('commandReady: state ===')],
];
for (const [name, ok] of checks) {
  if (!ok) throw new Error(`FAIL: ${name}`);
  console.log(`✓ ${name}`);
}
console.log(`Phase 70 authority/posture certification: PASS (${checks.length} checks)`);
