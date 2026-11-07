import { useMemo, useState } from 'react';
import { RefreshCw, Activity, Gauge, Database, X, ChevronDown } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { EvidenceMetricGrid } from '../../components/ui/EvidenceMetricGrid';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { EvidencePageChrome } from '../../components/evidence/EvidencePageChrome';
import { Button } from '../../components/ui/Button';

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
  const [resourceSearch, setResourceSearch] = useState('');
  const [resourceScope, setResourceScope] = useState<'all' | 'attention'>('all');
  const [selectedResource, setSelectedResource] = useState<any | null>(null);
  const [historyWindow, setHistoryWindow] = useState<10 | 20 | 40>(20);
  const query = useBackendQuery(['monitoring', 'live'], async () => {
    const value = await api.getMonitoringStats();
    setHistory((old) => [...old, value].slice(-40));
    return value;
  }, { refetchInterval: 10_000 });

  const payload: any = query.data?.data ?? query.data ?? {};
  const rows = asList(query.data, ['items', 'nodes', 'resources', 'services', 'data']);
  const visibleRows = useMemo(() => {
    const needle = resourceSearch.trim().toLowerCase();
    return rows.filter((row: any) => {
      const name = String(row?.name ?? row?.id ?? '');
      const status = String(row?.status ?? row?.state ?? 'UNKNOWN').toLowerCase();
      const matchesSearch = !needle || `${name} ${status}`.toLowerCase().includes(needle);
      const matchesScope = resourceScope === 'all' || /critical|error|fail|offline|degraded|warning|unhealthy/.test(status);
      return matchesSearch && matchesScope;
    });
  }, [rows, resourceSearch, resourceScope]);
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
      <div className="kdo-phase8-monitoring">
      <EvidencePageChrome
        eyebrow="OBSERVABILITY / INFRASTRUCTURE"
        title="RUNTIME MONITORING"
        description="Authoritative infrastructure observations. Unknown values remain unknown; session history contains only successful backend snapshots."
        source="GET /monitoring/stats"
        state={query.isError ? 'ERROR' : query.data ? 'LIVE' : 'UNKNOWN'}
      >
        <div className="kdo-monitoring-toolbar">
          <div className="kdo-monitoring-signal"><Activity className="h-3.5 w-3.5" /><span>{query.isFetching ? 'REFRESHING OBSERVATIONS' : query.dataUpdatedAt ? `LAST SNAPSHOT ${new Date(query.dataUpdatedAt).toLocaleTimeString()}` : 'WAITING FOR FIRST SNAPSHOT'}</span></div>
          <Button type="button" size="sm" variant="outline" leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${query.isFetching ? 'animate-spin' : ''}`} />} onClick={() => void query.refetch()} disabled={query.isFetching}>
            {query.isFetching ? 'Refreshing' : 'Refresh now'}
          </Button>
        </div>
      </EvidencePageChrome>

      <EvidenceMetricGrid metrics={[
        { label: 'Runtime state', value: state ?? '—', state: state ? 'observed' : 'unknown', detail: 'GET /monitoring/stats' },
        { label: 'CPU', value: cpu == null ? '—' : `${cpu}%`, state: cpu == null ? 'unknown' : 'observed', detail: 'backend field' },
        { label: 'Memory', value: memory == null ? '—' : `${memory}%`, state: memory == null ? 'unknown' : 'observed', detail: 'backend field' },
        { label: 'Latency', value: latency == null ? '—' : `${latency} ms`, state: latency == null ? 'unknown' : 'observed', detail: 'backend field' },
      ]} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card variant="glass" className="kdo-monitoring-panel p-4 lg:col-span-2">
          <div className="flex items-center justify-between gap-3 border-b border-white/5 pb-3">
            <div className="flex items-start gap-2.5"><div className="kdo-monitoring-icon"><Gauge className="h-4 w-4" /></div><div><h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">Observed capacity history</h2><p className="font-mono text-[10px] text-slate-600 mt-1">Session history only — collected from successful backend snapshots.</p></div></div>
            <div className="flex flex-wrap items-center gap-2"><div className="flex gap-1" role="group" aria-label="History sample window">{([10, 20, 40] as const).map((windowSize) => <button key={windowSize} type="button" onClick={() => setHistoryWindow(windowSize)} aria-pressed={historyWindow === windowSize} className={`rounded-md px-2 py-1 text-[10px] font-mono ${historyWindow === windowSize ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40' : 'text-slate-500 border border-transparent hover:text-slate-200'}`}>{windowSize}</button>)}</div><Badge variant="secondary" size="sm">{history.length} SAMPLES</Badge></div>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-4">
            {(['cpu', 'memory'] as const).map((key) => {
              const values = observedSeries.map((s) => s[key]).filter((v): v is number => typeof v === 'number');
              return <div key={key} className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-3"><div className="font-mono text-[10px] uppercase text-slate-500">{key}</div><div className="mt-3 h-20 flex items-end gap-1">{values.length < 2 ? <span className="self-center font-mono text-[10px] text-slate-600">COLLECTING OBSERVED SAMPLES</span> : values.slice(-historyWindow).map((v, i) => <div key={i} className="flex-1 min-w-[2px] rounded-t bg-cyan-400/60" style={{ height: `${Math.max(4, Math.min(100, v))}%` }} />)}</div></div>;
            })}
          </div>
        </Card>
        <Card variant="glass" className="kdo-monitoring-panel p-4">
          <div className="flex items-center gap-2.5"><div className="kdo-monitoring-icon"><Database className="h-4 w-4" /></div><div><h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">Source contract</h2><p className="mt-1 font-mono text-[10px] text-slate-600">Backend-reported fields only</p></div></div>
          <div className="mt-4 space-y-3 font-mono text-[10px]">
            <div><span className="text-slate-600">PATH</span><div className="text-cyan-300 mt-1">/api/v1/monitoring/stats</div></div>
            <div><span className="text-slate-600">UPTIME</span><div className="text-slate-300 mt-1">{uptime ?? 'NOT REPORTED'}</div></div>
            <div><span className="text-slate-600">ROWS</span><div className="text-slate-300 mt-1">{rows.length}</div></div>
          </div>
        </Card>
      </div>

      {query.isError ? <AwaitingTelemetry error={query.error?.message} label="Monitoring backend unavailable" /> : rows.length === 0 ? <AwaitingTelemetry label="Awaiting infrastructure records" detail="The endpoint responded without a supported record collection." /> : (
        <Card variant="glass" className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/5"><div><h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">Observed resources</h2><p className="mt-1 font-mono text-[10px] text-slate-600" aria-live="polite">Showing {visibleRows.length} of {rows.length} backend records</p></div><Badge variant="secondary" size="sm">{rows.length} RECORDS</Badge></div>
          <div className="kdo-resource-filters mt-3"><label className="kdo-resource-search"><span className="sr-only">Search observed resources</span><input value={resourceSearch} onChange={(event) => setResourceSearch(event.target.value)} placeholder="Filter by resource or status…" /></label><div className="kdo-incident-scopes" role="group" aria-label="Resource status filter"><button type="button" className={resourceScope === 'all' ? 'is-active' : ''} aria-pressed={resourceScope === 'all'} onClick={() => setResourceScope('all')}>All</button><button type="button" className={resourceScope === 'attention' ? 'is-active' : ''} aria-pressed={resourceScope === 'attention'} onClick={() => setResourceScope('attention')}>Needs attention</button></div></div>
          {visibleRows.length === 0 ? <div className="kdo-incident-no-results mt-3">No observed resources match these filters. Backend records have not been changed.</div> : <div className="kdo-monitoring-resource-list mt-3">{visibleRows.map((row: any, i: number) => <button type="button" key={String(row.id ?? row.name ?? i)} className="kdo-monitoring-resource w-full text-left hover:border-cyan-400/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400" onClick={() => setSelectedResource(row)} aria-label={`Inspect resource ${String(row.name ?? row.id ?? `record-${i}`)}`}><span className="min-w-0 truncate text-slate-300">{String(row.name ?? row.id ?? `record-${i}`)}</span><span className="flex items-center gap-2"><span className="kdo-monitoring-resource-state">{String(row.status ?? row.state ?? 'UNKNOWN')}</span><ChevronDown className="h-3.5 w-3.5 text-slate-500" /></span></button>)}</div>}
        </Card>
      )}

      {selectedResource && <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:items-center" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedResource(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="resource-detail-title" className="w-full max-w-2xl rounded-2xl border border-cyan-400/20 bg-slate-950 p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3"><div><p className="font-mono text-[10px] uppercase tracking-widest text-cyan-300">Backend observation · read only</p><h2 id="resource-detail-title" className="mt-1 text-lg font-semibold text-slate-100">{String(selectedResource.name ?? selectedResource.id ?? 'Resource details')}</h2><p className="mt-1 text-xs text-slate-400">Inspect the fields reported by the monitoring endpoint. This view does not modify the resource.</p></div><Button type="button" variant="ghost" size="sm" onClick={() => setSelectedResource(null)} aria-label="Close resource details"><X className="h-4 w-4" /></Button></div>
          <div className="mt-4 max-h-[55vh] space-y-2 overflow-auto">{Object.entries(selectedResource as Record<string, unknown>).map(([key, value]) => <div key={key} className="grid grid-cols-1 gap-1 rounded-lg border border-white/5 bg-white/[0.02] p-3 sm:grid-cols-[minmax(120px,.4fr)_1fr] sm:gap-3"><span className="font-mono text-[11px] uppercase text-slate-500">{key}</span><pre className="whitespace-pre-wrap break-words font-mono text-xs text-slate-200">{typeof value === 'string' ? value : JSON.stringify(value, null, 2) ?? 'null'}</pre></div>)}</div>
          <div className="mt-4 flex justify-end"><Button type="button" variant="outline" onClick={() => setSelectedResource(null)}>Close details</Button></div>
        </section>
      </div>}
      </div>
    </PageContainer>
  );
}
