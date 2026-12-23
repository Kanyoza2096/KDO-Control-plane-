/**
 * Typed browser-side contract layer for the KCPG control plane.
 * The frontend models KCPG's public contract only; Python-organism details stay
 * behind KCPG and are intentionally absent from these types.
 */

export type KCPGRole = 'viewer' | 'operator' | 'owner' | 'admin';
export type KCPGCommandRisk = 'low' | 'medium' | 'high' | 'safe' | 'caution' | 'dangerous';
export type KCPGCommandPhase = 'queued' | 'executing' | 'verifying' | 'completed' | 'failed' | 'cancelled' | 'uncertain' | 'retry_pending' | 'stale';

export interface KCPGCommandDescriptor {
  id: string;
  description: string;
  minRole: KCPGRole;
  risk?: KCPGCommandRisk;
  scopes?: string[];
  workspaceRequired?: boolean;
  /** Optional live lifecycle/evidence fields; absence is UNKNOWN, never ACTIVE. */
  lifecycle?: 'NOT_BOUND' | 'BOUND' | 'CERTIFIED' | 'ACTIVE' | 'DEGRADED' | 'REVOKED' | 'UNKNOWN';
  observedAt?: string;
  evidence?: string[];
}

export const TERMINAL_COMMAND_PHASES: KCPGCommandPhase[] = ['completed', 'failed', 'cancelled'];

export interface KCPGCommandTransaction {
  transactionId: string;
  commandId: string;
  requestId?: string;
  correlationId?: string;
  idempotencyKey?: string;
  actorId?: string;
  workspaceId?: string | null;
  phase: KCPGCommandPhase;
  risk?: KCPGCommandRisk;
  createdAt?: string;
  updatedAt?: string;
  verification?: {
    outcome?: 'confirmed' | 'not_confirmed';
    verifiedAt?: string;
    evidence?: string[];
  };
}

export function isTerminalCommandPhase(phase: KCPGCommandPhase | string | undefined): boolean {
  return Boolean(phase && TERMINAL_COMMAND_PHASES.includes(phase as KCPGCommandPhase));
}

/** Preserve transport uncertainty instead of presenting it as a backend rejection. */
export function isUncertainCommandDispatch(value: unknown): boolean {
  const root = record(value);
  if (!root) return false;
  const data = record(root.data);
  const transaction = record(root.transaction) || record(data?.transaction);
  const phase = text(transaction?.phase) || text(transaction?.status) || text(transaction?.lifecycle);
  return root.uncertain === true || String(phase || '').toLowerCase() === 'uncertain' || Number(root.status) === 202;
}

export function normalizeCommandTransaction(value: unknown): KCPGCommandTransaction | null {
  const tx = record(value);
  if (!tx) return null;
  const transactionId = text(tx.transactionId) || text(tx.transaction_id) || text(tx.id);
  const commandId = text(tx.commandId) || text(tx.command_id) || text(tx.command);
  const phase = text(tx.phase) || text(tx.status) || text(tx.lifecycle);
  if (!transactionId || !commandId || !phase) return null;
  const verification = record(tx.verification);
  return {
    transactionId, commandId,
    requestId: text(tx.requestId) || text(tx.request_id),
    correlationId: text(tx.correlationId) || text(tx.correlation_id),
    idempotencyKey: text(tx.idempotencyKey) || text(tx.idempotency_key),
    actorId: text(tx.actorId) || text(tx.actor_id),
    workspaceId: text(tx.workspaceId) || text(tx.workspace_id) || (tx.workspaceId === null || tx.workspace_id === null ? null : undefined),
    phase: phase as KCPGCommandPhase,
    risk: text(tx.risk) as KCPGCommandRisk | undefined,
    createdAt: text(tx.createdAt) || text(tx.created_at),
    updatedAt: text(tx.updatedAt) || text(tx.updated_at),
    verification: verification ? {
      outcome: (text(verification.outcome) === 'confirmed' ? 'confirmed' : text(verification.outcome) === 'not_confirmed' ? 'not_confirmed' : undefined),
      verifiedAt: text(verification.verifiedAt) || text(verification.verified_at),
      evidence: Array.isArray(verification.evidence) ? verification.evidence.filter((v): v is string => typeof v === 'string') : undefined,
    } : undefined,
  };
}

export interface KCPGCommandDispatch {
  ok: boolean;
  status?: number;
  command: string;
  data?: unknown;
  transaction?: KCPGCommandTransaction;
  replay?: boolean;
  verification?: {
    required?: boolean;
    status?: 'awaiting_correlated_event' | 'verified' | 'not_supported';
  };
  observability?: { eventPublished?: boolean };
}

export interface KCPGEventEnvelope<T = unknown> {
  id?: string;
  type: string;
  ts?: string;
  workspaceId?: string;
  correlationId?: string;
  transactionId?: string;
  data?: T;
  raw: unknown;
}


export type GovernedActionStatus = 'queued' | 'executing' | 'verifying' | 'completed' | 'failed' | 'cancelled' | 'uncertain' | 'approval_required' | 'pending' | 'processing' | 'succeeded' | 'reconciliation_required';

export interface GovernedActionTransaction {
  transactionId: string;
  commandId: string;
  phase: KCPGCommandPhase | string;
  risk?: KCPGCommandRisk | string;
  workspaceId?: string | null;
  actorId?: string;
  correlationId?: string;
  createdAt?: string;
  updatedAt?: string;
  verification?: {
    actionIntentId?: string;
    actionStatus?: GovernedActionStatus | string | null;
    outcome?: string;
    evidence?: unknown[];
  };
  raw: Record<string, unknown>;
}

export function normalizeGovernedActionTransaction(value: unknown): GovernedActionTransaction | null {
  const r = record(value);
  if (!r) return null;
  const transactionId = text(r.transactionId) || text(r.transaction_id) || text(r.id);
  const commandId = text(r.commandId) || text(r.command_id) || text(r.command);
  const phase = text(r.phase) || text(r.status) || text(r.lifecycle);
  if (!transactionId || !commandId || !phase) return null;
  const verification = record(r.verification);
  return {
    transactionId, commandId, phase,
    risk: text(r.risk),
    workspaceId: text(r.workspaceId) || text(r.workspace_id) || (r.workspaceId === null || r.workspace_id === null ? null : undefined),
    actorId: text(r.actorId) || text(r.actor_id),
    correlationId: text(r.correlationId) || text(r.correlation_id),
    createdAt: text(r.createdAt) || text(r.created_at),
    updatedAt: text(r.updatedAt) || text(r.updated_at),
    verification: verification ? {
      actionIntentId: text(verification.actionIntentId) || text(verification.action_intent_id),
      actionStatus: text(verification.actionStatus) || text(verification.action_status),
      outcome: text(verification.outcome),
      evidence: Array.isArray(verification.evidence) ? verification.evidence : undefined,
    } : undefined,
    raw: r,
  };
}

export interface KCPGResource<TSpec = unknown, TStatus = unknown> {
  apiVersion: string;
  kind: string;
  id: string;
  workspaceId: string;
  spec: TSpec;
  status: TStatus;
  reconciliation?: {
    phase: string;
    generation: number;
    observedGeneration: number;
    lastReconcileAt?: string;
    lastSuccessAt?: string;
  };
  provenance: {
    source: string;
    observedAt: string;
    freshnessMs: number;
    confidence: number;
    evidence: string[];
  };
}

export interface KCPGJobSummary {
  id: string;
  status: string;
  name?: string;
  workflow?: string;
  workspaceId?: string;
  brandId?: string;
  createdAt?: string;
  updatedAt?: string;
  raw: Record<string, unknown>;
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' ? value as Record<string, unknown> : null;
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.length <= 512 ? value : undefined;
}

export function normalizeCommandDescriptor(value: unknown): KCPGCommandDescriptor | null {
  const r = record(value);
  const id = text(r?.id);
  const description = text(r?.description);
  const minRole = text(r?.minRole) as KCPGRole | undefined;
  if (!id || !description || !minRole || !['viewer', 'operator', 'owner', 'admin'].includes(minRole)) return null;
  return {
    id,
    description,
    minRole,
    risk: text(r?.risk) as KCPGCommandRisk | undefined,
    scopes: Array.isArray(r?.scopes) ? r.scopes.filter((s): s is string => typeof s === 'string' && s.length <= 128) : undefined,
    workspaceRequired: typeof r?.workspaceRequired === 'boolean' ? r.workspaceRequired : undefined,
    lifecycle: text(r?.lifecycle || r?.status || r?.bindingStatus || r?.binding_status) as KCPGCommandDescriptor['lifecycle'] | undefined,
    observedAt: text(r?.observedAt) || text(r?.observed_at),
    evidence: Array.isArray(r?.evidence) ? r.evidence.filter((v): v is string => typeof v === 'string' && v.length <= 2048) : undefined,
  };
}

export function normalizeCommandDispatch(value: unknown): KCPGCommandDispatch | null {
  const r = record(value);
  const command = text(r?.command);
  if (!command) return null;
  const transaction = normalizeCommandTransaction(r?.transaction);
  return {
    ok: r?.ok !== false,
    status: typeof r?.status === 'number' ? r.status : undefined,
    command,
    data: r?.data,
    transaction: transaction ?? undefined,
    replay: r?.replay === true,
    verification: record(r?.verification) ? {
      required: (r!.verification as Record<string, unknown>).required === true,
      status: (() => {
          const status = text((r!.verification as Record<string, unknown>).status);
          if (status === 'verified') return 'verified' as const;
          if (status === 'failed') return 'not_supported' as const;
          return 'awaiting_correlated_event' as const;
        })(),
    } : undefined,
    observability: record(r?.observability) ? { eventPublished: (r!.observability as Record<string, unknown>).eventPublished === true } : undefined,
  };
}

export function normalizeJob(value: unknown): KCPGJobSummary | null {
  const r = record(value);
  const id = text(r?.id) || text(r?.job_id) || text(r?.jobId);
  if (!id) return null;
  return {
    id,
    status: text(r?.status) || 'unknown',
    name: text(r?.name), workflow: text(r?.workflow) || text(r?.workflow_name),
    workspaceId: text(r?.workspace_id) || text(r?.workspaceId),
    brandId: text(r?.brand_id) || text(r?.brandId),
    createdAt: text(r?.created_at) || text(r?.createdAt),
    updatedAt: text(r?.updated_at) || text(r?.updatedAt),
    raw: r ?? {},
  };
}

export function normalizeEvent<T = unknown>(type: string, payload: unknown): KCPGEventEnvelope<T> | null {
  const outer = record(payload);
  if (!outer || !type) return null;
  const nested = record(outer.data);
  const source = nested || outer;
  const id = text(outer.event_id) || text(outer.eventId) || text(outer.id) || text(source.event_id) || text(source.eventId);
  const correlationId = text(outer.correlation_id) || text(outer.correlationId) || text(source.correlation_id) || text(source.correlationId) || text(outer.request_id) || text(source.request_id);
  const transactionId = text(outer.transaction_id) || text(outer.transactionId) || text(source.transaction_id) || text(source.transactionId) || text(source.command_id) || text(source.commandId);
  const workspaceId = text(outer.workspace_id) || text(outer.workspaceId) || text(source.workspace_id) || text(source.workspaceId);
  const ts = text(outer.ts) || text(outer.timestamp) || text(source.ts) || new Date().toISOString();
  return { id, type, ts, workspaceId, correlationId, transactionId, data: (outer.data !== undefined ? outer.data : outer) as T, raw: payload };
}
