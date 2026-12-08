#!/usr/bin/env node
/**
 * Phase 161 — governed command intake certification.
 * Exercises deterministic interpretation, admission gates and cancellation
 * mapping. It does not call the gateway and does not claim dispatch success.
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

const passSnapshot = {
  role: 'operator',
  scopes: ['control.write', 'posts.write'],
  workspaceId: 'ws-1',
  commandReady: true,
  commandAuthority: 'AUTHORIZED',
  guardianPosture: 'unlocked',
  advertisementState: 'ready',
  advertised: {
    id: 'posts.create_draft',
    risk: 'low',
    minRole: 'operator',
    scopes: ['control.write', 'posts.write'],
    workspaceRequired: true,
    lifecycle: 'ACTIVE',
    observedAt: new Date().toISOString(),
  },
  acknowledged: false,
};
const passing = assessAdmission(draftDef, passSnapshot);
check(passing.eligible, `safe draft command should be eligible: ${passing.gates.filter((gate) => gate.status !== 'pass').map((gate) => gate.detail).join(' | ')}`);
check(passing.gates.every((gate) => gate.status === 'pass'), 'fully advertised command must have all gates pass');

const commandRiskVocabulary = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...passSnapshot.advertised, risk: 'safe' } });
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

const mismatched = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...passSnapshot.advertised, risk: 'high', minRole: 'owner' } });
check(!mismatched.eligible && mismatched.gates.find((gate) => gate.id === 'registration')?.status === 'fail', 'gateway risk/role contract mismatch must fail admission');

const missingMinRole = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...passSnapshot.advertised, minRole: undefined } });
check(!missingMinRole.eligible, 'missing advertised minRole must fail closed because the descriptor contract requires it');
check((missingMinRole.gates.find((gate) => gate.id === 'registration')?.detail || '').includes('minRole'), 'missing minRole failure must name the required field');

const missingGatewayScopes = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...passSnapshot.advertised, scopes: undefined } });
check(!missingGatewayScopes.eligible, 'missing advertised scopes must fail when the UI command declares scopes');

const invalidObservedAt = assessAdmission(draftDef, { ...passSnapshot, advertised: { ...passSnapshot.advertised, observedAt: 'not-a-date' } });
check(!invalidObservedAt.eligible, 'invalid advertised observedAt must fail admission');

const optionalOmitted = assessAdmission(draftDef, {
  ...passSnapshot,
  advertised: { id: 'posts.create_draft', minRole: 'operator', scopes: ['control.write', 'posts.write'], workspaceRequired: true },
});
const optionalGate = optionalOmitted.gates.find((gate) => gate.id === 'contract-parity');
check(optionalGate?.status === 'unknown', 'omitted optional risk/lifecycle metadata must render UNKNOWN, not pass');
check(Boolean(optionalGate?.detail.includes('risk') && optionalGate?.detail.includes('lifecycle')), 'unknown parity gate must name the omitted optional fields');
check(!optionalGate?.blocking, 'optional metadata absence must not block the authoritative revalidation path');
check(optionalOmitted.eligible, 'safe command with omitted optional metadata may proceed with UNKNOWN parity disclosed');

const dangerousSnapshot = {
  ...passSnapshot,
  scopes: ['control.write', 'posts.write'],
  advertised: {
    id: 'posts.delete',
    risk: 'high',
    minRole: 'owner',
    scopes: ['control.write', 'posts.write'],
    workspaceRequired: true,
    lifecycle: 'ACTIVE',
    observedAt: new Date().toISOString(),
  },
};
const dangerousUnacknowledged = assessAdmission(dangerousDef, { ...dangerousSnapshot, acknowledged: false });
check(!dangerousUnacknowledged.eligible, 'dangerous command must require explicit acknowledgement');
check(dangerousUnacknowledged.gates.find((gate) => gate.id === 'acknowledgement')?.status === 'fail', 'dangerous command must expose the acknowledgement gate');
const dangerousAcknowledged = assessAdmission(dangerousDef, { ...dangerousSnapshot, role: 'owner', acknowledged: true });
check(dangerousAcknowledged.eligible, `acknowledged dangerous command should be eligible: ${dangerousAcknowledged.gates.filter((gate) => gate.status !== 'pass').map((gate) => gate.detail).join(' | ')}`);

const locked = assessAdmission(cautionDef, {
  ...passSnapshot,
  guardianPosture: 'locked',
  advertised: { id: 'guardian.scan', risk: 'medium', minRole: 'operator', scopes: ['control.write', 'guardian.write'], workspaceRequired: true, lifecycle: 'ACTIVE', observedAt: new Date().toISOString() },
});
check(!locked.eligible && locked.gates.find((gate) => gate.id === 'guardian')?.status === 'fail', 'guardian lockdown must block mutation commands');

const unknownGuardian = assessAdmission(cautionDef, {
  ...passSnapshot,
  guardianPosture: 'unknown',
  advertised: { id: 'guardian.scan', risk: 'medium', minRole: 'operator', scopes: ['control.write', 'guardian.write'], workspaceRequired: true, lifecycle: 'ACTIVE', observedAt: new Date().toISOString() },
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
check(!page.includes('Math.random'), 'intake must not fabricate identifiers or telemetry');
check(page.includes('No model is called'), 'intake must disclose that interpretation is deterministic');
check(page.includes('STOP unavailable'), 'intake must expose missing cancellation honestly');
check(page.includes('getServerGuardian'), 'intake must read the authoritative Guardian posture');
check(page.includes('guardianPosture'), 'intake must pass a tri-state Guardian posture to admission');
check(!page.includes('state.guardian.locked'), 'intake must not treat the cached Guardian boolean as authoritative');

check(Boolean(PAGE_BY_ID['command-intake']), 'command-intake must be registered');
check(resolvePageId('intake') === 'command-intake', 'intake alias must resolve');
check(getPageContractAlignment('command-intake').status === 'backend-bound', 'command-intake must have a conservative contract posture');

if (failures.length) {
  console.error(`FAIL phase161 command intake certification (${failures.length} failure(s))`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}

console.log(`PASS phase161 command intake certification: ${commands.length} governed commands, ${guardian.length} guardian candidates, admission and cancellation gates verified`);
