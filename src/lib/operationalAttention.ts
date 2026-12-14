/**
 * KDO operational attention view model.
 *
 * Passive → Interactive → Ambient is a projection rule, not a new authority
 * plane. This module holds the shared types and pure predicates consumed by
 * the Operational Attention panel. Canonical backend payloads are parsed and
 * mapped in `operationalAttentionContract.ts`; nothing here reads the network,
 * dispatches a command, infers execution success or invents confidence.
 *
 * Text origins are explicit:
 * - BACKEND  the text was present in the authoritative response
 * - DERIVED  the text is a deterministic, factual next step assembled from the
 *            observed lifecycle; it is not Director intelligence
 */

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

/** Canonical backend freshness states are preserved; nothing is re-graded. */
export type AttentionFreshness = 'FRESH' | 'AGING' | 'STALE' | 'EXPIRED' | 'UNKNOWN';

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
  decisionId?: string;
  intentId?: string;
  referenceTable?: string;
  referenceId?: string;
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
  /** Authoritative record path, for example `decisions/d-1`. */
  path: string;
  observedAt: string | null;
  state: AttentionSourceState;
  freshness: AttentionFreshness;
  /** The backend-declared authority; projected, never re-authored. */
  authority: string;
  system?: string;
  referenceTable?: string;
  referenceId?: string;
  fingerprint?: string;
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
  /** Canonical backend declarations, projected verbatim for display. */
  advisoryOnly: boolean;
  actionAuthorityGranted: false;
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
  /** The canonical read model declares read-only, advisory-only authority. */
  readOnly: true;
  actionAuthorityGranted: false;
  advisoryOnly: boolean;
}

export interface AttentionPaginationState {
  limit: number;
  returned: number;
  hasMore: boolean;
  nextCursor: string | null;
  totalObserved: number;
  filters: { kind: string[]; severity: string[]; status: string[] };
}

export interface AttentionProvenance {
  source: string;
  authority: string;
  dataClass: string;
  observedAt: string | null;
  evidenceFingerprint: string | null;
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
  pagination: AttentionPaginationState | null;
  provenance: AttentionProvenance | null;
}

const ROLE_RANK: Record<string, number> = { viewer: 10, operator: 20, admin: 30, owner: 40 };
export function attentionRoleRank(role: string): number {
  return ROLE_RANK[String(role || '').toLowerCase()] || 0;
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

export function makeAttentionAction(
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
