#!/usr/bin/env node
/**
 * Phase 169 — KDO operational interaction model certification.
 *
 * Proves the Passive → Interactive → Ambient projection is evidence-bound:
 * - real backend records become attention items with explicit provenance
 * - recommendations are never promoted to approval, admission or execution
 * - action availability is permission-, freshness- and authority-gated
 * - lifecycle stages are only marked when the backend exposes them
 * - the shared surface renders unavailable, stale, empty and denied states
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
  buildOperationalAttention,
  mapLifecycleStage,
} from '../src/lib/operationalAttention.ts';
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

function baseInput(overrides = {}) {
  return {
    role: 'admin',
    commandReady: true,
    workspaceId: 'ws-1',
    now: NOW,
    sources: [],
    ...overrides,
  };
}

function transactionSource(rows, observedAt = FRESH) {
  return {
    key: 'transactions',
    label: 'Governed transactions',
    path: '/commands/transactions/recent',
    state: 'OBSERVED',
    observedAt,
    data: { transactions: rows },
  };
}

function pendingTransaction(overrides = {}) {
  return {
    transaction_id: 'tx-approval-1',
    command_id: 'posts.delete',
    phase: 'approval_required',
    risk: 'high',
    correlation_id: 'corr-1',
    verification: { action_status: 'approval_required', evidence: ['evidence://transaction/tx-approval-1'] },
    ...overrides,
  };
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

// ─── Permission gating ─────────────────────────────────────────────────────
const adminProjection = buildOperationalAttention(baseInput({ sources: [transactionSource([pendingTransaction()])] }));
const adminItem = adminProjection.items.find((item) => item.kind === 'approval');
check(Boolean(adminItem), 'pending transaction must produce an approval item');
check(adminItem.lifecycle.stage === 'AWAITING_APPROVAL', 'pending transaction must expose AWAITING_APPROVAL');
check(adminItem.lifecycle.stagesObserved.length === 1 && adminItem.lifecycle.stagesObserved[0] === 'AWAITING_APPROVAL', 'only the observed lifecycle stage may be marked');
const adminApprove = adminItem.actions.find((action) => action.kind === 'approve_transaction');
check(adminApprove?.available === true, 'admin must receive an available transaction approval action');
check(adminApprove?.executionBoundary.includes('Approval is not execution'), 'approval action must state the execution boundary');

const operatorProjection = buildOperationalAttention(baseInput({ role: 'operator', sources: [transactionSource([pendingTransaction()])] }));
const operatorApprove = operatorProjection.items[0]?.actions.find((action) => action.kind === 'approve_transaction');
check(operatorApprove?.available === false, 'operator must not receive a transaction approval action');
check(operatorApprove?.reason.includes('Admin or owner'), 'operator denial must name the missing authority');

const viewerProjection = buildOperationalAttention(baseInput({ role: 'viewer', sources: [transactionSource([pendingTransaction()])] }));
const viewerApprove = viewerProjection.items[0]?.actions.find((action) => action.kind === 'approve_transaction');
check(viewerApprove?.available === false, 'viewer must not receive a transaction approval action');

const noAuthority = buildOperationalAttention(baseInput({ commandReady: false, sources: [transactionSource([pendingTransaction()])] }));
const noAuthorityApprove = noAuthority.items[0]?.actions.find((action) => action.kind === 'approve_transaction');
check(noAuthorityApprove?.available === false && noAuthorityApprove.reason.includes('Command authority'), 'missing command authority must disable approval');

const noWorkspace = buildOperationalAttention(baseInput({ workspaceId: null, sources: [transactionSource([pendingTransaction()])] }));
const noWorkspaceApprove = noWorkspace.items[0]?.actions.find((action) => action.kind === 'approve_transaction');
check(noWorkspaceApprove?.available === false && noWorkspaceApprove.reason.includes('Workspace'), 'missing workspace must disable approval');

const staleProjection = buildOperationalAttention(baseInput({ sources: [transactionSource([pendingTransaction()], STALE)] }));
const staleApprove = staleProjection.items[0]?.actions.find((action) => action.kind === 'approve_transaction');
check(staleApprove?.available === false, 'stale transaction evidence must disable approval');
check(staleApprove?.reason.includes('freshly observed'), 'stale denial must explain the freshness requirement');
check(staleProjection.items[0]?.source.freshness === 'STALE', 'stale transaction must expose STALE freshness');

const retainedAfterError = buildOperationalAttention(baseInput({
  sources: [{
    ...transactionSource([pendingTransaction()], FRESH),
    state: 'STALE',
    error: 'HTTP 503 while retaining the last successful read',
  }],
}));
const retainedApprove = retainedAfterError.items[0]?.actions.find((action) => action.kind === 'approve_transaction');
check(retainedApprove?.available === false, 'a failed refresh must disable approval even when retained rows are still fresh by time');
check(retainedApprove?.reason.includes('source state is STALE'), 'retained rows after a failed refresh must explain the source state block');

// ─── Execution lifecycle and evidence ──────────────────────────────────────
const failedProjection = buildOperationalAttention(baseInput({
  sources: [transactionSource([{
    transaction_id: 'tx-failed-1',
    command_id: 'publish.execute',
    phase: 'failed',
    risk: 'high',
    verification: { action_status: 'failed', outcome: 'not_confirmed', evidence: ['evidence://failure'] },
  }])],
}));
const failedItem = failedProjection.items[0];
check(failedItem.lifecycle.stage === 'FAILED', 'failed transaction must expose FAILED');
check(failedItem.lifecycle.completionVerified === null, 'failed transaction must not claim a completed verification');
check(!failedItem.actions.some((action) => action.kind === 'approve_transaction' && action.available), 'failed transaction must not offer approval');
check(failedItem.actions.some((action) => action.kind === 'inspect_evidence' && action.available), 'failed transaction must offer evidence inspection');
check(failedItem.recommendation?.origin === 'DERIVED', 'failed transaction next step must be labelled DERIVED');
check(failedItem.recommendation?.text.includes('reconcile'), 'failed transaction next step must require reconciliation');

const completedUnverified = buildOperationalAttention(baseInput({
  sources: [transactionSource([{
    transaction_id: 'tx-complete-1',
    command_id: 'posts.create_draft',
    phase: 'completed',
    verification: { action_status: 'completed', evidence: [] },
  }])],
}));
const completedUnverifiedItem = completedUnverified.items[0];
check(completedUnverifiedItem.lifecycle.completionVerified === false, 'completion without explicit verification must be false, not true');

const completedVerified = buildOperationalAttention(baseInput({
  sources: [transactionSource([{
    transaction_id: 'tx-complete-2',
    command_id: 'posts.create_draft',
    phase: 'completed',
    verification: { action_status: 'succeeded', outcome: 'confirmed', evidence: ['receipt://1'] },
  }])],
}));
const completedVerifiedItem = completedVerified.items[0];
check(completedVerifiedItem.lifecycle.completionVerified === true, 'explicit confirmed outcome must be true');

const runningProjection = buildOperationalAttention(baseInput({
  sources: [transactionSource([{
    transaction_id: 'tx-running-1',
    command_id: 'publish.execute',
    phase: 'executing',
    verification: { action_status: 'executing' },
  }])],
}));
const runningItem = runningProjection.items[0];
check(runningItem.lifecycle.stage === 'RUNNING', 'executing transaction must expose RUNNING');
check(runningItem.impact.text.includes('in flight'), 'running transaction impact must not claim success');
check(runningProjection.counts.executing === 1, 'running transaction must count as in flight');

// ─── Director tasks and permission gating ──────────────────────────────────
const taskSource = (role) => buildOperationalAttention(baseInput({
  role,
  sources: [{
    key: 'directorTasks',
    label: 'Director tasks',
    path: '/director/tasks',
    state: 'OBSERVED',
    observedAt: FRESH,
    data: { tasks: [{ task_id: 'task-1', description: 'Publish approved content', status: 'pending', risk_level: 'medium' }] },
  }],
}));
const taskOperator = taskSource('operator');
const taskItem = taskOperator.items[0];
check(taskItem.lifecycle.stage === 'AWAITING_APPROVAL', 'pending Director task must expose AWAITING_APPROVAL');
check(taskItem.actions.find((action) => action.kind === 'approve_director_task')?.available === true, 'operator must receive Director task approval');
check(taskItem.actions.find((action) => action.kind === 'reject_director_task')?.available === true, 'operator must receive Director task rejection');
check(taskItem.actions.find((action) => action.kind === 'approve_director_task')?.executionBoundary.includes('not execution verification'), 'Director approval boundary must be explicit');

const taskViewer = taskSource('viewer');
check(taskViewer.items[0]?.actions.find((action) => action.kind === 'approve_director_task')?.available === false, 'viewer must not receive Director task approval');
check(taskViewer.items[0]?.actions.find((action) => action.kind === 'approve_director_task')?.reason.includes('Operator'), 'viewer denial must name the missing role');

// ─── Reconciliation ────────────────────────────────────────────────────────
const outboxProjection = buildOperationalAttention(baseInput({
  sources: [{
    key: 'outbox',
    label: 'Outbox reconciliation',
    path: '/outbox/ws-1',
    state: 'OBSERVED',
    observedAt: FRESH,
    data: { items: [{ item_id: 'outbox-1', status: 'uncertain', provider: 'social', attempts: 2 }] },
  }],
}));
const outboxItem = outboxProjection.items[0];
check(outboxItem.kind === 'reconciliation', 'uncertain outbox item must be reconciliation');
check(outboxItem.lifecycle.stage === 'UNCERTAIN', 'uncertain outbox item must expose UNCERTAIN');
check(!outboxItem.actions.some((action) => action.kind === 'approve_transaction'), 'outbox item must not offer transaction approval');
check(outboxItem.actions[0]?.label === 'Open reconciliation desk', 'outbox item must route to the reconciliation desk');
check(outboxProjection.counts.evidence === 1, 'uncertain outbox item must count as evidence attention');

// ─── Incidents, security and evidence gaps ─────────────────────────────────
const situation = {
  schema: 'CommandCenterSituation/v2',
  generatedAt: FRESH,
  workspaceId: 'ws-1',
  state: 'DEGRADED',
  summary: { sourceCount: 2, successful: 1, failed: 1, criticalFailures: ['topology'] },
  sources: {
    topology: {
      ok: false,
      status: 503,
      state: 'UNAVAILABLE',
      path: '/topology',
      latencyMs: 42,
      data: null,
      error: 'topology provider unavailable',
      dataClass: 'UNAVAILABLE',
      authority: 'backend',
      observedAt: FRESH,
      evidenceFingerprint: 'fp-topology',
    },
    guardian: {
      ok: true,
      status: 200,
      state: 'LIVE',
      path: '/guardian/issues',
      latencyMs: 8,
      data: { issues: [{ id: 'g-1', title: 'Repeated login failure', severity: 'high', status: 'open' }] },
      dataClass: 'OBSERVED',
      authority: 'backend',
      observedAt: FRESH,
      evidenceFingerprint: 'fp-guardian',
    },
  },
};
const gapProjection = buildOperationalAttention(baseInput({ sources: [], situation }));
const gapItem = gapProjection.items.find((item) => item.kind === 'evidence');
check(Boolean(gapItem), 'failed situation source must produce an evidence-gap item');
check(gapItem.severity === 'critical', 'critical situation source failure must be critical severity');
check(gapItem.actions[0]?.target.pageId === 'system-situation', 'evidence gap must route to System Situation');
check(gapProjection.items.some((item) => item.kind === 'security' && item.title.includes('Repeated login failure')), 'Guardian issue must become a security item');

const incidentProjection = buildOperationalAttention(baseInput({
  sources: [{
    key: 'incidents',
    label: 'Meta incidents',
    path: '/meta/incidents',
    state: 'OBSERVED',
    observedAt: FRESH,
    data: { incidents: [{ id: 'i-1', description: 'Database unavailable', severity: 'critical', status: 'investigating' }] },
  }],
}));
const incidentItem = incidentProjection.items[0];
check(incidentItem.kind === 'incident', 'incident feed must produce an incident item');
check(incidentItem.lifecycle.applicable === false, 'incident must not claim an action lifecycle');
check(incidentItem.actions[0]?.target.pageId === 'reliability-operations', 'incident must route to Reliability & Operations');

// ─── Director advisory recommendation ──────────────────────────────────────
const missionControl = {
  recommendation: {
    status: 'available',
    items: [{ recommendation: 'Investigate the publishing failure cluster', task_id: 'task-1', engine_id: 'engine-1', confidence: 0.82 }],
  },
  admission: {
    recommendation_is_not_admission: true,
    mission_admission_approval_required: true,
  },
};
const recommendationProjection = buildOperationalAttention(baseInput({
  sources: [{
    key: 'missionControl',
    label: 'Director mission control',
    path: '/director/missions/m-1/control',
    state: 'OBSERVED',
    observedAt: FRESH,
    data: missionControl,
    recordCount: 1,
  }],
  missionControl,
  missionControlMissionId: 'm-1',
}));
const recommendationItem = recommendationProjection.items.find((item) => item.kind === 'director_recommendation');
check(Boolean(recommendationItem), 'mission-control recommendation must become a Director advisory item');
check(recommendationItem.recommendation?.origin === 'BACKEND', 'Director recommendation text must be labelled BACKEND');
check(recommendationItem.recommendation?.advisory === true, 'Director recommendation must be advisory');
check(!recommendationItem.actions.some((action) => action.kind === 'approve_transaction' || action.kind === 'approve_director_task'), 'recommendation must not expose approval actions');
check(recommendationItem.actions.length === 1 && recommendationItem.actions[0].target.pageId === 'director', 'recommendation must route to Director for review');
check(recommendationItem.impact.text.includes('not mission admission'), 'recommendation impact must state the admission boundary');
check(recommendationItem.evidence.facts.some((fact) => fact.label === 'confidence' && fact.value === '0.82'), 'supplied confidence must be projected, not invented');
check(recommendationProjection.counts.director === 1, 'Director recommendation must count as director attention');

const noRecommendationText = buildOperationalAttention(baseInput({
  sources: [{ key: 'missionControl', label: 'Director mission control', path: '/director/missions/m-1/control', state: 'OBSERVED', observedAt: FRESH, data: { recommendation: { status: 'available', items: [{ task_id: 'task-1' }] } } }],
  missionControl: { recommendation: { status: 'available', items: [{ task_id: 'task-1' }] } },
  missionControlMissionId: 'm-1',
}));
check(!noRecommendationText.items.some((item) => item.kind === 'director_recommendation'), 'a recommendation row without text must not be fabricated into an item');

// ─── Source availability states ────────────────────────────────────────────
const sourceStateProjection = buildOperationalAttention(baseInput({
  sources: [
    { key: 'transactions', label: 'Governed transactions', path: '/commands/transactions/recent', state: 'ERROR', error: 'HTTP 503', data: null, observedAt: null },
    { key: 'directorAlerts', label: 'Director alerts', path: '/director/alerts', state: 'OBSERVED', observedAt: FRESH, data: { alerts: [] } },
    { key: 'incidents', label: 'Meta incidents', path: '/meta/incidents', state: 'OBSERVED', observedAt: STALE, data: { incidents: [{ id: 'i-1', status: 'open' }] } },
  ],
}));
const txSource = sourceStateProjection.sources.find((source) => source.key === 'transactions');
const alertSource = sourceStateProjection.sources.find((source) => source.key === 'directorAlerts');
const incidentSource = sourceStateProjection.sources.find((source) => source.key === 'incidents');
check(txSource?.state === 'ERROR', 'failed transaction read must render ERROR');
check(txSource?.detail.includes('failed feed is not an empty feed'), 'ERROR detail must distinguish failure from emptiness');
check(alertSource?.state === 'EMPTY', 'empty alert array must render EMPTY');
check(alertSource?.detail.includes('Absence is not success'), 'EMPTY detail must state absence is not success');
check(incidentSource?.state === 'STALE', 'old incident observation must render STALE');

// ─── Panel rendering and accessibility ─────────────────────────────────────
const panelHtml = render(createElement(OperationalAttentionPanel, {
  projection: adminProjection,
  loading: false,
  error: null,
  selectedId: adminItem.id,
  onSelect: () => {},
  onRefresh: () => {},
  onAction: () => {},
  busyActionId: null,
  feedback: null,
}));
check(panelHtml.includes('AMBIENT / OPERATIONAL ACTIVITY'), 'panel must identify the ambient operational surface');
check(panelHtml.includes('What is happening. What needs a decision. What Director is advising.'), 'panel must state the interaction model');
check(panelHtml.includes('AWAITING APPROVAL'), 'panel must render the observed lifecycle stage');
check(panelHtml.includes('Approve governed transaction'), 'panel must render the supported approval action');
check(panelHtml.includes('Approval is not execution'), 'panel must state that approval is not execution');
check(panelHtml.includes('A recommendation is not approval'), 'panel must separate recommendation from approval');
check(panelHtml.includes('Only backend-exposed states are marked'), 'panel must explain lifecycle honesty');
check(panelHtml.includes('aria-label="Action lifecycle reported by the backend"'), 'panel must expose an accessible lifecycle rail');
check(panelHtml.includes('aria-pressed="true"') || panelHtml.includes('aria-pressed="false"'), 'panel filters must expose pressed state');
check(!panelHtml.includes('97%'), 'panel must not invent a health percentage');

const deniedHtml = render(createElement(OperationalAttentionDetail, {
  item: operatorProjection.items[0],
  busyActionId: null,
  feedback: null,
  onAction: () => {},
}));
check(deniedHtml.includes('Admin or owner authority is required'), 'denied detail must explain the missing authority');
check(deniedHtml.includes('disabled'), 'denied action must render disabled');

const staleHtml = render(createElement(OperationalAttentionDetail, {
  item: staleProjection.items[0],
  busyActionId: null,
  feedback: null,
  onAction: () => {},
}));
check(staleHtml.includes('STALE'), 'stale detail must render the freshness state');
check(staleHtml.includes('Decisions disabled until fresh'), 'stale detail must explain the decision block');

const recommendationHtml = render(createElement(OperationalAttentionDetail, {
  item: recommendationItem,
  busyActionId: null,
  feedback: null,
  onAction: () => {},
}));
check(recommendationHtml.includes('DIRECTOR ADVISORY'), 'recommendation detail must identify advisory intelligence');
check(recommendationHtml.includes('ADVISORY ONLY'), 'recommendation must be labelled advisory');
check(recommendationHtml.includes('not mission admission'), 'recommendation must state the admission boundary');
check(!recommendationHtml.includes('Approve governed transaction'), 'recommendation detail must not offer execution');

const emptyEvidenceItem = {
  ...adminItem,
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
  item: adminItem,
  busyActionId: null,
  feedback: { itemId: adminItem.id, actionLabel: 'Approve governed transaction', state: 'SUBMITTED', message: 'Approval submitted; this is not execution completion.', at: FRESH },
  onAction: () => {},
}));
check(feedbackHtml.includes('SUBMITTED'), 'action feedback must render the lifecycle state');
check(feedbackHtml.includes('not execution completion'), 'action feedback must distinguish submission from completion');

// ─── Filtering ─────────────────────────────────────────────────────────────
check(attentionItemMatchesFilter(adminItem, 'decisions') === true, 'approval item must match the decisions filter');
check(attentionItemMatchesFilter(adminItem, 'executing') === false, 'approval item must not match the in-flight filter');
check(attentionItemMatchesFilter(runningItem, 'executing') === true, 'running item must match the in-flight filter');
check(attentionItemMatchesFilter(recommendationItem, 'director') === true, 'recommendation item must match the director filter');
check(attentionItemMatchesFilter(failedItem, 'evidence') === true, 'failed item must match the evidence filter');

// ─── Source boundary checks ────────────────────────────────────────────────
const surface = read('src/components/operations/OperationalAttentionSurface.tsx');
check(surface.includes('api.getRecentCommandTransactions'), 'surface must read governed transactions through apiClient');
check(surface.includes('api.getDirectorTasks'), 'surface must read Director tasks');
check(surface.includes('api.getDirectorAlerts'), 'surface must read Director alerts');
check(surface.includes('api.getMetaIncidents'), 'surface must read Meta incidents');
check(surface.includes('api.getOutbox'), 'surface must read the outbox');
check(surface.includes('api.getDirectorMissionControl'), 'surface must read the Director mission-control projection');
check(surface.includes('approveGovernedTransaction'), 'surface must use the existing governed approval helper');
check(surface.includes('api.approveDirectorTask'), 'surface must use the existing Director approval API');
check(!/(?<!re)fetch\(/.test(surface), 'surface must not call fetch directly');
check(!surface.includes('dispatchGovernedCommand'), 'surface must not dispatch governed commands directly');

const panelSource = read('src/components/operations/OperationalAttentionPanel.tsx');
check(!panelSource.includes('fetch('), 'panel must not call fetch directly');
check(!panelSource.includes('runGovernedCommand'), 'panel must not execute governed commands');
check(!panelSource.includes('dispatchGovernedCommand'), 'panel must not dispatch governed commands');

const composerSource = read('src/components/operations/OperationalCommandComposer.tsx');
check(composerSource.includes('interpretObjective'), 'composer must use the existing deterministic interpretation');
check(composerSource.includes('listGovernedCommands'), 'composer must use the existing governed command registry');
check(composerSource.includes('No model'), 'composer must state that no model is called');
check(composerSource.includes('Open in Command Intake'), 'composer must hand off to the existing intake');
check(!composerSource.includes('fetch('), 'composer must not call fetch directly');
check(!composerSource.includes('runGovernedCommand'), 'composer must not execute governed commands');

const dashboard = read('src/pages/Dashboard/index.tsx');
check(dashboard.includes('OperationalAttentionSurface'), 'Mission Control must render the shared operational activity surface');
check(dashboard.includes('<OperationalAttentionSurface situation={situation} />'), 'Mission Control must pass the authoritative situation to the surface');

const intake = read('src/pages/CommandIntake/index.tsx');
check(intake.includes('consumeCommandDraftObjective'), 'Command Intake must consume the ambient command draft');
check(intake.includes('Prefilled from Mission Control ambient activity'), 'Command Intake must disclose the ambient prefill');

const workspaceStore = read('src/store/useOperatorWorkspaceStore.ts');
check(workspaceStore.includes('commandDraftObjective'), 'workspace store must hold the command draft');
check(!workspaceStore.includes('commandDraftObjective: state.commandDraftObjective'), 'command draft must not be persisted across sessions');

const indexCss = read('src/index.css');
check(indexCss.includes('./styles/operational-attention.css'), 'operational attention styles must be imported');

const attentionCss = read('src/styles/operational-attention.css');
check(attentionCss.includes('.kdo-attention-surface'), 'attention surface styles must exist');
check(attentionCss.includes('prefers-reduced-motion'), 'attention surface must respect reduced motion');
check(attentionCss.includes('@media (max-width: 720px)'), 'attention surface must define responsive rules');

// ─── Deterministic command interpretation ──────────────────────────────────
const guardian = interpretObjective('run a guardian scan', CANONICAL_CONTROL_COMMANDS);
check(guardian.length > 0, 'composer interpretation must surface a registered Guardian command');
check(guardian[0].command.id.includes('guardian'), 'Guardian objective must rank a Guardian command first');
const noMatch = interpretObjective('make me a sandwich', CANONICAL_CONTROL_COMMANDS);
check(noMatch.length === 0, 'unsupported objectives must not invent a governed command');

if (failures.length) {
  console.error(`\nPhase 169 operational interaction certification FAILED (${failures.length}/${checks})`);
  failures.forEach((failure) => console.error(`  ✗ ${failure}`));
  process.exit(1);
}

console.log(`Phase 169 operational interaction certification passed (${checks} checks).`);
