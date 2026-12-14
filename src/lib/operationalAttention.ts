/**
 * KDO operational interaction model.
 *
 * Passive → Interactive → Ambient is a projection rule, not a new authority
 * plane. This module only assembles facts that KCPG already returned. It never
 * dispatches a command, infers execution success, invents confidence, or
 * promotes a recommendation into approval or admission.
 *
 * Text origins are explicit:
 * - BACKEND  the text was present in the authoritative response
 * - DERIVED  the text is a deterministic, factual next step assembled from the
 *            observed lifecycle; it is not Director intelligence
 */

import type { CommandCenterSituation, CommandCenterSource } from './commandCenter';
import { classifyFreshness, type FreshnessState } from './frontendResilience';

export type AttentionKind =
  | 'approval'
  | 'execution'
  | 'reconciliation'
  | 'incident'
  | 'security'
  | 'evidence'
  | 'director_alert'
  | 'director_recommendation';

export type AttentionSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export type AttentionFreshness = 'FRESH' | 'STALE' | 'UNKNOWN';

export type AttentionSourceState =
  | 'OBSERVED'
  | 'EMPTY'
  | 'ERROR'
  | 'UNAVAILABLE'
  | 'STALE'
  | 'DEGRADED'
  | 'LOADING'
  | 'UNKNOWN';

export type AttentionLifecycleStage =
  | 'PROPOSED'
  | 'AWAITING_APPROVAL'
  | 'AUTHORISED'
  | 'QUEUED'
  | 'RUNNING'
  | 'VERIFYING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'UNCERTAIN'
  | 'BLOCKED'
  | 'UNKNOWN';

export type AttentionActionKind =
  | 'approve_transaction'
  | 'approve_director_task'
  | 'reject_director_task'
  | 'inspect_evidence'
  | 'open_page';

export type AttentionTextOrigin = 'BACKEND' | 'DERIVED';

export interface AttentionEvidenceFact {
  label: string;
  value: string;
}

export interface AttentionActionTarget {
  pageId?: string;
  commandId?: string;
  transactionId?: string;
  taskId?: string;
  correlationId?: string;
}

export interface AttentionAction {
  id: string;
  kind: AttentionActionKind;
  label: string;
  /** READ is always safe. OPERATE/APPROVE require a live, authorised command path. */
  permission: 'READ' | 'OPERATE' | 'APPROVE';
  available: boolean;
  /** Always present; explains why an action is disabled or what it will do. */
  reason: string;
  executionBoundary: string;
  target: AttentionActionTarget;
}

export interface AttentionLifecycle {
  /** False for incidents, alerts, recommendations and evidence gaps. */
  applicable: boolean;
  stage: AttentionLifecycleStage;
  rawStatus: string | null;
  stagesObserved: AttentionLifecycleStage[];
  /**
   * true  = backend explicitly confirmed the outcome
   * false = completion was reported without explicit verification
   * null  = not applicable, or the backend did not expose enough state
   */
  completionVerified: boolean | null;
}

export interface AttentionSourceRef {
  key: string;
  label: string;
  path: string;
  observedAt: string | null;
  state: AttentionSourceState;
  freshness: AttentionFreshness;
  authority: 'BACKEND';
}

export interface AttentionEvidence {
  state: 'AVAILABLE' | 'NONE_REPORTED' | 'UNAVAILABLE';
  facts: AttentionEvidenceFact[];
  refs: string[];
}

export interface OperationalAttentionItem {
  id: string;
  kind: AttentionKind;
  severity: AttentionSeverity;
  title: string;
  summary: string;
  source: AttentionSourceRef;
  lifecycle: AttentionLifecycle;
  explanation: { text: string; origin: AttentionTextOrigin };
  impact: { text: string; origin: AttentionTextOrigin };
  recommendation: { text: string; origin: AttentionTextOrigin; advisory: true } | null;
  evidence: AttentionEvidence;
  actions: AttentionAction[];
}

export interface AttentionSourceSummary {
  key: string;
  label: string;
  path: string;
  state: AttentionSourceState;
  detail: string;
  observedAt: string | null;
  recordCount: number | null;
}

export interface AttentionAuthority {
  role: string;
  commandReady: boolean;
  workspaceId: string | null;
  canApproveTransactions: boolean;
  canDecideDirectorTasks: boolean;
}

export interface OperationalAttentionProjection {
  schema: 'KDO.OperationalAttention/v1';
  generatedAt: string;
  items: OperationalAttentionItem[];
  sources: AttentionSourceSummary[];
  counts: {
    total: number;
    decisions: number;
    executing: number;
    evidence: number;
    director: number;
    critical: number;
  };
  authority: AttentionAuthority;
}

export interface AttentionSourceInput {
  key: string;
  label: string;
  path: string;
  state: AttentionSourceState;
  data?: unknown;
  error?: string | null;
  observedAt?: string | null;
  recordCount?: number | null;
}

export interface BuildOperationalAttentionInput {
  sources: AttentionSourceInput[];
  situation?: CommandCenterSituation | null;
  missionControl?: unknown;
  missionControlMissionId?: string | null;
  role: string;
  commandReady: boolean;
  workspaceId: string | null;
  now?: number;
  staleAfterMs?: number;
}

const DEFAULT_STALE_AFTER_MS = 60_000;
const MAX_ITEMS = 48;
const MAX_FACTS = 12;

const ROLE_RANK: Record<string, number> = { viewer: 10, operator: 20, admin: 30, owner: 40 };
export function attentionRoleRank(role: string): number {
  return ROLE_RANK[String(role || '').toLowerCase()] || 0;
}

const CRITICAL_SITUATION_SOURCES = new Set(['systemHealth', 'deepHealth', 'status', 'topology', 'organismVitals']);

const SECRET_KEY = /token|secret|password|authorization|api[-_]?key|credential|private[-_]?key/i;

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function unwrap(value: unknown): unknown {
  const root = record(value);
  if (!root) return value;
  return root.data !== undefined ? root.data : value;
}

function arrayRows(value: unknown, keys: string[]): unknown[] {
  if (Array.isArray(value)) return value;
  const root = record(value);
  if (!root) return [];
  for (const key of keys) {
    if (Array.isArray(root[key])) return root[key] as unknown[];
    const data = record(root.data);
    if (data && Array.isArray(data[key])) return data[key] as unknown[];
  }
  return [];
}

function firstText(data: Record<string, unknown> | null, keys: string[]): string | null {
  if (!data) return null;
  for (const key of keys) {
    const value = data[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return null;
}

function firstTextAny(values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return null;
}

function normalizeStatus(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  return value.trim();
}

function parseTimestamp(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const millis = value > 0 && value < 100_000_000_000 ? value * 1000 : value;
    const date = new Date(millis);
    return Number.isFinite(date.getTime()) ? date.toISOString() : null;
  }
  if (typeof value !== 'string' || !value.trim()) return null;
  const millis = Date.parse(value);
  return Number.isFinite(millis) ? new Date(millis).toISOString() : null;
}

function firstTimestamp(data: Record<string, unknown> | null, keys: string[]): string | null {
  if (!data) return null;
  for (const key of keys) {
    const parsed = parseTimestamp(data[key]);
    if (parsed) return parsed;
  }
  return null;
}

function observedAtOf(data: unknown): string | null {
  const root = record(data);
  if (!root) return null;
  const candidates: Record<string, unknown>[] = [root];
  const nested = record(root.data);
  if (nested) candidates.push(nested);
  const meta = record(root.meta);
  if (meta) candidates.push(meta);
  for (const level of candidates) {
    const value = firstTimestamp(level, [
      'observed_at',
      'observedAt',
      'generated_at',
      'generatedAt',
      'updated_at',
      'updatedAt',
      'timestamp',
      'ts',
    ]);
    if (value) return value;
  }
  return null;
}

function freshnessOf(observedAt: string | null, now: number, staleAfterMs: number): AttentionFreshness {
  if (!observedAt) return 'UNKNOWN';
  const parsed = Date.parse(observedAt);
  if (!Number.isFinite(parsed)) return 'UNKNOWN';
  const state: FreshnessState = classifyFreshness(parsed, now, staleAfterMs);
  return state === 'fresh' ? 'FRESH' : state === 'stale' ? 'STALE' : 'UNKNOWN';
}

function severityFrom(value: unknown, fallback: AttentionSeverity): AttentionSeverity {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (['critical', 'fatal', 'emergency', 'severe'].includes(normalized)) return 'critical';
  if (['high', 'error', 'danger', 'dangerous'].includes(normalized)) return 'high';
  if (['medium', 'warning', 'warn', 'moderate'].includes(normalized)) return 'medium';
  if (['low', 'minor', 'notice'].includes(normalized)) return 'low';
  if (['info', 'informational', 'advisory', 'none'].includes(normalized)) return 'info';
  return fallback;
}

function severityRank(severity: AttentionSeverity): number {
  return { critical: 0, high: 1, medium: 2, low: 3, info: 4 }[severity];
}

function stageRank(stage: AttentionLifecycleStage): number {
  if (stage === 'AWAITING_APPROVAL' || stage === 'FAILED' || stage === 'UNCERTAIN' || stage === 'BLOCKED') return 0;
  if (stage === 'RUNNING' || stage === 'VERIFYING' || stage === 'QUEUED') return 1;
  if (stage === 'AUTHORISED' || stage === 'PROPOSED') return 2;
  return 3;
}

export function mapLifecycleStage(raw: string | null | undefined): AttentionLifecycleStage {
  const value = String(raw ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (!value) return 'UNKNOWN';
  if (['proposed', 'planned', 'draft', 'staged'].includes(value)) return 'PROPOSED';
  if (['approval_required', 'pending_approval', 'awaiting_approval', 'needs_review', 'requires_approval', 'approval'].includes(value)) return 'AWAITING_APPROVAL';
  if (['approved', 'authorised', 'authorized', 'admitted', 'accepted'].includes(value)) return 'AUTHORISED';
  if (['queued', 'pending', 'scheduled', 'dispatched'].includes(value)) return 'QUEUED';
  if (['executing', 'running', 'processing', 'started', 'in_progress', 'active'].includes(value)) return 'RUNNING';
  if (['verifying', 'verification', 'reconciling'].includes(value)) return 'VERIFYING';
  if (['completed', 'complete', 'succeeded', 'success', 'verified', 'done'].includes(value)) return 'COMPLETED';
  if (['failed', 'failure', 'error', 'rejected', 'ineffective'].includes(value)) return 'FAILED';
  if (['cancelled', 'canceled', 'aborted', 'skipped'].includes(value)) return 'CANCELLED';
  if (['uncertain', 'reconciliation_required', 'reconciliation', 'unknown_outcome'].includes(value)) return 'UNCERTAIN';
  if (['blocked', 'locked', 'denied', 'paused'].includes(value)) return 'BLOCKED';
  return 'UNKNOWN';
}

function stageLabel(stage: AttentionLifecycleStage): string {
  return stage.replaceAll('_', ' ');
}

function verifiedOutcome(data: Record<string, unknown> | null, stage: AttentionLifecycleStage): boolean | null {
  if (!data || stage !== 'COMPLETED') return null;
  const verification = record(data.verification);
  const outcome = firstText(verification, ['outcome', 'status']);
  if (outcome && ['confirmed', 'verified', 'success', 'succeeded'].includes(outcome.toLowerCase())) return true;
  const evidence = Array.isArray(verification?.evidence) ? verification.evidence.length : 0;
  const explicit = data.verified === true || data.verification_confirmed === true;
  if (explicit && evidence > 0) return true;
  return false;
}

function evidenceRefs(data: Record<string, unknown> | null): string[] {
  if (!data) return [];
  const verification = record(data.verification);
  const raw = [
    ...(Array.isArray(data.evidence) ? data.evidence : []),
    ...(Array.isArray(data.evidence_refs) ? data.evidence_refs : []),
    ...(Array.isArray(verification?.evidence) ? verification.evidence : []),
  ];
  return raw
    .map((value) => (typeof value === 'string' ? value : record(value) ? firstText(record(value), ['id', 'ref', 'url', 'path']) : null))
    .filter((value): value is string => Boolean(value))
    .slice(0, 8);
}

function factsFrom(data: Record<string, unknown> | null, preferred: string[] = []): AttentionEvidenceFact[] {
  if (!data) return [];
  const facts: AttentionEvidenceFact[] = [];
  const seen = new Set<string>();
  const add = (label: string, value: unknown) => {
    if (facts.length >= MAX_FACTS || seen.has(label) || SECRET_KEY.test(label)) return;
    let text: string | null = null;
    if (typeof value === 'string' && value.length <= 300) text = value;
    else if (typeof value === 'number' && Number.isFinite(value)) text = String(value);
    else if (typeof value === 'boolean') text = String(value);
    if (!text || !text.trim()) return;
    seen.add(label);
    facts.push({ label, value: text.trim() });
  };
  for (const key of preferred) add(key, data[key]);
  for (const [key, value] of Object.entries(data)) {
    if (facts.length >= MAX_FACTS) break;
    if (key === 'verification' || key === 'data' || key === 'evidence' || key === 'evidence_refs') continue;
    add(key, value);
  }
  return facts;
}

function sourceRef(input: AttentionSourceInput, observedAt: string | null, state: AttentionSourceState, now: number, staleAfterMs: number): AttentionSourceRef {
  return {
    key: input.key,
    label: input.label,
    path: input.path,
    observedAt,
    state,
    freshness: freshnessOf(observedAt, now, staleAfterMs),
    authority: 'BACKEND',
  };
}

function makeAction(
  id: string,
  kind: AttentionActionKind,
  label: string,
  permission: AttentionAction['permission'],
  available: boolean,
  reason: string,
  executionBoundary: string,
  target: AttentionActionTarget,
): AttentionAction {
  return { id, kind, label, permission, available, reason, executionBoundary, target };
}

function permissionBlockers(input: BuildOperationalAttentionInput, kind: 'transaction' | 'director'): string[] {
  const blockers: string[] = [];
  if (!input.commandReady) blockers.push('Command authority is not ready');
  if (!input.workspaceId) blockers.push('Workspace context is required');
  if (kind === 'transaction' && attentionRoleRank(input.role) < attentionRoleRank('admin')) {
    blockers.push('Admin or owner authority is required');
  }
  if (kind === 'director' && attentionRoleRank(input.role) < attentionRoleRank('operator')) {
    blockers.push('Operator authority or higher is required');
  }
  return blockers;
}

function actionAvailability(
  input: BuildOperationalAttentionInput,
  source: AttentionSourceRef,
  kind: 'transaction' | 'director',
): { available: boolean; reason: string } {
  const blockers = permissionBlockers(input, kind);
  if (source.state !== 'OBSERVED') blockers.push(`The source state is ${source.state}; a successful fresh read is required before a decision`);
  if (source.freshness !== 'FRESH') blockers.push('The source must be freshly observed before a decision');
  if (blockers.length) return { available: false, reason: blockers.join(' · ') };
  return { available: true, reason: 'Authorised by the existing governed command path; KCPG remains the final authority.' };
}

function itemId(prefix: string, value: string | null, fallback: number): string {
  return `${prefix}:${value && value.trim() ? value : `row-${fallback}`}`;
}

function baseItem(args: {
  id: string;
  kind: AttentionKind;
  severity: AttentionSeverity;
  title: string;
  summary: string;
  source: AttentionSourceRef;
  lifecycle: AttentionLifecycle;
  explanation: { text: string; origin: AttentionTextOrigin };
  impact: { text: string; origin: AttentionTextOrigin };
  recommendation: OperationalAttentionItem['recommendation'];
  evidence: AttentionEvidence;
  actions: AttentionAction[];
}): OperationalAttentionItem {
  return args;
}

function derivedExplanation(kind: AttentionKind, stage: AttentionLifecycleStage, rawStatus: string | null, id: string): string {
  if (stage === 'AWAITING_APPROVAL') return `The backend reported "${rawStatus ?? 'awaiting approval'}" for ${id}. No approval has been recorded by this projection.`;
  if (stage === 'FAILED') return `The backend reported "${rawStatus ?? 'failed'}" for ${id}. A failed lifecycle is not a successful outcome.`;
  if (stage === 'UNCERTAIN') return `The backend reported "${rawStatus ?? 'uncertain'}" for ${id}. External truth is unresolved until reconciliation evidence exists.`;
  if (stage === 'RUNNING' || stage === 'QUEUED' || stage === 'VERIFYING') return `The backend reported "${rawStatus ?? stageLabel(stage)}" for ${id}. Accepted or running work is not completion.`;
  if (kind === 'evidence') return 'An authoritative situation source did not provide usable evidence. Missing evidence is not health.';
  if (kind === 'director_alert') return 'The Director surface reported an alert. The alert text is projected as observed, not re-interpreted here.';
  if (kind === 'incident') return 'An incident record was returned by the backend. Detection is not diagnosis or remediation.';
  if (kind === 'security') return 'A Guardian issue was returned by the backend. The record is not proof of containment.';
  if (kind === 'reconciliation') return 'An outbox record indicates unresolved external truth. The record is not evidence of delivery.';
  return `The backend returned ${id}. No additional explanation was supplied.`;
}

function derivedImpact(kind: AttentionKind, stage: AttentionLifecycleStage): string {
  if (stage === 'AWAITING_APPROVAL') return 'A governed decision is waiting. No execution occurs until the existing approval boundary admits it.';
  if (stage === 'FAILED' || stage === 'UNCERTAIN') return 'Operator attention may be required. Do not retry until the evidence has been inspected.';
  if (stage === 'RUNNING' || stage === 'QUEUED' || stage === 'VERIFYING') return 'Work is in flight. Execution state must be re-observed before any outcome is asserted.';
  if (kind === 'evidence') return 'Operational visibility is reduced for this source. Other sources are not assumed to be healthy.';
  if (kind === 'director_recommendation') return 'Advisory only. Recommendation is not mission admission, approval, or execution authority.';
  if (kind === 'director_alert') return 'The Director reported an alert that may require review. Severity is projected from the backend.';
  if (kind === 'incident') return 'An incident may affect the workspace. Resolution and impact are not inferred from the record.';
  if (kind === 'security') return 'A security issue was reported. Containment is not inferred from the record.';
  if (kind === 'reconciliation') return 'External truth is unresolved. The outbox record is not proof of provider delivery.';
  return 'No impact assessment was supplied by the backend.';
}

function derivedRecommendation(kind: AttentionKind, stage: AttentionLifecycleStage): string | null {
  if (stage === 'AWAITING_APPROVAL') return 'Review the available evidence, then approve or reject through the existing governed decision path.';
  if (stage === 'FAILED') return 'Inspect the execution evidence and reconcile the transaction before retrying.';
  if (stage === 'UNCERTAIN') return 'Reconcile external truth before any retry or status change.';
  if (stage === 'RUNNING' || stage === 'QUEUED' || stage === 'VERIFYING') return 'Wait for authoritative completion or verification evidence; do not treat this state as success.';
  if (kind === 'evidence') return 'Inspect the source evidence or restore observation. Do not treat the gap as healthy.';
  if (kind === 'director_alert') return 'Open the Director surface to inspect the alert context and evidence.';
  if (kind === 'incident') return 'Open Reliability & Operations to inspect the incident evidence.';
  if (kind === 'security') return 'Open Guardian to inspect the security issue.';
  if (kind === 'reconciliation') return 'Open the reconciliation desk and resolve external truth before retrying.';
  return null;
}

function backendRecommendation(data: Record<string, unknown> | null): string | null {
  return firstText(data, [
    'recommendation',
    'recommended_action',
    'recommendedAction',
    'suggested_action',
    'suggestedAction',
    'next_step',
    'nextStep',
    'mitigation',
    'remediation',
    'resolution',
  ]);
}

function recommendationOf(
  data: Record<string, unknown> | null,
  kind: AttentionKind,
  stage: AttentionLifecycleStage,
): OperationalAttentionItem['recommendation'] {
  const backend = backendRecommendation(data);
  if (backend) return { text: backend, origin: 'BACKEND', advisory: true };
  const derived = derivedRecommendation(kind, stage);
  return derived ? { text: derived, origin: 'DERIVED', advisory: true } : null;
}

function explanationOf(data: Record<string, unknown> | null, kind: AttentionKind, stage: AttentionLifecycleStage, id: string): OperationalAttentionItem['explanation'] {
  const backend = firstText(data, ['explanation', 'reason', 'detail', 'description', 'summary', 'message', 'root_cause', 'rootCause']);
  if (backend) return { text: backend, origin: 'BACKEND' };
  return { text: derivedExplanation(kind, stage, firstText(data, ['status', 'state', 'phase', 'lifecycle']), id), origin: 'DERIVED' };
}

function impactOf(data: Record<string, unknown> | null, kind: AttentionKind, stage: AttentionLifecycleStage): OperationalAttentionItem['impact'] {
  const backend = firstText(data, ['impact', 'impact_summary', 'impactSummary', 'scope', 'affected', 'blast_radius']);
  if (backend) return { text: backend, origin: 'BACKEND' };
  return { text: derivedImpact(kind, stage), origin: 'DERIVED' };
}

function evidenceOf(data: Record<string, unknown> | null, sourceState: AttentionSourceState, preferred: string[]): AttentionEvidence {
  if (sourceState === 'ERROR' || sourceState === 'UNAVAILABLE') return { state: 'UNAVAILABLE', facts: [], refs: [] };
  const facts = factsFrom(data, preferred);
  const refs = evidenceRefs(data);
  if (!facts.length && !refs.length) return { state: 'NONE_REPORTED', facts: [], refs: [] };
  return { state: 'AVAILABLE', facts, refs };
}

function summarySourceState(input: AttentionSourceInput, observedAt: string | null, now: number, staleAfterMs: number): AttentionSourceState {
  if (input.state === 'LOADING' || input.state === 'ERROR' || input.state === 'UNAVAILABLE' || input.state === 'DEGRADED') return input.state;
  if (input.state === 'UNKNOWN') return 'UNKNOWN';
  const freshness = freshnessOf(observedAt, now, staleAfterMs);
  if (freshness === 'STALE') return 'STALE';
  return input.state;
}

function sourceDetail(input: AttentionSourceInput, state: AttentionSourceState, recordCount: number | null): string {
  if (input.error) return `${input.label} read failed: ${input.error}. A failed feed is not an empty feed.`;
  if (state === 'LOADING') return `${input.label} is being read. No records are asserted while loading.`;
  if (state === 'UNAVAILABLE') return `${input.label} is not available in this environment.`;
  if (state === 'ERROR') return `${input.label} read failed. A failed feed is not an empty feed.`;
  if (state === 'STALE') return `${input.label} responded, but the observation is older than the freshness budget.`;
  if (state === 'DEGRADED') return `${input.label} reported partial or degraded evidence.`;
  if (state === 'EMPTY') return `${input.label} responded successfully with zero records. Absence is not success.`;
  if (recordCount !== null) return `${recordCount} record(s) observed from ${input.label}.`;
  return `${input.label} responded.`;
}

export function buildOperationalAttention(input: BuildOperationalAttentionInput): OperationalAttentionProjection {
  const now = input.now ?? Date.now();
  const staleAfterMs = input.staleAfterMs ?? DEFAULT_STALE_AFTER_MS;
  const items: OperationalAttentionItem[] = [];
  const sourceSummaries: AttentionSourceSummary[] = [];

  for (const sourceInput of input.sources) {
    const observedAt = sourceInput.observedAt ?? observedAtOf(sourceInput.data) ?? null;
    let state = summarySourceState(sourceInput, observedAt, now, staleAfterMs);
    const recordCount = sourceInput.recordCount !== undefined
      ? sourceInput.recordCount
      : sourceInput.data === undefined || sourceInput.data === null
        ? null
        : sourceInput.key === 'missionControl'
          ? (record(unwrap(sourceInput.data)) ? 1 : 0)
          : arrayRows(sourceInput.data, ['transactions', 'tasks', 'alerts', 'incidents', 'items', 'issues', 'outbox', 'rows', 'results', 'data']).length;
    if (state === 'OBSERVED' && recordCount === 0) state = 'EMPTY';
    sourceSummaries.push({
      key: sourceInput.key,
      label: sourceInput.label,
      path: sourceInput.path,
      state,
      detail: sourceDetail(sourceInput, state, recordCount),
      observedAt,
      recordCount,
    });

    const ref = sourceRef(sourceInput, observedAt, state, now, staleAfterMs);
    const data = unwrap(sourceInput.data);
    const root = record(data);

    if (sourceInput.key === 'transactions') {
      arrayRows(data, ['transactions', 'items', 'results']).slice(0, 24).forEach((row, index) => {
        const tx = record(row);
        if (!tx) return;
        const commandId = firstText(tx, ['commandId', 'command_id', 'command']);
        const transactionId = firstText(tx, ['transactionId', 'transaction_id', 'id']);
        if (!commandId || !transactionId) return;
        const verification = record(tx.verification);
        const rawStatus = firstText(tx, ['phase', 'status', 'lifecycle', 'state']);
        const actionStatus = firstText(verification, ['actionStatus', 'action_status']);
        const rawStage = mapLifecycleStage(rawStatus);
        const actionStage = mapLifecycleStage(actionStatus);
        // A recorded approval requirement wins over a generic pending phase so
        // the operator cannot mistake an approval gate for queued execution.
        const stage = rawStage === 'AWAITING_APPROVAL' || actionStage === 'AWAITING_APPROVAL'
          ? 'AWAITING_APPROVAL'
          : actionStage !== 'UNKNOWN'
            ? actionStage
            : rawStage;
        const id = itemId('transaction', transactionId, index);
        const risk = firstText(tx, ['risk']);
        const severity: AttentionSeverity = stage === 'AWAITING_APPROVAL'
          ? (risk?.toLowerCase() === 'dangerous' || risk?.toLowerCase() === 'high' ? 'critical' : 'high')
          : stage === 'FAILED' || stage === 'UNCERTAIN'
            ? (risk?.toLowerCase() === 'dangerous' || risk?.toLowerCase() === 'high' ? 'critical' : 'high')
            : stage === 'RUNNING' || stage === 'QUEUED' || stage === 'VERIFYING'
              ? 'info'
              : 'medium';
        const completionVerified = verifiedOutcome(tx, stage);
        const evidenceRecord: Record<string, unknown> = {
          ...tx,
          actionStatus: actionStatus ?? undefined,
          outcome: firstText(verification, ['outcome']) ?? undefined,
        };
        const approveAvailability = actionAvailability(input, ref, 'transaction');
        const actions: AttentionAction[] = [
          makeAction(
            `${id}:approve`,
            'approve_transaction',
            'Approve governed transaction',
            'APPROVE',
            approveAvailability.available && stage === 'AWAITING_APPROVAL',
            stage !== 'AWAITING_APPROVAL'
              ? 'The transaction is not awaiting approval.'
              : approveAvailability.reason,
            'Submits an approval to KCPG. Approval is not execution and does not prove completion.',
            { commandId, transactionId, correlationId: firstText(tx, ['correlationId', 'correlation_id']) ?? undefined },
          ),
          makeAction(
            `${id}:evidence`,
            'inspect_evidence',
            'Inspect execution evidence',
            'READ',
            true,
            'Read-only evidence inspection.',
            'Read-only. No command is dispatched.',
            { commandId, transactionId, correlationId: firstText(tx, ['correlationId', 'correlation_id']) ?? undefined },
          ),
          makeAction(
            `${id}:ledger`,
            'open_page',
            'Open execution ledger',
            'READ',
            true,
            'Read-only navigation to the canonical execution surface.',
            'Read-only. No command is dispatched.',
            { pageId: 'execution' },
          ),
        ];
        items.push(baseItem({
          id,
          kind: stage === 'AWAITING_APPROVAL' ? 'approval' : 'execution',
          severity,
          title: `Governed action · ${commandId}`,
          summary: `Transaction ${transactionId} reported ${rawStatus ?? 'an unknown lifecycle'}${actionStatus ? ` · action ${actionStatus}` : ''}.`,
          source: ref,
          lifecycle: {
            applicable: true,
            stage,
            rawStatus: rawStatus ?? actionStatus,
            stagesObserved: stage === 'UNKNOWN' ? [] : [stage],
            completionVerified,
          },
          explanation: explanationOf(tx, 'execution', stage, id),
          impact: impactOf(tx, 'execution', stage),
          recommendation: recommendationOf(tx, 'execution', stage),
          evidence: evidenceOf(evidenceRecord, state, ['commandId', 'command_id', 'transactionId', 'transaction_id', 'phase', 'status', 'risk', 'actionStatus', 'action_status', 'outcome']),
          actions,
        }));
      });
    }

    if (sourceInput.key === 'directorTasks') {
      arrayRows(data, ['tasks', 'items', 'results']).slice(0, 30).forEach((row, index) => {
        const task = record(row);
        if (!task) return;
        const rawStatus = firstText(task, ['status', 'state', 'phase', 'lifecycle']);
        const statusKey = String(rawStatus ?? '').toLowerCase();
        const pending = ['pending', 'approval', 'approval_required', 'awaiting_approval', 'pending_approval', 'needs_review', 'requires_approval'].includes(statusKey);
        const attentionStatus = pending || ['flagged', 'failed', 'ineffective', 'blocked', 'executing', 'running', 'in_progress'].includes(statusKey);
        if (!attentionStatus) return;
        const taskId = firstText(task, ['task_id', 'taskId', 'id']);
        const stage = pending ? 'AWAITING_APPROVAL' : mapLifecycleStage(rawStatus);
        const id = itemId('director-task', taskId, index);
        const title = firstText(task, ['title', 'objective', 'name', 'description']) ?? `Director task ${taskId ?? index}`;
        const severity: AttentionSeverity = pending ? 'high' : severityFrom(task.severity ?? task.risk_level, stage === 'FAILED' ? 'high' : 'medium');
        const availability = actionAvailability(input, ref, 'director');
        const taskVerification = record(task.verification);
        const taskEvidence: Record<string, unknown> = {
          ...task,
          outcome: firstText(taskVerification, ['outcome', 'status']) ?? undefined,
        };
        const actions: AttentionAction[] = [
          makeAction(`${id}:approve`, 'approve_director_task', 'Approve Director task', 'APPROVE', availability.available && pending,
            pending ? availability.reason : 'The task is not awaiting a decision.',
            'Sends a governed Director task decision. It is not execution verification.',
            { taskId: taskId ?? undefined, pageId: 'approval-workbench' }),
          makeAction(`${id}:reject`, 'reject_director_task', 'Reject Director task', 'APPROVE', availability.available && pending,
            pending ? availability.reason : 'The task is not awaiting a decision.',
            'Sends a governed Director task rejection. It is not execution verification.',
            { taskId: taskId ?? undefined, pageId: 'approval-workbench' }),
          makeAction(`${id}:workbench`, 'open_page', 'Open Approval Workbench', 'READ', true,
            'Read-only navigation to the canonical decision surface.',
            'Read-only. No command is dispatched.',
            { pageId: 'approval-workbench' }),
        ];
        items.push(baseItem({
          id,
          kind: pending ? 'approval' : 'execution',
          severity,
          title,
          summary: `Director task ${taskId ?? 'without a recognised id'} reported ${rawStatus ?? 'an unknown status'}.`,
          source: ref,
          lifecycle: {
            applicable: true,
            stage,
            rawStatus,
            stagesObserved: stage === 'UNKNOWN' ? [] : [stage],
            completionVerified: verifiedOutcome(task, stage),
          },
          explanation: explanationOf(task, 'execution', stage, id),
          impact: impactOf(task, 'execution', stage),
          recommendation: recommendationOf(task, 'execution', stage),
          evidence: evidenceOf(taskEvidence, state, ['task_id', 'taskId', 'id', 'status', 'capability', 'risk_level', 'risk', 'outcome']),
          actions,
        }));
      });
    }

    if (sourceInput.key === 'directorAlerts') {
      arrayRows(data, ['alerts', 'items', 'results']).slice(0, 20).forEach((row, index) => {
        const alert = record(row);
        if (!alert) return;
        const rawStatus = firstText(alert, ['status', 'state']);
        if (['resolved', 'closed', 'dismissed'].includes(String(rawStatus ?? '').toLowerCase())) return;
        const alertId = firstText(alert, ['id', 'alert_id', 'alertId']);
        const id = itemId('director-alert', alertId, index);
        const title = firstText(alert, ['title', 'message', 'name', 'summary']) ?? `Director alert ${alertId ?? index}`;
        const severity = severityFrom(alert.severity ?? alert.level, 'medium');
        items.push(baseItem({
          id,
          kind: 'director_alert',
          severity,
          title,
          summary: `Director alert ${alertId ?? 'without a recognised id'} reported ${rawStatus ?? 'without a status'}.`,
          source: ref,
          lifecycle: { applicable: false, stage: 'UNKNOWN', rawStatus, stagesObserved: [], completionVerified: null },
          explanation: explanationOf(alert, 'director_alert', 'UNKNOWN', id),
          impact: impactOf(alert, 'director_alert', 'UNKNOWN'),
          recommendation: recommendationOf(alert, 'director_alert', 'UNKNOWN'),
          evidence: evidenceOf(alert, state, ['id', 'severity', 'level', 'status', 'created_at', 'timestamp']),
          actions: [makeAction(`${id}:director`, 'open_page', 'Open Director', 'READ', true, 'Read-only navigation to the Director surface.', 'Read-only. No command is dispatched.', { pageId: 'director' })],
        }));
      });
    }

    if (sourceInput.key === 'incidents') {
      arrayRows(data, ['incidents', 'items', 'active_incidents', 'results']).slice(0, 20).forEach((row, index) => {
        const incident = record(row);
        if (!incident) return;
        const rawStatus = firstText(incident, ['status', 'state']);
        if (['resolved', 'closed', 'dismissed', 'completed'].includes(String(rawStatus ?? '').toLowerCase())) return;
        const incidentId = firstText(incident, ['id', 'incident_id', 'incidentId']);
        const id = itemId('incident', incidentId, index);
        const title = firstText(incident, ['title', 'message', 'description', 'name']) ?? `Incident ${incidentId ?? index}`;
        const severity = severityFrom(incident.severity, 'high');
        items.push(baseItem({
          id,
          kind: 'incident',
          severity,
          title,
          summary: `Incident ${incidentId ?? 'without a recognised id'} reported ${rawStatus ?? 'without a status'}.`,
          source: ref,
          lifecycle: { applicable: false, stage: 'UNKNOWN', rawStatus, stagesObserved: [], completionVerified: null },
          explanation: explanationOf(incident, 'incident', 'UNKNOWN', id),
          impact: impactOf(incident, 'incident', 'UNKNOWN'),
          recommendation: recommendationOf(incident, 'incident', 'UNKNOWN'),
          evidence: evidenceOf(incident, state, ['id', 'severity', 'status', 'source', 'vector', 'detected_at']),
          actions: [makeAction(`${id}:reliability`, 'open_page', 'Open Reliability & Operations', 'READ', true, 'Read-only navigation to the canonical incident surface.', 'Read-only. No command is dispatched.', { pageId: 'reliability-operations' })],
        }));
      });
    }

    if (sourceInput.key === 'outbox') {
      arrayRows(data, ['items', 'outbox', 'rows', 'results']).slice(0, 24).forEach((row, index) => {
        const outbox = record(row);
        if (!outbox) return;
        const rawStatus = firstText(outbox, ['status', 'state', 'phase']);
        const statusKey = String(rawStatus ?? '').toLowerCase();
        if (!['uncertain', 'reconciliation_required', 'reconciliation', 'failed', 'error'].includes(statusKey)) return;
        const outboxId = firstText(outbox, ['item_id', 'itemId', 'id']);
        const id = itemId('outbox', outboxId, index);
        const stage = mapLifecycleStage(rawStatus);
        const title = firstText(outbox, ['title', 'command', 'command_id', 'name']) ?? `Outbox item ${outboxId ?? index}`;
        items.push(baseItem({
          id,
          kind: 'reconciliation',
          severity: stage === 'UNCERTAIN' ? 'high' : 'medium',
          title,
          summary: `Outbox item ${outboxId ?? 'without a recognised id'} reported ${rawStatus ?? 'an unknown status'}.`,
          source: ref,
          lifecycle: { applicable: true, stage, rawStatus, stagesObserved: stage === 'UNKNOWN' ? [] : [stage], completionVerified: null },
          explanation: explanationOf(outbox, 'reconciliation', stage, id),
          impact: impactOf(outbox, 'reconciliation', stage),
          recommendation: recommendationOf(outbox, 'reconciliation', stage),
          evidence: evidenceOf(outbox, state, ['item_id', 'itemId', 'id', 'status', 'provider', 'attempts', 'error']),
          actions: [makeAction(`${id}:reconcile`, 'open_page', 'Open reconciliation desk', 'READ', true, 'Read-only navigation. Reconciliation requires its own governed evidence and decision.', 'Read-only. No reconciliation command is dispatched.', { pageId: 'reconciliation-desk' })],
        }));
      });
    }

    if (sourceInput.key === 'guardianIssues') {
      arrayRows(data, ['issues', 'items', 'results']).slice(0, 20).forEach((row, index) => {
        const issue = record(row);
        if (!issue) return;
        const rawStatus = firstText(issue, ['status', 'state']);
        if (['resolved', 'closed', 'dismissed'].includes(String(rawStatus ?? '').toLowerCase())) return;
        const issueId = firstText(issue, ['id', 'issue_id', 'issueId']);
        const id = itemId('guardian', issueId, index);
        const title = firstText(issue, ['title', 'message', 'description', 'type']) ?? `Guardian issue ${issueId ?? index}`;
        const severity = severityFrom(issue.severity, 'high');
        items.push(baseItem({
          id,
          kind: 'security',
          severity,
          title,
          summary: `Guardian issue ${issueId ?? 'without a recognised id'} reported ${rawStatus ?? 'without a status'}.`,
          source: ref,
          lifecycle: { applicable: false, stage: 'UNKNOWN', rawStatus, stagesObserved: [], completionVerified: null },
          explanation: explanationOf(issue, 'security', 'UNKNOWN', id),
          impact: impactOf(issue, 'security', 'UNKNOWN'),
          recommendation: recommendationOf(issue, 'security', 'UNKNOWN'),
          evidence: evidenceOf(issue, state, ['id', 'severity', 'status', 'source', 'vector', 'detected_at']),
          actions: [makeAction(`${id}:guardian`, 'open_page', 'Open Guardian', 'READ', true, 'Read-only navigation to the Guardian surface.', 'Read-only. No command is dispatched.', { pageId: 'guardian' })],
        }));
      });
    }
  }

  const situation = input.situation;
  if (situation?.sources) {
    const situationObservedAt = situation.generatedAt ?? null;
    const situationFreshness = freshnessOf(situationObservedAt, now, staleAfterMs);
    const situationRef: AttentionSourceRef = {
      key: 'situation',
      label: 'Command-center situation',
      path: '/command-center/situation',
      observedAt: situationObservedAt,
      state: 'OBSERVED',
      freshness: situationFreshness,
      authority: 'BACKEND',
    };
    Object.entries(situation.sources).forEach(([key, source], index) => {
      if (!source || typeof source !== 'object') return;
      const failed = source.ok !== true
        || ['STALE', 'UNAVAILABLE', 'ERROR'].includes(String(source.state ?? '').toUpperCase())
        || source.dataClass === 'UNAVAILABLE';
      if (!failed) return;
      const stateLabel = String(source.state ?? 'UNAVAILABLE').toUpperCase();
      const id = itemId('evidence', key, index);
      const severity: AttentionSeverity = CRITICAL_SITUATION_SOURCES.has(key) ? 'critical' : 'medium';
      items.push(baseItem({
        id,
        kind: 'evidence',
        severity,
        title: `${key} evidence ${stateLabel}`,
        summary: source.error
          ? `${key}: ${source.error}`
          : `${source.path ?? key} reported ${stateLabel} with data class ${String(source.dataClass ?? 'UNKNOWN')}.`,
        source: {
          key: `situation.${key}`,
          label: key,
          path: source.path ?? '/command-center/situation',
          observedAt: source.observedAt ?? situationObservedAt,
          state: stateLabel === 'ERROR' ? 'ERROR' : stateLabel === 'STALE' ? 'STALE' : 'UNAVAILABLE',
          freshness: situationFreshness,
          authority: 'BACKEND',
        },
        lifecycle: { applicable: false, stage: 'UNKNOWN', rawStatus: stateLabel, stagesObserved: [], completionVerified: null },
        explanation: {
          text: source.error
            ? `The situation aggregate reported an error for ${key}: ${source.error}`
            : `The situation aggregate reported ${key} as ${stateLabel}. Missing or stale evidence is not health.`,
          origin: 'BACKEND',
        },
        impact: {
          text: CRITICAL_SITUATION_SOURCES.has(key)
            ? 'A critical operational source is not currently observable. Do not infer system health from its absence.'
            : 'Operational visibility for this source is reduced. Other sources are not assumed healthy.',
          origin: 'DERIVED',
        },
        recommendation: {
          text: 'Inspect the situation evidence and restore observation. Do not treat the gap as healthy.',
          origin: 'DERIVED',
          advisory: true,
        },
        evidence: {
          state: 'AVAILABLE',
          facts: [
            { label: 'source', value: key },
            { label: 'state', value: stateLabel },
            { label: 'dataClass', value: String(source.dataClass ?? 'UNKNOWN') },
            ...(typeof source.status === 'number' ? [{ label: 'httpStatus', value: String(source.status) }] : []),
            ...(typeof source.latencyMs === 'number' ? [{ label: 'latencyMs', value: String(source.latencyMs) }] : []),
          ],
          refs: source.evidenceFingerprint ? [source.evidenceFingerprint] : [],
        },
        actions: [makeAction(`${id}:situation`, 'open_page', 'Open System Situation', 'READ', true, 'Read-only navigation to the canonical situation surface.', 'Read-only. No command is dispatched.', { pageId: 'system-situation' })],
      }));
    });

    const guardianSource = situation.sources.guardian;
    const guardianData = record(guardianSource?.data);
    if (guardianSource?.ok && guardianData) {
      arrayRows(guardianData, ['issues', 'items', 'results']).slice(0, 12).forEach((row, index) => {
        const issue = record(row);
        if (!issue) return;
        const rawStatus = firstText(issue, ['status', 'state']);
        if (['resolved', 'closed', 'dismissed'].includes(String(rawStatus ?? '').toLowerCase())) return;
        const issueId = firstText(issue, ['id', 'issue_id', 'issueId']);
        const id = itemId('situation-guardian', issueId, index);
        items.push(baseItem({
          id,
          kind: 'security',
          severity: severityFrom(issue.severity, 'high'),
          title: firstText(issue, ['title', 'message', 'description', 'type']) ?? `Guardian issue ${issueId ?? index}`,
          summary: `Guardian issue ${issueId ?? 'without a recognised id'} reported ${rawStatus ?? 'without a status'}.`,
          source: { ...situationRef, key: 'situation.guardian', label: 'Guardian', path: guardianSource.path ?? '/guardian/issues' },
          lifecycle: { applicable: false, stage: 'UNKNOWN', rawStatus, stagesObserved: [], completionVerified: null },
          explanation: explanationOf(issue, 'security', 'UNKNOWN', id),
          impact: impactOf(issue, 'security', 'UNKNOWN'),
          recommendation: recommendationOf(issue, 'security', 'UNKNOWN'),
          evidence: evidenceOf(issue, 'OBSERVED', ['id', 'severity', 'status', 'source', 'vector', 'detected_at']),
          actions: [makeAction(`${id}:guardian`, 'open_page', 'Open Guardian', 'READ', true, 'Read-only navigation to the Guardian surface.', 'Read-only. No command is dispatched.', { pageId: 'guardian' })],
        }));
      });
    }
  }

  const missionControl = record(unwrap(input.missionControl));
  if (missionControl) {
    const missionControlSource = sourceSummaries.find((source) => source.key === 'missionControl');
    const missionControlObservedAt = observedAtOf(missionControl) ?? missionControlSource?.observedAt ?? null;
    const recommendation = record(missionControl.recommendation) ?? missionControl;
    const admission = record(missionControl.admission);
    const recommendationItems = Array.isArray(recommendation.items)
      ? recommendation.items
      : Array.isArray(missionControl.recommendations)
        ? missionControl.recommendations
        : [];
    const missionId = input.missionControlMissionId ?? firstText(missionControl, ['mission_id', 'missionId']);
    recommendationItems.slice(0, 3).forEach((row, index) => {
      const recommendationRow = record(row);
      if (!recommendationRow) return;
      const text = firstText(recommendationRow, ['recommendation', 'text', 'headline', 'action', 'summary']);
      if (!text) return;
      const id = itemId('director-recommendation', missionId ? `${missionId}-${index}` : null, index);
      const admissionRequired = recommendation.admission_required
        ?? missionControl.admission_required
        ?? admission?.mission_admission_approval_required;
      const recommendationIsNotAdmission = recommendation.recommendation_is_not_admission
        ?? missionControl.recommendation_is_not_admission
        ?? admission?.recommendation_is_not_admission;
      items.push(baseItem({
        id,
        kind: 'director_recommendation',
        severity: severityFrom(recommendationRow.severity, 'info'),
        title: firstText(recommendationRow, ['title', 'headline'])
          ?? (missionId ? `Director advisory · ${missionId}` : 'Director advisory recommendation'),
        summary: text,
        source: {
          key: 'missionControl',
          label: 'Director mission control',
          path: missionId ? `/director/missions/${missionId}/control` : '/director/missions/:id/control',
          observedAt: missionControlObservedAt,
          state: missionControlSource?.state ?? 'OBSERVED',
          freshness: freshnessOf(missionControlObservedAt, now, staleAfterMs),
          authority: 'BACKEND',
        },
        lifecycle: { applicable: false, stage: 'UNKNOWN', rawStatus: firstText(recommendation, ['status']), stagesObserved: [], completionVerified: null },
        explanation: {
          text: firstText(recommendationRow, ['rationale', 'explanation', 'reason'])
            ?? 'Advisory recommendation recorded in the Director mission-control projection.',
          origin: firstText(recommendationRow, ['rationale', 'explanation', 'reason']) ? 'BACKEND' : 'DERIVED',
        },
        impact: {
          text: firstText(recommendationRow, ['impact'])
            ?? 'Advisory only. Recommendation is not mission admission or execution authority.',
          origin: firstText(recommendationRow, ['impact']) ? 'BACKEND' : 'DERIVED',
        },
        recommendation: { text, origin: 'BACKEND', advisory: true },
        evidence: {
          state: 'AVAILABLE',
          facts: [
            ...(missionId ? [{ label: 'missionId', value: missionId }] : []),
            ...(recommendationRow.task_id ? [{ label: 'taskId', value: String(recommendationRow.task_id) }] : []),
            ...(recommendationRow.engine_id ? [{ label: 'engineId', value: String(recommendationRow.engine_id) }] : []),
            ...(recommendationRow.confidence !== undefined ? [{ label: 'confidence', value: String(recommendationRow.confidence) }] : []),
            ...(admissionRequired !== undefined ? [{ label: 'admissionRequired', value: String(admissionRequired) }] : []),
            ...(recommendationIsNotAdmission !== undefined ? [{ label: 'recommendationIsNotAdmission', value: String(recommendationIsNotAdmission) }] : []),
          ],
          refs: [],
        },
        actions: [makeAction(`${id}:director`, 'open_page', 'Review in Director', 'READ', true, 'Read-only navigation. Recommendation is not admission.', 'Read-only. No mission is admitted or executed.', { pageId: 'director' })],
      }));
    });
  }

  const deduped = new Map<string, OperationalAttentionItem>();
  for (const item of items) if (!deduped.has(item.id)) deduped.set(item.id, item);
  const sorted = [...deduped.values()].sort((a, b) => {
    const severity = severityRank(a.severity) - severityRank(b.severity);
    if (severity) return severity;
    const stage = stageRank(a.lifecycle.stage) - stageRank(b.lifecycle.stage);
    if (stage) return stage;
    const aTime = a.source.observedAt ? Date.parse(a.source.observedAt) : 0;
    const bTime = b.source.observedAt ? Date.parse(b.source.observedAt) : 0;
    if (aTime !== bTime) return bTime - aTime;
    return a.id.localeCompare(b.id);
  }).slice(0, MAX_ITEMS);

  return {
    schema: 'KDO.OperationalAttention/v1',
    generatedAt: new Date(now).toISOString(),
    items: sorted,
    sources: sourceSummaries,
    counts: {
      total: sorted.length,
      decisions: sorted.filter((item) => item.kind === 'approval' || item.lifecycle.stage === 'AWAITING_APPROVAL').length,
      executing: sorted.filter((item) => ['QUEUED', 'RUNNING', 'VERIFYING'].includes(item.lifecycle.stage)).length,
      evidence: sorted.filter((item) => item.kind === 'evidence' || item.kind === 'reconciliation' || ['FAILED', 'UNCERTAIN'].includes(item.lifecycle.stage)).length,
      director: sorted.filter((item) => item.kind === 'director_alert' || item.kind === 'director_recommendation').length,
      critical: sorted.filter((item) => item.severity === 'critical').length,
    },
    authority: {
      role: input.role,
      commandReady: input.commandReady,
      workspaceId: input.workspaceId,
      canApproveTransactions: attentionRoleRank(input.role) >= attentionRoleRank('admin'),
      canDecideDirectorTasks: attentionRoleRank(input.role) >= attentionRoleRank('operator'),
    },
  };
}

export function attentionSourceSummaryFor(
  projection: OperationalAttentionProjection,
  key: string,
): AttentionSourceSummary | null {
  return projection.sources.find((source) => source.key === key) ?? null;
}

export function attentionItemMatchesFilter(
  item: OperationalAttentionItem,
  filter: 'all' | 'decisions' | 'executing' | 'evidence' | 'director',
): boolean {
  if (filter === 'all') return true;
  if (filter === 'decisions') return item.kind === 'approval' || item.lifecycle.stage === 'AWAITING_APPROVAL';
  if (filter === 'executing') return ['QUEUED', 'RUNNING', 'VERIFYING'].includes(item.lifecycle.stage);
  if (filter === 'evidence') return item.kind === 'evidence' || item.kind === 'reconciliation' || ['FAILED', 'UNCERTAIN'].includes(item.lifecycle.stage);
  return item.kind === 'director_alert' || item.kind === 'director_recommendation';
}

export type { CommandCenterSource };
