/**
 * Typed results and soft parsers for verified KDO read contracts.
 *
 * Shapes are copied from the reviewed KDO control-plane projector
 * (src/lib/contracts.ts). Parsers never invent values: absent or malformed
 * fields become undefined and the UI renders them as unknown.
 */

export type AdapterStatus = 'connected' | 'not_connected' | 'unauthorized' | 'error' | 'disabled';

export type AdapterResult<T> =
  | { status: 'connected'; data: T; source: string; observedAt: string }
  | { status: 'not_connected'; reason: string; source?: string }
  | { status: 'unauthorized'; reason: string; source?: string }
  | { status: 'error'; reason: string; source?: string; httpStatus?: number };

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function asArray(v: unknown, keys: string[] = ['items', 'data', 'results', 'records']): unknown[] {
  if (Array.isArray(v)) return v;
  if (isRecord(v)) {
    for (const k of keys) {
      if (Array.isArray(v[k])) return v[k] as unknown[];
    }
  }
  return [];
}

export function num(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return null;
}

export function str(v: unknown): string | null {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return null;
}

export function bool(v: unknown): boolean | null {
  if (typeof v === 'boolean') return v;
  return null;
}

/** GET /api/v1/dashboard/live */
export interface LiveDashboard {
  server_time?: string;
  uptime_seconds?: number;
  api_calls_today?: number;
  posts_published?: number;
  messages_today?: number;
  active_users?: number;
  version?: string;
  status?: string;
  counters?: Record<string, number>;
  metrics?: {
    resources?: { cpu_percent?: number; memory_percent?: number; disk_percent?: number };
    [k: string]: unknown;
  };
  services?: Record<string, { ok?: boolean; healthy?: boolean } | boolean>;
  integration_status?: Array<{ id?: string; platform?: string; healthy?: boolean }>;
  raw: Record<string, unknown>;
}

export function parseLiveDashboard(input: unknown): LiveDashboard | null {
  if (!isRecord(input)) return null;
  const counters = isRecord(input.counters) ? (input.counters as Record<string, number>) : undefined;
  const metrics = isRecord(input.metrics) ? (input.metrics as LiveDashboard['metrics']) : undefined;
  const resources = metrics && isRecord(metrics.resources)
    ? metrics.resources
    : isRecord(input.resources) ? (input.resources as any) : undefined;

  return {
    server_time: str(input.server_time) ?? undefined,
    uptime_seconds: num(input.uptime_seconds) ?? undefined,
    api_calls_today: num(input.api_calls_today) ?? num(counters?.events_emitted) ?? undefined,
    posts_published: num(input.posts_published) ?? num(counters?.posts_today) ?? undefined,
    messages_today: num(input.messages_today) ?? num(counters?.messages_today) ?? undefined,
    active_users: num(input.active_users) ?? undefined,
    version: str(input.version) ?? undefined,
    status: str(input.status) ?? undefined,
    counters,
    metrics: metrics
      ? { ...metrics, resources: resources as any }
      : resources ? { resources: resources as any } : undefined,
    services: isRecord(input.services) ? (input.services as any) : undefined,
    integration_status: Array.isArray(input.integration_status) ? (input.integration_status as any) : undefined,
    raw: input,
  };
}

/** GET /api/v1/health/deep */
export interface HealthDeep {
  status?: string;
  version?: string;
  services?: Record<string, unknown>;
  services_healthy?: number;
  services_total?: number;
  uptime_seconds?: number;
  raw: Record<string, unknown>;
}

export function parseHealthDeep(input: unknown): HealthDeep | null {
  if (!isRecord(input)) return null;
  return {
    status: str(input.status) ?? undefined,
    version: str(input.version) ?? undefined,
    services: isRecord(input.services) ? input.services : undefined,
    services_healthy: num(input.services_healthy) ?? undefined,
    services_total: num(input.services_total) ?? undefined,
    uptime_seconds: num(input.uptime_seconds) ?? undefined,
    raw: input,
  };
}

/** GET /api/v1/system/health */
export interface SystemHealth {
  status?: string;
  version?: string;
  uptime_seconds?: number;
  services?: Record<string, unknown>;
  raw: Record<string, unknown>;
}

export function parseSystemHealth(input: unknown): SystemHealth | null {
  if (!isRecord(input)) return null;
  return {
    status: str(input.status) ?? str(input.health) ?? undefined,
    version: str(input.version) ?? undefined,
    uptime_seconds: num(input.uptime_seconds) ?? undefined,
    services: isRecord(input.services) ? input.services : undefined,
    raw: input,
  };
}

/**
 * Shape-agnostic summary of a read-model. We only report what is actually
 * present: top-level keys and array lengths. No derived metrics.
 */
export interface ReadModelSummary {
  keys: string[];
  arrayLengths: Record<string, number>;
  raw: Record<string, unknown>;
}

export function summarizeReadModel(input: unknown): ReadModelSummary | null {
  if (!isRecord(input)) return null;
  const keys = Object.keys(input).sort();
  const arrayLengths: Record<string, number> = {};
  for (const key of keys) {
    const value = input[key];
    if (Array.isArray(value)) arrayLengths[key] = value.length;
  }
  return { keys, arrayLengths, raw: input };
}

/** GET /api/v1/commands — registry shape is not normalised upstream. */
export interface CommandRegistrySummary {
  count: number | null;
  sampleIds: string[];
  raw: unknown;
}

export function summarizeCommandRegistry(input: unknown): CommandRegistrySummary {
  const list = asArray(input, ['commands', 'items', 'data', 'results']);
  // A bare object with no recognised list key is not evidence of zero
  // commands. Only report a count when the response actually contains a list.
  const hasList = Array.isArray(input)
    || (isRecord(input) && ['commands', 'items', 'data', 'results'].some((k) => Array.isArray(input[k])));
  const sampleIds: string[] = [];
  for (const row of list.slice(0, 12)) {
    if (isRecord(row)) {
      const id = str(row.id) ?? str(row.command_id) ?? str(row.commandId) ?? str(row.name);
      if (id) sampleIds.push(id);
    } else if (typeof row === 'string') {
      sampleIds.push(row);
    }
  }
  return { count: hasList ? list.length : null, sampleIds, raw: input };
}
