import { useEffect, useState } from 'react';
import { api } from '../../../lib/apiClient';
import type { Posture } from '../directorPosture';

export type EngineRow = { name: string; status: Posture; statusLabel: string };

export type SystemSnapshot = {
  observedAt: number | null;
  version: string | null;
  uptimeHours: number | null;
  overall: Posture;
  overallLabel: string;
  engineCount: number;
  engines: EngineRow[];
  memoryPercent: number | null;
  cpuPercent: number | null;
  diskPercent: number | null;
  loading: boolean;
  error: string | null;
};

function statusToPosture(s: string | undefined | null): Posture {
  switch ((s ?? '').toLowerCase()) {
    case 'nominal': case 'healthy': case 'ok': case 'running': return 'healthy';
    case 'degraded': case 'warning': return 'degraded';
    case 'critical': case 'failed': case 'down': return 'critical';
    default: return 'unknown';
  }
}

const apiAny = api as any;

export function useSystemSnapshot(refreshMs = 20_000): SystemSnapshot {
  const [snap, setSnap] = useState<SystemSnapshot>({
    observedAt: null, version: null, uptimeHours: null,
    overall: 'unknown', overallLabel: 'UNKNOWN',
    engineCount: 0, engines: [],
    memoryPercent: null, cpuPercent: null, diskPercent: null,
    loading: true, error: null,
  });

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const [health, meta] = await Promise.all([
        apiAny.getDirectorHealth?.()?.catch?.(() => null) ?? Promise.resolve(null),
        apiAny.getDirectorMetaStatus?.()?.catch?.(() => null) ?? Promise.resolve(null),
      ]);
      if (cancelled) return;

      const status = meta?.status ?? {};
      const enginesObj = status?.engines ?? {};
      const engines: EngineRow[] = Object.entries(enginesObj).map(
        ([name, e]: [string, any]) => ({
          name,
          status: statusToPosture(e?.status),
          statusLabel: String(e?.status ?? 'unknown'),
        }),
      );

      setSnap({
        observedAt: Date.now(),
        version: health?.version ?? status?.version ?? null,
        uptimeHours: status?.uptime_hours ?? null,
        overall: statusToPosture(status?.overall),
        overallLabel: String(status?.overall ?? 'UNKNOWN').toUpperCase(),
        engineCount: status?.engine_count ?? engines.length,
        engines,
        memoryPercent: status?.resources?.memory_percent ?? null,
        cpuPercent: status?.resources?.cpu_percent ?? null,
        diskPercent: status?.resources?.disk_percent ?? null,
        loading: false,
        error: null,
      });
    };

    void load();
    const timer = setInterval(load, refreshMs);
    return () => { cancelled = true; clearInterval(timer); };
  }, [refreshMs]);

  return snap;
}
