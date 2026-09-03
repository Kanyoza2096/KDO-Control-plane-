/**
 * Typed browser-side contract layer for the KCPG control plane.
 * The frontend models KCPG's public contract only; Python-organism details stay
 * behind KCPG and are intentionally absent from these types.
 */

export type KCPGRole = 'viewer' | 'operator' | 'owner' | 'admin';
export type KCPGCommandRisk = 'low' | 'medium' | 'high' | 'safe' | 'caution' | 'dangerous';
export type KCPGCommandPhase = 'queued' | 'executing' | 'verifying' | 'completed' | 'failed' | 'cancelled' | 'retry_pending' | 'stale';

export interface KCPGCommandDescriptor {
  id: string;
  description: string;
  minRole: KCPGRole;
  risk?: KCPGCommandRisk;
  scopes?: string[];
  workspaceRequired?: boolean;
}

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
  type: string;
  ts: string;
  workspaceId?: string;
  correlationId?: string;
  transactionId?: string;
  data: T;
  raw: unknown;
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
  };
}

export function normalizeCommandDispatch(value: unknown): KCPGCommandDispatch | null {
  const r = record(value);
  const command = text(r?.command);
  if (!command) return null;
  const tx = record(r?.transaction);
  const transaction = tx && text(tx.transactionId) && text(tx.commandId) && text(tx.phase)
    ? {
        transactionId: text(tx.transactionId)!, commandId: text(tx.commandId)!,
        requestId: text(tx.requestId), correlationId: text(tx.correlationId),
        idempotencyKey: text(tx.idempotencyKey), actorId: text(tx.actorId),
        workspaceId: text(tx.workspaceId) ?? (tx.workspaceId === null ? null : undefined),
        phase: text(tx.phase) as KCPGCommandPhase,
        risk: text(tx.risk) as KCPGCommandRisk | undefined,
        createdAt: text(tx.createdAt), updatedAt: text(tx.updatedAt),
      }
    : undefined;
  return {
    ok: r?.ok !== false,
    status: typeof r?.status === 'number' ? r.status : undefined,
    command,
    data: r?.data,
    transaction,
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
    raw: r,
  };
}

export function normalizeEvent<T = unknown>(type: string, payload: unknown): KCPGEventEnvelope<T> | null {
  const outer = record(payload);
  if (!outer || !type) return null;
  const nested = record(outer.data);
  const source = nested || outer;
  const correlationId = text(outer.correlation_id) || text(outer.correlationId) || text(source.correlation_id) || text(source.correlationId) || text(outer.request_id) || text(source.request_id);
  const transactionId = text(outer.transaction_id) || text(outer.transactionId) || text(source.transaction_id) || text(source.transactionId) || text(source.command_id) || text(source.commandId);
  const workspaceId = text(outer.workspace_id) || text(outer.workspaceId) || text(source.workspace_id) || text(source.workspaceId);
  const ts = text(outer.ts) || text(outer.timestamp) || text(source.ts) || new Date().toISOString();
  return { type, ts, workspaceId, correlationId, transactionId, data: (outer.data !== undefined ? outer.data : outer) as T, raw: payload };
}
