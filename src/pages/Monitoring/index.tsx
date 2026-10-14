import { useMemo, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { EvidenceMetricGrid } from '../../components/ui/EvidenceMetricGrid';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { EvidencePageChrome } from '../../components/evidence/EvidencePageChrome';

function num(payload: any, ...keys: string[]) {
  for (const key of keys) if (typeof payload?.[key] === 'number' && Number.isFinite(payload[key])) return payload[key];
  return null;
}
function text(payload: any, ...keys: string[]) {
  for (const key of keys) if (payload?.[key] !== undefined && payload?.[key] !== null) return String(payload[key]);
  return null;
}

export function MonitoringPage() {
  const [history, setHistory] = useState<any[]>([]);
  const query = useBackendQuery(['monitoring', 'live'], async () => {
    const value = await api.getMonitoringStats();
    setHistory((old) => [...old, value].slice(-40));
    return value;
  }, { refetchInterval: 10_000 });

  const payload: any = query.data?.data ?? query.data ?? {};
  const rows = asList(query.data, ['items', 'nodes', 'resources', 'services', 'data']);
  const cpu = num(payload, 'cpu', 'cpu_percent', 'cpuPercentage', 'cpu_usage');
  const memory = num(payload, 'memory', 'memory_percent', 'memoryPercentage', 'memory_usage');
  const latency = num(payload, 'latency_ms', 'latencyMs');
  const uptime = text(payload, 'uptime', 'uptime_seconds', 'uptimeSeconds');
  const state = text(payload, 'state', 'status', 'health') ?? (query.isError ? 'UNREACHABLE' : null);

  const observedSeries = useMemo(() => history.map((h) => {
    const p = h?.data ?? h ?? {};
    return { cpu: num(p, 'cpu', 'cpu_percent', 'cpuPercentage', 'cpu_usage'), memory: num(p, 'memory', 'memory_percent', 'memoryPercentage', 'memory_usage') };
  }), [history]);

  return (
    <PageContainer>
      <EvidencePageChrome
        eyebrow="OBSERVABILITY / INFRASTRUCTURE"
        title="RUNTIME MONITORING"
        description="Authoritative infrastructure observations. Unknown values remain unknown; session history contains only successful backend snapshots."
        source="GET /monitoring/stats"
        state={query.isError ? 'ERROR' : query.data ? 'LIVE' : 'UNKNOWN'}
      />

      <EvidenceMetricGrid metrics={[
        { label: 'Runtime state', value: state ?? '—', state: state ? 'observed' : 'unknown', detail: 'GET /monitoring/stats' },
        { label: 'CPU', value: cpu == null ? '—' : `${cpu}%`, state: cpu == null ? 'unknown' : 'observed', detail: 'backend field' },
        { label: 'Memory', value: memory == null ? '—' : `${memory}%`, state: memory == null ? 'unknown' : 'observed', detail: 'backend field' },
        { label: 'Latency', value: latency == null ? '—' : `${latency} ms`, state: latency == null ? 'unknown' : 'observed', detail: 'backend field' },
      ]} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card variant="glass" className="p-4 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <div><h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">Observed capacity history</h2><p className="font-mono text-[10px] text-slate-600 mt-1">Session history only — collected from successful backend snapshots.</p></div>
            <Badge variant="secondary" size="sm">{history.length} SAMPLES</Badge>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-4">
            {(['cpu', 'memory'] as const).map((key) => {
              const values = observedSeries.map((s) => s[key]).filter((v): v is number => typeof v === 'number');
              return <div key={key} className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-3"><div className="font-mono text-[10px] uppercase text-slate-500">{key}</div><div className="mt-3 h-20 flex items-end gap-1">{values.length < 2 ? <span className="self-center font-mono text-[10px] text-slate-600">COLLECTING OBSERVED SAMPLES</span> : values.slice(-24).map((v, i) => <div key={i} className="flex-1 min-w-[2px] rounded-t bg-cyan-400/60" style={{ height: `${Math.max(4, Math.min(100, v))}%` }} />)}</div></div>;
            })}
          </div>
        </Card>
        <Card variant="glass" className="p-4">
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">Source contract</h2>
          <div className="mt-4 space-y-3 font-mono text-[10px]">
            <div><span className="text-slate-600">PATH</span><div className="text-cyan-300 mt-1">/api/v1/monitoring/stats</div></div>
            <div><span className="text-slate-600">UPTIME</span><div className="text-slate-300 mt-1">{uptime ?? 'NOT REPORTED'}</div></div>
            <div><span className="text-slate-600">ROWS</span><div className="text-slate-300 mt-1">{rows.length}</div></div>
          </div>
        </Card>
      </div>

      {query.isError ? <AwaitingTelemetry error={query.error?.message} label="Monitoring backend unavailable" /> : rows.length === 0 ? <AwaitingTelemetry label="Awaiting infrastructure records" detail="The endpoint responded without a supported record collection." /> : (
        <Card variant="glass" className="p-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/5"><h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">Observed resources</h2><Badge variant="secondary" size="sm">{rows.length} RECORDS</Badge></div>
          <div className="mt-3 grid gap-2">{rows.map((row, i) => <div key={String(row.id ?? row.name ?? i)} className="grid grid-cols-[1fr_auto] gap-4 rounded-lg border border-slate-800/60 bg-slate-950/30 px-3 py-2 font-mono text-xs"><span className="text-slate-300 truncate">{String(row.name ?? row.id ?? `record-${i}`)}</span><span className="text-slate-500">{String(row.status ?? row.state ?? 'UNKNOWN')}</span></div>)}</div>
        </Card>
      )}
    </PageContainer>
  );
}
