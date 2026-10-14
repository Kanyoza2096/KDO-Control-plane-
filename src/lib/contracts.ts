/**
 * Runtime contracts for pure-projector payloads.
 * Soft validation — never invent fields; only accept what backend sends.
 */

export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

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

/** Live dashboard payload from GET /api/v1/dashboard/live */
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
    resources?: {
      cpu_percent?: number;
      memory_percent?: number;
      disk_percent?: number;
    };
    [k: string]: unknown;
  };
  services?: Record<string, { ok?: boolean; healthy?: boolean } | boolean>;
  integration_status?: Array<{ id?: string; platform?: string; healthy?: boolean }>;
  config?: Record<string, unknown>;
  raw: Record<string, unknown>;
}

export function parseLiveDashboard(input: unknown): LiveDashboard | null {
  if (!isRecord(input)) return null;
  const counters = isRecord(input.counters) ? (input.counters as Record<string, number>) : undefined;
  const metrics = isRecord(input.metrics) ? (input.metrics as LiveDashboard['metrics']) : undefined;
  const resources = metrics && isRecord(metrics.resources) ? metrics.resources : isRecord(input.resources) ? (input.resources as any) : undefined;

  return {
    server_time: str(input.server_time) ?? undefined,
    uptime_seconds: num(input.uptime_seconds) ?? undefined,
    api_calls_today:
      num(input.api_calls_today) ?? num(counters?.events_emitted) ?? undefined,
    posts_published:
      num(input.posts_published) ?? num(counters?.posts_today) ?? undefined,
    messages_today:
      num(input.messages_today) ?? num(counters?.messages_today) ?? undefined,
    active_users: num(input.active_users) ?? undefined,
    version: str(input.version) ?? undefined,
    status: str(input.status) ?? undefined,
    counters,
    metrics: metrics
      ? { ...metrics, resources: resources as any }
      : resources
        ? { resources: resources as any }
        : undefined,
    services: isRecord(input.services) ? (input.services as any) : undefined,
    integration_status: Array.isArray(input.integration_status)
      ? (input.integration_status as any)
      : undefined,
    config: isRecord(input.config) ? (input.config as any) : undefined,
    raw: input,
  };
}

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

export const CONTROL_PLANE_VERSION = '2.14.0-elite';

/** Minimal guardian issue row */
export interface GuardianIssue {
  id: string;
  title: string;
  severity: string;
  status: string;
  vector?: string;
  detectedAt?: string;
}

export function parseGuardianIssues(input: unknown): GuardianIssue[] {
  const list = asArray(input, ['issues', 'items', 'data', 'results']);
  return list.map((row, idx) => {
    const r = isRecord(row) ? row : {};
    return {
      id: str(r.id) || String(idx),
      title: str(r.title) || str(r.message) || str(r.description) || 'Issue',
      severity: str(r.severity) || 'medium',
      status: str(r.status) || 'open',
      vector: str(r.vector) || str(r.source) || undefined,
      detectedAt: str(r.detected_at) || str(r.detectedAt) || undefined,
    };
  });
}

export function parseNamedList(input: unknown, nameKeys = ['name', 'title', 'id']): Array<Record<string, unknown>> {
  return asArray(input).map((row) => (isRecord(row) ? row : { value: row }));
}
