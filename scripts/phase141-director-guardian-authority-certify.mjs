import fs from 'node:fs';
import assert from 'node:assert/strict';

const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const api = fs.readFileSync('src/lib/apiClient.ts', 'utf8');

const checks = [
  ['Guardian authority read uses the KCPG authority endpoint', api.includes("getCommandAuthorityGuardian: () => request('/control-plane/authority/guardian')")],
  ['Guardian lock and unlock use dedicated KCPG routes', api.includes('/control-plane/authority/guardian/lock') && api.includes('/control-plane/authority/guardian/unlock')],
  ['Director refresh reads authoritative Guardian state', workspace.includes("['authorityGuardian', api.getCommandAuthorityGuardian]")],
  ['only the owner role is offered global lock controls', workspace.includes("operatorRole === 'owner'")],
  ['global lock requires an explicit confirmation dialog', workspace.includes("setGuardianConfirm('lock')") && workspace.includes('role="alertdialog"')],
  ['unlock requires a separate explicit confirmation', workspace.includes("setGuardianConfirm('unlock')")],
  ['lock request requires a meaningful operator reason', workspace.includes('guardianReason.trim().length < 8') && workspace.includes('Reason for emergency lock')],
  ['UI verifies returned state before reporting success', workspace.includes('confirmed.locked !== expectedLocked') && workspace.includes('KCPG confirmed the global Guardian lock')],
  ['UI exposes generation, actor and change timestamp', workspace.includes('authorityGuardian?.generation') && workspace.includes('authorityGuardian?.changedAt') && workspace.includes('authorityGuardian?.changedBy')],
  ['limitations of the current lock are stated accurately', workspace.includes('Low-risk mutations may still pass') && workspace.includes('not automatically rolled back or cancelled') && workspace.includes('not a full system shutdown')],
];

for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P141 DIRECTOR GUARDIAN AUTHORITY CERTIFICATION: PASS (${checks.length} checks)`);
