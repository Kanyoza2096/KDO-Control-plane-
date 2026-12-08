export type OrganismReadiness = 'CONFIGURED' | 'READY' | 'RUNNING' | 'DEGRADED' | 'FAILED' | 'DISABLED' | 'UNKNOWN';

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
 * Derive readiness only from explicit backend fields. A payload without a
 * readiness field is UNKNOWN; enabled/configured is never promoted to READY.
 */
export function deriveReadiness(payload: unknown): OrganismObservation {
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
    if (RUNNING.has(normalized)) return { state: 'RUNNING', reason, activity, observedAt, evidenceKeys };
    if (READY.has(normalized)) return { state: 'READY', reason, activity, observedAt, evidenceKeys };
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
  if (state === 'READY' || state === 'RUNNING') return 'border-emerald-400/25 bg-emerald-400/[0.05] text-emerald-200';
  if (state === 'DEGRADED' || state === 'CONFIGURED') return 'border-amber-400/25 bg-amber-400/[0.05] text-amber-200';
  if (state === 'FAILED') return 'border-rose-400/25 bg-rose-400/[0.05] text-rose-200';
  if (state === 'DISABLED') return 'border-slate-500/35 bg-slate-500/[0.05] text-slate-300';
  return 'border-slate-600/40 bg-slate-500/[0.05] text-slate-300';
}
