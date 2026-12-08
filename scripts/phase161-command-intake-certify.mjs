#!/usr/bin/env node
/**
 * Phase 161 — governed command intake certification.
 * Exercises deterministic interpretation, preview/dispatch parity, fail-closed
 * gateway metadata, autonomy policy, cancellation mapping and the explicit
 * admission step. It does not call the gateway and does not claim dispatch success.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { interpretObjective, assessAdmission, getCancellationCommand } from '../src/lib/commandIntake.ts';
import { CANONICAL_CONTROL_COMMANDS } from '../src/lib/generatedControlCommands.ts';
import { PAGE_BY_ID, resolvePageId } from '../src/pages/registry.tsx';
import { getPageContractAlignment } from '../src/lib/pageContractAlignment.ts';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');

const commands = CANONICAL_CONTROL_COMMANDS;
const getGovernedCommand = (id) => commands.find((command) => command.id === id);
check(commands.length >= 40, `expected a populated governed command catalogue, found ${commands.length}`);
check(commands.some((command) => command.id === 'guardian.scan'), 'guardian.scan must be present');
check(commands.some((command) => command.id === 'posts.create_draft'), 'posts.create_draft must be present');
check(new Set(commands.map((command) => command.id)).size === commands.length, 'governed command catalogue must not contain duplicate ids');

const guardian = interpretObjective('run a guardian scan', commands);
check(guardian.length > 0, 'guardian objective must produce candidates');
check(['guardian.scan', 'guardian.security_scan'].includes(guardian[0]?.command.id), `guardian objective ranked ${guardian[0]?.command.id} first`);
check(guardian[0].matchedTerms.length > 0, 'guardian candidate must record matched terms');

const draft = interpretObjective('create a draft post for the brand', commands);
check(draft.some((candidate) => candidate.command.id === 'posts.create_draft'), 'draft objective must surface posts.create_draft');

const noMatch = interpretObjective('make me a sandwich', commands);
check(noMatch.length === 0, 'an unsupported objective must not invent a governed command');

const empty = interpretObjective('   ', commands);
check(empty.length === 0, 'an empty objective must not produce candidates');

const draftDef = getGovernedCommand('posts.create_draft');
const dangerousDef = getGovernedCommand('posts.delete');
const cautionDef = getGovernedCommand('guardian.scan');
check(Boolean(draftDef && dangerousDef && cautionDef), 'required command definitions are missing');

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

const passing = assessAdmission(draftDef, passSnapshot);
check(passing.eligible, `safe draft command should be eligible: ${passing.gates.filter((gate) => gate.status !== 'pass').map((gate) => gate.detail).join(' | ')}`);
check(passing.gates.every((gate) => gate.status === 'pass'), 'fully advertised command must have all gates pass');
check(passing.gates.some((gate) => gate.id === 'autonomy'), 'preview must expose the autonomy policy gate');
check(passing.gates.some((gate) => gate.id === 'freshness'), 'preview must expose the gateway evidence freshness gate');

const commandRiskVocabulary = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...advertisedDraft, risk: 'safe' } });
check(commandRiskVocabulary.eligible, 'the KCPG command risk vocabulary (safe/caution/dangerous) must be accepted alongside low/medium/high');

const missingRole = assessAdmission(draftDef, { ...passSnapshot, role: 'viewer' });
check(!missingRole.eligible && missingRole.gates.find((gate) => gate.id === 'role')?.status === 'fail', 'missing role must fail admission');

const missingScopes = assessAdmission(draftDef, { ...passSnapshot, scopes: ['control.write'] });
check(!missingScopes.eligible && missingScopes.gates.find((gate) => gate.id === 'scopes')?.status === 'fail', 'missing scope must fail admission');

const noWorkspace = assessAdmission(draftDef, { ...passSnapshot, workspaceId: undefined });
check(!noWorkspace.eligible && noWorkspace.gates.find((gate) => gate.id === 'workspace')?.status === 'fail', 'missing workspace must fail admission');

const notAdvertised = assessAdmission(draftDef, { ...passSnapshot, advertised: null });
check(!notAdvertised.eligible && notAdvertised.gates.find((gate) => gate.id === 'registration')?.status === 'fail', 'unadvertised command must fail admission');

const loading = assessAdmission(draftDef, { ...passSnapshot, advertisementState: 'loading', advertised: null });
check(!loading.eligible && loading.gates.find((gate) => gate.id === 'registration')?.status === 'unknown', 'loading registry must be unknown, not pass');

const mismatched = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...advertisedDraft, risk: 'high', minRole: 'owner' } });
check(!mismatched.eligible && mismatched.gates.find((gate) => gate.id === 'registration')?.status === 'fail', 'gateway risk/role contract mismatch must fail admission');

const missingMinRole = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...advertisedDraft, minRole: undefined } });
check(!missingMinRole.eligible, 'missing advertised minRole must fail closed because the descriptor contract requires it');
check((missingMinRole.gates.find((gate) => gate.id === 'registration')?.detail || '').includes('minRole'), 'missing minRole failure must name the required field');

const missingGatewayScopes = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...advertisedDraft, scopes: undefined } });
check(!missingGatewayScopes.eligible, 'missing advertised scopes must fail when the UI command declares scopes');
check(missingGatewayScopes.gates.find((gate) => gate.id === 'registration')?.status === 'unknown', 'missing scopes must be UNKNOWN, not a silent pass');

const invalidObservedAt = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...advertisedDraft, observedAt: 'not-a-date' } });
check(!invalidObservedAt.eligible, 'invalid advertised observedAt must fail admission');
check(invalidObservedAt.gates.find((gate) => gate.id === 'freshness')?.status === 'fail', 'invalid observedAt must fail the freshness gate');

const staleObservedAt = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...advertisedDraft, observedAt: '2026-12-07T23:00:00.000Z' } });
check(!staleObservedAt.eligible, 'stale advertised observedAt must fail admission');
check(staleObservedAt.gates.find((gate) => gate.id === 'freshness')?.status === 'fail', 'stale observedAt must fail the freshness gate');

// Regression C1 — safety-critical metadata is UNKNOWN and fails closed.
const missingRisk = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...advertisedDraft, risk: undefined } });
check(!missingRisk.eligible, 'missing advertised risk must fail closed');
check(missingRisk.gates.find((gate) => gate.id === 'registration')?.status === 'unknown', 'missing risk must render UNKNOWN');
check(missingRisk.gates.find((gate) => gate.id === 'registration')?.blocking === true, 'missing risk must be a blocking unknown');

const missingLifecycle = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...advertisedDraft, lifecycle: undefined } });
check(!missingLifecycle.eligible, 'missing advertised lifecycle must fail closed');
check(missingLifecycle.gates.find((gate) => gate.id === 'registration')?.status === 'unknown', 'missing lifecycle must render UNKNOWN');

const missingWorkspaceRequirement = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...advertisedDraft, workspaceRequired: undefined } });
check(!missingWorkspaceRequirement.eligible, 'missing advertised workspaceRequired must fail closed');
check(missingWorkspaceRequirement.gates.find((gate) => gate.id === 'registration')?.status === 'unknown', 'missing workspaceRequired must render UNKNOWN');

const missingObservedAt = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...advertisedDraft, observedAt: undefined } });
check(!missingObservedAt.eligible, 'missing advertised observedAt must fail closed');
check(missingObservedAt.gates.find((gate) => gate.id === 'freshness')?.status === 'unknown', 'missing observedAt must render UNKNOWN freshness');
check(missingObservedAt.gates.find((gate) => gate.id === 'freshness')?.blocking === true, 'missing observedAt must be a blocking unknown');

const missingEvidence = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...advertisedDraft, evidence: undefined } });
check(!missingEvidence.eligible, 'ACTIVE lifecycle without evidence must fail closed');
check(missingEvidence.gates.find((gate) => gate.id === 'registration')?.status === 'unknown', 'missing evidence for ACTIVE lifecycle must render UNKNOWN');

const emptyEvidence = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...advertisedDraft, evidence: [] } });
check(!emptyEvidence.eligible, 'ACTIVE lifecycle with empty evidence must fail admission');

const optionalOmitted = assessAdmission(draftDef, {
  ...passSnapshot,
  advertised: { id: 'posts.create_draft', minRole: 'operator', scopes: ['control.write', 'posts.write'], workspaceRequired: true, observedAt: OBSERVED_AT, risk: 'low', lifecycle: 'BOUND' },
});
const optionalGate = optionalOmitted.gates.find((gate) => gate.id === 'contract-parity');
check(optionalGate?.status === 'unknown', 'BOUND lifecycle without evidence must render an UNKNOWN verification gate');
check(!optionalGate?.blocking, 'optional verification metadata absence must not block the authoritative revalidation path');
check(optionalOmitted.eligible, 'a fully safety-critical BOUND command may proceed with unproven verification disclosed');

const dangerousSnapshot = {
  ...passSnapshot,
  role: 'owner',
  scopes: ['control.write', 'posts.write'],
  advertised: {
    id: 'posts.delete',
    risk: 'high',
    minRole: 'owner',
    scopes: ['control.write', 'posts.write'],
    workspaceRequired: true,
    lifecycle: 'ACTIVE',
    observedAt: OBSERVED_AT,
    evidence: EVIDENCE,
  },
};
const dangerousUnacknowledged = assessAdmission(dangerousDef, { ...dangerousSnapshot, acknowledged: false });
check(!dangerousUnacknowledged.eligible, 'dangerous command must require explicit acknowledgement');
check(dangerousUnacknowledged.gates.find((gate) => gate.id === 'acknowledgement')?.status === 'fail', 'dangerous command must expose the acknowledgement gate');
check(dangerousUnacknowledged.gates.find((gate) => gate.id === 'autonomy')?.status === 'unknown', 'unacknowledged risky command must show the autonomy approval requirement as UNKNOWN');
const dangerousAcknowledged = assessAdmission(dangerousDef, { ...dangerousSnapshot, acknowledged: true });
check(dangerousAcknowledged.eligible, `acknowledged dangerous command should be eligible: ${dangerousAcknowledged.gates.filter((gate) => gate.status !== 'pass').map((gate) => gate.detail).join(' | ')}`);

const locked = assessAdmission(cautionDef, {
  ...passSnapshot,
  guardianPosture: 'locked',
  advertised: { id: 'guardian.scan', risk: 'medium', minRole: 'operator', scopes: ['control.write', 'guardian.write'], workspaceRequired: true, lifecycle: 'ACTIVE', observedAt: OBSERVED_AT, evidence: EVIDENCE },
});
check(!locked.eligible && locked.gates.find((gate) => gate.id === 'guardian')?.status === 'fail', 'guardian lockdown must block mutation commands');

const unknownGuardian = assessAdmission(cautionDef, {
  ...passSnapshot,
  guardianPosture: 'unknown',
  advertised: { id: 'guardian.scan', risk: 'medium', minRole: 'operator', scopes: ['control.write', 'guardian.write'], workspaceRequired: true, lifecycle: 'ACTIVE', observedAt: OBSERVED_AT, evidence: EVIDENCE },
});
check(!unknownGuardian.eligible, 'unknown Guardian posture must not clear a risky command');
check(unknownGuardian.gates.find((gate) => gate.id === 'guardian')?.status === 'unknown', 'unknown Guardian posture must render UNKNOWN');
check(unknownGuardian.gates.find((gate) => gate.id === 'guardian')?.blocking === true, 'unknown Guardian posture must be a blocking unknown for risky commands');

const unknownGuardianSafe = assessAdmission(draftDef, { ...passSnapshot, guardianPosture: 'unknown' });
check(unknownGuardianSafe.eligible, 'unknown Guardian posture does not block safe commands');
check(unknownGuardianSafe.gates.find((gate) => gate.id === 'guardian')?.status === 'pass', 'safe commands must still state that Guardian lockdown does not apply');

const isRegistered = (id) => commands.some((command) => command.id === id);
check(getCancellationCommand('director.start', isRegistered) === 'director.stop', 'director.start must expose the real director.stop cancellation path');
check(Boolean(getGovernedCommand('director.stop')), 'STOP must only exist because director.stop is a registered governed command');
check(getCancellationCommand('publish.execute', isRegistered) === null, 'publish.execute must not invent a cancellation command');
check(getCancellationCommand('director.start', () => false) === null, 'an unregistered cancellation target must not be offered as STOP');

const page = read('src/pages/CommandIntake/index.tsx');
check(page.includes('runGovernedCommand'), 'intake must dispatch through the governed command pipeline');
check(!page.includes('fetch('), 'intake must not call fetch directly');
check(!page.includes('dispatchGovernedCommand'), 'intake must not bypass runGovernedCommand with direct dispatch');
check(!page.includes('Math.random'), 'intake must not fabricate identifiers or telemetry');
check(page.includes('No model is called'), 'intake must disclose that interpretation is deterministic');
check(page.includes('not a conversational agent'), 'intake must not market deterministic matching as a conversational agent');
check(page.includes('STOP unavailable'), 'intake must expose missing cancellation honestly');
check(page.includes('getServerGuardian'), 'intake must read the authoritative Guardian posture');
check(page.includes('guardianPosture'), 'intake must pass a tri-state Guardian posture to admission');
check(!page.includes('state.guardian.locked'), 'intake must not treat the cached Guardian boolean as authoritative');
check(page.includes('recordAdmission'), 'intake must expose a distinct admission action');
check(page.includes('Admit for dispatch'), 'intake must separate ADMIT from EXECUTE');
check(page.includes('Execute through KCPG'), 'intake must separate EXECUTE from ADMIT');
check(page.includes('NOT DISPATCHED'), 'local admission must not claim dispatch');
check(page.includes('setAdmitted(false)'), 'admission must be invalidated when gates change or the objective resets');
check(page.includes('autonomyLevel'), 'intake must pass the autonomy level into preview parity');
check(page.includes('revalidates the authoritative session'), 'intake must disclose authoritative revalidation before dispatch');

check(Boolean(PAGE_BY_ID['command-intake']), 'command-intake must be registered');
check(resolvePageId('intake') === 'command-intake', 'intake alias must resolve');
check(getPageContractAlignment('command-intake').status === 'backend-bound', 'command-intake must have a conservative contract posture');

if (failures.length) {
  console.error(`FAIL phase161 command intake certification (${failures.length} failure(s))`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
console.log(`PASS phase161 command intake certification: ${commands.length} governed commands, ${guardian.length} guardian candidates, fail-closed preview parity, explicit admission and cancellation gates verified`);
