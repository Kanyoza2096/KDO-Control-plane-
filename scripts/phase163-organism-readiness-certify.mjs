#!/usr/bin/env node
/**
 * Phase 163 — organism readiness certification.
 * Verifies that readiness is derived only from explicit backend fields, that
 * configuration/counts/absence are never promoted to healthy, and that
 * workspace switching, out-of-order responses and overlapping polls are guarded.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { deriveReadiness, ObservationCoordinator, ObservationSequence, readinessTone } from '../src/lib/organismReadiness.ts';
import { ORGANISM_SOURCES } from '../src/lib/organismSources.ts';
import { PAGE_BY_ID, resolvePageId } from '../src/pages/registry.tsx';
import { getPageContractAlignment } from '../src/lib/pageContractAlignment.ts';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');

const observedAt = '2026-12-08T00:00:00.000Z';
const freshNow = Date.parse('2026-12-08T00:00:10.000Z');
const staleNow = Date.parse('2026-12-08T00:01:00.000Z');
const healthy = deriveReadiness({ status: 'healthy', active_tasks: 3, observedAt }, { now: freshNow });
check(healthy.state === 'READY', `healthy status produced ${healthy.state}`);
check(healthy.activity.length === 1 && healthy.activity[0].value === 3, 'reported numeric activity must be preserved');
check(healthy.observedAt === observedAt, 'observedAt must be preserved');

check(deriveReadiness({ status: 'running', queue_depth: 4, observedAt }, { now: freshNow }).state === 'RUNNING', 'running status must map to RUNNING');
check(deriveReadiness({ status: 'degraded' }).state === 'DEGRADED', 'degraded status must map to DEGRADED');
check(deriveReadiness({ status: 'failed' }).state === 'FAILED', 'failed status must map to FAILED');
check(deriveReadiness({ disabled: true }).state === 'DISABLED', 'disabled=true must map to DISABLED');
check(deriveReadiness({ status: 'configured' }).state === 'CONFIGURED', 'configured status must map to CONFIGURED');
check(deriveReadiness({ status: 'paused' }).state === 'DISABLED', 'paused status must map to DISABLED');
check(deriveReadiness({ status: 'unknown-value' }).state === 'UNKNOWN', 'unrecognized status must stay UNKNOWN');
check(deriveReadiness({ enabled: true }).state === 'CONFIGURED', 'enabled=true without readiness must stay CONFIGURED');
check(deriveReadiness({ enabled: true }).reason.includes('Configuration is not readiness'), 'enabled=true must explain that configuration is not readiness');
check(deriveReadiness({ active_tasks: 7 }).state === 'UNKNOWN', 'counts without readiness must stay UNKNOWN');
check(deriveReadiness({}).state === 'UNKNOWN', 'empty payload must stay UNKNOWN');
check(deriveReadiness(null).state === 'UNKNOWN', 'missing payload must stay UNKNOWN');
check(deriveReadiness({ ok: false, error: 'boom' }).state === 'FAILED', 'explicit ok=false must map to FAILED');
check(deriveReadiness({ status: 'healthy', active_tasks: '3' }).activity.length === 0, 'string counts must not be presented as numeric activity');
check(deriveReadiness([]).state === 'UNKNOWN', 'empty collection must stay UNKNOWN');
check(deriveReadiness([{ id: 1 }, { id: 2 }]).activity[0]?.value === 2, 'collection size may be reported as activity without implying health');
check(deriveReadiness({ status: 'healthy', profiles: [{}, {}] }).activity.some((item) => item.label === 'profiles' && item.value === 2), 'observed collection sizes must be reported');

// Regression C1 — positive readiness must not stay green with stale or invalid evidence.
const staleReady = deriveReadiness({ status: 'healthy', observedAt }, { now: staleNow });
check(staleReady.state === 'STALE', `stale READY evidence must become STALE, got ${staleReady.state}`);
check(staleReady.reason.includes('freshness budget'), 'stale readiness must explain the existing freshness budget');
check(!readinessTone(staleReady.state).includes('emerald'), 'STALE must not use the positive green tone');

const staleRunning = deriveReadiness({ status: 'running', observedAt }, { now: staleNow });
check(staleRunning.state === 'STALE', `stale RUNNING evidence must become STALE, got ${staleRunning.state}`);

const missingTime = deriveReadiness({ status: 'healthy' }, { now: freshNow });
check(missingTime.state === 'UNKNOWN', `READY without observedAt must become UNKNOWN, got ${missingTime.state}`);
check(missingTime.reason.includes('No observation time'), 'missing observation time must be disclosed');

const invalidTime = deriveReadiness({ status: 'running', observedAt: 'not-a-date' }, { now: freshNow });
check(invalidTime.state === 'UNKNOWN', `RUNNING with invalid observedAt must become UNKNOWN, got ${invalidTime.state}`);
check(invalidTime.reason.includes('invalid'), 'invalid observation time must be disclosed');

const staleFailed = deriveReadiness({ status: 'failed', observedAt }, { now: staleNow });
check(staleFailed.state === 'FAILED', 'negative states must remain negative even when their evidence is stale');

const freshReady = deriveReadiness({ status: 'healthy', observedAt }, { now: freshNow });
check(freshReady.state === 'READY', 'fresh READY evidence must remain READY');

// Regression C2 — out-of-order and workspace-crossing observations must be rejected.
const sequence = new ObservationSequence();
const first = sequence.begin('ws-1');
const second = sequence.begin('ws-1');
check(!sequence.isCurrent(first, 'ws-1'), 'an older observation must not overwrite a newer observation');
check(sequence.isCurrent(second, 'ws-1'), 'the newest observation must be current');
check(!sequence.isCurrent(second, 'ws-2'), 'an observation from another workspace must not be current');
sequence.invalidate();
check(!sequence.isCurrent(second, 'ws-1'), 'workspace invalidation must reject in-flight observations');

// Regression C3 — coordinator prevents overlapping polls and workspace-crossing publishes.
const coordinator = new ObservationCoordinator();
coordinator.switchWorkspace('ws-1');
const poll = coordinator.begin('ws-1');
check(Boolean(poll), 'the first poll in a workspace must start');
check(coordinator.begin('ws-1') === null, 'a second poll must not overlap an in-flight poll');
check(coordinator.busy === true, 'the coordinator must report an in-flight poll');
check(coordinator.canPublish(poll, 'ws-1') === true, 'the current workspace poll may publish');
check(coordinator.canPublish(poll, 'ws-2') === false, 'a poll must not publish into another workspace');
coordinator.finish(poll, 'ws-1');
check(coordinator.busy === false, 'finishing the current poll must release the in-flight guard');
const nextPoll = coordinator.begin('ws-1');
check(Boolean(nextPoll), 'a new poll may start after the previous poll finishes');
check(coordinator.canPublish(poll, 'ws-1') === false, 'an older poll must not publish after a newer poll starts');

coordinator.switchWorkspace('ws-2');
check(coordinator.canPublish(nextPoll, 'ws-1') === false, 'a workspace switch must invalidate the old workspace poll');
check(coordinator.begin('ws-1') === null, 'a poll for the old workspace must not start after a switch');
const newWorkspacePoll = coordinator.begin('ws-2');
check(Boolean(newWorkspacePoll), 'the new workspace may start a poll');
coordinator.finish(nextPoll, 'ws-1');
check(coordinator.busy === true, 'finishing a stale poll must not release the new workspace in-flight guard');
coordinator.finish(newWorkspacePoll, 'ws-2');
check(coordinator.busy === false, 'finishing the current workspace poll must release the guard');

check(readinessTone('READY').includes('emerald'), 'READY must use a positive tone');
check(readinessTone('RUNNING').includes('cyan'), 'RUNNING is activity, not verified health; it must use cyan');
check(!readinessTone('RUNNING').includes('emerald'), 'RUNNING must not use the verified-green tone');
check(readinessTone('FAILED').includes('rose'), 'FAILED must use a danger tone');
check(readinessTone('UNAVAILABLE').includes('rose'), 'UNAVAILABLE must use a danger tone');
check(readinessTone('UNKNOWN').includes('slate'), 'UNKNOWN must use a neutral tone');

const page = read('src/pages/OrganismIntelligence/index.tsx');
const sources = read('src/lib/organismSources.ts');
const apiSource = read('src/lib/apiClient.ts');
for (const label of ['Director', 'AI Brain', 'OODA', 'Content Engine', 'Meta Engine', 'Condition Engine', 'Guardian', 'Council', 'Swarm Runtime', 'Specialist Agents', 'Connected Tools']) {
  check(sources.includes(label), `organism source descriptor missing: ${label}`);
}
check(page.includes('ORGANISM_SOURCES'), 'organism page must render the verified source descriptors');
check(page.includes('ObservationCoordinator'), 'organism page must use the observation coordinator guard');
check(page.includes('coordinator.current.canPublish'), 'organism page must reject stale or out-of-order responses');
check(page.includes('coordinator.current.switchWorkspace'), 'organism page must invalidate in-flight reads on workspace change');
check(page.includes('workspaceRef'), 'organism page must track the current workspace for response validation');
check(page.includes('mounted.current'), 'organism page must avoid state updates after unmount');
check(page.includes('setObservations({})'), 'organism page must clear prior workspace observations on workspace change');
check(page.includes('invalid observedAt'), 'organism page must label invalid observation times');
check(page.includes('Promise.allSettled'), 'organism page must isolate per-source failures');
check(page.includes('deriveReadiness'), 'organism page must use the shared readiness derivation');
check(page.includes('LOADING'), 'organism page must render an explicit loading state');
check(page.includes('UNAVAILABLE'), 'organism page must render unavailable sources distinctly');
check(page.includes('Static architecture metadata'), 'hardcoded dependencies must be labelled static architecture metadata');
check(page.includes('Not live topology'), 'hardcoded dependencies must not be presented as live topology');
check(page.includes('api.getAIProfiles(workspaceId)'), 'workspace-scoped AI profiles must be requested with the captured workspace');
check(!page.includes('Math.random'), 'organism page must not fabricate readiness');
check(!page.includes('fetch('), 'organism page must not bypass the API client');
check(!page.includes("state: 'READY'"), 'organism page must not hardcode READY');
check(page.includes('Configuration is not readiness'), 'organism page must disclose the readiness rule');
check(apiSource.includes('getAIProfiles: (workspaceIdOverride?: string)'), 'apiClient must accept an explicit workspace for AI profiles');
check(apiSource.includes('workspaceIdOverride ?? useStore.getState().workspaceId'), 'apiClient must prefer the captured workspace over mutable store state');

// Regression C4 — every displayed path must match the apiClient wrapper.
const pathEvidence = {
  '/director/status': "directorUrl('/status')",
  '/ai-control-plane/snapshot': "'/ai-control-plane/snapshot'",
  '/director/ooda/state': "directorUrl('/ooda/state')",
  '/content/queue': "'/content/queue'",
  '/meta/status': "'/meta/status'",
  '/condition/health': "'/condition/health'",
  '/guardian/status': "'/guardian/status'",
  '/council/statistics': "'/council/statistics'",
  '/runtime/workforce-execution': "'/runtime/workforce-execution'",
  '/workspaces/:id/ai-profiles': '/ai-profiles',
  '/connectors/fabric': "'/connectors/fabric'",
};
for (const organism of ORGANISM_SOURCES) {
  check(Boolean(pathEvidence[organism.path]), `organism ${organism.id} displays an unmapped path ${organism.path}`);
  check(apiSource.includes(pathEvidence[organism.path]), `organism ${organism.id} path ${organism.path} does not match apiClient`);
  check(apiSource.includes(organism.apiMethod + ':'), `organism ${organism.id} apiMethod ${organism.apiMethod} is missing from apiClient`);
}
check(ORGANISM_SOURCES.find((organism) => organism.id === 'agents')?.pathTemplate === true, 'the workspace-scoped AI profile path must be labelled as a template');
check(ORGANISM_SOURCES.length === 11, `expected 11 organism sources, found ${ORGANISM_SOURCES.length}`);

check(Boolean(PAGE_BY_ID['organism-intelligence']), 'organism-intelligence must be registered');
check(resolvePageId('organismintel') === 'organism-intelligence', 'organismintel alias must resolve');
check(resolvePageId('readiness') === 'organism-intelligence', 'readiness alias must resolve');
check(getPageContractAlignment('organism-intelligence').status === 'backend-bound', 'organism-intelligence must have a conservative contract posture');

if (failures.length) {
  console.error(`FAIL phase163 organism readiness certification (${failures.length} failure(s))`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
console.log('PASS phase163 organism readiness certification: explicit state mapping, configuration-not-readiness, workspace switching, overlap guards, per-source isolation and route wiring verified');
