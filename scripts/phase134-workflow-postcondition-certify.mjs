import fs from 'node:fs';
import assert from 'node:assert/strict';

const read = (path) => fs.readFileSync(path, 'utf8');
const workflows = read('src/pages/Workflows/index.tsx');
assert.ok(workflows.includes('refetchIntervalInBackground: false'), 'workflow polling must pause in background tabs');
assert.ok(workflows.includes("workflowSourceObserved ? String(running) : '—'"), 'an observed empty workflow collection must display zero running workflows');
assert.ok(workflows.includes('!wfQ.isError && (Array.isArray(wfQ.data)'), 'failed workflow requests must not masquerade as an observed empty list');
assert.ok(workflows.includes("link === 'live' ? 'LIVE' : 'DEGRADED'"), 'workflow source state must distinguish live from stale/degraded telemetry');
assert.ok(workflows.includes('const updated = asList(refreshed.data'), 'workflow commands must refresh the authoritative read model');
assert.ok(workflows.includes('updated.status !== wf.status'), 'workflow status success must depend on an observed state transition');
assert.ok(workflows.includes('new status is not yet verified'), 'accepted but unverified workflow commands must remain explicit');
const store = read('src/store/useStore.ts');
const toggle = store.slice(store.indexOf('toggleWorkflowStatus: async'), store.indexOf('// ─── Council', store.indexOf('toggleWorkflowStatus: async')));
assert.ok(toggle.includes("runGovernedCommand('workflow.toggle'"), 'workflow changes must use the governed command registry');
assert.ok(toggle.includes('return result'), 'workflow command result must be available to the caller');
assert.ok(!toggle.includes('get().showToast(result.message)'), 'store must not emit an unverified success toast');
const dashboard = read('src/pages/Dashboard/DashboardWorkflowsTable.tsx');
assert.ok(dashboard.includes('Confirm the backend-reported status'), 'dashboard must not claim a workflow transition before verification');
assert.ok(dashboard.includes("wf.healthScore != null ?"), 'missing workflow health must remain unknown');
assert.ok(dashboard.includes("wf.latencyMs != null ?"), 'missing workflow latency must remain unknown');
assert.ok(!dashboard.includes('paused') || !dashboard.includes('resumed'), 'dashboard must not issue optimistic paused/resumed success copy');
const styles = read('src/styles/elite-operations-workspaces.css');
assert.ok(styles.includes('.elite-workflow-ops-page') && styles.includes('.elite-dashboard-workflows'), 'workflow pages must use the shared operations style layer');
assert.ok(styles.includes('prefers-reduced-motion: reduce') && styles.includes('focus-visible'), 'workflow controls must preserve accessibility styles');

console.log('P134 PASS — workflow actions require read-model confirmation and unknown metrics stay unknown');
