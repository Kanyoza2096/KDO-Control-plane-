import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { useStore } from '../../store/useStore';
import { Flame, Play, Terminal, Database, Server, RefreshCw, BarChart } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { api } from '../../lib/apiClient';
import { StructuredRecord } from '../../components/ui/StructuredRecord';
/* __LIVE_RESOURCE_INJECTED__ */

export function PrometheusMetricsPage() {
  const { showToast } = useStore();
  const [promql, setPromql] = useState('rate(node_cpu_seconds_total{mode="system"}[5m]) * 100');
  const [queryOutput, setQueryOutput] = useState<unknown>('');
  const [queryBusy, setQueryBusy] = useState(false);
  const [queryError, setQueryError] = useState<string | null>(null);

  const runQuery = async () => {
    if (!promql.trim()) { setQueryError('Enter a PromQL expression before executing.'); return; }
    setQueryBusy(true); setQueryError(null); setQueryOutput('');
    try {
      const result = await api.queryMetrics(promql.trim());
      if (result?.ok === false || result?.status === 'error') throw new Error(result?.message || result?.error || 'Metrics backend rejected the query.');
      setQueryOutput(result);
      showToast('PromQL result received from backend.');
    } catch (error: any) {
      setQueryError(String(error?.message || error));
      showToast('PromQL query failed.');
    } finally { setQueryBusy(false); }
  };

  const TARGETS: Array<{target:string;job:string;state:string;scrapeInterval:string;lastScrape:string}> = [];

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['metrics', 'live']}
        fetcher={() => api.getMetrics()}
        listKeys={['items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Flame className="w-5 h-5 text-amber-500" />
            PROMETHEUS & TSDB TIME-SERIES METRICS
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            PromQL query runtime, scraping targets, histogram percentiles, and telemetry storage
          </p>
        </div>

        <Badge variant="secondary" size="md">TARGET INVENTORY UNKNOWN</Badge>
      </div>

      <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <span className="text-slate-300 font-bold uppercase flex items-center gap-2">
            <Terminal className="w-4 h-4 text-cyan-400" />
            PromQL Query Console
          </span>
          <Button size="sm" variant="primary" onClick={runQuery} disabled={queryBusy || !promql.trim()} icon={<Play className="w-3.5 h-3.5" />}>
            {queryBusy ? 'Querying…' : 'Execute Query'}
          </Button>
        </div>

        <div className="flex gap-2">
          <Input
            value={promql}
            onChange={(e) => setPromql(e.target.value)}
            className="flex-1 text-cyan-300 font-mono"
          />
        </div>

        {queryError && <div role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/[.04] p-3 text-xs text-rose-200">{queryError}</div>}
        <div className="p-3.5 rounded-xl bg-slate-950/90 border border-white/5 text-xs">
          {queryBusy ? <AwaitingTelemetry label="Executing query against metrics backend…" className="border-0"/> : queryOutput === '' ? <div className="text-slate-500">No query has been executed against the authoritative metrics backend.</div> : typeof queryOutput === 'string' ? <pre className="whitespace-pre-wrap break-words text-emerald-300 font-mono">{queryOutput}</pre> : <StructuredRecord value={queryOutput}/>}
        </div>
      </Card>

      <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Server className="w-4 h-4 text-cyan-400" />
            Scrape Target Pool
          </h2>
          <span className="text-slate-500">Backend target inventory unavailable</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="py-2 px-3">ENDPOINT TARGET</th>
                <th className="py-2 px-3">JOB</th>
                <th className="py-2 px-3">INTERVAL</th>
                <th className="py-2 px-3">LAST SCRAPE</th>
                <th className="py-2 px-3 text-right">STATE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {TARGETS.length ? TARGETS.map((tgt, i) => (
                <tr key={i} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-3 text-cyan-300 font-semibold">{tgt.target}</td>
                  <td className="py-3 px-3 text-slate-300">{tgt.job}</td>
                  <td className="py-3 px-3 text-slate-400">{tgt.scrapeInterval}</td>
                  <td className="py-3 px-3 text-slate-500">{tgt.lastScrape}</td>
                  <td className="py-3 px-3 text-right">
                    <Badge variant="emerald">UP</Badge>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={5} className="py-6 text-center text-slate-500">No authoritative scrape-target inventory is available.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </PageContainer>
  );
}