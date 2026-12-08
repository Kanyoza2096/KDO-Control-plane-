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
  guardianLocked: false,
  advertisementState: 'ready',
  advertised: { id: 'posts.create_draft', risk: 'low', minRole: 'operator', lifecycle: 'ACTIVE' },
  acknowledged: false,
};
const passing = assessAdmission(draftDef, passSnapshot);
check(passing.eligible, `safe draft command should be eligible: ${passing.gates.filter((gate) => gate.status !== 'pass').map((gate) => gate.detail).join(' | ')}`);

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

const mismatched = assessAdmission(draftDef, { ...passSnapshot, advertised: { id: 'posts.create_draft', risk: 'high', minRole: 'owner', lifecycle: 'ACTIVE' } });
check(!mismatched.eligible, 'gateway risk/role contract mismatch must fail admission');

const dangerousSnapshot = { ...passSnapshot, scopes: ['control.write', 'posts.write'], advertised: { id: 'posts.delete', risk: 'high', minRole: 'owner', lifecycle: 'ACTIVE' } };
const dangerousUnacknowledged = assessAdmission(dangerousDef, { ...dangerousSnapshot, acknowledged: false });
check(!dangerousUnacknowledged.eligible, 'dangerous command must require explicit acknowledgement');
check(dangerousUnacknowledged.gates.find((gate) => gate.id === 'acknowledgement')?.status === 'fail', 'dangerous command must expose the acknowledgement gate');
const dangerousAcknowledged = assessAdmission(dangerousDef, { ...dangerousSnapshot, role: 'owner', acknowledged: true });
check(dangerousAcknowledged.eligible, `acknowledged dangerous command should be eligible: ${dangerousAcknowledged.gates.filter((gate) => gate.status !== 'pass').map((gate) => gate.detail).join(' | ')}`);

const locked = assessAdmission(cautionDef, { ...passSnapshot, guardianLocked: true, advertised: { id: 'guardian.scan', risk: 'medium', minRole: 'operator', lifecycle: 'ACTIVE' } });
check(!locked.eligible && locked.gates.find((gate) => gate.id === 'guardian')?.status === 'fail', 'guardian lockdown must block mutation commands');

check(getCancellationCommand('director.start') === 'director.stop', 'director.start must expose the real director.stop cancellation path');
check(getCancellationCommand('publish.execute') === null, 'publish.execute must not invent a cancellation command');

const page = read('src/pages/CommandIntake/index.tsx');
check(page.includes('runGovernedCommand'), 'intake must dispatch through the governed command pipeline');
check(!page.includes('fetch('), 'intake must not call fetch directly');
check(!page.includes('Math.random'), 'intake must not fabricate identifiers or telemetry');
check(page.includes('No model is called'), 'intake must disclose that interpretation is deterministic');
check(page.includes('STOP unavailable'), 'intake must expose missing cancellation honestly');

check(Boolean(PAGE_BY_ID['command-intake']), 'command-intake must be registered');
check(resolvePageId('intake') === 'command-intake', 'intake alias must resolve');
check(getPageContractAlignment('command-intake').status === 'backend-bound', 'command-intake must have a conservative contract posture');

if (failures.length) {
  console.error(`FAIL phase161 command intake certification (${failures.length} failure(s))`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}

console.log(`PASS phase161 command intake certification: ${commands.length} governed commands, ${guardian.length} guardian candidates, admission and cancellation gates verified`);
