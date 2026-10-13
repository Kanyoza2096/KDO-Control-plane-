/**
 * Observability / Truth Layer helpers.
 * Control plane must never convert UNKNOWN → HEALTHY.
 */
import type {
  DataSource,
  HealthStatus,
  ObservedMetric,
  TelemetryLinkState,
  TopologySnapshot,
} from '../types';
import { effectiveStatus, isStale, makeObserved, makeUnknown } from '../types';

export { makeObserved, makeUnknown, isStale, effectiveStatus };

const DEFAULT_STALE_MS = 30_000;

/** Map raw backend status strings into canonical HealthStatus */
export function normalizeHealth(raw: unknown): HealthStatus {
  if (raw == null) return 'unknown';
  const s = String(raw).toLowerCase().trim();
  if (['healthy', 'ok', 'operational', 'nominal', 'up', 'active', 'running', 'alive'].includes(s)) return 'healthy';
  if (['degraded', 'partial'].includes(s)) return 'degraded';
  if (['warning', 'warn', 'elevated'].includes(s)) return 'warning';
  if (['unhealthy', 'down', 'error', 'failed'].includes(s)) return 'unhealthy';
  if (['critical', 'severe'].includes(s)) return 'critical';
  if (['offline', 'unavailable', 'disconnected'].includes(s)) return 'offline';
  if (['stale', 'timeout'].includes(s)) return 'stale';
  if (['unknown', 'none', 'n/a', '—', '-'].includes(s)) return 'unknown';
  return 'unknown';
}

/** Derive telemetry link state from connection + last observation */
export function deriveTelemetryLink(opts: {
  isConnected: boolean;
  isUsingLiveBackendData: boolean;
  lastSyncAt: string | null;
  staleAfterMs?: number;
  forceDemo?: boolean;
}): TelemetryLinkState {
  if (opts.forceDemo) return 'unknown';
  if (!opts.isConnected && !opts.isUsingLiveBackendData) return 'disconnected';
  if (!opts.lastSyncAt) return opts.isUsingLiveBackendData ? 'live' : 'unknown';
  const age = Date.now() - new Date(opts.lastSyncAt).getTime();
  const staleMs = opts.staleAfterMs ?? DEFAULT_STALE_MS;
  if (age > staleMs * 3) return 'disconnected';
  if (age > staleMs) return 'stale';
  if (!opts.isConnected) return 'degraded';
  return 'live';
}

/** Human label for link state */
export function telemetryLabel(state: TelemetryLinkState): string {
  switch (state) {
    case 'live':
      return 'LIVE';
    case 'degraded':
      return 'DEGRADED';
    case 'stale':
      return 'STALE';
    case 'disconnected':
      return 'BACKEND DISCONNECTED';
    default:
      return 'UNKNOWN';
  }
}

/** Format age for UI: "2s ago", "4m ago" */
export function formatAge(observedAt: string | null, now = Date.now()): string {
  if (!observedAt) return 'never';
  const ms = now - new Date(observedAt).getTime();
  if (ms < 0) return 'just now';
  if (ms < 1000) return 'just now';
  if (ms < 60_000) return `${Math.floor(ms / 1000)}s ago`;
  if (ms < 3_600_000) return `${Math.floor(ms / 60_000)}m ago`;
  return `${Math.floor(ms / 3_600_000)}h ago`;
}

/**
 * Wrap a numeric (or any) value from an API response.
 * Returns unknown metric if value is missing — never invents 97 or 0.
 */
export function observeNumber(
  raw: unknown,
  source: DataSource,
  opts?: { staleAfterMs?: number; status?: HealthStatus }
): ObservedMetric<number> {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return makeObserved(raw, source, opts);
  }
  if (typeof raw === 'string' && raw.trim() !== '' && Number.isFinite(Number(raw))) {
    return makeObserved(Number(raw), source, opts);
  }
  return makeUnknown(opts?.staleAfterMs);
}

export function observeBoolean(
  raw: unknown,
  source: DataSource,
  opts?: { staleAfterMs?: number }
): ObservedMetric<boolean> {
  if (typeof raw === 'boolean') return makeObserved(raw, source, opts);
  return makeUnknown(opts?.staleAfterMs);
}

export function emptyTopology(): TopologySnapshot {
  return {
    nodes: [],
    edges: [],
    observedAt: null,
    source: 'none',
  };
}

/** Display helper: show "—" when unknown, never a fake percentage */
export function displayMetric(
  m: ObservedMetric<number | null>,
  opts?: { suffix?: string; digits?: number }
): string {
  if (m.value === null || m.value === undefined || m.source === 'none') {
    return '—';
  }
  if (isStale(m)) {
    // still show last value but caller should badge STALE
  }
  const digits = opts?.digits ?? 0;
  const n = typeof m.value === 'number' ? m.value.toFixed(digits) : String(m.value);
  return opts?.suffix ? `${n}${opts.suffix}` : n;
}

/** Color token for health badge */
export function healthTone(status: HealthStatus): 'emerald' | 'amber' | 'red' | 'slate' | 'cyan' {
  switch (status) {
    case 'healthy':
      return 'emerald';
    case 'degraded':
    case 'warning':
    case 'stale':
      return 'amber';
    case 'unhealthy':
    case 'critical':
    case 'offline':
      return 'red';
    case 'unknown':
    default:
      return 'slate';
  }
}


/** Resolve one service's explicit state. Explicit failure wins over contradictory positive flags. */
export function normalizeServiceHealth(value: unknown): HealthStatus {
  if (typeof value === 'boolean') return value ? 'healthy' : 'unhealthy';
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'unknown';
  const record = value as Record<string, unknown>;
  const rawStatus = record.status ?? record.state ?? record.health;
  if (rawStatus !== undefined && rawStatus !== null && String(rawStatus).trim()) {
    return normalizeHealth(rawStatus);
  }
  if (record.ok === false || record.healthy === false) return 'unhealthy';
  if (record.ok === true || record.healthy === true) return 'healthy';
  return 'unknown';
}

/**
 * Derive an overall health label only from a fresh sample and an explicit service inventory.
 * A successful endpoint response or a cached "operational" flag alone is insufficient.
 */
export function deriveSystemHealth(
  rawStatus: unknown,
  services: unknown,
  freshness: { sampleAgeMs: number | null; refreshFailed?: boolean; staleAfterMs?: number } 
): HealthStatus {
  const staleAfterMs = freshness.staleAfterMs ?? 45_000;
  if (freshness.refreshFailed) {
    return freshness.sampleAgeMs !== null && freshness.sampleAgeMs > staleAfterMs ? 'stale' : 'unknown';
  }
  if (freshness.sampleAgeMs === null || !Number.isFinite(freshness.sampleAgeMs)) return 'unknown';
  if (freshness.sampleAgeMs > staleAfterMs) return 'stale';

  const overall = normalizeHealth(rawStatus);
  if (overall === 'critical' || overall === 'unhealthy' || overall === 'offline') return overall;
  if (overall === 'degraded' || overall === 'warning' || overall === 'stale') return overall;

  const values = Array.isArray(services)
    ? services
    : services && typeof services === 'object'
      ? Object.values(services as Record<string, unknown>)
      : [];
  if (values.length === 0) return 'unknown';

  const statuses = values.map(normalizeServiceHealth);
  const healthyCount = statuses.filter((status) => status === 'healthy').length;
  if (statuses.some((status) => status === 'critical' || status === 'unhealthy' || status === 'offline')) {
    return healthyCount === 0 ? 'critical' : 'degraded';
  }
  if (statuses.some((status) => status === 'degraded' || status === 'warning')) return 'degraded';
  if (statuses.some((status) => status === 'stale')) return 'stale';
  if (statuses.some((status) => status === 'unknown')) return 'unknown';
  return healthyCount === statuses.length ? 'healthy' : 'unknown';
}
