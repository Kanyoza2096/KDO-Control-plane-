#!/usr/bin/env node
/**
 * Phase 169 — KDO operational interaction model certification.
 *
 * Proves the Passive → Interactive → Ambient projection is evidence-bound now
 * that Mission Control reads the canonical OperationalAttention/v1 contract:
 * - canonical records become attention items with explicit provenance;
 * - recommendations are never promoted to approval, admission or execution;
 * - action availability is permission-, freshness- and authority-gated;
 * - lifecycle stages are only marked when the backend exposes them;
 * - the shared surface renders unavailable, stale, empty and denied states.
 *
 * The test does not call KCPG and does not claim dispatch success.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  attentionItemMatchesFilter,
  attentionRoleRank,
  mapLifecycleStage,
} from '../src/lib/operationalAttention.ts';
import {
  buildCanonicalProjection,
  parseOperationalAttentionPage,
} from '../src/lib/operationalAttentionContract.ts';
import { OperationalAttentionDetail, OperationalAttentionPanel } from '../src/components/operations/OperationalAttentionPanel.tsx';
import { interpretObjective } from '../src/lib/commandIntake.ts';
import { CANONICAL_CONTROL_COMMANDS } from '../src/lib/generatedControlCommands.ts';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const failures = [];
let checks = 0;
const check = (condition, message) => {
  checks += 1;
  if (!condition) failures.push(message);
};
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');
const NOW = Date.parse('2026-12-14T09:20:00.000Z');
const FRESH = new Date(NOW - 5_000).toISOString();
const STALE = new Date(NOW - 10 * 60_000).toISOString();

function render(component) {
  return renderToStaticMarkup(component);
}

// ─── Canonical fixtures (OperationalAttention/v1) ──────────────────────────

function item(overrides = {}) {
  return {
    itemId: 'oa:command_execution:tx-1',
    workspaceId: 'ws-1',
    tenantScope: 'workspace',
    kind: 'command_execution',
    severity: 'info',
    status: 'running',
    lifecycleApplicability: 'MONITORING',
    title: 'Command running: publish.execute',
    summary: 'Outbox status is running.',
    source: {
      system: 'action_outbox',
      authority: 'governed_action_outbox',
      referenceTable: 'action_outbox',
      referenceId: 'tx-1',
      observedAt: FRESH,
    },
    evidence: [{ source: 'action_outbox', referenceId: 'tx-1', fingerprint: 'sha256:ev-tx-1', observedAt: FRESH }],
    freshness: { observedAt: FRESH, ageSeconds: 5, state: 'FRESH', ttlSeconds: 300 },
    actionPermissions: {
      requiredRole: 'operator',
      governedEndpoint: null,
      callerRoleSatisfiesDisplay: true,
      advisoryOnly: false,
      actionAuthorityGranted: false,
    },
    advisoryOnly: false,
    actionAuthorityGranted: false,
    metadata: { intent_id: 'tx-1', risk_level: 'high' },
    fingerprint: 'sha256:item-tx-1',
    ...overrides,
  };
}

function approvalItem(overrides = {}) {
  return item({
    itemId: 'oa:command_approval:d1',
    kind: 'command_approval',
    severity: 'high',
    status: 'pending_approval',
    lifecycleApplicability: 'ACTIONABLE',
    title: 'Approval required: publish_post',
    summary: 'Governed command awaits approval.',
    source: {
      system: 'governed_decisions',
      authority: 'governed_decision_gate',
      referenceTable: 'decisions',
      referenceId: 'd1',
      observedAt: FRESH,
    },
    evidence: [{ source: 'governed_decisions', referenceId: 'd1', fingerprint: 'sha256:ev-d1', observedAt: FRESH }],
    freshness: { observedAt: FRESH, ageSeconds: 5, state: 'FRESH', ttlSeconds: 900 },
    metadata: { decision_id: 'd1', risk_level: 'high', readEndpoint: '/api/v1/decisions/d1' },
    ...overrides,
  });
}

function directorTaskItem(overrides = {}) {
  return item({
    itemId: 'oa:director_task:task-1',
    kind: 'director_task',
    severity: 'high',
    status: 'approval_required',
    lifecycleApplicability: 'ACTIONABLE',
    title: 'Director task awaiting approval: publish',
    summary: 'Capability: publish',
    source: {
      system: 'director_tasks',
      authority: 'director_task_store',
      referenceTable: 'director_tasks',
      referenceId: 'task-1',
      observedAt: FRESH,
    },
    evidence: [{ source: 'director_tasks', referenceId: 'task-1', fingerprint: 'sha256:ev-task', observedAt: FRESH }],
    freshness: { observedAt: FRESH, ageSeconds: 5, state: 'FRESH', ttlSeconds: 900 },
    actionPermissions: {
      requiredRole: 'operator',
      governedEndpoint: '/director/tasks/task-1/approve',
      callerRoleSatisfiesDisplay: true,
      advisoryOnly: false,
      actionAuthorityGranted: false,
    },
    metadata: { mission_id: 'm-1', capability: 'publish' },
    ...overrides,
  });
}

function recommendationItem(overrides = {}) {
  return item({
    itemId: 'oa:director_recommendation:r1',
    kind: 'director_recommendation',
    severity: 'medium',
    status: 'active',
    lifecycleApplicability: 'ACTIONABLE',
    title: 'Try reels',
    summary: 'Engagement is up.',
    source: {
      system: 'director_recommendations',
      authority: 'advisory_recommendation_ledger',
      referenceTable: 'business_intelligence_recommendations',
      referenceId: 'r1',
      observedAt: FRESH,
    },
    evidence: [{ source: 'director_recommendations', referenceId: 'r1', fingerprint: 'sha256:ev-rec', observedAt: FRESH }],
    freshness: { observedAt: FRESH, ageSeconds: 5, state: 'FRESH', ttlSeconds: 3600 },
    actionPermissions: {
      requiredRole: 'viewer',
      governedEndpoint: null,
      callerRoleSatisfiesDisplay: true,
      advisoryOnly: true,
      actionAuthorityGranted: false,
    },
    advisoryOnly: true,
    metadata: {
      recommendationId: 'r1',
      confidence: { score: 0.82, band: 'HIGH' },
      impact: { level: 'medium', direction: 'unknown', expectedImpact: 0.4 },
      suggestedNextStep: {
        action: 'content.reels',
        description: 'Review the advisory recommendation and, if appropriate, submit a governed action.',
        requiresGovernance: true,
        governedAuthority: 'KCPG_GATEWAY',
        governedEndpoint: null,
      },
    },
    ...overrides,
  });
}

function page(items, overrides = {}) {
  return {
    schema: 'OperationalAttention/v1',
    contractVersion: '1.0',
    generatedAt: FRESH,
    workspaceId: 'ws-1',
    state: 'LIVE',
    summary: {
      total: items.length,
      actionable: items.filter((row) => row.lifecycleApplicability === 'ACTIONABLE').length,
      stale: 0,
      advisory: items.filter((row) => row.advisoryOnly).length,
      byKind: {},
      bySeverity: {},
      decisionQueue: 0,
      recommendations: 0,
      sourcesLive: 1,
      sourcesUnavailable: 0,
    },
    sources: [{ source: items[0]?.source.system ?? 'action_outbox', status: 'LIVE', recordCount: items.length, observedAt: FRESH, tenantScope: 'workspace', error: null }],
    items,
    pagination: { limit: 50, returned: items.length, hasMore: false, nextCursor: null, filters: { kind: [], severity: [], status: [] } },
    decisionQueueCount: 0,
    recommendationCount: 0,
    authority: { readOnly: true, actionAuthorityGranted: false, advisoryOnly: true, note: 'Read-only projection.' },
    ...overrides,
  };
}

function projection(items, options = {}) {
  const parsed = parseOperationalAttentionPage(page(items, options.pageOverrides));
  check(parsed.ok === true, 'fixture must satisfy the canonical contract');
  return buildCanonicalProjection({
    page: parsed.ok ? parsed.value : null,
    pageState: options.pageState ?? 'OBSERVED',
    pageDetail: options.pageDetail ?? null,
    decisionQueue: null,
    decisionQueueState: 'UNAVAILABLE',
    decisionQueueDetail: 'Not requested.',
    recommendations: null,
    recommendationsState: 'UNAVAILABLE',
    recommendationsDetail: 'Not requested.',
    eventState: 'OBSERVED',
    eventDetail: 'Cursor polling.',
    role: options.role ?? 'admin',
    commandReady: options.commandReady ?? true,
    workspaceId: options.workspaceId === undefined ? 'ws-1' : options.workspaceId,
    now: NOW,
  });
}

// ─── Lifecycle mapping ─────────────────────────────────────────────────────
check(mapLifecycleStage('approval_required') === 'AWAITING_APPROVAL', 'approval_required must map to AWAITING_APPROVAL');
check(mapLifecycleStage('queued') === 'QUEUED', 'queued must map to QUEUED');
check(mapLifecycleStage('executing') === 'RUNNING', 'executing must map to RUNNING');
check(mapLifecycleStage('verifying') === 'VERIFYING', 'verifying must map to VERIFYING');
check(mapLifecycleStage('completed') === 'COMPLETED', 'completed must map to COMPLETED');
check(mapLifecycleStage('failed') === 'FAILED', 'failed must map to FAILED');
check(mapLifecycleStage('reconciliation_required') === 'UNCERTAIN', 'reconciliation_required must map to UNCERTAIN');
check(mapLifecycleStage('blocked') === 'BLOCKED', 'blocked must map to BLOCKED');
check(attentionRoleRank('owner') > attentionRoleRank('admin'), 'owner must rank above admin');
check(attentionRoleRank('viewer') < attentionRoleRank('operator'), 'viewer must rank below operator');

// ─── Canonical lifecycle projection ────────────────────────────────────────
const running = projection([item()]);
const runningItem = running.items[0];
check(runningItem.lifecycle.stage === 'RUNNING', 'a running canonical record must expose RUNNING');
check(runningItem.lifecycle.applicable === true, 'a running execution record must expose its lifecycle');
check(runningItem.lifecycle.completionVerified === null, 'the canonical contract exposes no verification outcome, so completion must stay null');
check(runningItem.impact.text.includes('in flight'), 'a running record must not claim success');
check(running.counts.executing === 1, 'a running record must count as in flight');
check(runningItem.explanation.origin === 'BACKEND', 'backend summary text must be labelled BACKEND');
check(runningItem.recommendation?.origin === 'DERIVED', 'a derived next step must be labelled DERIVED');
check(runningItem.source.authority === 'governed_action_outbox', 'the backend-declared authority must be projected verbatim');

const failed = projection([item({ status: 'failed', severity: 'high', title: 'Command failed: publish.execute' })]);
const failedItem = failed.items[0];
check(failedItem.lifecycle.stage === 'FAILED', 'a failed canonical record must expose FAILED');
check(!failedItem.actions.some((action) => action.permission === 'APPROVE'), 'a failed record must not offer approval');
check(failedItem.actions.some((action) => action.kind === 'inspect_evidence' && action.available), 'a failed record must offer evidence inspection');
check(failedItem.recommendation?.text.includes('reconcile'), 'a failed record next step must require reconciliation');

const completed = projection([item({ status: 'succeeded', title: 'Command succeeded: publish.execute' })]);
check(completed.items[0].lifecycle.stage === 'COMPLETED', 'a succeeded canonical record must expose COMPLETED');
check(completed.items[0].lifecycle.completionVerified === null, 'completion must not be promoted to verified without backend evidence');

const uncertain = projection([item({ itemId: 'oa:outbox_reconciliation:o1', kind: 'outbox_reconciliation', status: 'reconciliation_required', severity: 'critical', title: 'Reconciliation required: publish' })]);
const uncertainItem = uncertain.items[0];
check(uncertainItem.kind === 'reconciliation', 'an outbox reconciliation record must map to reconciliation');
check(uncertainItem.lifecycle.stage === 'UNCERTAIN', 'an outbox reconciliation record must expose UNCERTAIN');
check(uncertainItem.actions[0]?.label === 'Inspect evidence', 'a reconciliation record must offer evidence first');
check(uncertainItem.actions.some((action) => action.target.pageId === 'reconciliation-desk'), 'a reconciliation record must route to the reconciliation desk');
check(!uncertainItem.actions.some((action) => action.permission === 'APPROVE'), 'a reconciliation record must not offer approval');
check(uncertain.counts.evidence === 1, 'an uncertain record must count as evidence attention');

// ─── Permission, freshness and authority gates ─────────────────────────────
const adminTask = projection([directorTaskItem()]).items[0];
check(adminTask.kind === 'approval', 'an approval-required Director task must map to approval');
check(adminTask.lifecycle.stage === 'AWAITING_APPROVAL', 'an approval-required Director task must expose AWAITING_APPROVAL');
check(adminTask.actions.find((action) => action.kind === 'approve_director_task')?.available === true, 'an admin must receive Director task approval');
check(adminTask.actions.find((action) => action.kind === 'reject_director_task')?.available === true, 'an admin must receive Director task rejection');
check(adminTask.actions.find((action) => action.kind === 'approve_director_task')?.executionBoundary.includes('not execution verification'), 'Director approval must state the execution boundary');

const viewerTask = projection([directorTaskItem()], { role: 'viewer' }).items[0];
const viewerApprove = viewerTask.actions.find((action) => action.kind === 'approve_director_task');
check(viewerApprove?.available === false, 'a viewer must not receive Director task approval');
check(viewerApprove?.reason.includes('operator authority'), 'a viewer denial must name the missing role');

const noAuthority = projection([directorTaskItem()], { commandReady: false }).items[0];
check(noAuthority.actions.find((action) => action.kind === 'approve_director_task')?.available === false, 'missing command authority must disable approval');
const noWorkspace = projection([directorTaskItem()], { workspaceId: null }).items[0];
check(noWorkspace.actions.find((action) => action.kind === 'approve_director_task')?.available === false, 'missing workspace must disable approval');
check(noWorkspace.actions.find((action) => action.kind === 'approve_director_task')?.reason.includes('Workspace'), 'the workspace denial must name the missing context');

const stale = projection([directorTaskItem({ freshness: { observedAt: STALE, ageSeconds: 600, state: 'STALE', ttlSeconds: 900 } })]);
const staleApprove = stale.items[0].actions.find((action) => action.kind === 'approve_director_task');
check(staleApprove?.available === false, 'stale canonical evidence must disable approval');
check(staleApprove?.reason.includes('FRESH observation'), 'a stale denial must explain the freshness requirement');
check(stale.items[0].source.freshness === 'STALE', 'a stale record must expose STALE freshness');

const retained = projection([directorTaskItem()], { pageState: 'STALE', pageDetail: 'HTTP 503 while retaining the last successful read' });
const retainedApprove = retained.items[0].actions.find((action) => action.kind === 'approve_director_task');
check(retainedApprove?.available === false, 'a failed refresh must disable approval even when retained rows look fresh');
check(retained.items[0].source.state === 'STALE', 'a retained snapshot after a failed refresh must be marked STALE');

const approval = projection([approvalItem()]).items[0];
check(approval.actions.some((action) => action.target.pageId === 'approval-workbench'), 'a governed approval must route to the governed approval desk');
check(!approval.actions.some((action) => action.permission === 'APPROVE' && action.available), 'the read model must not offer an approval it cannot authoritatively address');

// ─── Director advisory recommendation ──────────────────────────────────────
const advisoryProjection = projection([recommendationItem()]);
const advisory = advisoryProjection.items[0];
check(advisory.kind === 'director_recommendation', 'a recommendation must become a Director advisory item');
check(advisory.recommendation?.origin === 'BACKEND', 'the recommendation next step must be labelled BACKEND');
check(advisory.recommendation?.advisory === true, 'the recommendation must be advisory');
check(!advisory.actions.some((action) => action.kind === 'approve_transaction' || action.kind === 'approve_director_task'), 'a recommendation must not expose approval actions');
check(advisory.actions.length === 1 && advisory.actions[0].target.pageId === 'director', 'a recommendation must route to Director for review');
check(advisory.impact.text.includes('not admission'), 'a recommendation impact must state the admission boundary');
check(advisory.evidence.facts.some((fact) => fact.label === 'confidenceScore' && fact.value === '0.82'), 'supplied confidence must be projected, not invented');
check(advisory.lifecycle.applicable === false, 'a recommendation must not claim an execution lifecycle');
check(advisoryProjection.counts.director === 1, 'a recommendation must count as director attention');

// ─── Source availability states ────────────────────────────────────────────
const sourceState = projection([item()], {
  pageOverrides: {
    state: 'DEGRADED',
    sources: [
      { source: 'action_outbox', status: 'UNAVAILABLE', recordCount: 0, observedAt: null, tenantScope: 'workspace', error: 'HTTP 503' },
      { source: 'director_tasks', status: 'LIVE', recordCount: 0, observedAt: FRESH, tenantScope: 'workspace', error: null },
    ],
  },
  pageState: 'DEGRADED',
});
const outboxChip = sourceState.sources.find((source) => source.key === 'page:action_outbox');
const taskChip = sourceState.sources.find((source) => source.key === 'page:director_tasks');
check(outboxChip?.state === 'UNAVAILABLE', 'a failed source must render UNAVAILABLE');
check(outboxChip?.detail.includes('failed feed is not an empty feed'), 'an unavailable source must distinguish failure from emptiness');
check(taskChip?.state === 'EMPTY', 'an empty source array must render EMPTY');
check(taskChip?.detail.includes('Absence is not success'), 'an empty source must state absence is not success');
check(sourceState.items[0].source.state === 'UNAVAILABLE', 'an item from an unavailable source must render UNAVAILABLE');

const emptyProjection = projection([], { pageOverrides: { sources: [], state: 'UNKNOWN' } });
check(emptyProjection.items.length === 0, 'an empty canonical page must produce no items');
check(emptyProjection.sources.some((source) => source.key === 'page:operational_attention'), 'a page without source health must still expose the read state');

// ─── Filtering ─────────────────────────────────────────────────────────────
check(attentionItemMatchesFilter(approval, 'decisions') === true, 'an approval item must match the decisions filter');
check(attentionItemMatchesFilter(approval, 'executing') === false, 'an approval item must not match the in-flight filter');
check(attentionItemMatchesFilter(runningItem, 'executing') === true, 'a running item must match the in-flight filter');
check(attentionItemMatchesFilter(advisory, 'director') === true, 'a recommendation must match the director filter');
check(attentionItemMatchesFilter(failedItem, 'evidence') === true, 'a failed item must match the evidence filter');

// ─── Panel rendering and accessibility ─────────────────────────────────────
const panelHtml = render(createElement(OperationalAttentionPanel, {
  projection: projection([approvalItem(), item(), recommendationItem()], { role: 'admin' }),
  loading: false,
  error: null,
  selectedId: approval.id,
  onSelect: () => {},
  onRefresh: () => {},
  onAction: () => {},
  busyActionId: null,
  feedback: null,
  pagination: { limit: 50, returned: 3, hasMore: true, nextCursor: 'next', totalObserved: 7, filters: { kind: [], severity: [], status: [] } },
  onLoadMore: () => {},
  loadingMore: false,
}));
check(panelHtml.includes('AMBIENT / OPERATIONAL ACTIVITY'), 'the panel must identify the ambient operational surface');
check(panelHtml.includes('What is happening. What needs a decision. What Director is advising.'), 'the panel must state the interaction model');
check(panelHtml.includes('AWAITING APPROVAL'), 'the panel must render the observed lifecycle stage');
check(panelHtml.includes('Open governed approval desk'), 'the panel must render the governed approval route');
check(panelHtml.includes('A recommendation is not approval'), 'the panel must separate recommendation from approval');
check(panelHtml.includes('Only backend-exposed states are marked'), 'the panel must explain lifecycle honesty');
check(panelHtml.includes('aria-label="Action lifecycle reported by the backend"'), 'the panel must expose an accessible lifecycle rail');
check(panelHtml.includes('aria-pressed="true"') || panelHtml.includes('aria-pressed="false"'), 'the panel filters must expose pressed state');
check(panelHtml.includes('Showing 3 of 7 observed item(s)'), 'the panel must render the canonical pagination summary');
check(panelHtml.includes('Load more'), 'the panel must render the cursor load-more control');
check(panelHtml.includes('actionAuthorityGranted=false'), 'the panel must state the read-model authority boundary');
check(panelHtml.includes('kdo.operational_attention') || panelHtml.includes('Read model declares'), 'the panel must expose response provenance when supplied');
check(!panelHtml.includes('97%'), 'the panel must not invent a health percentage');

const deniedHtml = render(createElement(OperationalAttentionDetail, {
  item: projection([directorTaskItem()], { role: 'viewer' }).items[0],
  busyActionId: null,
  feedback: null,
  onAction: () => {},
}));
check(deniedHtml.includes('operator authority or higher is required'), 'a denied detail must explain the missing authority');
check(deniedHtml.includes('disabled'), 'a denied action must render disabled');

const staleHtml = render(createElement(OperationalAttentionDetail, {
  item: projection([directorTaskItem({ freshness: { observedAt: STALE, ageSeconds: 600, state: 'STALE', ttlSeconds: 900 } })]).items[0],
  busyActionId: null,
  feedback: null,
  onAction: () => {},
}));
check(staleHtml.includes('STALE'), 'a stale detail must render the freshness state');
check(staleHtml.includes('Decisions disabled until fresh'), 'a stale detail must explain the decision block');

const recommendationHtml = render(createElement(OperationalAttentionDetail, {
  item: advisory,
  busyActionId: null,
  feedback: null,
  onAction: () => {},
}));
check(recommendationHtml.includes('DIRECTOR ADVISORY'), 'a recommendation detail must identify advisory intelligence');
check(recommendationHtml.includes('ADVISORY ONLY'), 'a recommendation must be labelled advisory');
check(recommendationHtml.includes('not admission'), 'a recommendation must state the admission boundary');
check(!recommendationHtml.includes('Approve governed transaction'), 'a recommendation detail must not offer execution');

const emptyEvidenceItem = {
  ...approval,
  id: 'empty-evidence',
  title: 'Empty evidence item',
  evidence: { state: 'NONE_REPORTED', facts: [], refs: [] },
};
const emptyEvidenceHtml = render(createElement(OperationalAttentionDetail, {
  item: emptyEvidenceItem,
  busyActionId: null,
  feedback: null,
  onAction: () => {},
}));
check(emptyEvidenceHtml.includes('No evidence fields were reported'), 'empty evidence must be explicit');
check(emptyEvidenceHtml.includes('Absence of evidence is not success'), 'empty evidence must not imply success');

const feedbackHtml = render(createElement(OperationalAttentionDetail, {
  item: approval,
  busyActionId: null,
  feedback: { itemId: approval.id, actionLabel: 'Open governed approval desk', state: 'SUBMITTED', message: 'Approval submitted; this is not execution completion.', at: FRESH },
  onAction: () => {},
}));
check(feedbackHtml.includes('SUBMITTED'), 'action feedback must render the lifecycle state');
check(feedbackHtml.includes('not execution completion'), 'action feedback must distinguish submission from completion');

const emptyPanelHtml = render(createElement(OperationalAttentionPanel, {
  projection: projection([], {
    pageOverrides: {
      sources: [{ source: 'governed_decisions', status: 'UNAVAILABLE', recordCount: 0, observedAt: null, tenantScope: 'workspace', error: 'table missing' }],
      state: 'DEGRADED',
    },
    pageState: 'DEGRADED',
  }),
  loading: false,
  error: null,
  selectedId: null,
  onSelect: () => {},
  onRefresh: () => {},
  onAction: () => {},
  busyActionId: null,
  feedback: null,
}));
check(emptyPanelHtml.includes('failed or denied feed is not an empty feed'), 'an unavailable empty state must not imply an empty feed');

// ─── Source boundary checks ────────────────────────────────────────────────
const composerSource = read('src/components/operations/OperationalCommandComposer.tsx');
check(composerSource.includes('interpretObjective'), 'the composer must use deterministic interpretation');
check(composerSource.includes('listGovernedCommands'), 'the composer must use the existing governed command registry');
check(composerSource.includes('No model'), 'the composer must state that no model is called');
check(composerSource.includes('Open in Command Intake'), 'the composer must hand off to the existing intake');
check(!composerSource.includes('fetch('), 'the composer must not call fetch directly');
check(!composerSource.includes('runGovernedCommand'), 'the composer must not execute governed commands');

const intake = read('src/pages/CommandIntake/index.tsx');
check(intake.includes('consumeCommandDraftObjective'), 'Command Intake must consume the ambient command draft');
check(intake.includes('Prefilled from Mission Control ambient activity'), 'Command Intake must disclose the ambient prefill');

const workspaceStore = read('src/store/useOperatorWorkspaceStore.ts');
check(workspaceStore.includes('commandDraftObjective'), 'the workspace store must hold the command draft');
check(!workspaceStore.includes('commandDraftObjective: state.commandDraftObjective'), 'the command draft must not be persisted across sessions');

const indexCss = read('src/index.css');
check(indexCss.includes('./styles/operational-attention.css'), 'operational attention styles must be imported');
const attentionCss = read('src/styles/operational-attention.css');
check(attentionCss.includes('.kdo-attention-surface'), 'attention surface styles must exist');
check(attentionCss.includes('.kdo-attention-pagination'), 'attention pagination styles must exist');
check(attentionCss.includes('prefers-reduced-motion'), 'attention surface must respect reduced motion');
check(attentionCss.includes('@media (max-width: 720px)'), 'attention surface must define responsive rules');

// ─── Deterministic command interpretation ──────────────────────────────────
const guardian = interpretObjective('run a guardian scan', CANONICAL_CONTROL_COMMANDS);
check(guardian.length > 0, 'composer interpretation must surface a registered Guardian command');
check(guardian[0].command.id.includes('guardian'), 'a Guardian objective must rank a Guardian command first');
const noMatch = interpretObjective('make me a sandwich', CANONICAL_CONTROL_COMMANDS);
check(noMatch.length === 0, 'unsupported objectives must not invent a governed command');

if (failures.length) {
  console.error(`\nPhase 169 operational interaction certification FAILED (${failures.length}/${checks})`);
  failures.forEach((failure) => console.error(`  ✗ ${failure}`));
  process.exit(1);
}

console.log(`Phase 169 operational interaction certification passed (${checks} checks).`);
