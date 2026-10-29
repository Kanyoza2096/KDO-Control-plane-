import { useEffect, useState } from 'react';
import { api } from '../../../lib/apiClient';
import type { Posture } from '../directorPosture';

export type EngineRow = { name: string; status: Posture; statusLabel: string };
export type SystemSnapshot = {
  observedAt: number | null; version: string | null; uptimeHours: number | null;
  overall: Posture; overallLabel: string; engineCount: number | null; engines: EngineRow[];
  memoryPercent: number | null; cpuPercent: number | null; diskPercent: number | null;
  loading: boolean; error: string | null;
};
function statusToPosture(s: string | undefined | null): Posture {
  switch ((s ?? '').toLowerCase()) {
    case 'nominal': case 'healthy': case 'ok': case 'running': return 'healthy';
    case 'degraded': case 'warning': return 'degraded';
    case 'critical': case 'failed': case 'down': return 'critical';
    case 'idle': return 'idle';
    default: return 'unknown';
  }
}
function parseSourceTimestamp(value: unknown): number | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const parsed = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(parsed)) return null;
  const millis = parsed > 0 && parsed < 100_000_000_000 ? parsed * 1000 : parsed;
  return Number.isFinite(millis) ? millis : null;
}
function sourceTimestamp(payload: any): number | null {
  for (const value of [payload?.observed_at, payload?.observedAt, payload?.generated_at, payload?.generatedAt, payload?.updated_at, payload?.updatedAt, payload?.timestamp, payload?.meta?.observed_at, payload?.meta?.observedAt]) {
    const parsed = parseSourceTimestamp(value);
    if (parsed !== null) return parsed;
  }
  return null;
}
const apiAny = api as any;
export function useSystemSnapshot(refreshMs = 20_000): SystemSnapshot {
  const [snap, setSnap] = useState<SystemSnapshot>({
    observedAt: null, version: null, uptimeHours: null, overall: 'unknown', overallLabel: 'UNKNOWN',
    engineCount: null, engines: [], memoryPercent: null, cpuPercent: null, diskPercent: null, loading: true, error: null,
  });
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const [health, meta] = await Promise.all([
        apiAny.getDirectorHealth?.().catch?.(() => null) ?? Promise.resolve(null),
        apiAny.getDirectorMetaStatus?.().catch?.(() => null) ?? Promise.resolve(null),
      ]);
      if (cancelled) return;
      const status = meta?.status ?? meta?.data?.status ?? null;
      const enginesObj = status?.engines && typeof status.engines === 'object' ? status.engines : null;
      const engines: EngineRow[] = enginesObj ? Object.entries(enginesObj).map(([name, e]: [string, any]) => ({ name, status: statusToPosture(e?.status), statusLabel: String(e?.status ?? 'unknown') })) : [];
      const overall = statusToPosture(typeof status?.overall === 'string' ? status.overall : null);
      const observedTimes = [sourceTimestamp(health), sourceTimestamp(meta)].filter((v): v is number => v !== null);
      const hasPayload = health !== null || meta !== null;
      setSnap({
        observedAt: observedTimes.length ? Math.max(...observedTimes) : null,
        version: health?.version ?? health?.data?.version ?? status?.version ?? null,
        uptimeHours: typeof status?.uptime_hours === 'number' ? status.uptime_hours : null,
        overall, overallLabel: String(status?.overall ?? 'UNKNOWN').toUpperCase(),
        engineCount: typeof status?.engine_count === 'number' ? status.engine_count : enginesObj ? engines.length : null,
        engines, memoryPercent: typeof status?.resources?.memory_percent === 'number' ? status.resources.memory_percent : null,
        cpuPercent: typeof status?.resources?.cpu_percent === 'number' ? status.resources.cpu_percent : null,
        diskPercent: typeof status?.resources?.disk_percent === 'number' ? status.resources.disk_percent : null,
        loading: false, error: hasPayload ? null : 'Director system evidence sources are unavailable or returned no payload.',
      });
    };
    void load();
    const timer = setInterval(() => { void load(); }, refreshMs);
    return () => { cancelled = true; clearInterval(timer); };
  }, [refreshMs]);
  return snap;
}
