import { classifyFreshness } from './frontendResilience';

export type OrganismReadiness = 'CONFIGURED' | 'READY' | 'RUNNING' | 'STALE' | 'DEGRADED' | 'FAILED' | 'DISABLED' | 'UNAVAILABLE' | 'UNKNOWN';

export interface OrganismActivity {
  label: string;
  value: number;
}

export interface OrganismObservation {
  state: OrganismReadiness;
  reason: string;
  activity: OrganismActivity[];
  observedAt: string | null;
  evidenceKeys: string[];
}

export interface ObservationOptions {
  now?: number;
  maxAgeMs?: number;
}

const READY = new Set(['healthy', 'ready', 'operational', 'nominal', 'online', 'ok', 'available', 'up']);
const RUNNING = new Set(['running', 'active', 'executing', 'processing', 'in_progress', 'started']);
const DEGRADED = new Set(['degraded', 'warning', 'warn', 'partial', 'impaired']);
const FAILED = new Set(['failed', 'failure', 'error', 'critical', 'offline', 'down', 'unhealthy', 'blocked']);
const DISABLED = new Set(['disabled', 'paused', 'stopped', 'inactive', 'off']);
const CONFIGURED = new Set(['configured', 'installed', 'registered', 'bound', 'certified']);

const ACTIVITY_KEYS: Array<[string, string]> = [
  ['active_tasks', 'active tasks'],
  ['activeTasks', 'active tasks'],
  ['queue_depth', 'queue depth'],
  ['queueDepth', 'queue depth'],
  ['pending', 'pending'],
  ['pending_approvals', 'pending approvals'],
  ['issues', 'issues'],
  ['incidents', 'incidents'],
  ['engines', 'engines'],
  ['engine_count', 'engines'],
  ['decisions', 'decisions'],
  ['members', 'members'],
  ['profiles', 'profiles'],
  ['agents', 'agents'],
  ['tools', 'tools'],
  ['connected', 'connected'],
  ['running', 'running'],
  ['workers', 'workers'],
  ['count', 'records'],
  ['total', 'records'],
];

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function nested(payload: Record<string, unknown>): Record<string, unknown>[] {
  const levels: Record<string, unknown>[] = [payload];
  for (const key of ['data', 'status', 'health', 'summary', 'state']) {
    const value = record(payload[key]);
    if (value) levels.push(value);
  }
  return levels;
}

function firstField(payload: Record<string, unknown>, keys: string[]): { key: string; value: string } | null {
  for (const level of nested(payload)) {
    for (const key of keys) {
      const value = text(level[key]);
      if (value) return { key, value };
    }
  }
  return null;
}

function firstBoolean(payload: Record<string, unknown>, keys: string[]): { key: string; value: boolean } | null {
  for (const level of nested(payload)) {
    for (const key of keys) {
      if (typeof level[key] === 'boolean') return { key, value: level[key] as boolean };
    }
  }
  return null;
}

function activityFrom(payload: Record<string, unknown>): OrganismActivity[] {
  const seen = new Set<string>();
  const activity: OrganismActivity[] = [];
  for (const level of nested(payload)) {
    for (const [key, label] of ACTIVITY_KEYS) {
      const value = level[key];
      if (typeof value === 'number' && Number.isFinite(value) && !seen.has(label)) {
        seen.add(label);
        activity.push({ label, value });
      }
    }
    for (const [key, label] of [['profiles', 'profiles'], ['agents', 'agents'], ['tools', 'tools'], ['members', 'members'], ['items', 'records'], ['results', 'records']] as Array<[string, string]>) {
      const value = level[key];
      if (Array.isArray(value) && !seen.has(label)) {
        seen.add(label);
        activity.push({ label, value: value.length });
      }
    }
  }
  return activity.slice(0, 5);
}

function observedAtFrom(payload: Record<string, unknown>): string | null {
  for (const level of nested(payload)) {
    for (const key of ['observedAt', 'observed_at', 'generatedAt', 'generated_at', 'timestamp', 'updatedAt', 'updated_at']) {
      const value = text(level[key]);
      if (value) return value;
    }
  }
  return null;
}

/**
 * Positive readiness states are only current if the backend supplied a valid
 * observation time inside the existing freshness budget. A missing or invalid
 * time is UNKNOWN; an old time is STALE. Neither is green.
 */
function finalizePositive(
  state: OrganismReadiness,
  reason: string,
  activity: OrganismActivity[],
  observedAt: string | null,
  evidenceKeys: string[],
  options?: ObservationOptions,
): OrganismObservation {
  if (state !== 'READY' && state !== 'RUNNING') {
    return { state, reason, activity, observedAt, evidenceKeys };
  }
  if (!observedAt) {
    return {
      state: 'UNKNOWN',
      reason: `${reason} No observation time was reported, so freshness cannot be verified.`,
      activity,
      observedAt,
      evidenceKeys,
    };
  }
  const observedMs = Date.parse(observedAt);
  if (!Number.isFinite(observedMs)) {
    return {
      state: 'UNKNOWN',
      reason: `${reason} Observation time ${observedAt} is invalid, so freshness cannot be verified.`,
      activity,
      observedAt,
      evidenceKeys,
    };
  }
  const now = options?.now ?? Date.now();
  const freshness = options?.maxAgeMs === undefined
    ? classifyFreshness(observedMs, now)
    : classifyFreshness(observedMs, now, options.maxAgeMs);
  if (freshness === 'stale') {
    return {
      state: 'STALE',
      reason: `${reason} Observation is older than the existing freshness budget, so readiness is not current.`,
      activity,
      observedAt,
      evidenceKeys,
    };
  }
  if (freshness === 'unknown') {
    return {
      state: 'UNKNOWN',
      reason: `${reason} Freshness could not be classified.`,
      activity,
      observedAt,
      evidenceKeys,
    };
  }
  return { state, reason, activity, observedAt, evidenceKeys };
}

/**
 * Derive readiness only from explicit backend fields. A payload without a
 * readiness field is UNKNOWN; enabled/configured is never promoted to READY.
 */
export function deriveReadiness(payload: unknown, options?: ObservationOptions): OrganismObservation {
  if (Array.isArray(payload)) {
    return {
      state: 'UNKNOWN',
      reason: 'A collection was observed without a readiness field. Collection size is not health.',
      activity: [{ label: 'records', value: payload.length }],
      observedAt: null,
      evidenceKeys: [],
    };
  }
  const data = record(payload);
  if (!data) {
    return { state: 'UNKNOWN', reason: 'No payload was observed. Absence is not readiness.', activity: [], observedAt: null, evidenceKeys: [] };
  }
  if (data.ok === false || text(data.error)) {
    return {
      state: 'FAILED',
      reason: text(data.error) ? `Source reported an error: ${text(data.error)}` : 'Source reported ok=false.',
      activity: activityFrom(data),
      observedAt: observedAtFrom(data),
      evidenceKeys: Object.keys(data).slice(0, 10),
    };
  }

  const activity = activityFrom(data);
  const observedAt = observedAtFrom(data);
  const evidenceKeys = Object.keys(data).slice(0, 10);
  const disabled = firstBoolean(data, ['disabled', 'isDisabled']);
  if (disabled?.value === true) {
    return { state: 'DISABLED', reason: `Explicit ${disabled.key}=true.`, activity, observedAt, evidenceKeys };
  }
  const enabled = firstBoolean(data, ['enabled', 'isEnabled']);
  if (enabled?.value === false) {
    return { state: 'DISABLED', reason: `Explicit ${enabled.key}=false.`, activity, observedAt, evidenceKeys };
  }

  const stateField = firstField(data, ['readiness', 'status', 'state', 'health', 'lifecycle', 'mode']);
  if (stateField) {
    const normalized = stateField.value.toLowerCase();
    const reason = `${stateField.key}=${stateField.value}`;
    if (FAILED.has(normalized)) return { state: 'FAILED', reason, activity, observedAt, evidenceKeys };
    if (DEGRADED.has(normalized)) return { state: 'DEGRADED', reason, activity, observedAt, evidenceKeys };
    if (RUNNING.has(normalized)) return finalizePositive('RUNNING', reason, activity, observedAt, evidenceKeys, options);
    if (READY.has(normalized)) return finalizePositive('READY', reason, activity, observedAt, evidenceKeys, options);
    if (DISABLED.has(normalized)) return { state: 'DISABLED', reason, activity, observedAt, evidenceKeys };
    if (CONFIGURED.has(normalized)) return { state: 'CONFIGURED', reason, activity, observedAt, evidenceKeys };
    return { state: 'UNKNOWN', reason: `${stateField.key}=${stateField.value} is not a recognized readiness state.`, activity, observedAt, evidenceKeys };
  }

  if (enabled?.value === true) {
    return { state: 'CONFIGURED', reason: 'Explicit enabled=true without an observed readiness field. Configuration is not readiness.', activity, observedAt, evidenceKeys };
  }

  return { state: 'UNKNOWN', reason: 'Payload was observed without a readiness field. Configuration is not readiness.', activity, observedAt, evidenceKeys };
}

export function readinessTone(state: OrganismReadiness): string {
  if (state === 'READY') return 'border-emerald-400/25 bg-emerald-400/[0.05] text-emerald-200';
  if (state === 'RUNNING') return 'border-cyan-400/25 bg-cyan-400/[0.05] text-cyan-200';
  if (state === 'DEGRADED' || state === 'CONFIGURED' || state === 'STALE') return 'border-amber-400/25 bg-amber-400/[0.05] text-amber-200';
  if (state === 'FAILED') return 'border-rose-400/25 bg-rose-400/[0.05] text-rose-200';
  if (state === 'UNAVAILABLE') return 'border-rose-400/20 bg-slate-500/[0.04] text-rose-200';
  if (state === 'DISABLED') return 'border-slate-500/35 bg-slate-500/[0.05] text-slate-300';
  return 'border-slate-600/40 bg-slate-500/[0.05] text-slate-300';
}

/**
 * Coordinates workspace-scoped observations. It prevents overlapping polls,
 * rejects out-of-order responses, and invalidates every in-flight read when the
 * authoritative workspace changes. It is deliberately transport-agnostic.
 */
export class ObservationCoordinator {
  private sequence = new ObservationSequence();
  private workspaceId: string | null = null;
  private inFlight = false;

  switchWorkspace(workspaceId: string | null): void {
    this.workspaceId = workspaceId;
    this.inFlight = false;
    this.sequence.invalidate();
  }

  begin(workspaceId: string): ObservationToken | null {
    if (this.inFlight) return null;
    if (this.workspaceId !== workspaceId) return null;
    this.inFlight = true;
    return this.sequence.begin(workspaceId);
  }

  canPublish(token: ObservationToken, workspaceId: string): boolean {
    return this.workspaceId === workspaceId && this.sequence.isCurrent(token, workspaceId);
  }

  finish(token: ObservationToken, workspaceId: string): void {
    if (this.canPublish(token, workspaceId)) this.inFlight = false;
  }

  reset(): void {
    this.inFlight = false;
    this.sequence.invalidate();
  }

  get busy(): boolean {
    return this.inFlight;
  }
}

export interface ObservationToken {
  id: number;
  workspaceId: string;
}

/**
 * Guards asynchronous reads against overlap and workspace changes. Only the
 * newest token for the current workspace may publish an observation.
 */
export class ObservationSequence {
  private current = 0;

  begin(workspaceId: string): ObservationToken {
    this.current += 1;
    return { id: this.current, workspaceId };
  }

  isCurrent(token: ObservationToken, workspaceId: string): boolean {
    return token.id === this.current && token.workspaceId === workspaceId;
  }

  invalidate(): void {
    this.current += 1;
  }
}
