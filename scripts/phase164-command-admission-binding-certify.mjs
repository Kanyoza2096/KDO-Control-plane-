#!/usr/bin/env node
/**
 * Phase 164 — command admission binding and preview/dispatch parity.
 *
 * Regression coverage for:
 *  - Finding 1: local admission is bound to an immutable preview fingerprint.
 *  - Finding 2: preview and dispatch share one fail-closed safety evaluator.
 *  - Finding 3: the workspace contract is compared in both directions.
 *
 * The test does not call KCPG and does not claim dispatch success.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { assessAdmission } from '../src/lib/commandIntake.ts';
import { evaluateCommandSafety } from '../src/lib/commandSafetyContract.ts';
import { admissionFingerprint, buildAdmissionSnapshot, canonicalize, isAdmissionCurrent } from '../src/lib/commandAdmission.ts';
import { CANONICAL_CONTROL_COMMANDS } from '../src/lib/generatedControlCommands.ts';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');

const draftDef = CANONICAL_CONTROL_COMMANDS.find((command) => command.id === 'posts.create_draft');
const deleteDef = CANONICAL_CONTROL_COMMANDS.find((command) => command.id === 'posts.delete');
check(Boolean(draftDef && deleteDef), 'required command definitions are missing');

const NOW = Date.parse('2026-12-08T00:00:10.000Z');
const OBSERVED_AT = '2026-12-08T00:00:00.000Z';
const EVIDENCE = ['gateway-contract-evidence'];

const advertisedDraft = {
  id: 'posts.create_draft',
  risk: 'low',
  minRole: 'operator',
  scopes: ['control.write', 'posts.write'],
  workspaceRequired: true,
  lifecycle: 'ACTIVE',
  observedAt: OBSERVED_AT,
  evidence: EVIDENCE,
};

const passSnapshot = {
  role: 'operator',
  scopes: ['control.write', 'posts.write'],
  workspaceId: 'ws-1',
  commandReady: true,
  commandAuthority: 'AUTHORIZED',
  guardianPosture: 'unlocked',
  autonomyLevel: 'L1',
  advertisementState: 'ready',
  advertised: advertisedDraft,
  acknowledged: false,
  now: NOW,
};

// ---------------------------------------------------------------------------
// Finding 1 — admission is bound to an immutable preview snapshot/fingerprint.
// ---------------------------------------------------------------------------
const baseInput = {
  command: draftDef,
  params: { title: 'Hello world', secretToken: 'super-secret-value' },
  workspaceId: 'ws-1',
  role: 'operator',
  scopes: ['control.write', 'posts.write'],
  credentialStatus: 'active',
  commandReady: true,
  commandAuthority: 'AUTHORIZED',
  advertisementState: 'ready',
  advertised: advertisedDraft,
  guardianPosture: 'unlocked',
  autonomyLevel: 'L1',
  acknowledged: false,
};

const baseSnapshot = buildAdmissionSnapshot(baseInput);
const baseFingerprint = admissionFingerprint(baseSnapshot);

check(Object.isFrozen(baseSnapshot), 'admission snapshot must be immutable');
check(Object.isFrozen(baseSnapshot.descriptor), 'admission descriptor snapshot must be immutable');
check(admissionFingerprint(buildAdmissionSnapshot({ ...baseInput })) === baseFingerprint, 'identical preview inputs must produce an identical fingerprint');
check(!baseFingerprint.includes('super-secret-value'), 'the admission fingerprint must not expose raw parameter values');
check(!JSON.stringify(baseFingerprint).includes('super-secret-value'), 'the rendered fingerprint must never contain secrets');
check(canonicalize({ b: 1, a: 2 }) === canonicalize({ a: 2, b: 1 }), 'canonicalization must be object-key order independent');
check(canonicalize({ title: 'x' }) === canonicalize({ title: 'x' }), 'canonicalization must be deterministic');

const mutations = [
  ['parameter edit', (input) => ({ ...input, params: { title: 'Hello world!', secretToken: 'super-secret-value' } })],
  ['workspace switch', (input) => ({ ...input, workspaceId: 'ws-2' })],
  ['role change', (input) => ({ ...input, role: 'admin' })],
  ['scope change', (input) => ({ ...input, scopes: ['control.write'] })],
  ['Guardian posture change', (input) => ({ ...input, guardianPosture: 'locked' })],
  ['autonomy change', (input) => ({ ...input, autonomyLevel: 'L3' })],
  ['acknowledgement change', (input) => ({ ...input, acknowledged: true })],
  ['gateway observedAt refresh', (input) => ({ ...input, advertised: { ...advertisedDraft, observedAt: '2026-12-08T00:00:05.000Z' } })],
  ['gateway evidence refresh', (input) => ({ ...input, advertised: { ...advertisedDraft, evidence: ['different-evidence'] } })],
  ['gateway lifecycle refresh', (input) => ({ ...input, advertised: { ...advertisedDraft, lifecycle: 'CERTIFIED' } })],
];

for (const [label, mutate] of mutations) {
  const mutatedSnapshot = buildAdmissionSnapshot(mutate({ ...baseInput }));
  check(admissionFingerprint(mutatedSnapshot) !== baseFingerprint, `${label} after admission must invalidate the admission fingerprint`);
  check(!isAdmissionCurrent(baseFingerprint, mutatedSnapshot), `${label} must make the prior admission stale`);
}

const reAdmitted = buildAdmissionSnapshot({ ...baseInput, params: { title: 'Hello world!', secretToken: 'super-secret-value' } });
check(isAdmissionCurrent(admissionFingerprint(reAdmitted), reAdmitted), 'a fresh admission snapshot must be current');
check(!isAdmissionCurrent(null, reAdmitted), 'a missing admission fingerprint must never be current');

const pageSource = read('src/pages/CommandIntake/index.tsx');
check(pageSource.includes('buildAdmissionSnapshot'), 'intake must build an admission snapshot');
check(pageSource.includes('admissionFingerprint'), 'intake must derive an admission fingerprint');
check(pageSource.includes('admittedFingerprint'), 'intake must persist the admitted fingerprint');
check(pageSource.includes('dispatchFingerprint !== admittedFingerprint'), 'execute must compare the current snapshot to the admitted snapshot before dispatch');
check(pageSource.includes('admissionCurrent'), 'execute must be gated by a current admission, not a boolean alone');
check(pageSource.includes('the admission preview is stale'), 'a stale admission must be reported and must not dispatch');

// ---------------------------------------------------------------------------
// Finding 2 & 3 — one shared evaluator, fail-closed, symmetric workspace.
// ---------------------------------------------------------------------------
const variants = [
  { label: 'valid ACTIVE contract', advertised: advertisedDraft },
  { label: 'missing risk', advertised: { ...advertisedDraft, risk: undefined } },
  { label: 'missing lifecycle', advertised: { ...advertisedDraft, lifecycle: undefined } },
  { label: 'missing observedAt', advertised: { ...advertisedDraft, observedAt: undefined } },
  { label: 'missing evidence for ACTIVE', advertised: { ...advertisedDraft, evidence: undefined } },
  { label: 'empty evidence for ACTIVE', advertised: { ...advertisedDraft, evidence: [] } },
  { label: 'invalid observedAt', advertised: { ...advertisedDraft, observedAt: 'not-a-date' } },
  { label: 'stale observedAt', advertised: { ...advertisedDraft, observedAt: '2026-12-07T23:00:00.000Z' } },
  { label: 'risk mismatch', advertised: { ...advertisedDraft, risk: 'high' } },
  { label: 'lifecycle mismatch', advertised: { ...advertisedDraft, lifecycle: 'REVOKED' } },
  { label: 'missing minRole', advertised: { ...advertisedDraft, minRole: undefined } },
  { label: 'missing scopes', advertised: { ...advertisedDraft, scopes: undefined } },
  { label: 'missing required scope', advertised: { ...advertisedDraft, scopes: ['control.write'] } },
  { label: 'workspace contradicted by gateway', advertised: { ...advertisedDraft, workspaceRequired: false } },
  { label: 'workspace requirement missing', advertised: { ...advertisedDraft, workspaceRequired: undefined } },
  { label: 'workspace requirement non-boolean', advertised: { ...advertisedDraft, workspaceRequired: 'yes' } },
  { label: 'id mismatch', advertised: { ...advertisedDraft, id: 'posts.delete' } },
];

for (const variant of variants) {
  const snapshot = { ...passSnapshot, advertised: variant.advertised };
  const preview = assessAdmission(draftDef, snapshot);
  const evaluation = evaluateCommandSafety({
    definition: draftDef,
    advertised: variant.advertised,
    advertisementState: 'ready',
    sessionWorkspaceId: snapshot.workspaceId,
    now: NOW,
  });
  const gate = (id) => preview.gates.find((item) => item.id === id)?.status;
  check(gate('registration') === evaluation.gateStatus.registration, `${variant.label}: preview registration must match the shared evaluator`);
  check(gate('freshness') === evaluation.gateStatus.freshness, `${variant.label}: preview freshness must match the shared evaluator`);
  check(gate('workspace') === evaluation.gateStatus.workspace, `${variant.label}: preview workspace must match the shared evaluator`);
  check(preview.eligible === evaluation.ok, `${variant.label}: preview eligibility must match the shared dispatch decision`);
}

// Preview must not be weaker than dispatch for safety-critical metadata.
for (const [label, advertised] of [
  ['missing risk', { ...advertisedDraft, risk: undefined }],
  ['missing lifecycle', { ...advertisedDraft, lifecycle: undefined }],
  ['missing observedAt', { ...advertisedDraft, observedAt: undefined }],
  ['missing evidence', { ...advertisedDraft, evidence: undefined }],
]) {
  const preview = assessAdmission(draftDef, { ...passSnapshot, advertised });
  check(!preview.eligible, `preview must block ${label} exactly as dispatch does`);
}

// Finding 3 — both mismatch directions and the session binding.
const optionalDef = { id: 'director.engineering_awareness.read', risk: 'safe', requiredRole: 'owner', scopes: ['control.read', 'director.read'], workspaceRequired: false };
const gatewayRequires = { id: optionalDef.id, risk: 'low', minRole: 'owner', scopes: ['control.read', 'director.read'], workspaceRequired: true, lifecycle: 'ACTIVE', observedAt: OBSERVED_AT, evidence: EVIDENCE };
const reverse = evaluateCommandSafety({ definition: optionalDef, advertised: gatewayRequires, advertisementState: 'ready', sessionWorkspaceId: 'ws-1', now: NOW });
check(!reverse.ok, 'UI workspace-optional + gateway workspace-required must be blocked');
check(reverse.gateStatus.registration === 'fail', 'reverse workspace mismatch must fail registration');
check(reverse.issues.some((issue) => /workspace requirement contradicted/.test(issue.detail)), 'reverse workspace mismatch must be named explicitly');

const forward = evaluateCommandSafety({
  definition: { ...optionalDef, workspaceRequired: true },
  advertised: { ...gatewayRequires, workspaceRequired: false },
  advertisementState: 'ready',
  sessionWorkspaceId: 'ws-1',
  now: NOW,
});
check(!forward.ok, 'UI workspace-required + gateway workspace-optional must be blocked');
check(forward.gateStatus.registration === 'fail', 'forward workspace mismatch must fail registration');

const nonBoolean = evaluateCommandSafety({ definition: draftDef, advertised: { ...advertisedDraft, workspaceRequired: 'true' }, advertisementState: 'ready', sessionWorkspaceId: 'ws-1', now: NOW });
check(!nonBoolean.ok && nonBoolean.gateStatus.registration === 'unknown', 'non-boolean workspaceRequired must be UNKNOWN and blocked');

const gatewayNeedsWorkspaceNoSession = evaluateCommandSafety({
  definition: optionalDef,
  advertised: gatewayRequires,
  advertisementState: 'ready',
  sessionWorkspaceId: undefined,
  now: NOW,
});
check(!gatewayNeedsWorkspaceNoSession.ok, 'gateway-required workspace with no session workspace must be blocked');
check(gatewayNeedsWorkspaceNoSession.gateStatus.workspace === 'fail', 'gateway-required workspace with no session workspace must fail the workspace gate');
check(gatewayNeedsWorkspaceNoSession.issues.some((issue) => issue.code === 'workspace_missing_session'), 'missing session workspace must be reported before dispatch');

const previewNoSession = assessAdmission(draftDef, { ...passSnapshot, workspaceId: undefined });
check(!previewNoSession.eligible && previewNoSession.gates.find((gateItem) => gateItem.id === 'workspace')?.status === 'fail', 'preview must block a required workspace with no active workspace');

// Structural proof that dispatch delegates to the shared evaluator and no
// longer carries its own permissive per-field checks.
const dispatchSource = read('src/lib/controlPlaneCommands.ts');
check(dispatchSource.includes('evaluateCommandSafety('), 'dispatch must call the shared safety evaluator');
check(dispatchSource.includes('KCPG has not registered this command; dispatch blocked'), 'dispatch must still block unregistered commands');
check(!dispatchSource.includes('if (liveRisk && liveRisk !== expectedRisk)'), 'dispatch must not keep the old permissive risk check');
check(!dispatchSource.includes('if (liveDefinition.observedAt) {'), 'dispatch must not keep optional freshness');
check(!dispatchSource.includes('liveDefinition.workspaceRequired === false && def.workspaceRequired'), 'dispatch must not keep the one-directional workspace check');
check(!dispatchSource.includes('liveDefinition.evidence && liveDefinition.evidence.length === 0'), 'dispatch must not keep optional evidence checks');

if (failures.length) {
  console.error(`FAIL phase164 command admission binding certification (${failures.length} failure(s))`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
console.log(`PASS phase164 command admission binding certification: immutable admission fingerprint, ${variants.length} preview/dispatch parity combinations and symmetric workspace contract verified`);
