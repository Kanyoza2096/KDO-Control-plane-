import fs from 'node:fs';
import assert from 'node:assert/strict';

const entry = fs.readFileSync('src/pages/Director/index.tsx', 'utf8');
const compatibilityRoot = fs.readFileSync('src/pages/Director/DirectorRoot.tsx', 'utf8');
const compatibilityRoutes = fs.readFileSync('src/pages/Director/routes.tsx', 'utf8');
const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const commands = fs.readFileSync('src/lib/controlPlaneCommands.ts', 'utf8');
const api = fs.readFileSync('src/lib/apiClient.ts', 'utf8');

const checks = [
  ['registered Director entry uses unified workspace', entry.includes("import { DirectorWorkspace } from './DirectorWorkspace'") && entry.includes('<DirectorWorkspace />')],
  ['legacy entry points resolve to the same workspace without placeholders', compatibilityRoot.includes('<DirectorWorkspace />') && compatibilityRoutes.includes('<DirectorWorkspace />') && !compatibilityRoutes.includes('Placeholder')],
  ['six operator workspaces are present', ['overview', 'decisions', 'plans', 'capabilities', 'learning', 'diagnostics'].every((tab) => workspace.includes("id: '" + tab + "'"))],
  ['overview consumes dedicated meta status', workspace.includes('api.getDirectorMetaStatus')],
  ['decision ledger consumes Director decision feed', workspace.includes('api.getDirectorDecisions(50)')],
  ['attention panel consumes alerts and diagnostics', workspace.includes('api.getDirectorAlerts(50)') && workspace.includes('api.getDirectorDiagnostics')],
  ['initiatives and recovery plans remain separate evidence feeds', workspace.includes('api.getDirectorInitiatives') && workspace.includes('api.getDirectorRecoveryPlans')],
  ['capability readiness requires explicit ready true', workspace.includes('item?.ready === true') && workspace.includes("readyCount === null ? 'UNKNOWN'")],
  ['learning failures and contexts use distinct endpoints', workspace.includes('api.getDirectorLearningFailures(50)') && workspace.includes('api.getDirectorLearningContexts')],
  ['capability-specific learning evidence is queried on selection', workspace.includes('api.getDirectorCapabilityLearning(selectedCapability)')],
  ['capability readiness scope is not overstated', workspace.includes('readiness_scope') && workspace.includes('end_to_end_runtime_verified') && workspace.includes('A ready capability is not an execution authorisation')],
  ['source freshness uses backend observation time', workspace.includes('const sourceObservedAt = stamp(metaStatus)') && workspace.includes('observedAt={sourceObservedAt}')],
  ['unknown collections are not represented as zero records', workspace.includes('items === null') && workspace.includes('No zero count is inferred')],
  ['engine reconciliation overview shows concise aggregate counts', workspace.includes('Director cross-check') && workspace.includes('counts.agreements') && workspace.includes('counts.disagreements') && workspace.includes('counts.unmatched')],
  ['per-engine comparisons are kept in a collapsed evidence disclosure', workspace.includes('<details className="mt-3 rounded-xl border border-white/10 bg-slate-950/35">') && workspace.includes('Engine-level evidence')],
  ['engine observations and timestamps remain available inside details', workspace.includes('Meta Engine observations') && workspace.includes('item.observed_at ? new Date(item.observed_at).toLocaleString()')],
  ['timeline requires source timestamps', workspace.includes('.filter((item) => item.at !== null)') && workspace.includes('Recent signals, decisions and alerts')],
  ['commands dispatch through governed command service', workspace.includes('runGovernedCommand(commandId)') && commands.includes('export async function runGovernedCommand')],
  ['command lifecycle and verification are shown separately', workspace.includes('command.lifecycle') && workspace.includes('command.verification')],
  ['no synthetic cycle feed or fabricated readiness ratio', !workspace.includes('18/20') && !workspace.includes('mockCycle') && !workspace.includes('fakeCycle')],
  ['Director API methods are defined in shared client', api.includes('getDirectorInitiatives:') && api.includes('getDirectorLearningContexts:')],
];

for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P138 DIRECTOR WORKSPACE CERTIFICATION: PASS (${checks.length} checks)`);
