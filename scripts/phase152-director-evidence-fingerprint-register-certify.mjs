import fs from 'node:fs';
import assert from 'node:assert/strict';

const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const registerStart = workspace.indexOf('Evidence fingerprint register');
const registerEnd = workspace.indexOf('})()}', registerStart);
const register = registerStart >= 0 && registerEnd > registerStart ? workspace.slice(registerStart, registerEnd) : '';

const backendContract = [
  '"source_table"',
  '"record_id"',
  '"identity_quality"',
  '"observed_at"',
  '"sanitized_snapshot_sha256"',
  '"evidence_manifest_sha256"',
];
const checks = [
  ['register is present in collaboration consultation detail', workspace.includes('Evidence fingerprint register')],
  ['manifest absence is not misreported as zero rows', workspace.includes("manifestProvided ? `${manifest.length} workspace rows` : 'Manifest not supplied'") && workspace.includes('row counts and fingerprints are unknown')],
  ['a supplied empty manifest is distinct from a missing manifest', workspace.includes('Manifest supplied with zero workspace database rows.')],
  ['rows are grouped by source table', workspace.includes('Rows by source table') && workspace.includes('sourceCounts')],
  ['per-record inspection is expandable', workspace.includes('Inspect per-record fingerprints') && workspace.includes('<details className="mt-3')],
  ['record identity and observation timestamp are shown', workspace.includes('Record ID:') && workspace.includes('Observed:') && workspace.includes('identity_quality')],
  ['sanitized snapshot hash is shown', workspace.includes('Sanitized snapshot SHA-256:') && workspace.includes('sanitized_snapshot_sha256')],
  ['manifest digest and declared coverage are shown', workspace.includes('Manifest SHA-256:') && workspace.includes('evidence_manifest_scope')],
  ['full sanitized payload is not serialized into the register', !workspace.includes('JSON.stringify(entry)')],
  ['all backend manifest fields are represented by the UI contract', backendContract.every((field) => workspace.includes(field.replaceAll('"', '')))],
  ['register adds no mutation or command controls', register.length > 0 && !register.includes('onClick') && !register.includes('runGovernedCommand') && !register.includes('api.')],
];

for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P152 DIRECTOR EVIDENCE FINGERPRINT REGISTER: PASS (${checks.length} checks)`);
