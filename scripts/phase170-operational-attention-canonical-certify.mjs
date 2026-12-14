#!/usr/bin/env node
/**
 * Phase 170 — canonical operational-attention integration certification.
 *
 * Proves the Mission Control surface now reads the deployed canonical contract
 * (Kanyoza2096/AI-Automation-Platform@20118e0f) instead of aggregating legacy
 * endpoints, and that the boundaries hold:
 *
 * - the browser never sends a workspace selector for these reads;
 * - strict parsers reject a payload that claims action authority;
 * - permission and gateway-exposure failures are not system failures;
 * - the decision queue is operator-gated and never a second approval authority;
 * - recommendations remain advisory-only;
 * - event replay is bounded cursor polling with gap/stale-cursor reset;
 * - existing governed approval helpers remain the only mutation path.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import {
  buildOperationalAttentionEventsQuery,
  buildOperationalAttentionQuery,
  buildOperationalDecisionQueueQuery,
  buildOperationalRecommendationsQuery,
} from '../src/lib/operationalAttentionQuery.ts';
import {
  applyAttentionEventFeed,
  INITIAL_EVENT_REPLAY_STATE,
} from '../src/lib/operationalAttentionEvents.ts';
import {
  buildCanonicalProjection,
  classifyCanonicalReadFailure,
  parseOperationalAttentionEventFeed,
  parseOperationalAttentionPage,
  parseOperationalDecisionQueuePage,
  parseOperationalRecommendationPage,
} from '../src/lib/operationalAttentionContract.ts';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const failures = [];
let checks = 0;
const check = (condition, message) => {
  checks += 1;
  if (!condition) failures.push(message);
};
const read = (path) => readFileSync(resolve(ROOT, path), 'utf8');
const NOW = Date.parse('2026-12-14T10:00:00.000Z');
const FRESH = new Date(NOW - 5_000).toISOString();
const AGING = new Date(NOW - 10 * 60_000).toISOString();

// ─── fixtures taken from the published contract ────────────────────────────

function approvalItem(overrides = {}) {
  return {
    itemId: 'oa:command_approval:abc',
    workspaceId: 'ws-1',
    tenantScope: 'workspace',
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
    evidence: [{ source: 'governed_decisions', referenceId: 'd1', fingerprint: 'sha256:ev1', observedAt: FRESH }],
    freshness: { observedAt: FRESH, ageSeconds: 5, state: 'FRESH', ttlSeconds: 900 },
    actionPermissions: {
      requiredRole: 'operator',
      governedEndpoint: null,
      callerRoleSatisfiesDisplay: true,
      advisoryOnly: false,
      actionAuthorityGranted: false,
      authorityNote: 'Read-only projection.',
    },
    advisoryOnly: false,
    actionAuthorityGranted: false,
    metadata: { decision_id: 'd1', risk_level: 'high', readEndpoint: '/api/v1/decisions/d1' },
    fingerprint: 'sha256:item1',
    ...overrides,
  };
}

function directorTaskItem(overrides = {}) {
  return {
    itemId: 'oa:director_task:task-1',
    workspaceId: 'ws-1',
    tenantScope: 'workspace',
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
      authorityNote: 'Read-only projection.',
    },
    advisoryOnly: false,
    actionAuthorityGranted: false,
    metadata: { mission_id: 'm-1', capability: 'publish' },
    fingerprint: 'sha256:item-task',
    ...overrides,
  };
}

function recommendationItem(overrides = {}) {
  return {
    itemId: 'oa:director_recommendation:r1',
    workspaceId: 'ws-1',
    tenantScope: 'workspace',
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
      authorityNote: 'Read-only projection.',
    },
    advisoryOnly: true,
    actionAuthorityGranted: false,
    metadata: {
      recommendationId: 'r1',
      confidence: { score: 0.8, band: 'HIGH' },
      impact: { level: 'medium', direction: 'unknown', expectedImpact: 0.4 },
      expiresAt: new Date(NOW + 3_600_000).toISOString(),
      suggestedNextStep: {
        action: 'content.reels',
        description: 'Review the advisory recommendation and, if appropriate, submit a governed action.',
        requiresGovernance: true,
        governedAuthority: 'KCPG_GATEWAY',
        governedEndpoint: null,
      },
    },
    fingerprint: 'sha256:item-rec',
    ...overrides,
  };
}

function page(overrides = {}) {
  return {
    schema: 'OperationalAttention/v1',
    contractVersion: '1.0',
    generatedAt: FRESH,
    workspaceId: 'ws-1',
    state: 'LIVE',
    summary: {
      total: 2,
      actionable: 1,
      stale: 0,
      advisory: 1,
      byKind: { command_approval: 1, director_recommendation: 1 },
      bySeverity: { high: 1, medium: 1 },
      decisionQueue: 1,
      recommendations: 1,
      sourcesLive: 2,
      sourcesUnavailable: 0,
    },
    sources: [
      { source: 'governed_decisions', status: 'LIVE', recordCount: 1, observedAt: FRESH, tenantScope: 'workspace', error: null },
      { source: 'director_recommendations', status: 'LIVE', recordCount: 1, observedAt: FRESH, tenantScope: 'workspace', error: null },
    ],
    items: [approvalItem(), recommendationItem()],
    pagination: { limit: 50, returned: 2, hasMore: false, nextCursor: null, filters: { kind: [], severity: [], status: [] } },
    decisionQueueCount: 1,
    recommendationCount: 1,
    authority: {
      readOnly: true,
      actionAuthorityGranted: false,
      advisoryOnly: true,
      governedAuthorities: ['KCPG_GATEWAY'],
      note: 'Read-only projection. Intelligence is not execution authority.',
    },
    evidenceProvenance: {
      schema: 'KDOEvidenceProvenance/v1',
      source: 'kdo.operational_attention',
      authority: 'kdo.backend.operational_attention',
      dataClass: 'DERIVED',
      observedAt: FRESH,
      evidenceFingerprint: 'sha256:response-fingerprint',
    },
    ...overrides,
  };
}

function queueEntry(overrides = {}) {
  return {
    entryId: 'dq:decision:d1',
    workspaceId: 'ws-1',
    sourceType: 'governed_decision',
    authoritativeTable: 'decisions',
    authoritativeId: 'd1',
    title: 'publish_post',
    risk: 'high',
    status: 'pending_approval',
    requestedAt: FRESH,
    requiredRole: 'operator',
    governedEndpoint: '/control-plane/action-intents/i1/approve',
    governedAuthority: 'KCPG_GATEWAY',
    freshness: { observedAt: FRESH, ageSeconds: 5, state: 'FRESH', ttlSeconds: 900 },
    secondApprovalAuthorityCreated: false,
    actionAuthorityGranted: false,
    metadata: { readEndpoint: '/api/v1/decisions/d1' },
    ...overrides,
  };
}

function queuePage(overrides = {}) {
  return {
    schema: 'OperationalDecisionQueue/v1',
    contractVersion: '1.0',
    generatedAt: FRESH,
    workspaceId: 'ws-1',
    state: 'LIVE',
    summary: { total: 1, bySourceType: { governed_decision: 1 }, byRisk: { high: 1 } },
    sources: [{ source: 'governed_decisions', status: 'LIVE', recordCount: 1, observedAt: FRESH, tenantScope: 'workspace', error: null }],
    entries: [queueEntry()],
    pagination: { limit: 50, returned: 1, hasMore: false, nextCursor: null },
    authority: {
      readOnly: true,
      actionAuthorityGranted: false,
      secondApprovalAuthorityCreated: false,
      note: 'Read-only projection.',
    },
    ...overrides,
  };
}

function recommendationWire(overrides = {}) {
  return {
    contractVersion: 'DirectorRecommendation/v1',
    recommendationId: 'r1',
    workspaceId: 'ws-1',
    domain: 'growth',
    title: 'Try reels',
    rationale: 'engagement up',
    confidence: { score: 0.8, band: 'HIGH' },
    impact: { level: 'medium', direction: 'unknown', expectedImpact: 0.4 },
    suggestedNextStep: {
      action: 'content.reels',
      description: 'Review the advisory recommendation and, if appropriate, submit a governed action.',
      requiresGovernance: true,
      governedAuthority: 'KCPG_GATEWAY',
      governedEndpoint: null,
    },
    evidence: [{ source: 'metrics', referenceId: 'm-1', fingerprint: 'sha256:rec-ev', observedAt: FRESH }],
    provenance: { producer: 'kdo.business_intelligence', authority: 'advisory_recommendation_ledger', dataClass: 'ADVISORY', generatedAt: FRESH },
    freshness: { generatedAt: FRESH, expiresAt: new Date(NOW + 3_600_000).toISOString(), ttlSeconds: 3600, state: 'FRESH' },
    lifecycle: 'ACTIVE',
    advisoryOnly: true,
    executionSemantics: { canApprove: false, canAdmit: false, canDispatch: false, canExecute: false },
    actionAuthorityGranted: false,
    fingerprint: 'sha256:rec',
    ...overrides,
  };
}

function recommendationPage(overrides = {}) {
  return {
    schema: 'DirectorRecommendationCollection/v1',
    contractVersion: '1.0',
    generatedAt: FRESH,
    workspaceId: 'ws-1',
    state: 'LIVE',
    summary: { total: 1, expired: 0, advisoryOnly: true },
    sources: [{ source: 'director_recommendations', status: 'LIVE', recordCount: 1, observedAt: FRESH, tenantScope: 'workspace', error: null }],
    recommendations: [recommendationWire()],
    authority: { readOnly: true, actionAuthorityGranted: false, advisoryOnly: true, note: 'Read-only projection.' },
    ...overrides,
  };
}

function event(sequence, overrides = {}) {
  return {
    schema: 'OperationalAttentionEvent/v1',
    eventId: `evt-${sequence}`,
    sequence,
    workspaceId: 'ws-1',
    tenantScope: 'workspace',
    eventType: 'attention.transaction.lifecycle',
    kind: 'command_execution',
    itemId: null,
    occurredAt: FRESH,
    payload: { eventName: 'action_outbox.updated', status: 'running' },
    actionAuthorityGranted: false,
    ...overrides,
  };
}

function eventFeed(overrides = {}) {
  return {
    schema: 'OperationalAttentionEventFeed/v1',
    contractVersion: '1.0',
    generatedAt: FRESH,
    workspaceId: 'ws-1',
    state: 'LIVE',
    source: { transport: 'unified_event_bus', available: true, error: null, retainedFromSequence: 41, headSequence: 87 },
    cursor: { requested: null, next: 'cursor-87', headSequence: 87, oldestSequence: 41 },
    replay: {
      fromSequence: 86,
      toSequence: 87,
      gap: false,
      missedFrom: null,
      resumeFrom: null,
      staleCursor: false,
      duplicatesRemoved: 0,
      replayAvailable: true,
    },
    events: [event(86), event(87)],
    authority: { readOnly: true, actionAuthorityGranted: false, note: 'Read-only projection.' },
    ...overrides,
  };
}

function projection(overrides = {}) {
  return buildCanonicalProjection({
    page: page(),
    pageState: 'OBSERVED',
    pageDetail: null,
    decisionQueue: null,
    decisionQueueState: 'UNAVAILABLE',
    decisionQueueDetail: 'Not requested.',
    recommendations: null,
    recommendationsState: 'UNAVAILABLE',
    recommendationsDetail: 'Not requested.',
    eventState: 'OBSERVED',
    eventDetail: '2 events replayed.',
    role: 'admin',
    commandReady: true,
    workspaceId: 'ws-1',
    now: NOW,
    ...overrides,
  });
}

// ─── 1. No workspace selector is ever sent ─────────────────────────────────
const pageQuery = buildOperationalAttentionQuery({ limit: 999, cursor: 'abc', kind: ['command_approval'], severity: ['high'], status: ['pending_approval'] });
check(!/workspace/i.test(pageQuery), 'attention query must never include a workspace selector');
check(pageQuery.includes('limit=200'), 'attention limit must clamp to the backend maximum');
check(pageQuery.includes('kind=command_approval'), 'attention query must forward the documented kind filter');
const queueQuery = buildOperationalDecisionQueueQuery({ limit: 0, sourceType: ['governed_decision'], risk: ['high'] });
check(!/workspace/i.test(queueQuery), 'decision queue query must never include a workspace selector');
check(queueQuery.includes('limit=1'), 'decision queue limit must clamp to at least one');
check(queueQuery.includes('source_type=governed_decision'), 'decision queue query must use the documented source_type key');
check(!/workspace/i.test(buildOperationalRecommendationsQuery(500)), 'recommendations query must never include a workspace selector');
check(buildOperationalRecommendationsQuery(500).includes('limit=200'), 'recommendations limit must clamp to 200');
const eventsQuery = buildOperationalAttentionEventsQuery({ cursor: 'c1', limit: 9000 });
check(!/workspace/i.test(eventsQuery), 'events query must never include a workspace selector');
check(eventsQuery.includes('limit=500'), 'events limit must clamp to the backend maximum');

const apiClientSource = read('src/lib/apiClient.ts');
check(apiClientSource.includes("request(`/operational-attention${buildOperationalAttentionQuery(params)}`)"), 'apiClient must call the canonical attention route');
check(apiClientSource.includes("request(`/operational-attention/decision-queue${buildOperationalDecisionQueueQuery(params)}`)"), 'apiClient must call the canonical decision queue route');
check(apiClientSource.includes("request(`/operational-attention/recommendations${buildOperationalRecommendationsQuery(limit)}`)"), 'apiClient must call the canonical recommendations route');
check(apiClientSource.includes("request(`/operational-attention/events${buildOperationalAttentionEventsQuery(params)}`)"), 'apiClient must call the canonical events route');
check(!/operational-attention[^`]*workspace_id/i.test(apiClientSource), 'apiClient must not append workspace_id to canonical attention reads');

// ─── 2. Strict schema parsing ──────────────────────────────────────────────
const parsedPage = parseOperationalAttentionPage(page());
check(parsedPage.ok === true, 'the documented attention page must parse');
check(parseOperationalAttentionPage({ ...page(), schema: 'SomethingElse/v1' }).ok === false, 'a foreign attention schema must be rejected');
check(parseOperationalAttentionPage({ ...page(), authority: { ...page().authority, actionAuthorityGranted: true } }).ok === false, 'a read model claiming action authority must be rejected');
check(parseOperationalAttentionPage({ ...page(), items: [{ ...approvalItem(), source: { ...approvalItem().source, referenceId: '' } }] }).ok === false, 'an item without an authoritative reference id must be rejected');
check(parseOperationalAttentionPage({ ...page(), items: [{ ...approvalItem(), actionAuthorityGranted: true }] }).ok === false, 'an item claiming action authority must be rejected');
check(parseOperationalAttentionPage({ ...page(), pagination: { limit: 50 } }).ok === false, 'pagination without returned count must be rejected');

const parsedQueue = parseOperationalDecisionQueuePage(queuePage());
check(parsedQueue.ok === true, 'the documented decision queue must parse');
check(parseOperationalDecisionQueuePage({ ...queuePage(), authority: { ...queuePage().authority, secondApprovalAuthorityCreated: true } }).ok === false, 'a decision queue creating a second approval authority must be rejected');
check(parseOperationalDecisionQueuePage({ ...queuePage(), entries: [{ ...queueEntry(), secondApprovalAuthorityCreated: true }] }).ok === false, 'a queue entry creating a second approval authority must be rejected');
check(parseOperationalDecisionQueuePage({ ...queuePage(), entries: [{ ...queueEntry(), actionAuthorityGranted: true }] }).ok === false, 'a queue entry claiming action authority must be rejected');

const parsedRecommendations = parseOperationalRecommendationPage(recommendationPage());
check(parsedRecommendations.ok === true, 'the documented recommendation collection must parse');
check(parseOperationalRecommendationPage({ ...recommendationPage(), authority: { ...recommendationPage().authority, advisoryOnly: false } }).ok === false, 'a recommendation collection that is not advisory must be rejected');
check(parseOperationalRecommendationPage({ ...recommendationPage(), recommendations: [{ ...recommendationWire(), advisoryOnly: false }] }).ok === false, 'a recommendation that is not advisory-only must be rejected');
check(parseOperationalRecommendationPage({ ...recommendationPage(), recommendations: [{ ...recommendationWire(), executionSemantics: { canApprove: true, canAdmit: false, canDispatch: false, canExecute: false } }] }).ok === false, 'a recommendation claiming approval semantics must be rejected');

const parsedFeed = parseOperationalAttentionEventFeed(eventFeed());
check(parsedFeed.ok === true, 'the documented event feed must parse');
check(parseOperationalAttentionEventFeed({ ...eventFeed(), events: [{ ...event(1), actionAuthorityGranted: true }] }).ok === false, 'an event claiming action authority must be rejected');
check(parseOperationalAttentionEventFeed({ ...eventFeed(), authority: { ...eventFeed().authority, readOnly: false } }).ok === false, 'an event feed that is not read-only must be rejected');

// ─── 3. Read failure classification ────────────────────────────────────────
const gatewayDenied = classifyCanonicalReadFailure({ status: 403, message: 'Control Plane endpoint is not exposed by the gateway' });
check(gatewayDenied.kind === 'gateway_not_exposed' && gatewayDenied.state === 'UNAVAILABLE', 'a gateway allowlist denial must be UNAVAILABLE, not a system failure');
const roleDenied = classifyCanonicalReadFailure({ status: 403, message: 'Operator workspace role or above required' });
check(roleDenied.kind === 'permission' && roleDenied.state === 'UNAVAILABLE', 'a role denial must be permission, not a system failure');
check(roleDenied.detail.includes('not a system failure'), 'permission denial must state it is not a system failure');
const invalidCursor = classifyCanonicalReadFailure({ status: 400, message: 'invalid_cursor:cursor is malformed' });
check(invalidCursor.kind === 'cursor' && invalidCursor.state === 'ERROR', 'an invalid cursor must be a resettable cursor error');
const serverFailure = classifyCanonicalReadFailure({ status: 503, message: 'operational_attention_unavailable:RuntimeError' });
check(serverFailure.kind === 'transport' && serverFailure.state === 'ERROR', 'a 503 must be a transport error');
check(serverFailure.detail.includes('not an empty feed'), 'a failed read must not be described as an empty feed');

// ─── 4. Event replay: bounded cursor, gap and stale-cursor reset ───────────
const firstReplay = applyAttentionEventFeed(INITIAL_EVENT_REPLAY_STATE, eventFeed());
check(firstReplay.state === 'OBSERVED', 'a healthy replay must be OBSERVED');
check(firstReplay.cursor === 'cursor-87', 'a healthy replay must advance the cursor');
check(firstReplay.events.length === 2, 'a healthy replay must retain the returned events');
check(firstReplay.resetRequired === false, 'a healthy replay must not require a snapshot reset');

const duplicateReplay = applyAttentionEventFeed(firstReplay, eventFeed({ events: [event(87), event(88)] }));
check(duplicateReplay.events.filter((entry) => entry.eventId === 'evt-87').length === 1, 'duplicate event ids must be suppressed');
check(duplicateReplay.duplicatesSuppressed >= 1, 'suppressed duplicates must be counted');
check(duplicateReplay.events.at(-1).eventId === 'evt-88', 'new events must be appended in sequence order');

const gapReplay = applyAttentionEventFeed(firstReplay, eventFeed({
  cursor: { requested: 'old', next: 'cursor-90', headSequence: 90, oldestSequence: 60 },
  replay: { fromSequence: 60, toSequence: 90, gap: true, missedFrom: 42, resumeFrom: 60, staleCursor: false, duplicatesRemoved: 0, replayAvailable: false },
  events: [event(90)],
}));
check(gapReplay.state === 'DEGRADED', 'a replay gap must be DEGRADED');
check(gapReplay.resetRequired === true, 'a replay gap must require a snapshot refetch');
check(gapReplay.cursor === 'cursor-90', 'a replay gap must resume from the re-anchored cursor');

const staleReplay = applyAttentionEventFeed(firstReplay, eventFeed({
  cursor: { requested: 'ahead', next: 'cursor-head', headSequence: 88, oldestSequence: 41 },
  replay: { fromSequence: 88, toSequence: 88, gap: false, missedFrom: null, resumeFrom: null, staleCursor: true, duplicatesRemoved: 0, replayAvailable: true },
  events: [],
}));
check(staleReplay.resetRequired === true, 'a stale cursor must require a snapshot refetch');
check(staleReplay.cursor === 'cursor-head', 'a stale cursor must be re-anchored to the backend head');

const unavailableReplay = applyAttentionEventFeed(firstReplay, eventFeed({
  state: 'UNKNOWN',
  source: { transport: 'unified_event_bus', available: false, error: 'event_bus_unavailable' },
  cursor: { requested: null, next: null, headSequence: null, oldestSequence: null },
  events: [],
}));
check(unavailableReplay.state === 'UNAVAILABLE', 'an unavailable event bus must be UNAVAILABLE');
check(unavailableReplay.resetRequired === false, 'an unavailable event bus must not trigger a reset loop');
check(unavailableReplay.detail.includes('no websocket push'), 'the event state must not claim websocket push');

// ─── 5. Permissions, freshness and source gates ────────────────────────────
function directorProjection(role, itemOverrides = {}, pageOverrides = {}, baseOverrides = {}) {
  return projection({
    page: page({ items: [directorTaskItem(itemOverrides)], ...pageOverrides }),
    role,
    ...baseOverrides,
  });
}
const adminTask = directorProjection('admin').items[0];
const adminApprove = adminTask.actions.find((action) => action.kind === 'approve_director_task');
check(adminApprove?.available === true, 'an admin with fresh authority may approve a Director task');
check(adminApprove?.executionBoundary.includes('not execution verification'), 'Director approval must state that it is not verification');

const operatorTask = directorProjection('operator').items[0];
check(operatorTask.actions.find((action) => action.kind === 'approve_director_task')?.available === true, 'an operator may approve a Director task');
const viewerTask = directorProjection('viewer').items[0];
const viewerApprove = viewerTask.actions.find((action) => action.kind === 'approve_director_task');
check(viewerApprove?.available === false, 'a viewer must not receive a Director approval action');
check(viewerApprove?.reason.includes('operator authority'), 'the viewer denial must name the missing authority');

const staleTask = directorProjection('admin', { freshness: { observedAt: AGING, ageSeconds: 600, state: 'AGING', ttlSeconds: 900 } }).items[0];
const staleApprove = staleTask.actions.find((action) => action.kind === 'approve_director_task');
check(staleApprove?.available === false, 'an AGING observation must disable a Director decision');
check(staleApprove?.reason.includes('FRESH observation'), 'the freshness denial must explain the FRESH requirement');

const noAuthorityTask = directorProjection('admin', {}, {}, { commandReady: false }).items[0];
check(noAuthorityTask.actions.find((action) => action.kind === 'approve_director_task')?.available === false, 'missing command authority must disable a Director decision');
const noWorkspaceTask = directorProjection('admin', {}, {}, { workspaceId: null }).items[0];
check(noWorkspaceTask.actions.find((action) => action.kind === 'approve_director_task')?.available === false, 'missing workspace context must disable a Director decision');

const displayDenied = directorProjection('admin', {
  actionPermissions: { ...directorTaskItem().actionPermissions, callerRoleSatisfiesDisplay: false },
}).items[0];
check(displayDenied.actions.find((action) => action.kind === 'approve_director_task')?.available === false, 'a backend display denial must disable the action even for an admin');

const missingEndpoint = directorProjection('admin', {
  actionPermissions: { ...directorTaskItem().actionPermissions, governedEndpoint: null },
}).items[0];
check(missingEndpoint.actions.find((action) => action.kind === 'approve_director_task')?.available === false, 'a Director task without a governed endpoint must not offer approval');

const unavailableSourcePage = page({
  state: 'DEGRADED',
  sources: [
    { source: 'governed_decisions', status: 'UNAVAILABLE', recordCount: 0, observedAt: null, tenantScope: 'workspace', error: 'table missing' },
    { source: 'director_tasks', status: 'LIVE', recordCount: 1, observedAt: FRESH, tenantScope: 'workspace', error: null },
  ],
  items: [approvalItem(), directorTaskItem()],
});
const degradedProjection = projection({ page: unavailableSourcePage, pageState: 'DEGRADED' });
const degradedApproval = degradedProjection.items.find((item) => item.kind === 'approval' && item.source.system === 'governed_decisions');
check(degradedApproval?.source.state === 'UNAVAILABLE', 'an item from an unavailable source must render UNAVAILABLE');
const degradedChip = degradedProjection.sources.find((source) => source.label === 'Governed decisions');
check(degradedChip?.state === 'UNAVAILABLE', 'an unavailable source must render UNAVAILABLE in the source strip');
check(degradedChip?.detail.includes('failed feed is not an empty feed'), 'an unavailable source must distinguish failure from emptiness');
const healthyTask = degradedProjection.items.find((item) => item.kind === 'approval' && item.source.system === 'director_tasks');
check(healthyTask?.source.state === 'OBSERVED', 'a healthy source must not be degraded by another source failure');

const retainedStale = projection({ pageState: 'STALE', pageDetail: 'HTTP 503 while retaining the last successful read' });
const retainedApprove = retainedStale.items.find((item) => item.kind === 'approval' && item.source.system === 'director_tasks')
  ?? retainedStale.items.find((item) => item.kind === 'approval');
check(retainedStale.items.every((item) => item.source.state === 'STALE'), 'a retained snapshot after a failed refresh must mark every item STALE');
check(retainedApprove?.actions.every((action) => action.permission !== 'APPROVE' || action.available === false), 'a retained snapshot after a failed refresh must disable decisions');

// ─── 6. Advisory vs authority ──────────────────────────────────────────────
const advisoryProjection = projection({
  page: page({ items: [recommendationItem()] }),
  recommendations: recommendationPage(),
  recommendationsState: 'OBSERVED',
});
const advisory = advisoryProjection.items.find((item) => item.kind === 'director_recommendation');
check(Boolean(advisory), 'a recommendation must become a Director advisory item');
check(advisory.advisoryOnly === true, 'a recommendation must remain advisory');
check(advisory.actionAuthorityGranted === false, 'a recommendation must never grant action authority');
check(!advisory.actions.some((action) => action.permission === 'APPROVE'), 'a recommendation must expose no approval action');
check(advisory.actions.length === 1 && advisory.actions[0].target.pageId === 'director', 'a recommendation must only route to Director for review');
check(advisory.recommendation?.advisory === true, 'the recommendation text must be advisory');
check(advisory.impact.text.includes('not admission'), 'the recommendation impact must state the admission boundary');
check(advisory.lifecycle.applicable === false, 'a recommendation must not claim an execution lifecycle');
check(advisory.evidence.facts.some((fact) => fact.label === 'confidenceBand' && fact.value === 'HIGH'), 'backend confidence must be projected, not invented');
check(advisory.evidence.facts.some((fact) => fact.label === 'requiresGovernance' && fact.value === 'true'), 'the governance requirement must be projected');
check(advisoryProjection.items.filter((item) => item.kind === 'director_recommendation').length === 1, 'the feed and the recommendation endpoint must dedupe to one advisory item');
check(advisoryProjection.authority.readOnly === true && advisoryProjection.authority.actionAuthorityGranted === false, 'the projection must declare read-only, non-action authority');

// ─── 7. Decision queue mapping and dedupe ──────────────────────────────────
const queueProjection = projection({
  page: page({ items: [] }),
  decisionQueue: queuePage(),
  decisionQueueState: 'OBSERVED',
});
const queueItem = queueProjection.items[0];
check(queueItem?.kind === 'approval', 'a governed decision queue entry must map to an approval item');
check(queueItem?.source.referenceTable === 'decisions' && queueItem?.source.referenceId === 'd1', 'the queue entry must preserve the authoritative pointer');
check(queueItem?.actions.some((action) => action.kind === 'open_page' && action.target.pageId === 'approval-workbench'), 'a governed decision must route to the existing approval desk');
check(!queueItem?.actions.some((action) => action.permission === 'APPROVE'), 'the read model must not offer an inline approval it cannot authoritatively address');
check(queueItem?.evidence.facts.some((fact) => fact.label === 'secondApprovalAuthorityCreated' && fact.value === 'false'), 'the queue must expose that no second approval authority exists');

const deduped = projection({
  page: page({ items: [approvalItem()] }),
  decisionQueue: queuePage(),
  decisionQueueState: 'OBSERVED',
});
check(deduped.items.filter((item) => item.source.referenceId === 'd1').length === 1, 'the feed and the queue must dedupe the same authoritative decision');

const directorQueue = projection({
  page: page({ items: [] }),
  decisionQueue: queuePage({
    entries: [queueEntry({
      entryId: 'dq:director_task:task-1',
      sourceType: 'director_task_approval',
      authoritativeTable: 'director_tasks',
      authoritativeId: 'task-1',
      governedEndpoint: '/director/tasks/task-1/approve',
      governedAuthority: 'DIRECTOR_GOVERNED_APPROVAL',
      title: 'publish',
    })],
  }),
  decisionQueueState: 'OBSERVED',
  role: 'operator',
});
const directorQueueItem = directorQueue.items[0];
check(directorQueueItem?.actions.find((action) => action.kind === 'approve_director_task')?.available === true, 'an operator may decide a Director task from the canonical queue');
check(directorQueueItem?.actions.find((action) => action.kind === 'approve_director_task')?.target.taskId === 'task-1', 'the Director decision must target the authoritative task id');

// ─── 8. Regression of the existing governed mutation path ──────────────────
const controlPlane = read('src/lib/controlPlaneCommands.ts');
check(controlPlane.includes('export async function approveGovernedTransaction'), 'the existing governed transaction approval helper must remain');
check(controlPlane.includes("roleRank(state.operatorRole) < roleRank('admin')"), 'transaction approval must still require admin or owner authority');
check(controlPlane.includes("state.authorityState.commandReady"), 'transaction approval must still require a ready command authority');
check(controlPlane.includes("session?.status !== 'active'"), 'transaction approval must still require an active session');
check(controlPlane.includes('api.approveCommandTransaction'), 'transaction approval must still call the governed KCPG endpoint');

const surfaceSource = read('src/components/operations/OperationalAttentionSurface.tsx');
check(surfaceSource.includes('approveGovernedTransaction'), 'the surface must keep the governed approval helper branch');
check(surfaceSource.includes('api.approveDirectorTask') && surfaceSource.includes('api.rejectDirectorTask'), 'Director decisions must use the existing governed API');
check(!/(?<!re)fetch\(/.test(surfaceSource), 'the surface must not call fetch directly');
check(!surfaceSource.includes('dispatchGovernedCommand'), 'the surface must not dispatch governed commands directly');
check(!surfaceSource.includes('workspace_id'), 'the surface must not send a workspace selector');
check(surfaceSource.includes('api.getOperationalAttention'), 'the surface must read the canonical attention endpoint');
check(surfaceSource.includes('api.getOperationalDecisionQueue'), 'the surface must read the canonical decision queue endpoint');
check(surfaceSource.includes('api.getOperationalRecommendations'), 'the surface must read the canonical recommendations endpoint');
const eventHook = read('src/hooks/useAttentionEventReplay.ts');
check(surfaceSource.includes('useAttentionEventReplay'), 'the surface must poll the canonical events endpoint through the bounded replay hook');
check(eventHook.includes('api.getOperationalAttentionEvents'), 'the replay hook must read the canonical events endpoint');
check(eventHook.includes('classifyCanonicalReadFailure'), 'the replay hook must classify permission and gateway failures');
check(eventHook.includes('visibilityState'), 'the replay hook must pause on hidden tabs');
for (const legacy of ['getRecentCommandTransactions', 'getDirectorTasks', 'getDirectorAlerts', 'getMetaIncidents', 'getOutbox', 'getDirectorMissionControl']) {
  check(!surfaceSource.includes(legacy), `the surface must no longer aggregate the legacy source ${legacy}`);
}
check(!surfaceSource.includes('websocket') && !surfaceSource.includes('WebSocket'), 'the surface must not claim a websocket transport');

const composerSource = read('src/components/operations/OperationalCommandComposer.tsx');
check(composerSource.includes('interpretObjective'), 'the composer must keep deterministic interpretation');
check(composerSource.includes('listGovernedCommands'), 'the composer must keep the governed command registry');
check(composerSource.includes('No model'), 'the composer must state that no model is called');
check(composerSource.includes('Open in Command Intake'), 'the composer must hand off to Command Intake');
check(!composerSource.includes('fetch('), 'the composer must not call fetch directly');
check(!composerSource.includes('runGovernedCommand'), 'the composer must not execute governed commands');

const dashboard = read('src/pages/Dashboard/index.tsx');
check(dashboard.includes('<OperationalAttentionSurface />'), 'Mission Control must render the canonical attention surface');

// ─── 9. Projection counts and pagination metadata ──────────────────────────
const pagedProjection = projection({
  page: page({ pagination: { limit: 50, returned: 2, hasMore: true, nextCursor: 'next-1', filters: { kind: [], severity: [], status: [] } } }),
});
check(pagedProjection.pagination?.hasMore === true, 'pagination must expose hasMore');
check(pagedProjection.pagination?.nextCursor === 'next-1', 'pagination must expose the next cursor');
check(pagedProjection.pagination?.totalObserved === 2, 'pagination must expose the observed total from the backend summary');
check(pagedProjection.provenance?.evidenceFingerprint === 'sha256:response-fingerprint', 'response provenance must be projected');
check(pagedProjection.provenance?.source === 'kdo.operational_attention', 'response provenance source must be projected');
check(pagedProjection.counts.decisions === 1, 'counts must reflect the observed approval items');
check(pagedProjection.counts.director === 1, 'counts must reflect the observed advisory items');

if (failures.length) {
  console.error(`\nPhase 170 canonical operational-attention certification FAILED (${failures.length}/${checks})`);
  failures.forEach((failure) => console.error(`  ✗ ${failure}`));
  process.exit(1);
}

console.log(`Phase 170 canonical operational-attention certification passed (${checks} checks).`);
