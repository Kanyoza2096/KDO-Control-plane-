import fs from 'node:fs';
import assert from 'node:assert/strict';

const api = fs.readFileSync('src/lib/apiClient.ts', 'utf8');
const page = fs.readFileSync('src/pages/BusinessActivation/index.tsx', 'utf8');
const commands = fs.readFileSync('src/lib/controlPlaneCommands.ts', 'utf8');
const methodStart = api.indexOf('getBusinessActivationReadiness: async () => {');
const methodEnd = api.indexOf('extractBusinessActivationFacts:', methodStart);
assert.ok(methodStart >= 0 && methodEnd > methodStart, 'business activation read method exists');
const method = api.slice(methodStart, methodEnd);
const checks = [
  ['knowledge coverage is evaluated as a knowledge signal', method.includes('const knowledgeCovered = data?.status === \'COVERED\' && data?.answerable === true;')],
  ['knowledge coverage cannot mark runtime active', method.includes("activation: { status: 'unknown' }") && !method.includes("status: knowledgeCovered ? 'active'")],
  ['knowledge read cannot unlock runtime activation', method.includes('activation_ready: false')],
  ['readiness contract absence is explicit', method.includes('readiness_contract_available: false')],
  ['knowledge coverage is shown as a non-required check', method.includes("key: 'business knowledge coverage'") && method.includes('required: false')],
  ['page does not claim no blockers without a readiness contract', page.includes('readiness?.readiness_contract_available === true') && page.includes('Activation gate not established') && page.includes('CONTRACT UNAVAILABLE') && page.includes('Activation remains locked')],
  ['activation command remains disabled without authoritative readiness', page.includes('disabled={busy || readiness?.readiness_contract_available !== true || !readiness?.activation_ready || active}')],
  ['activation callback fails closed before command dispatch', page.includes('if (readiness?.readiness_contract_available !== true || readiness.activation_ready !== true)')],
  ['page does not dispatch the removed workspace activation command', !page.includes("runGovernedCommand('workspace.activate'")],
  ['fact confirmation uses the governed KCPG command', api.includes("dispatchGovernedCommand('business_activation.facts.confirm'")],
  ['unavailable activation is named explicitly in the control', page.includes("'Activation unavailable'")],
  ['runtime active state still requires explicit activation evidence', page.includes("readiness?.activation?.status === 'active'")],
  ['unavailable activation command is not advertised by the frontend command catalogue', !commands.includes("id: 'workspace.activate'")],
  ['no stale direct activation helper remains in the API client', !api.includes('activateBusiness:') && !api.includes("dispatchGovernedCommand('workspace.activate')")],
];
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P148 BUSINESS ACTIVATION STATE INTEGRITY CERTIFICATION: PASS (${checks.length} checks)`);
