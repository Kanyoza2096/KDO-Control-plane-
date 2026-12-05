/**
 * P56 — canonical operator run projection.
 *
 * A Run is a read-model identity for a workflow/process execution. It is NOT an
 * execution engine, scheduler, authorization authority, or completion oracle.
 * The authoritative execution path remains KCPG → Action Kernel → durable
 * execution → provider → receipt → verification → reconciliation.
 */
export type RunStatus =
  | 'QUEUED'
  | 'RUNNING'
  | 'PAUSED'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'CANCELLED'
  | 'TIMED_OUT'
  | 'DEGRADED'
  | 'UNKNOWN';

export type RunTruthState = 'OBSERVED' | 'PARTIAL' | 'UNKNOWN' | 'CONFLICTED';

export interface RunStepSummary {
  total?: number;
  completed?: number;
  failed?: number;
  running?: number;
  pending?: number;
}

export interface RunEvidenceSummary {
  receiptObserved: boolean;
  verificationObserved: boolean;
  reconciled: boolean;
  evidenceCount?: number;
}

export interface CanonicalRunRecord {
  schema: 'kdo.run/v1';
  id: string;
  /** Present only when the source explicitly identifies a durable AutomationJob. */
  jobId?: string;
  workflowId?: string;
  workflowName?: string;
  parentRunId?: string;
  correlationId?: string;
  transactionId?: string;
  workspaceId?: string;
  trigger?: string;
  status: RunStatus;
  truth: RunTruthState;
  startedAt?: string;
  endedAt?: string;
  durationMs?: number;
  stepSummary: RunStepSummary;
  evidence: RunEvidenceSummary;
  source: string;
  observedAt?: string;
}

export interface RunCollectionSnapshot {
  schema: 'kdo.run-collection/v1';
  observedAt?: string;
  source: string;
  records: readonly CanonicalRunRecord[];
}

const STATUS_MAP: Record<string, RunStatus> = {
  CREATED: 'QUEUED', QUEUED: 'QUEUED', PENDING: 'QUEUED', RETRY_PENDING: 'QUEUED', SCHEDULED: 'QUEUED',
  RUNNING: 'RUNNING', ACTIVE: 'RUNNING', IN_PROGRESS: 'RUNNING',
  PAUSED: 'PAUSED',
  COMPLETED: 'SUCCEEDED', SUCCESS: 'SUCCEEDED', SUCCEEDED: 'SUCCEEDED', DONE: 'SUCCEEDED',
  FAILED: 'FAILED', ERROR: 'FAILED', FAILURE: 'FAILED',
  CANCELLED: 'CANCELLED', CANCELED: 'CANCELLED',
  TIMEOUT: 'TIMED_OUT', TIMED_OUT: 'TIMED_OUT',
  DEGRADED: 'DEGRADED',
};

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function number(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function bool(value: unknown): boolean {
  return value === true;
}

function normalizeStatus(value: unknown): RunStatus {
  const normalized = String(value ?? '').trim().toUpperCase().replace(/[ -]/g, '_');
  return STATUS_MAP[normalized] || 'UNKNOWN';
}

/** Normalize backend rows without inventing missing execution truth. */
export function normalizeRunRecord(raw: any, index = 0, observedAt?: string): CanonicalRunRecord {
  const id = text(raw?.id) || text(raw?.run_id) || text(raw?.runId) || `run-${index + 1}`;
  const receipt = bool(raw?.receipt_observed) || bool(raw?.receiptObserved) || Boolean(raw?.receipt);
  const verification = bool(raw?.verification_observed) || bool(raw?.verificationObserved) || Boolean(raw?.verification?.evidence?.length);
  const reconciled = bool(raw?.reconciled) || bool(raw?.reconciliation?.verified);
  const explicitTruth = text(raw?.truth)?.toUpperCase();
  const truth: RunTruthState = explicitTruth === 'CONFLICTED'
    ? 'CONFLICTED'
    : explicitTruth === 'PARTIAL'
      ? 'PARTIAL'
      : explicitTruth === 'OBSERVED'
        ? 'OBSERVED'
        : id.startsWith('run-') ? 'UNKNOWN' : 'OBSERVED';

  return {
    schema: 'kdo.run/v1',
    id,
    jobId: text(raw?.job_id),
    workflowId: text(raw?.workflow_id) || text(raw?.workflowId),
    workflowName: text(raw?.workflow_name) || text(raw?.workflowName) || text(raw?.workflow) || text(raw?.name),
    parentRunId: text(raw?.parent_run_id) || text(raw?.parentRunId),
    correlationId: text(raw?.correlation_id) || text(raw?.correlationId),
    transactionId: text(raw?.transaction_id) || text(raw?.transactionId),
    workspaceId: text(raw?.workspace_id) || text(raw?.workspaceId),
    trigger: text(raw?.trigger) || text(raw?.trigger_type) || text(raw?.triggerType),
    status: normalizeStatus(raw?.status ?? raw?.state ?? raw?.phase),
    truth,
    startedAt: text(raw?.started_at) || text(raw?.startedAt),
    endedAt: text(raw?.ended_at) || text(raw?.endedAt) || text(raw?.completed_at) || text(raw?.completedAt),
    durationMs: number(raw?.duration_ms) ?? number(raw?.durationMs),
    stepSummary: {
      total: number(raw?.steps_total) ?? number(raw?.stepsTotal) ?? number(raw?.steps?.total),
      completed: number(raw?.steps_completed) ?? number(raw?.stepsPassed) ?? number(raw?.steps?.completed),
      failed: number(raw?.steps_failed) ?? number(raw?.steps?.failed),
      running: number(raw?.steps_running) ?? number(raw?.steps?.running),
      pending: number(raw?.steps_pending) ?? number(raw?.steps?.pending),
    },
    evidence: {
      receiptObserved: receipt,
      verificationObserved: verification,
      reconciled,
      evidenceCount: number(raw?.evidence_count) ?? number(raw?.evidenceCount),
    },
    source: text(raw?.source) || 'GET /workflow/history',
    observedAt: text(raw?.observed_at) || text(raw?.observedAt) || observedAt,
  };
}

export function normalizeRunCollection(payload: any, observedAt = new Date().toISOString()): RunCollectionSnapshot {
  const rows = Array.isArray(payload)
    ? payload
    : (payload?.runs || payload?.history || payload?.items || payload?.results || payload?.data || payload?.workflows || []);
  const records = Array.isArray(rows) ? rows.map((row, index) => normalizeRunRecord(row, index, observedAt)) : [];
  return { schema: 'kdo.run-collection/v1', observedAt, source: 'GET /workflow/history', records };
}
