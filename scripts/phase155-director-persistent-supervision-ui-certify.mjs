import assert from 'node:assert/strict';
import fs from 'node:fs';

const api = fs.readFileSync('src/lib/apiClient.ts', 'utf8');
const panel = fs.readFileSync('src/pages/Director/PersistentSupervisionPanel.tsx', 'utf8');
const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const capabilities = fs.readFileSync('src/contracts/capabilities.ts', 'utf8');

const checks = [
  ['Director client uses the dedicated read-only supervision route',
    api.includes("getDirectorSupervisionState:") && api.includes("/supervision/state?")],
  ['history query bounds are clamped to the backend contract',
    api.includes('transition_limit: Math.min(100') && api.includes('receipt_limit: Math.min(100') &&
    api.includes('transition_offset: Math.min(1_000_000') && api.includes('receipt_offset: Math.min(1_000_000')],
  ['panel reads only the supervisor-state endpoint',
    panel.includes('api.getDirectorSupervisionState') && !panel.includes('dispatchGovernedCommand') &&
    !panel.includes('runGovernedCommand')],
  ['panel distinguishes uninitialized state from read failure',
    panel.includes('Supervisor not initialized') && panel.includes('Supervisor state unavailable')],
  ['panel displays aggregate, cycle, checkpoint and advisory assessment',
    ['aggregate.version', 'cycle?.cycle_id', 'checkpoint.checkpoint_id', 'assessmentPayload.unknowns', 'advisory'].every((token) => panel.includes(token))],
  ['panel displays transition and observation receipt history',
    panel.includes('snapshot?.transitions') && panel.includes('snapshot?.receipts') &&
    panel.includes('formatTime(item.occurred_at ?? item.created_at)') &&
    panel.includes('transitionPage.has_more') && panel.includes('receiptPage.has_more')],
  ['panel pagination is read-only and bounded',
    panel.includes('setTransitionOffset') && panel.includes('setReceiptOffset') &&
    panel.includes('transitionLimit: 25') && panel.includes('receiptLimit: 25')],
  ['Director workspace registers a persistent supervision tab',
    workspace.includes("id: 'supervision', label: 'Persistent supervision'") &&
    workspace.includes('<PersistentSupervisionPanel/>')],
  ['panel declares its advisory-only execution boundary',
    panel.includes('Authority: advisory') && panel.includes('Grants execution authority: no') && !panel.includes('dispatchGovernedCommand')],
  ['reconciliation is registered as an authoritative KCPG route capability',
    capabilities.includes("id: 'director.supervision.reconcile'") &&
    capabilities.includes("apiMethod: 'reconcileDirectorSupervisionCycle'")],
  ['reconciliation API posts to the existing Director backend endpoint with an idempotency key',
    api.includes('reconcileDirectorSupervisionCycle:') && api.includes('/supervision/cycles/') &&
    api.includes("method: 'POST'") && api.includes("'Idempotency-Key': body.idempotency_key")],
  ['reconciliation control is restricted to the platform supervisor and unknown cycles',
    panel.includes("snapshot?.scope_type === 'platform'") && panel.includes("snapshot?.supervisor_id === 'director-platform-supervisor'") &&
    panel.includes("cycleStatus === 'outcome_unknown'")],
  ['operator must explicitly confirm and supply evidence references before reconciliation',
    panel.includes('reconciliationConfirmed') && panel.includes('reconciliationEvidenceRefs') &&
    panel.includes('authorize closing this platform supervisory cycle as failed')],
  ['successful reconciliation requires backend confirmation and refreshes state',
    panel.includes("reconciledStatus !== 'failed'") && panel.includes('await refresh()')],
];

for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
}
assert.ok(checks.every(([, passed]) => passed), 'Persistent Director supervision UI contract failed.');
console.log(`PASS ${checks.length} Persistent Director supervision UI contract checks`);
