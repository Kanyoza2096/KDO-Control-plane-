import { Activity, Clock3, Gauge, Radio, RefreshCw } from 'lucide-react';
import { OperatorStatus, type OperatorStateTone } from '../../components/ui/OperatorState';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { formatAge } from '../../lib/observability';

function readRecord(payload: unknown): Record<string, unknown> | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as Record<string, unknown>;
  return record.data && typeof record.data === 'object' ? record.data as Record<string, unknown> : record;
}

function text(record: Record<string, unknown> | null, ...keys: string[]): string | null {
  if (!record) return null;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return null;
}

function number(record: Record<string, unknown> | null, ...keys: string[]): number | null {
  if (!record) return null;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  }
  return null;
}

function postureTone(value: string | null): OperatorStateTone {
  const state = String(value ?? '').toLowerCase();
  if (['healthy', 'ok', 'operational', 'running', 'alive', 'nominal', 'ready'].includes(state)) return 'live';
  if (['degraded', 'warning', 'stale'].includes(state)) return 'degraded';
  if (['critical', 'failed', 'down', 'blocked', 'unavailable'].includes(state)) return 'blocked';
  return 'unknown';
}

export function DirectorLivePulse() {
  const query = useBackendQuery(['director-live-pulse'], () => api.getDirectorHealth(), {
    refetchInterval: 20_000,
    retry: 0,
  });
  const health = readRecord(query.data);
  const status = text(health, 'status', 'state', 'health', 'posture');
  const version = text(health, 'version', 'build_version');
  const uptimeHours = number(health, 'uptime_hours', 'uptimeHours');
  const observedAt = query.dataUpdatedAt || null;
  const tone = query.isError ? 'blocked' : query.isLoading ? 'unknown' : postureTone(status);

  return (
    <section className="dx-director-live-pulse" aria-label="Director live posture">
      <div className="dx-director-live-pulse__head">
        <span className="dx-director-live-pulse__mark" aria-hidden="true"><Radio /></span>
        <div className="min-w-0">
          <span className="dx-director-live-pulse__eyebrow">LIVE DIRECTOR PULSE</span>
          <strong>{query.isError ? 'Director health read unavailable' : query.isLoading ? 'Collecting Director health' : 'Source-backed executive posture'}</strong>
          <small>{query.isError ? 'No health value is inferred while the source is unavailable.' : observedAt ? `Last observed ${formatAge(new Date(observedAt).toISOString())}` : 'Awaiting first observation'}</small>
        </div>
      </div>
      <div className="dx-director-live-pulse__grid">
        <div>
          <span><Activity /> POSTURE</span>
          <OperatorStatus state={tone} label={status ? status.toUpperCase() : 'UNKNOWN'} />
        </div>
        <div>
          <span><Gauge /> VERSION</span>
          <strong>{version ?? '—'}</strong>
        </div>
        <div>
          <span><Clock3 /> UPTIME</span>
          <strong>{uptimeHours === null ? '—' : `${uptimeHours.toFixed(1)}h`}</strong>
        </div>
        <div>
          <span><RefreshCw /> SOURCE</span>
          <strong>{query.isFetching ? 'REFRESHING' : query.isError ? 'UNAVAILABLE' : 'OBSERVED'}</strong>
        </div>
      </div>
    </section>
  );
}
