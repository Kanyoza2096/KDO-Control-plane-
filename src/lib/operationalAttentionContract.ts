/**
 * Canonical operational-attention contract adapter.
 *
 * Wire shapes are taken from the deployed backend at
 * Kanyoza2096/AI-Automation-Platform@20118e0f (services/operational_attention_*).
 * Parsers reject a payload whose declared schema or authority flags do not
 * match the contract instead of guessing fields or inventing values.
 *
 * The canonical read model is never an action authority:
 * - every mapped item keeps `actionAuthorityGranted: false`;
 * - recommendations are advisory-only and expose no approval affordance;
 * - approval and decision actions reuse the existing governed helpers only;
 * - no workspace selector is ever sent from the browser.
 */
import { classifyApiFailure } from './apiFailure';
import {
  attentionRoleRank,
  makeAttentionAction,
  mapLifecycleStage,
  type AttentionAction,
  type AttentionEvidence,
  type AttentionEvidenceFact,
  type AttentionFreshness,
  type AttentionKind,
  type AttentionLifecycle,
  type AttentionLifecycleStage,
  type AttentionPaginationState,
  type AttentionProvenance,
  type AttentionSeverity,
  type AttentionSourceState,
  type AttentionSourceSummary,
  type OperationalAttentionItem,
  type OperationalAttentionProjection,
} from './operationalAttention';

export const OPERATIONAL_ATTENTION_SCHEMA = 'OperationalAttention/v1';
export const OPERATIONAL_DECISION_QUEUE_SCHEMA = 'OperationalDecisionQueue/v1';
export const OPERATIONAL_RECOMMENDATION_SCHEMA = 'DirectorRecommendationCollection/v1';
export const OPERATIONAL_EVENT_FEED_SCHEMA = 'OperationalAttentionEventFeed/v1';

export interface AttentionFreshnessWire {
  observedAt: string | null;
  ageSeconds: number | null;
  state: string;
  ttlSeconds: number;
}

export interface AttentionEvidenceRefWire {
  source: string;
  referenceId: string;
  fingerprint: string;
  observedAt: string | null;
}

export interface AttentionActionPermissionsWire {
  requiredRole: string;
  governedEndpoint: string | null;
  callerRoleSatisfiesDisplay: boolean;
  advisoryOnly: boolean;
  actionAuthorityGranted: false;
  authorityNote?: string;
}

export interface AttentionSourceRefWire {
  system: string;
  authority: string;
  referenceTable: string;
  referenceId: string;
  observedAt: string | null;
}

export interface AttentionItemWire {
  itemId: string;
  workspaceId: string;
  tenantScope: string;
  kind: string;
  severity: string;
  status: string;
  lifecycleApplicability: string;
  title: string;
  summary: string;
  source: AttentionSourceRefWire;
  evidence: AttentionEvidenceRefWire[];
  freshness: AttentionFreshnessWire;
  actionPermissions: AttentionActionPermissionsWire;
  advisoryOnly: boolean;
  actionAuthorityGranted: false;
  metadata: Record<string, unknown>;
  fingerprint: string;
}

export interface AttentionSourceHealthWire {
  source: string;
  status: string;
  recordCount: number;
  observedAt: string | null;
  tenantScope: string;
  error: string | null;
}

export interface AttentionAuthorityWire {
  readOnly: boolean;
  actionAuthorityGranted: boolean;
  advisoryOnly?: boolean;
  secondApprovalAuthorityCreated?: boolean;
  note?: string;
}

export interface AttentionPaginationWire {
  limit: number;
  returned: number;
  hasMore: boolean;
  nextCursor: string | null;
  filters?: { kind?: string[]; severity?: string[]; status?: string[] };
}

export interface OperationalAttentionPage {
  schema: string;
  contractVersion: string;
  generatedAt: string;
  workspaceId: string;
  state: string;
  summary: {
    total: number;
    actionable: number;
    stale: number;
    advisory: number;
    byKind: Record<string, number>;
    bySeverity: Record<string, number>;
    decisionQueue: number;
    recommendations: number;
    sourcesLive: number;
    sourcesUnavailable: number;
  };
  sources: AttentionSourceHealthWire[];
  items: AttentionItemWire[];
  pagination: AttentionPaginationWire;
  decisionQueueCount: number;
  recommendationCount: number;
  authority: AttentionAuthorityWire;
  evidenceProvenance?: AttentionProvenance;
}

export interface DecisionQueueEntryWire {
  entryId: string;
  workspaceId: string;
  sourceType: string;
  authoritativeTable: string;
  authoritativeId: string;
  title: string;
  risk: string;
  status: string;
  requestedAt: string | null;
  requiredRole: string;
  governedEndpoint: string | null;
  governedAuthority: string;
  freshness: AttentionFreshnessWire;
  secondApprovalAuthorityCreated: false;
  actionAuthorityGranted: false;
  metadata: Record<string, unknown>;
}

export interface OperationalDecisionQueuePage {
  schema: string;
  contractVersion: string;
  generatedAt: string;
  workspaceId: string;
  state: string;
  summary: { total: number; bySourceType: Record<string, number>; byRisk: Record<string, number> };
  sources: AttentionSourceHealthWire[];
  entries: DecisionQueueEntryWire[];
  pagination: AttentionPaginationWire;
  authority: AttentionAuthorityWire;
  evidenceProvenance?: AttentionProvenance;
}

export interface DirectorRecommendationWire {
  contractVersion: string;
  recommendationId: string;
  workspaceId: string;
  domain: string;
  title: string;
  rationale: string;
  confidence: { score: number | null; band: string };
  impact: { level: string; direction: string; expectedImpact: number };
  suggestedNextStep: {
    action: string;
    description: string;
    requiresGovernance: boolean;
    governedAuthority: string;
    governedEndpoint: string | null;
  };
  evidence: AttentionEvidenceRefWire[];
  provenance: { producer: string; authority: string; dataClass: string; generatedAt: string };
  freshness: { generatedAt: string; expiresAt: string; ttlSeconds: number; state: string };
  lifecycle: string;
  advisoryOnly: true;
  executionSemantics: { canApprove: false; canAdmit: false; canDispatch: false; canExecute: false };
  actionAuthorityGranted: false;
  fingerprint: string;
}

export interface OperationalRecommendationPage {
  schema: string;
  contractVersion: string;
  generatedAt: string;
  workspaceId: string;
  state: string;
  summary: { total: number; expired: number; advisoryOnly: boolean };
  sources: AttentionSourceHealthWire[];
  recommendations: DirectorRecommendationWire[];
  authority: AttentionAuthorityWire;
  evidenceProvenance?: AttentionProvenance;
}

export interface AttentionEventWire {
  schema: string;
  eventId: string;
  sequence: number;
  workspaceId: string;
  tenantScope: string;
  eventType: string;
  kind: string | null;
  itemId: string | null;
  occurredAt: string | null;
  payload: Record<string, unknown>;
  actionAuthorityGranted: false;
}

export interface AttentionEventFeedWire {
  schema: string;
  contractVersion: string;
  generatedAt: string;
  workspaceId: string;
  state: string;
  source: {
    transport: string;
    available: boolean;
    error: string | null;
    retainedFromSequence?: number | null;
    headSequence?: number | null;
  };
  cursor: {
    requested: string | null;
    next: string | null;
    headSequence: number | null;
    oldestSequence: number | null;
  };
  replay: {
    fromSequence: number | null;
    toSequence: number | null;
    gap: boolean;
    missedFrom: number | null;
    resumeFrom: number | null;
    staleCursor: boolean;
    duplicatesRemoved: number;
    replayAvailable: boolean;
  };
  events: AttentionEventWire[];
  authority: AttentionAuthorityWire;
}

export type ParseResult<T> = { ok: true; value: T } | { ok: false; reason: string };

// ── primitive readers ──────────────────────────────────────────────────────

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function finite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function fail<T>(reason: string): ParseResult<T> {
  return { ok: false, reason };
}

/** Returns the authority block, or a rejection reason when it claims action authority. */
function authorityIsReadOnly(authority: unknown): AttentionAuthorityWire | string {
  const root = record(authority);
  if (!root) return 'authority block is missing';
  if (root.readOnly !== true) return 'authority.readOnly must be true';
  if (root.actionAuthorityGranted !== false) {
    return 'authority.actionAuthorityGranted must be false; a read model may not claim action authority';
  }
  return {
    readOnly: true,
    actionAuthorityGranted: false,
    advisoryOnly: root.advisoryOnly === true,
    secondApprovalAuthorityCreated: root.secondApprovalAuthorityCreated === true,
    note: text(root.note) ?? undefined,
  };
}

function readFreshness(value: unknown): AttentionFreshnessWire | null {
  const root = record(value);
  if (!root) return null;
  const state = text(root.state);
  const ttl = finite(root.ttlSeconds);
  if (!state || ttl === null) return null;
  return {
    observedAt: text(root.observedAt),
    ageSeconds: finite(root.ageSeconds),
    state: state.toUpperCase(),
    ttlSeconds: ttl,
  };
}

function readEvidence(value: unknown): AttentionEvidenceRefWire[] | null {
  if (!Array.isArray(value)) return null;
  const refs: AttentionEvidenceRefWire[] = [];
  for (const row of value) {
    const entry = record(row);
    const source = text(entry?.source);
    const referenceId = text(entry?.referenceId);
    const fingerprint = text(entry?.fingerprint);
    if (!source || !referenceId || !fingerprint) return null;
    refs.push({ source, referenceId, fingerprint, observedAt: text(entry?.observedAt) });
  }
  return refs;
}

function readActionPermissions(value: unknown): AttentionActionPermissionsWire | null {
  const root = record(value);
  if (!root) return null;
  const requiredRole = text(root.requiredRole);
  if (!requiredRole) return null;
  if (root.actionAuthorityGranted !== false) return null;
  return {
    requiredRole,
    governedEndpoint: text(root.governedEndpoint),
    callerRoleSatisfiesDisplay: root.callerRoleSatisfiesDisplay === true,
    advisoryOnly: root.advisoryOnly === true,
    actionAuthorityGranted: false,
    authorityNote: text(root.authorityNote) ?? undefined,
  };
}

function readSourceHealth(value: unknown): AttentionSourceHealthWire[] | null {
  if (!Array.isArray(value)) return null;
  const sources: AttentionSourceHealthWire[] = [];
  for (const row of value) {
    const entry = record(row);
    const source = text(entry?.source);
    const status = text(entry?.status);
    const recordCount = finite(entry?.recordCount);
    if (!source || !status || recordCount === null) return null;
    sources.push({
      source,
      status: status.toUpperCase(),
      recordCount,
      observedAt: text(entry?.observedAt),
      tenantScope: text(entry?.tenantScope) ?? 'unknown',
      error: text(entry?.error),
    });
  }
  return sources;
}

function readPagination(value: unknown): AttentionPaginationWire | null {
  const root = record(value);
  if (!root) return null;
  const limit = finite(root.limit);
  const returned = finite(root.returned);
  if (limit === null || returned === null) return null;
  const filters = record(root.filters);
  const list = (candidate: unknown): string[] => Array.isArray(candidate)
    ? candidate.map((entry) => String(entry)).filter(Boolean)
    : [];
  return {
    limit,
    returned,
    hasMore: root.hasMore === true,
    nextCursor: text(root.nextCursor),
    filters: {
      kind: list(filters?.kind),
      severity: list(filters?.severity),
      status: list(filters?.status),
    },
  };
}

function readProvenance(value: unknown): AttentionProvenance | null {
  const root = record(value);
  if (!root) return null;
  const source = text(root.source);
  const authority = text(root.authority);
  const dataClass = text(root.dataClass);
  if (!source || !authority || !dataClass) return null;
  return {
    source,
    authority,
    dataClass,
    observedAt: text(root.observedAt),
    evidenceFingerprint: text(root.evidenceFingerprint),
  };
}

// ── strict parsers ─────────────────────────────────────────────────────────

function readAttentionItem(value: unknown, index: number): AttentionItemWire | string {
  const root = record(value);
  if (!root) return `items[${index}] is not an object`;
  const itemId = text(root.itemId);
  const kind = text(root.kind);
  const severity = text(root.severity);
  const status = text(root.status);
  const lifecycleApplicability = text(root.lifecycleApplicability);
  const title = text(root.title);
  const source = record(root.source);
  const sourceSystem = text(source?.system);
  const sourceAuthority = text(source?.authority);
  const referenceTable = text(source?.referenceTable);
  const referenceId = text(source?.referenceId);
  if (!itemId || !kind || !severity || !status || !lifecycleApplicability || !title) {
    return `items[${index}] is missing an identity, kind, severity, status, applicability or title`;
  }
  if (!sourceSystem || !sourceAuthority || !referenceTable || !referenceId) {
    return `items[${index}].source must expose system, authority, referenceTable and referenceId`;
  }
  const freshness = readFreshness(root.freshness);
  if (!freshness) return `items[${index}].freshness is missing state or ttlSeconds`;
  const evidence = readEvidence(root.evidence);
  if (!evidence) return `items[${index}].evidence must be an array of source/referenceId/fingerprint records`;
  const actionPermissions = readActionPermissions(root.actionPermissions);
  if (!actionPermissions) return `items[${index}].actionPermissions is missing requiredRole or claims action authority`;
  if (typeof root.advisoryOnly !== 'boolean') return `items[${index}].advisoryOnly must be a boolean`;
  if (root.actionAuthorityGranted !== false) return `items[${index}].actionAuthorityGranted must be false`;
  return {
    itemId,
    workspaceId: text(root.workspaceId) ?? '',
    tenantScope: text(root.tenantScope) ?? 'unknown',
    kind,
    severity,
    status,
    lifecycleApplicability,
    title,
    summary: text(root.summary) ?? '',
    source: {
      system: sourceSystem,
      authority: sourceAuthority,
      referenceTable,
      referenceId,
      observedAt: text(source?.observedAt),
    },
    evidence,
    freshness,
    actionPermissions,
    advisoryOnly: root.advisoryOnly,
    actionAuthorityGranted: false,
    metadata: record(root.metadata) ?? {},
    fingerprint: text(root.fingerprint) ?? '',
  };
}

export function parseOperationalAttentionPage(input: unknown): ParseResult<OperationalAttentionPage> {
  const root = record(input);
  if (!root) return fail('response body is not an object');
  if (text(root.schema) !== OPERATIONAL_ATTENTION_SCHEMA) {
    return fail(`unexpected schema ${String(root.schema ?? 'missing')}; expected ${OPERATIONAL_ATTENTION_SCHEMA}`);
  }
  const authority = authorityIsReadOnly(root.authority);
  if (typeof authority === 'string') return fail(authority);
  if (!Array.isArray(root.items)) return fail('items is not an array');
  const items: AttentionItemWire[] = [];
  for (const [index, row] of root.items.entries()) {
    const parsed = readAttentionItem(row, index);
    if (typeof parsed === 'string') return fail(parsed);
    items.push(parsed);
  }
  const sources = readSourceHealth(root.sources);
  if (!sources) return fail('sources must be an array of source/status/recordCount records');
  const pagination = readPagination(root.pagination);
  if (!pagination) return fail('pagination is missing limit or returned');
  const summary = record(root.summary);
  if (!summary) return fail('summary is missing');
  const byKind = record(summary.byKind) ?? {};
  const bySeverity = record(summary.bySeverity) ?? {};
  const numeric = (value: unknown): number => finite(value) ?? 0;
  return {
    ok: true,
    value: {
      schema: OPERATIONAL_ATTENTION_SCHEMA,
      contractVersion: text(root.contractVersion) ?? 'unknown',
      generatedAt: text(root.generatedAt) ?? '',
      workspaceId: text(root.workspaceId) ?? '',
      state: (text(root.state) ?? 'UNKNOWN').toUpperCase(),
      summary: {
        total: numeric(summary.total),
        actionable: numeric(summary.actionable),
        stale: numeric(summary.stale),
        advisory: numeric(summary.advisory),
        byKind: Object.fromEntries(Object.entries(byKind).map(([key, value]) => [key, numeric(value)])),
        bySeverity: Object.fromEntries(Object.entries(bySeverity).map(([key, value]) => [key, numeric(value)])),
        decisionQueue: numeric(summary.decisionQueue),
        recommendations: numeric(summary.recommendations),
        sourcesLive: numeric(summary.sourcesLive),
        sourcesUnavailable: numeric(summary.sourcesUnavailable),
      },
      sources,
      items,
      pagination,
      decisionQueueCount: numeric(root.decisionQueueCount),
      recommendationCount: numeric(root.recommendationCount),
      authority,
      evidenceProvenance: readProvenance(root.evidenceProvenance) ?? undefined,
    },
  };
}

function readDecisionQueueEntry(value: unknown, index: number): DecisionQueueEntryWire | string {
  const root = record(value);
  if (!root) return `entries[${index}] is not an object`;
  const entryId = text(root.entryId);
  const sourceType = text(root.sourceType);
  const authoritativeTable = text(root.authoritativeTable);
  const authoritativeId = text(root.authoritativeId);
  const title = text(root.title);
  const risk = text(root.risk);
  const status = text(root.status);
  const requiredRole = text(root.requiredRole);
  if (!entryId || !sourceType || !authoritativeTable || !authoritativeId || !title || !risk || !status || !requiredRole) {
    return `entries[${index}] is missing an identity, sourceType, authoritative id, title, risk, status or requiredRole`;
  }
  if (root.actionAuthorityGranted !== false) return `entries[${index}].actionAuthorityGranted must be false`;
  if (root.secondApprovalAuthorityCreated !== false) return `entries[${index}] may not create a second approval authority`;
  const freshness = readFreshness(root.freshness);
  if (!freshness) return `entries[${index}].freshness is missing state or ttlSeconds`;
  return {
    entryId,
    workspaceId: text(root.workspaceId) ?? '',
    sourceType,
    authoritativeTable,
    authoritativeId,
    title,
    risk: risk.toLowerCase(),
    status,
    requestedAt: text(root.requestedAt),
    requiredRole,
    governedEndpoint: text(root.governedEndpoint),
    governedAuthority: text(root.governedAuthority) ?? 'unknown',
    freshness,
    secondApprovalAuthorityCreated: false,
    actionAuthorityGranted: false,
    metadata: record(root.metadata) ?? {},
  };
}

export function parseOperationalDecisionQueuePage(input: unknown): ParseResult<OperationalDecisionQueuePage> {
  const root = record(input);
  if (!root) return fail('response body is not an object');
  if (text(root.schema) !== OPERATIONAL_DECISION_QUEUE_SCHEMA) {
    return fail(`unexpected schema ${String(root.schema ?? 'missing')}; expected ${OPERATIONAL_DECISION_QUEUE_SCHEMA}`);
  }
  const authority = authorityIsReadOnly(root.authority);
  if (typeof authority === 'string') return fail(authority);
  if (authority.secondApprovalAuthorityCreated !== false) {
    return fail('authority.secondApprovalAuthorityCreated must be false');
  }
  if (!Array.isArray(root.entries)) return fail('entries is not an array');
  const entries: DecisionQueueEntryWire[] = [];
  for (const [index, row] of root.entries.entries()) {
    const parsed = readDecisionQueueEntry(row, index);
    if (typeof parsed === 'string') return fail(parsed);
    entries.push(parsed);
  }
  const sources = readSourceHealth(root.sources);
  if (!sources) return fail('sources must be an array of source/status/recordCount records');
  const pagination = readPagination(root.pagination);
  if (!pagination) return fail('pagination is missing limit or returned');
  const summary = record(root.summary);
  const numeric = (value: unknown): number => finite(value) ?? 0;
  return {
    ok: true,
    value: {
      schema: OPERATIONAL_DECISION_QUEUE_SCHEMA,
      contractVersion: text(root.contractVersion) ?? 'unknown',
      generatedAt: text(root.generatedAt) ?? '',
      workspaceId: text(root.workspaceId) ?? '',
      state: (text(root.state) ?? 'UNKNOWN').toUpperCase(),
      summary: {
        total: numeric(summary?.total),
        bySourceType: Object.fromEntries(Object.entries(record(summary?.bySourceType) ?? {}).map(([key, value]) => [key, numeric(value)])),
        byRisk: Object.fromEntries(Object.entries(record(summary?.byRisk) ?? {}).map(([key, value]) => [key, numeric(value)])),
      },
      sources,
      entries,
      pagination,
      authority,
      evidenceProvenance: readProvenance(root.evidenceProvenance) ?? undefined,
    },
  };
}

function readRecommendation(value: unknown, index: number): DirectorRecommendationWire | string {
  const root = record(value);
  if (!root) return `recommendations[${index}] is not an object`;
  const recommendationId = text(root.recommendationId);
  const title = text(root.title);
  const lifecycle = text(root.lifecycle);
  if (!recommendationId || !title || !lifecycle) return `recommendations[${index}] is missing recommendationId, title or lifecycle`;
  if (root.advisoryOnly !== true) return `recommendations[${index}].advisoryOnly must be true`;
  if (root.actionAuthorityGranted !== false) return `recommendations[${index}].actionAuthorityGranted must be false`;
  const semantics = record(root.executionSemantics);
  if (!semantics) return `recommendations[${index}].executionSemantics is missing`;
  for (const key of ['canApprove', 'canAdmit', 'canDispatch', 'canExecute']) {
    if (semantics[key] !== false) return `recommendations[${index}].executionSemantics.${key} must be false`;
  }
  const confidence = record(root.confidence);
  const impact = record(root.impact);
  const nextStep = record(root.suggestedNextStep);
  const provenance = record(root.provenance);
  const freshness = record(root.freshness);
  const evidence = readEvidence(root.evidence);
  if (!evidence) return `recommendations[${index}].evidence must be an array of evidence references`;
  if (!freshness) return `recommendations[${index}].freshness is missing`;
  return {
    contractVersion: text(root.contractVersion) ?? 'DirectorRecommendation/v1',
    recommendationId,
    workspaceId: text(root.workspaceId) ?? '',
    domain: text(root.domain) ?? 'unknown',
    title,
    rationale: text(root.rationale) ?? '',
    confidence: { score: finite(confidence?.score), band: text(confidence?.band) ?? 'UNKNOWN' },
    impact: {
      level: text(impact?.level) ?? 'unknown',
      direction: text(impact?.direction) ?? 'unknown',
      expectedImpact: finite(impact?.expectedImpact) ?? 0,
    },
    suggestedNextStep: {
      action: text(nextStep?.action) ?? '',
      description: text(nextStep?.description) ?? '',
      requiresGovernance: nextStep?.requiresGovernance === true,
      governedAuthority: text(nextStep?.governedAuthority) ?? 'unknown',
      governedEndpoint: text(nextStep?.governedEndpoint),
    },
    evidence,
    provenance: {
      producer: text(provenance?.producer) ?? 'unknown',
      authority: text(provenance?.authority) ?? 'unknown',
      dataClass: text(provenance?.dataClass) ?? 'ADVISORY',
      generatedAt: text(provenance?.generatedAt) ?? '',
    },
    freshness: {
      generatedAt: text(freshness.generatedAt) ?? '',
      expiresAt: text(freshness.expiresAt) ?? '',
      ttlSeconds: finite(freshness.ttlSeconds) ?? 0,
      state: (text(freshness.state) ?? 'UNKNOWN').toUpperCase(),
    },
    lifecycle,
    advisoryOnly: true,
    executionSemantics: { canApprove: false, canAdmit: false, canDispatch: false, canExecute: false },
    actionAuthorityGranted: false,
    fingerprint: text(root.fingerprint) ?? '',
  };
}

export function parseOperationalRecommendationPage(input: unknown): ParseResult<OperationalRecommendationPage> {
  const root = record(input);
  if (!root) return fail('response body is not an object');
  if (text(root.schema) !== OPERATIONAL_RECOMMENDATION_SCHEMA) {
    return fail(`unexpected schema ${String(root.schema ?? 'missing')}; expected ${OPERATIONAL_RECOMMENDATION_SCHEMA}`);
  }
  const authority = authorityIsReadOnly(root.authority);
  if (typeof authority === 'string') return fail(authority);
  if (authority.advisoryOnly !== true) return fail('authority.advisoryOnly must be true for recommendations');
  if (!Array.isArray(root.recommendations)) return fail('recommendations is not an array');
  const recommendations: DirectorRecommendationWire[] = [];
  for (const [index, row] of root.recommendations.entries()) {
    const parsed = readRecommendation(row, index);
    if (typeof parsed === 'string') return fail(parsed);
    recommendations.push(parsed);
  }
  const sources = readSourceHealth(root.sources) ?? [];
  const summary = record(root.summary);
  return {
    ok: true,
    value: {
      schema: OPERATIONAL_RECOMMENDATION_SCHEMA,
      contractVersion: text(root.contractVersion) ?? 'unknown',
      generatedAt: text(root.generatedAt) ?? '',
      workspaceId: text(root.workspaceId) ?? '',
      state: (text(root.state) ?? 'UNKNOWN').toUpperCase(),
      summary: {
        total: finite(summary?.total) ?? recommendations.length,
        expired: finite(summary?.expired) ?? 0,
        advisoryOnly: summary?.advisoryOnly === true,
      },
      sources,
      recommendations,
      authority,
      evidenceProvenance: readProvenance(root.evidenceProvenance) ?? undefined,
    },
  };
}

function readEvent(value: unknown, index: number): AttentionEventWire | string {
  const root = record(value);
  if (!root) return `events[${index}] is not an object`;
  const eventId = text(root.eventId);
  const sequence = finite(root.sequence);
  const eventType = text(root.eventType);
  if (!eventId || sequence === null || !eventType) return `events[${index}] is missing eventId, sequence or eventType`;
  if (root.actionAuthorityGranted !== false) return `events[${index}].actionAuthorityGranted must be false`;
  return {
    schema: text(root.schema) ?? '',
    eventId,
    sequence,
    workspaceId: text(root.workspaceId) ?? '',
    tenantScope: text(root.tenantScope) ?? 'unknown',
    eventType,
    kind: text(root.kind),
    itemId: text(root.itemId),
    occurredAt: text(root.occurredAt),
    payload: record(root.payload) ?? {},
    actionAuthorityGranted: false,
  };
}

export function parseOperationalAttentionEventFeed(input: unknown): ParseResult<AttentionEventFeedWire> {
  const root = record(input);
  if (!root) return fail('response body is not an object');
  if (text(root.schema) !== OPERATIONAL_EVENT_FEED_SCHEMA) {
    return fail(`unexpected schema ${String(root.schema ?? 'missing')}; expected ${OPERATIONAL_EVENT_FEED_SCHEMA}`);
  }
  const authority = authorityIsReadOnly(root.authority);
  if (typeof authority === 'string') return fail(authority);
  const source = record(root.source);
  const cursor = record(root.cursor);
  const replay = record(root.replay);
  if (!source || !cursor || !replay) return fail('source, cursor and replay blocks are required');
  if (!Array.isArray(root.events)) return fail('events is not an array');
  const events: AttentionEventWire[] = [];
  for (const [index, row] of root.events.entries()) {
    const parsed = readEvent(row, index);
    if (typeof parsed === 'string') return fail(parsed);
    events.push(parsed);
  }
  const optionalNumber = (value: unknown): number | null => finite(value);
  return {
    ok: true,
    value: {
      schema: OPERATIONAL_EVENT_FEED_SCHEMA,
      contractVersion: text(root.contractVersion) ?? 'unknown',
      generatedAt: text(root.generatedAt) ?? '',
      workspaceId: text(root.workspaceId) ?? '',
      state: (text(root.state) ?? 'UNKNOWN').toUpperCase(),
      source: {
        transport: text(source.transport) ?? 'unknown',
        available: source.available === true,
        error: text(source.error),
        retainedFromSequence: optionalNumber(source.retainedFromSequence),
        headSequence: optionalNumber(source.headSequence),
      },
      cursor: {
        requested: text(cursor.requested),
        next: text(cursor.next),
        headSequence: optionalNumber(cursor.headSequence),
        oldestSequence: optionalNumber(cursor.oldestSequence),
      },
      replay: {
        fromSequence: optionalNumber(replay.fromSequence),
        toSequence: optionalNumber(replay.toSequence),
        gap: replay.gap === true,
        missedFrom: optionalNumber(replay.missedFrom),
        resumeFrom: optionalNumber(replay.resumeFrom),
        staleCursor: replay.staleCursor === true,
        duplicatesRemoved: optionalNumber(replay.duplicatesRemoved) ?? 0,
        replayAvailable: replay.replayAvailable === true,
      },
      events,
      authority,
    },
  };
}

// ── read failure classification ────────────────────────────────────────────

export type CanonicalReadFailureKind =
  | 'permission'
  | 'gateway_not_exposed'
  | 'cursor'
  | 'contract'
  | 'auth'
  | 'transport'
  | 'unknown';

export interface CanonicalReadFailure {
  kind: CanonicalReadFailureKind;
  state: AttentionSourceState;
  detail: string;
}

const GATEWAY_NOT_EXPOSED = /not exposed by the gateway|endpoint is not exposed/i;

/**
 * Classify a canonical read failure. A 403 is a permission or gateway-exposure
 * state, never a system failure. A 400 invalid_cursor is a resettable cursor.
 */
export function classifyCanonicalReadFailure(error: unknown): CanonicalReadFailure {
  const failure = classifyApiFailure(error);
  const message = failure.message;
  if (failure.status === 403) {
    if (GATEWAY_NOT_EXPOSED.test(message)) {
      return {
        kind: 'gateway_not_exposed',
        state: 'UNAVAILABLE',
        detail: 'The gateway does not expose this canonical route yet. This is a deployment allowlist gap, not a system failure and not an empty feed.',
      };
    }
    return {
      kind: 'permission',
      state: 'UNAVAILABLE',
      detail: `Permission denied for this canonical read (${message || 'HTTP 403'}). This is not a system failure.`,
    };
  }
  if (failure.status === 400 && /invalid_cursor/i.test(message)) {
    return { kind: 'cursor', state: 'ERROR', detail: 'The cursor was rejected. Reset the cursor and refetch the authoritative snapshot.' };
  }
  if (failure.category === 'auth') {
    return { kind: 'auth', state: 'UNAVAILABLE', detail: `Authentication is required for this canonical read (${message}).` };
  }
  return {
    kind: 'transport',
    state: 'ERROR',
    detail: `The canonical read failed: ${message || 'no detail supplied'}. A failed read is not an empty feed.`,
  };
}

export function contractFailure(reason: string): CanonicalReadFailure {
  return {
    kind: 'contract',
    state: 'ERROR',
    detail: `The canonical response did not match the published contract: ${reason}. No fields were guessed.`,
  };
}

// ── mapping to the shared view model ───────────────────────────────────────

const SEVERITIES: AttentionSeverity[] = ['critical', 'high', 'medium', 'low', 'info'];
const SEVERITY_RANK: Record<AttentionSeverity, number> = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

const SOURCE_LABELS: Record<string, string> = {
  governed_decisions: 'Governed decisions',
  action_outbox: 'Action outbox',
  director_tasks: 'Director tasks',
  director_alerts: 'Director alerts',
  meta_incidents: 'Meta incidents',
  security_incidents: 'Security incidents',
  security_alerts: 'Security alerts',
  security_findings: 'Security findings',
  situation_evidence: 'Situation evidence',
  director_recommendations: 'Director recommendations',
};

const SECRET_KEY = /token|secret|password|authorization|api[-_]?key|credential|private[-_]?key|signature/i;

const SAFE_METADATA_KEYS = new Set([
  'mission_id',
  'plan_id',
  'capability',
  'action_type',
  'decision_id',
  'intent_id',
  'execution_id',
  'correlation_id',
  'risk_level',
  'attempts',
  'reason',
  'error',
  'approved_by',
  'approved_at',
  'scope_type',
  'aggregate',
  'readEndpoint',
  'recommendationId',
  'expiresAt',
]);

const EXECUTION_KINDS = new Set([
  'command_approval',
  'command_execution',
  'command_reconciliation',
  'outbox_reconciliation',
  'director_task',
]);

const CANONICAL_STATUS_STAGE: Record<string, AttentionLifecycleStage> = {
  pending_approval: 'AWAITING_APPROVAL',
  approval_required: 'AWAITING_APPROVAL',
  approved_awaiting_dispatch: 'AUTHORISED',
  pending: 'QUEUED',
  queued: 'QUEUED',
  dispatched: 'QUEUED',
  running: 'RUNNING',
  executing: 'RUNNING',
  in_progress: 'RUNNING',
  verifying: 'VERIFYING',
  completed: 'COMPLETED',
  succeeded: 'COMPLETED',
  verified: 'COMPLETED',
  failed: 'FAILED',
  error: 'FAILED',
  cancelled: 'CANCELLED',
  canceled: 'CANCELLED',
  reconciliation_required: 'UNCERTAIN',
  uncertain: 'UNCERTAIN',
  blocked: 'BLOCKED',
  denied: 'BLOCKED',
  expired: 'CANCELLED',
};

function canonicalStage(status: string): AttentionLifecycleStage {
  return CANONICAL_STATUS_STAGE[status.toLowerCase()] ?? mapLifecycleStage(status);
}

function canonicalSeverity(value: string): AttentionSeverity {
  const normalized = value.toLowerCase();
  return SEVERITIES.includes(normalized as AttentionSeverity) ? (normalized as AttentionSeverity) : 'medium';
}

function canonicalFreshness(state: string): AttentionFreshness {
  const normalized = state.toUpperCase();
  if (normalized === 'FRESH') return 'FRESH';
  if (normalized === 'AGING') return 'AGING';
  if (normalized === 'STALE') return 'STALE';
  if (normalized === 'EXPIRED') return 'EXPIRED';
  return 'UNKNOWN';
}

export function mapCanonicalPageState(state: string): AttentionSourceState {
  const normalized = state.toUpperCase();
  if (normalized === 'LIVE') return 'OBSERVED';
  if (normalized === 'DEGRADED') return 'DEGRADED';
  return 'UNKNOWN';
}

export function mapAttentionSourceHealth(
  sources: AttentionSourceHealthWire[],
  prefix: string,
): AttentionSourceSummary[] {
  return sources.map((source) => {
    const label = SOURCE_LABELS[source.source] ?? source.source;
    let state: AttentionSourceState;
    if (source.status === 'LIVE') state = source.recordCount === 0 ? 'EMPTY' : 'OBSERVED';
    else if (source.status === 'PARTIAL') state = 'DEGRADED';
    else state = 'UNAVAILABLE';
    const detail = source.error
      ? `${label} is unavailable: ${source.error}. A failed feed is not an empty feed.`
      : state === 'EMPTY'
        ? `${label} responded with zero records. Absence is not success.`
        : state === 'DEGRADED'
          ? `${label} reported partial evidence. Other sources are not assumed healthy.`
          : state === 'UNAVAILABLE'
            ? `${label} is unavailable in this deployment. A failed feed is not an empty feed.`
            : `${source.recordCount} record(s) observed from ${label}.`;
    return {
      key: `${prefix}:${source.source}`,
      label,
      path: `/api/v1/operational-attention#${source.source}`,
      state,
      detail,
      observedAt: source.observedAt,
      recordCount: source.recordCount,
    };
  });
}

interface MappingContext {
  role: string;
  commandReady: boolean;
  workspaceId: string | null;
  /** State of the authoritative read that produced this item. */
  sourceState: AttentionSourceState;
}

interface ActionGateInput {
  requiredRole: string;
  freshness: AttentionFreshness;
  advisoryOnly: boolean;
  callerRoleSatisfiesDisplay: boolean;
  governedEndpoint: string | null;
  sourceState: AttentionSourceState;
}

function actionGate(context: MappingContext, input: ActionGateInput): { available: boolean; reason: string } {
  const blockers: string[] = [];
  if (!context.commandReady) blockers.push('Command authority is not ready');
  if (!context.workspaceId) blockers.push('Workspace context is required');
  if (attentionRoleRank(context.role) < attentionRoleRank(input.requiredRole)) {
    blockers.push(`${input.requiredRole} authority or higher is required`);
  }
  if (!input.callerRoleSatisfiesDisplay) {
    blockers.push('The authenticated role does not satisfy the backend display requirement');
  }
  if (input.advisoryOnly) blockers.push('Advisory records never carry decision authority');
  if (!['OBSERVED', 'DEGRADED'].includes(input.sourceState)) {
    blockers.push(`The authoritative read is ${input.sourceState}; a successful fresh read is required before a decision`);
  }
  if (input.freshness !== 'FRESH') {
    blockers.push(`The canonical freshness state is ${input.freshness}; a FRESH observation is required before a decision`);
  }
  if (!input.governedEndpoint) blockers.push('The canonical record does not expose a governed decision endpoint');
  if (blockers.length) return { available: false, reason: blockers.join(' · ') };
  return { available: true, reason: 'Authorised by the existing governed command path; KCPG remains the final authority.' };
}

function metadataFacts(metadata: Record<string, unknown>): AttentionEvidenceFact[] {
  const facts: AttentionEvidenceFact[] = [];
  for (const [key, value] of Object.entries(metadata)) {
    if (facts.length >= 6) break;
    if (!SAFE_METADATA_KEYS.has(key) || SECRET_KEY.test(key)) continue;
    if (typeof value === 'string' && value.length <= 160 && value.trim()) facts.push({ label: key, value: value.trim() });
    else if (typeof value === 'number' && Number.isFinite(value)) facts.push({ label: key, value: String(value) });
    else if (typeof value === 'boolean') facts.push({ label: key, value: String(value) });
  }
  return facts;
}

function recommendationFacts(metadata: Record<string, unknown>): AttentionEvidenceFact[] {
  const facts: AttentionEvidenceFact[] = [];
  const confidence = record(metadata.confidence);
  const impact = record(metadata.impact);
  const nextStep = record(metadata.suggestedNextStep);
  const push = (label: string, value: unknown) => {
    if (typeof value === 'string' && value.trim()) facts.push({ label, value: value.trim() });
    else if (typeof value === 'number' && Number.isFinite(value)) facts.push({ label, value: String(value) });
    else if (typeof value === 'boolean') facts.push({ label, value: String(value) });
  };
  push('recommendationId', metadata.recommendationId);
  push('confidenceBand', confidence?.band);
  push('confidenceScore', confidence?.score);
  push('impactLevel', impact?.level);
  push('impactDirection', impact?.direction);
  push('expectedImpact', impact?.expectedImpact);
  push('expiresAt', metadata.expiresAt);
  push('requiresGovernance', nextStep?.requiresGovernance);
  return facts;
}

function itemEvidence(item: AttentionItemWire): AttentionEvidence {
  const identity: AttentionEvidenceFact[] = [
    { label: 'sourceSystem', value: item.source.system },
    { label: 'referenceTable', value: item.source.referenceTable },
    { label: 'referenceId', value: item.source.referenceId },
  ];
  const recommendation = item.kind === 'director_recommendation' ? recommendationFacts(item.metadata) : [];
  const context: AttentionEvidenceFact[] = [
    { label: 'freshnessState', value: item.freshness.state },
    ...(item.freshness.ageSeconds !== null ? [{ label: 'ageSeconds', value: String(item.freshness.ageSeconds) }] : []),
    { label: 'ttlSeconds', value: String(item.freshness.ttlSeconds) },
    { label: 'tenantScope', value: item.tenantScope },
    { label: 'lifecycleApplicability', value: item.lifecycleApplicability },
    { label: 'requiredRole', value: item.actionPermissions.requiredRole },
    ...(item.actionPermissions.governedEndpoint
      ? [{ label: 'governedEndpoint', value: item.actionPermissions.governedEndpoint }]
      : []),
    ...metadataFacts(item.metadata),
  ];
  const facts: AttentionEvidenceFact[] = [...identity, ...recommendation, ...context].slice(0, 12);
  const refs = item.evidence.map((ref) => ref.fingerprint).filter(Boolean).slice(0, 8);
  if (!facts.length && !refs.length) return { state: 'NONE_REPORTED', facts: [], refs: [] };
  return { state: 'AVAILABLE', facts, refs };
}

function derivedExplanation(item: AttentionItemWire, stage: AttentionLifecycleStage): string {
  if (item.kind === 'command_approval') return 'The governed decision gate reported a pending approval. This projection has recorded no approval.';
  if (stage === 'FAILED') return 'The backend reported a failed state. A failed lifecycle is not a successful outcome.';
  if (stage === 'UNCERTAIN') return 'The backend reported unresolved external truth. Reconciliation evidence is required before any retry.';
  if (stage === 'RUNNING' || stage === 'QUEUED' || stage === 'VERIFYING') return 'The backend reported work in flight. Accepted or running work is not completion.';
  if (item.kind === 'director_recommendation') return 'The advisory recommendation ledger returned this record.';
  if (item.kind === 'situation_evidence_gap') return 'An authoritative situation source did not provide usable evidence. Missing evidence is not health.';
  if (item.kind === 'director_alert') return 'The Director runtime reported an alert. The alert text is projected as observed.';
  if (item.kind === 'meta_incident') return 'A Meta Engine incident record was returned. Detection is not diagnosis or remediation.';
  if (item.kind === 'guardian_security_issue') return 'A security record was returned. The record is not proof of containment.';
  if (item.kind === 'outbox_reconciliation' || item.kind === 'command_reconciliation') return 'The outbox reports unresolved external truth. The record is not evidence of delivery.';
  return `The backend returned ${item.source.referenceTable}/${item.source.referenceId} with status ${item.status}.`;
}

function canonicalImpact(item: AttentionItemWire, stage: AttentionLifecycleStage): OperationalAttentionItem['impact'] {
  if (item.advisoryOnly) {
    return {
      text: 'Advisory only. It is not admission, approval, dispatch or execution authority.',
      origin: 'DERIVED',
    };
  }
  if (stage === 'AWAITING_APPROVAL') {
    return { text: 'A governed decision is waiting. No execution occurs until the existing approval boundary admits it.', origin: 'DERIVED' };
  }
  if (stage === 'FAILED' || stage === 'UNCERTAIN') {
    return { text: 'Operator attention may be required. Do not retry until the evidence has been inspected and reconciled.', origin: 'DERIVED' };
  }
  if (stage === 'RUNNING' || stage === 'QUEUED' || stage === 'VERIFYING') {
    return { text: 'Work is in flight. Execution state must be re-observed before any outcome is asserted.', origin: 'DERIVED' };
  }
  if (item.kind === 'situation_evidence_gap') {
    return { text: 'Operational visibility is reduced for this source. Other sources are not assumed healthy.', origin: 'DERIVED' };
  }
  return { text: 'The backend did not supply an impact assessment for this record.', origin: 'DERIVED' };
}

function canonicalRecommendation(item: AttentionItemWire, stage: AttentionLifecycleStage): OperationalAttentionItem['recommendation'] {
  if (item.kind === 'director_recommendation') {
    const nextStep = record(item.metadata.suggestedNextStep);
    const description = text(nextStep?.description);
    if (description) return { text: description, origin: 'BACKEND', advisory: true };
    return { text: 'Review the advisory recommendation in Director. It is not admission or execution.', origin: 'DERIVED', advisory: true };
  }
  if (stage === 'AWAITING_APPROVAL') {
    return { text: 'Review the evidence, then approve or reject through the existing governed decision path.', origin: 'DERIVED', advisory: true };
  }
  if (stage === 'FAILED') {
    return { text: 'Inspect the execution evidence and reconcile the record before retrying.', origin: 'DERIVED', advisory: true };
  }
  if (stage === 'UNCERTAIN') {
    return { text: 'Reconcile external truth before any retry or status change.', origin: 'DERIVED', advisory: true };
  }
  if (stage === 'RUNNING' || stage === 'QUEUED' || stage === 'VERIFYING') {
    return { text: 'Wait for authoritative completion or verification evidence; do not treat this state as success.', origin: 'DERIVED', advisory: true };
  }
  return null;
}

function inspectEvidenceAction(
  id: string,
  referenceTable: string,
  referenceId: string,
  metadata: Record<string, unknown>,
  boundary = 'Read-only. No command is dispatched.',
): AttentionAction {
  return makeAttentionAction(
    `${id}:evidence`,
    'inspect_evidence',
    'Inspect evidence',
    'READ',
    true,
    'Read-only evidence inspection.',
    boundary,
    {
      referenceTable,
      referenceId,
      correlationId: text(metadata.correlation_id) ?? undefined,
      decisionId: text(metadata.decision_id) ?? undefined,
      intentId: text(metadata.intent_id) ?? undefined,
    },
  );
}

function openPageAction(id: string, suffix: string, label: string, pageId: string, boundary: string): AttentionAction {
  return makeAttentionAction(
    `${id}:${suffix}`,
    'open_page',
    label,
    'READ',
    true,
    'Read-only navigation to the canonical governed surface.',
    boundary,
    { pageId },
  );
}

function itemActions(
  item: AttentionItemWire,
  context: MappingContext,
  stage: AttentionLifecycleStage,
): AttentionAction[] {
  const id = item.itemId;
  const gateInput: ActionGateInput = {
    requiredRole: item.actionPermissions.requiredRole,
    freshness: canonicalFreshness(item.freshness.state),
    advisoryOnly: item.advisoryOnly,
    callerRoleSatisfiesDisplay: item.actionPermissions.callerRoleSatisfiesDisplay,
    governedEndpoint: item.actionPermissions.governedEndpoint,
    sourceState: context.sourceState,
  };
  switch (item.kind) {
    case 'command_approval': {
      return [
        makeAttentionAction(
          `${id}:approval-desk`,
          'open_page',
          'Open governed approval desk',
          'READ',
          true,
          'The canonical read model exposes the decision identity, not a transaction id. Approval runs only through the existing governed transaction path.',
          'Read-only. No approval is submitted from this surface.',
          { pageId: 'approval-workbench' },
        ),
        inspectEvidenceAction(id, item.source.referenceTable, item.source.referenceId, item.metadata),
      ];
    }
    case 'command_execution':
      return [
        inspectEvidenceAction(id, item.source.referenceTable, item.source.referenceId, item.metadata),
        openPageAction(id, 'execution', 'Open execution ledger', 'execution', 'Read-only. No command is dispatched.'),
      ];
    case 'command_reconciliation':
    case 'outbox_reconciliation':
      return [
        inspectEvidenceAction(id, item.source.referenceTable, item.source.referenceId, item.metadata, 'Read-only. No reconciliation command is dispatched.'),
        openPageAction(id, 'reconcile', 'Open reconciliation desk', 'reconciliation-desk', 'Read-only. Reconciliation requires its own governed evidence and decision.'),
      ];
    case 'director_task': {
      const taskId = item.source.referenceId;
      const expectedEndpoint = `/director/tasks/${taskId}/approve`;
      const decisionExposed = item.status === 'approval_required' && item.actionPermissions.governedEndpoint === expectedEndpoint;
      const gate = actionGate(context, gateInput);
      const reason = decisionExposed
        ? gate.reason
        : `The canonical record does not expose a governed Director decision endpoint for status ${item.status}.`;
      return [
        makeAttentionAction(
          `${id}:approve`,
          'approve_director_task',
          'Approve Director task',
          'APPROVE',
          gate.available && decisionExposed,
          reason,
          'Sends the existing governed Director task decision. It is not execution verification.',
          { taskId, pageId: 'approval-workbench' },
        ),
        makeAttentionAction(
          `${id}:reject`,
          'reject_director_task',
          'Reject Director task',
          'APPROVE',
          gate.available && decisionExposed,
          reason,
          'Sends the existing governed Director task rejection. It is not execution verification.',
          { taskId, pageId: 'approval-workbench' },
        ),
        openPageAction(id, 'workbench', 'Open Approval Workbench', 'approval-workbench', 'Read-only. No command is dispatched.'),
      ];
    }
    case 'director_alert':
      return [openPageAction(id, 'director', 'Open Director', 'director', 'Read-only. No command is dispatched.')];
    case 'meta_incident':
      return [openPageAction(id, 'reliability', 'Open Reliability & Operations', 'reliability-operations', 'Read-only. No command is dispatched.')];
    case 'guardian_security_issue':
      return [openPageAction(id, 'guardian', 'Open Guardian', 'guardian', 'Read-only. No command is dispatched.')];
    case 'situation_evidence_gap':
      return [openPageAction(id, 'situation', 'Open System Situation', 'system-situation', 'Read-only. No command is dispatched.')];
    case 'director_recommendation':
      return [openPageAction(id, 'director', 'Review in Director', 'director', 'Read-only. No mission is admitted or executed.')];
    default:
      return stage === 'UNKNOWN'
        ? []
        : [openPageAction(id, 'execution', 'Open execution ledger', 'execution', 'Read-only. No command is dispatched.')];
  }
}

function mapKind(item: AttentionItemWire, stage: AttentionLifecycleStage): AttentionKind {
  switch (item.kind) {
    case 'command_approval': return 'approval';
    case 'command_execution': return 'execution';
    case 'command_reconciliation':
    case 'outbox_reconciliation': return 'reconciliation';
    case 'director_task': return item.status === 'approval_required' ? 'approval' : 'execution';
    case 'director_alert': return 'director_alert';
    case 'director_recommendation': return 'director_recommendation';
    case 'meta_incident': return 'incident';
    case 'guardian_security_issue': return 'security';
    case 'situation_evidence_gap': return 'evidence';
    default: return stage === 'AWAITING_APPROVAL' ? 'approval' : 'execution';
  }
}

export function mapCanonicalAttentionItem(item: AttentionItemWire, context: MappingContext): OperationalAttentionItem {
  const stage = canonicalStage(item.status);
  const kind = mapKind(item, stage);
  const applicable = EXECUTION_KINDS.has(item.kind)
    && (stage !== 'UNKNOWN' || item.lifecycleApplicability === 'ACTIONABLE');
  const lifecycle: AttentionLifecycle = {
    applicable,
    stage,
    rawStatus: item.status,
    stagesObserved: applicable && stage !== 'UNKNOWN' ? [stage] : [],
    // The canonical contract exposes status, not a verification outcome.
    completionVerified: null,
  };
  const explanationText = item.summary || item.title;
  return {
    id: item.itemId,
    kind,
    severity: canonicalSeverity(item.severity),
    title: item.title,
    summary: item.summary || `${item.source.referenceTable}/${item.source.referenceId} reported ${item.status}.`,
    source: {
      key: item.source.system,
      label: SOURCE_LABELS[item.source.system] ?? item.source.system,
      path: `${item.source.referenceTable}/${item.source.referenceId}`,
      observedAt: item.source.observedAt ?? item.freshness.observedAt,
      state: context.sourceState,
      freshness: canonicalFreshness(item.freshness.state),
      authority: item.source.authority,
      system: item.source.system,
      referenceTable: item.source.referenceTable,
      referenceId: item.source.referenceId,
      fingerprint: item.evidence[0]?.fingerprint,
    },
    lifecycle,
    explanation: { text: explanationText, origin: item.summary ? 'BACKEND' : 'DERIVED' },
    impact: canonicalImpact(item, stage),
    recommendation: canonicalRecommendation(item, stage),
    evidence: itemEvidence(item),
    actions: itemActions(item, context, stage),
    advisoryOnly: item.advisoryOnly,
    actionAuthorityGranted: false,
  };
}

export function mapDecisionQueueEntry(entry: DecisionQueueEntryWire, context: MappingContext): OperationalAttentionItem {
  const stage = canonicalStage(entry.status);
  const directorTask = entry.sourceType === 'director_task_approval';
  const gateInput: ActionGateInput = {
    requiredRole: entry.requiredRole,
    freshness: canonicalFreshness(entry.freshness.state),
    advisoryOnly: false,
    callerRoleSatisfiesDisplay: attentionRoleRank(context.role) >= attentionRoleRank(entry.requiredRole),
    governedEndpoint: entry.governedEndpoint,
    sourceState: context.sourceState,
  };
  const gate = actionGate(context, gateInput);
  const actions: AttentionAction[] = directorTask
    ? [
      makeAttentionAction(
        `${entry.entryId}:approve`,
        'approve_director_task',
        'Approve Director task',
        'APPROVE',
        gate.available,
        gate.reason,
        'Sends the existing governed Director task decision. It is not execution verification.',
        { taskId: entry.authoritativeId, pageId: 'approval-workbench' },
      ),
      makeAttentionAction(
        `${entry.entryId}:reject`,
        'reject_director_task',
        'Reject Director task',
        'APPROVE',
        gate.available,
        gate.reason,
        'Sends the existing governed Director task rejection. It is not execution verification.',
        { taskId: entry.authoritativeId, pageId: 'approval-workbench' },
      ),
      openPageAction(entry.entryId, 'workbench', 'Open Approval Workbench', 'approval-workbench', 'Read-only. No command is dispatched.'),
    ]
    : [
      makeAttentionAction(
        `${entry.entryId}:approval-desk`,
        'open_page',
        'Open governed approval desk',
        'READ',
        true,
        'The queue entry points at the authoritative decision and its governed endpoint. Approval runs only through the existing governed transaction path.',
        'Read-only. No approval is submitted from this surface.',
        { pageId: 'approval-workbench', decisionId: entry.authoritativeId },
      ),
      inspectEvidenceAction(entry.entryId, entry.authoritativeTable, entry.authoritativeId, entry.metadata),
    ];
  const facts: AttentionEvidenceFact[] = [
    { label: 'sourceType', value: entry.sourceType },
    { label: 'authoritativeTable', value: entry.authoritativeTable },
    { label: 'authoritativeId', value: entry.authoritativeId },
    { label: 'risk', value: entry.risk },
    { label: 'status', value: entry.status },
    { label: 'requiredRole', value: entry.requiredRole },
    { label: 'governedAuthority', value: entry.governedAuthority },
    ...(entry.governedEndpoint ? [{ label: 'governedEndpoint', value: entry.governedEndpoint }] : []),
    { label: 'freshnessState', value: entry.freshness.state },
    { label: 'secondApprovalAuthorityCreated', value: 'false' },
    ...metadataFacts(entry.metadata),
  ].slice(0, 12);
  return {
    id: entry.entryId,
    kind: 'approval',
    severity: canonicalSeverity(entry.risk),
    title: entry.title,
    summary: `${entry.sourceType} reported ${entry.status} at ${entry.authoritativeTable}/${entry.authoritativeId}.`,
    source: {
      key: `decision_queue:${entry.sourceType}`,
      label: directorTask ? 'Director task decisions' : 'Governed decision queue',
      path: `${entry.authoritativeTable}/${entry.authoritativeId}`,
      observedAt: entry.freshness.observedAt ?? entry.requestedAt,
      state: context.sourceState,
      freshness: canonicalFreshness(entry.freshness.state),
      authority: entry.governedAuthority,
      system: entry.sourceType,
      referenceTable: entry.authoritativeTable,
      referenceId: entry.authoritativeId,
    },
    lifecycle: {
      applicable: true,
      stage,
      rawStatus: entry.status,
      stagesObserved: stage === 'UNKNOWN' ? [] : [stage],
      completionVerified: null,
    },
    explanation: {
      text: `The operator-gated decision queue reported ${entry.status} for ${entry.authoritativeTable}/${entry.authoritativeId}.`,
      origin: 'BACKEND',
    },
    impact: {
      text: 'A governed decision is waiting. No execution occurs until the existing approval boundary admits it.',
      origin: 'DERIVED',
    },
    recommendation: {
      text: 'Review the authoritative record, then approve or reject through the existing governed decision path.',
      origin: 'DERIVED',
      advisory: true,
    },
    evidence: { state: facts.length ? 'AVAILABLE' : 'NONE_REPORTED', facts, refs: [] },
    actions,
    advisoryOnly: false,
    actionAuthorityGranted: false,
  };
}

export function mapRecommendation(rec: DirectorRecommendationWire, context: MappingContext): OperationalAttentionItem {
  const freshness = canonicalFreshness(rec.freshness.state);
  const facts: AttentionEvidenceFact[] = [
    { label: 'recommendationId', value: rec.recommendationId },
    { label: 'domain', value: rec.domain },
    { label: 'lifecycle', value: rec.lifecycle },
    { label: 'confidenceBand', value: rec.confidence.band },
    ...(rec.confidence.score !== null ? [{ label: 'confidenceScore', value: String(rec.confidence.score) }] : []),
    { label: 'impactLevel', value: rec.impact.level },
    { label: 'impactDirection', value: rec.impact.direction },
    { label: 'expectedImpact', value: String(rec.impact.expectedImpact) },
    { label: 'expiresAt', value: rec.freshness.expiresAt || 'UNKNOWN' },
    { label: 'producer', value: rec.provenance.producer },
    { label: 'requiresGovernance', value: String(rec.suggestedNextStep.requiresGovernance) },
  ].slice(0, 12);
  const refs = rec.evidence.map((ref) => ref.fingerprint).filter(Boolean).slice(0, 8);
  return {
    id: `recommendation:${rec.recommendationId}`,
    kind: 'director_recommendation',
    severity: canonicalSeverity(rec.impact.level),
    title: rec.title,
    summary: rec.rationale || 'Advisory recommendation without a rationale.',
    source: {
      key: 'recommendations:director_recommendations',
      label: SOURCE_LABELS.director_recommendations,
      path: `business_intelligence_recommendations/${rec.recommendationId}`,
      observedAt: rec.freshness.generatedAt || rec.provenance.generatedAt || null,
      state: context.sourceState,
      freshness,
      authority: rec.provenance.authority,
      system: 'director_recommendations',
      referenceTable: 'business_intelligence_recommendations',
      referenceId: rec.recommendationId,
      fingerprint: rec.fingerprint || undefined,
    },
    lifecycle: {
      applicable: false,
      stage: 'UNKNOWN',
      rawStatus: rec.lifecycle,
      stagesObserved: [],
      completionVerified: null,
    },
    explanation: {
      text: rec.rationale || 'The advisory recommendation ledger returned this record.',
      origin: rec.rationale ? 'BACKEND' : 'DERIVED',
    },
    impact: {
      text: `Backend impact level ${rec.impact.level}, direction ${rec.impact.direction}. Advisory only; not admission, approval or execution authority.`,
      origin: 'DERIVED',
    },
    recommendation: rec.suggestedNextStep.description
      ? { text: rec.suggestedNextStep.description, origin: 'BACKEND', advisory: true }
      : { text: 'Review the advisory recommendation in Director. It is not admission or execution.', origin: 'DERIVED', advisory: true },
    evidence: { state: facts.length || refs.length ? 'AVAILABLE' : 'NONE_REPORTED', facts, refs },
    actions: [
      makeAttentionAction(
        `recommendation:${rec.recommendationId}:director`,
        'open_page',
        'Review in Director',
        'READ',
        true,
        'Read-only navigation. Recommendation is not admission.',
        'Read-only. No mission is admitted or executed.',
        { pageId: 'director' },
      ),
    ],
    advisoryOnly: true,
    actionAuthorityGranted: false,
  };
}

// ── projection assembly ────────────────────────────────────────────────────

export interface CanonicalProjectionInput {
  page: OperationalAttentionPage | null;
  pageState: AttentionSourceState;
  pageDetail: string | null;
  decisionQueue: OperationalDecisionQueuePage | null;
  decisionQueueState: AttentionSourceState;
  decisionQueueDetail: string | null;
  recommendations: OperationalRecommendationPage | null;
  recommendationsState: AttentionSourceState;
  recommendationsDetail: string | null;
  eventState: AttentionSourceState;
  eventDetail: string | null;
  role: string;
  commandReady: boolean;
  workspaceId: string | null;
  now?: number;
}

function attentionIdentity(item: OperationalAttentionItem): string {
  if (item.kind === 'director_recommendation') {
    return `director_recommendation:${item.source.referenceId ?? item.id}`;
  }
  return `${item.kind}:${item.source.referenceTable ?? item.source.system ?? 'unknown'}:${item.source.referenceId ?? item.id}`;
}

function stageRank(stage: AttentionLifecycleStage): number {
  if (stage === 'AWAITING_APPROVAL' || stage === 'FAILED' || stage === 'UNCERTAIN' || stage === 'BLOCKED') return 0;
  if (stage === 'RUNNING' || stage === 'VERIFYING' || stage === 'QUEUED') return 1;
  return 2;
}

function sortItems(items: OperationalAttentionItem[]): OperationalAttentionItem[] {
  return [...items].sort((a, b) => {
    const severity = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (severity) return severity;
    const stage = stageRank(a.lifecycle.stage) - stageRank(b.lifecycle.stage);
    if (stage) return stage;
    const aTime = a.source.observedAt ? Date.parse(a.source.observedAt) : 0;
    const bTime = b.source.observedAt ? Date.parse(b.source.observedAt) : 0;
    if (aTime !== bTime) return bTime - aTime;
    return a.id.localeCompare(b.id);
  });
}

function querySourceSummary(
  key: string,
  label: string,
  path: string,
  state: AttentionSourceState,
  detail: string | null,
  observedAt: string | null,
  recordCount: number | null,
): AttentionSourceSummary {
  return {
    key,
    label,
    path,
    state,
    detail: detail ?? (state === 'OBSERVED'
      ? `${label} responded.`
      : state === 'LOADING'
        ? `${label} is being read. No records are asserted while loading.`
        : `${label} is ${state.toLowerCase()}. A failed feed is not an empty feed.`),
    observedAt,
    recordCount,
  };
}

export function buildCanonicalProjection(input: CanonicalProjectionInput): OperationalAttentionProjection {
  const now = input.now ?? Date.now();
  const baseContext = {
    role: input.role,
    commandReady: input.commandReady,
    workspaceId: input.workspaceId,
  };
  const healthBySource = new Map<string, AttentionSourceState>();
  for (const source of input.page?.sources ?? []) {
    healthBySource.set(
      source.source,
      source.status === 'LIVE'
        ? (source.recordCount === 0 ? 'EMPTY' : 'OBSERVED')
        : source.status === 'PARTIAL' ? 'DEGRADED' : 'UNAVAILABLE',
    );
  }
  const pageReadFailed = ['STALE', 'ERROR', 'UNAVAILABLE', 'LOADING', 'UNKNOWN'].includes(input.pageState);
  const pageItems = (input.page?.items ?? []).map((item) => mapCanonicalAttentionItem(item, {
    ...baseContext,
    sourceState: pageReadFailed ? input.pageState : (healthBySource.get(item.source.system) ?? input.pageState),
  }));
  const queueItems = (input.decisionQueue?.entries ?? []).map((entry) => mapDecisionQueueEntry(entry, {
    ...baseContext,
    sourceState: input.decisionQueueState,
  }));
  const recommendationItems = (input.recommendations?.recommendations ?? []).map((rec) => mapRecommendation(rec, {
    ...baseContext,
    sourceState: input.recommendationsState,
  }));

  const deduped = new Map<string, OperationalAttentionItem>();
  for (const item of [...pageItems, ...queueItems, ...recommendationItems]) {
    if (!deduped.has(attentionIdentity(item))) deduped.set(attentionIdentity(item), item);
  }
  const items = sortItems([...deduped.values()]);

  const sources: AttentionSourceSummary[] = [];
  if (input.page) {
    sources.push(querySourceSummary(
      'page:operational_attention',
      'Canonical attention',
      '/api/v1/operational-attention',
      input.pageState,
      input.pageDetail,
      input.page.generatedAt || null,
      input.page.items.length,
    ));
    sources.push(...mapAttentionSourceHealth(input.page.sources, 'page'));
  } else {
    sources.push(querySourceSummary(
      'page:operational_attention',
      'Canonical attention',
      '/api/v1/operational-attention',
      input.pageState,
      input.pageDetail,
      null,
      null,
    ));
  }
  if (input.decisionQueue) sources.push(...mapAttentionSourceHealth(input.decisionQueue.sources, 'queue'));
  else {
    sources.push(querySourceSummary(
      'queue:decision_queue',
      'Decision queue',
      '/api/v1/operational-attention/decision-queue',
      input.decisionQueueState,
      input.decisionQueueDetail,
      null,
      null,
    ));
  }
  if (input.recommendations) sources.push(...mapAttentionSourceHealth(input.recommendations.sources, 'recommendations'));
  else {
    sources.push(querySourceSummary(
      'recommendations:director_recommendations',
      'Director recommendations',
      '/api/v1/operational-attention/recommendations',
      input.recommendationsState,
      input.recommendationsDetail,
      null,
      null,
    ));
  }
  sources.push(querySourceSummary(
    'events:attention_events',
    'Attention events (cursor replay)',
    '/api/v1/operational-attention/events',
    input.eventState,
    input.eventDetail,
    null,
    null,
  ));

  const uniqueSources = new Map<string, AttentionSourceSummary>();
  for (const source of sources) if (!uniqueSources.has(source.key)) uniqueSources.set(source.key, source);

  const pagination: AttentionPaginationState | null = input.page
    ? {
      limit: input.page.pagination.limit,
      returned: input.page.pagination.returned,
      hasMore: input.page.pagination.hasMore,
      nextCursor: input.page.pagination.nextCursor,
      totalObserved: input.page.summary.total,
      filters: {
        kind: input.page.pagination.filters?.kind ?? [],
        severity: input.page.pagination.filters?.severity ?? [],
        status: input.page.pagination.filters?.status ?? [],
      },
    }
    : null;

  return {
    schema: 'KDO.OperationalAttention/v1',
    generatedAt: input.page?.generatedAt || new Date(now).toISOString(),
    items,
    sources: [...uniqueSources.values()],
    counts: {
      total: items.length,
      decisions: items.filter((item) => item.kind === 'approval' || item.lifecycle.stage === 'AWAITING_APPROVAL').length,
      executing: items.filter((item) => ['QUEUED', 'RUNNING', 'VERIFYING'].includes(item.lifecycle.stage)).length,
      evidence: items.filter((item) => item.kind === 'evidence' || item.kind === 'reconciliation' || ['FAILED', 'UNCERTAIN'].includes(item.lifecycle.stage)).length,
      director: items.filter((item) => item.kind === 'director_alert' || item.kind === 'director_recommendation').length,
      critical: items.filter((item) => item.severity === 'critical').length,
    },
    authority: {
      role: input.role,
      commandReady: input.commandReady,
      workspaceId: input.workspaceId,
      canApproveTransactions: attentionRoleRank(input.role) >= attentionRoleRank('admin'),
      canDecideDirectorTasks: attentionRoleRank(input.role) >= attentionRoleRank('operator'),
      readOnly: true,
      actionAuthorityGranted: false,
      advisoryOnly: true,
    },
    pagination,
    provenance: input.page?.evidenceProvenance
      ? {
        source: input.page.evidenceProvenance.source,
        authority: input.page.evidenceProvenance.authority,
        dataClass: input.page.evidenceProvenance.dataClass,
        observedAt: input.page.evidenceProvenance.observedAt ?? null,
        evidenceFingerprint: input.page.evidenceProvenance.evidenceFingerprint ?? null,
      }
      : null,
  };
}
