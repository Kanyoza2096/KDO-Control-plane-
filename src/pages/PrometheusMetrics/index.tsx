import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { useStore } from '../../store/useStore';
import { Flame, Play, Terminal, RefreshCw } from 'lucide-react';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { api } from '../../lib/apiClient';
import { StructuredRecord } from '../../components/ui/StructuredRecord';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';

function unwrap(payload: any) {
  return payload?.data ?? payload ?? null;
}

function metricValue(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? `${value.toFixed(1)}%` : '—';
}

export function PrometheusMetricsPage() {
  const { showToast } = useStore();
  const [metricName, setMetricName] = useState('kanyoza_errors_total');
  const [queryOutput, setQueryOutput] = useState<unknown>('');
  const [queryBusy, setQueryBusy] = useState(false);
  const [queryError, setQueryError] = useState<string | null>(null);
  const resourcesQuery = useBackendQuery(['metrics', 'resources'], () => api.getMetricsResources(), { refetchInterval: 15_000 });
  const snapshotQuery = useBackendQuery(['metrics', 'snapshot'], () => api.getMetrics(), { refetchInterval: 15_000 });

  const resourcePayload = unwrap(resourcesQuery.data);
  const resourceValues = resourcePayload?.resources ?? resourcePayload;
  const resourceAvailable = resourceValues?.available === true;
  const snapshotPayload = unwrap(snapshotQuery.data);
  const metricsSnapshot = snapshotPayload?.metrics ?? snapshotPayload?.data?.metrics ?? null;
  const counters = metricsSnapshot?.counters && typeof metricsSnapshot.counters === 'object' ? metricsSnapshot.counters : {};

  const runQuery = async () => {
    const selected = metricName.trim();
    if (!['kanyoza_errors_total', 'kanyoza_requests_total'].includes(selected)) {
      setQueryError('Choose one of the two supported counter names. General PromQL expressions are not supported by this backend endpoint yet.');
      return;
    }
    setQueryBusy(true); setQueryError(null); setQueryOutput('');
    try {
      const result = await api.queryMetrics(selected);
      if (result?.ok === false || result?.status === 'error') throw new Error(result?.message || result?.error || 'Metrics backend rejected the query.');
      setQueryOutput(result);
      showToast('Supported counter result received from backend.');
    } catch (error: any) {
      setQueryError(String(error?.message || error));
      showToast('Metrics query failed.');
    } finally { setQueryBusy(false); }
  };

  const resourceCards = [
    { label: 'CPU utilisation', value: resourceAvailable ? metricValue(resourceValues?.cpu_percent) : 'UNKNOWN', detail: 'Host CPU · psutil' },
    { label: 'Memory utilisation', value: resourceAvailable ? metricValue(resourceValues?.memory_percent) : 'UNKNOWN', detail: 'Host memory · psutil' },
    { label: 'Disk utilisation', value: resourceAvailable ? metricValue(resourceValues?.disk_percent) : 'UNKNOWN', detail: 'Root filesystem · psutil' },
  ];
  const counterCards = [
    { label: 'Total requests', value: typeof counters.requests_total === 'number' ? counters.requests_total.toLocaleString() : '—', detail: 'Backend counter · requests_total' },
    { label: 'Total errors', value: typeof counters.errors === 'number' ? counters.errors.toLocaleString() : '—', detail: 'Backend counter · errors' },
  ];

  return (
    <PageContainer>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono"><Flame className="w-5 h-5 text-amber-500" /> METRICS & RESOURCE TELEMETRY</h1>
          <p className="mt-1 text-xs text-slate-400">Backend-observed host resources and counters. Unknown provider values remain unknown; this surface does not claim a full Prometheus scrape-target inventory.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={resourcesQuery.isError ? (resourceValues ? 'warning' : 'error') : resourceAvailable ? 'success' : 'warning'}>{resourcesQuery.isError ? (resourceValues ? 'STALE RESOURCE SNAPSHOT' : 'RESOURCE ERROR') : resourceAvailable ? 'RESOURCE PROVIDER AVAILABLE' : 'RESOURCE UNKNOWN'}</Badge>
          <Button size="sm" variant="secondary" onClick={() => { void resourcesQuery.refetch(); void snapshotQuery.refetch(); }} disabled={resourcesQuery.isFetching || snapshotQuery.isFetching}><RefreshCw className={`mr-1 h-3.5 w-3.5 ${resourcesQuery.isFetching || snapshotQuery.isFetching ? 'animate-spin' : ''}`}/>Refresh</Button>
        </div>
      </div>

      <BentoGrid className="mt-4" aria-label="Metrics and resource telemetry">
        {resourceCards.map((item) => (
          <BentoItem key={item.label} span="stat">
            <Card variant="glass" className="h-full p-4">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">{item.label}</div>
              <div className="mt-2 text-2xl font-semibold tabular-nums text-slate-100">{item.value}</div>
              <div className="mt-1 text-[10px] text-slate-500">{item.detail}</div>
              {resourcesQuery.isError && <div className="mt-2 text-[10px] text-amber-300">Last successful value · may be stale</div>}
            </Card>
          </BentoItem>
        ))}
        {counterCards.map((item) => (
          <BentoItem key={item.label} span="stat">
            <Card variant="glass" className="h-full p-4">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">{item.label}</div>
              <div className="mt-2 text-2xl font-semibold tabular-nums text-slate-100">{item.value}</div>
              <div className="mt-1 text-[10px] text-slate-500">{item.detail}</div>
              {snapshotQuery.isError && <div className="mt-2 text-[10px] text-amber-300">Last successful snapshot · may be stale</div>}
            </Card>
          </BentoItem>
        ))}
        <BentoItem span="wide-2">
          <Card variant="glass" className="h-full p-4">
            <div className="flex items-center justify-between gap-3 border-b border-white/5 pb-3">
              <div>
                <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300"><Terminal className="h-4 w-4 text-cyan-400"/>Supported counter query</h2>
                <p className="mt-1 text-[10px] text-slate-500">This backend endpoint supports two named counters, not arbitrary PromQL expressions.</p>
              </div>
              <Button size="sm" variant="primary" onClick={runQuery} disabled={queryBusy || !metricName.trim()} icon={<Play className="h-3.5 w-3.5"/>}>{queryBusy ? 'Querying…' : 'Run query'}</Button>
            </div>
            <div className="mt-3">
              <label className="mb-1 block text-[10px] text-slate-500" htmlFor="metrics-counter-name">Metric name</label>
              <Input id="metrics-counter-name" value={metricName} onChange={(e) => setMetricName(e.target.value)} className="w-full font-mono text-cyan-300"/>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={() => setMetricName('kanyoza_errors_total')} className="rounded-lg border border-white/10 px-2 py-1 text-[10px] text-slate-400 hover:text-cyan-300">kanyoza_errors_total</button>
                <button type="button" onClick={() => setMetricName('kanyoza_requests_total')} className="rounded-lg border border-white/10 px-2 py-1 text-[10px] text-slate-400 hover:text-cyan-300">kanyoza_requests_total</button>
              </div>
            </div>
            {queryError && <div role="alert" className="mt-3 rounded-xl border border-rose-300/20 bg-rose-300/[.04] p-3 text-xs text-rose-200">{queryError}</div>}
            <div className="mt-3 min-h-20 rounded-xl border border-white/5 bg-slate-950/70 p-3 text-xs">
              {queryBusy ? <AwaitingTelemetry label="Querying the metrics backend…" className="border-0"/> : queryOutput === '' ? <div className="text-slate-500">No counter query has been executed.</div> : <StructuredRecord value={queryOutput}/>}
            </div>
          </Card>
        </BentoItem>
        <BentoItem span="wide-2">
          <Card variant="glass" className="h-full p-4">
            <div className="flex items-center justify-between gap-3">
              <div><h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">Telemetry provenance</h2><p className="mt-1 text-[10px] text-slate-500">Source and freshness are reported separately from the displayed values.</p></div>
              <Badge variant="secondary">READ MODEL</Badge>
            </div>
            {resourcesQuery.isLoading && !resourcesQuery.data ? <AwaitingTelemetry label="Loading host resource telemetry…" className="mt-3"/> : resourcesQuery.isError && !resourcesQuery.data ? <AwaitingTelemetry error={resourcesQuery.error?.message || 'Resource metrics unavailable'} className="mt-3"/> : <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 text-[11px]">
              <div className="rounded-lg border border-white/5 bg-slate-950/40 p-3"><div className="text-slate-500">Resource source</div><div className="mt-1 font-mono text-slate-200">{String(resourceValues?.source ?? 'unknown')}</div></div>
              <div className="rounded-lg border border-white/5 bg-slate-950/40 p-3"><div className="text-slate-500">Resource observation</div><div className="mt-1 font-mono text-slate-200">{String(resourceValues?.as_of ?? 'not supplied')}</div></div>
              <div className="rounded-lg border border-white/5 bg-slate-950/40 p-3"><div className="text-slate-500">Provider status</div><div className="mt-1 font-mono text-slate-200">{resourceAvailable ? 'available' : String(resourceValues?.reason ?? 'unknown')}</div></div>
              <div className="rounded-lg border border-white/5 bg-slate-950/40 p-3"><div className="text-slate-500">Metrics snapshot</div><div className="mt-1 font-mono text-slate-200">{String(snapshotPayload?.as_of ?? 'observation time not supplied')}</div></div>
            </div>}
            {snapshotQuery.isError && <div role="status" className="mt-2 text-[10px] text-amber-300">Metrics snapshot refresh failed; retained counters may be stale.</div>}
          </Card>
        </BentoItem>
      </BentoGrid>
    </PageContainer>
  );
}
