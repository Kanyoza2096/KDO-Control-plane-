import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { useStore } from '../../store/useStore';
import { Flame, Play, Terminal, Database, Server, RefreshCw, BarChart } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

export function PrometheusMetricsPage() {
  const { showToast } = useStore();
  const [promql, setPromql] = useState('rate(node_cpu_seconds_total{mode="system"}[5m]) * 100');
  const [queryOutput, setQueryOutput] = useState(`{__name__="node_cpu_seconds_total", cpu="0", mode="system", instance="kdo-worker-01"} => 4.82%
{__name__="node_cpu_seconds_total", cpu="1", mode="system", instance="kdo-worker-01"} => 5.14%
{__name__="node_cpu_seconds_total", cpu="2", mode="system", instance="kdo-worker-02"} => 3.90%
{__name__="node_cpu_seconds_total", cpu="3", mode="system", instance="kdo-worker-02"} => 6.20%`);

  const runQuery = () => {
    showToast('PromQL query evaluated against TSDB storage engine.');
  };

  const TARGETS = [
    { target: 'https://cluster-01.kdo.internal:9100/metrics', job: 'node-exporter', state: 'UP', scrapeInterval: '15s', lastScrape: '2s ago' },
    { target: 'https://gateway-04.kdo.internal:8080/metrics', job: 'api-gateway', state: 'UP', scrapeInterval: '10s', lastScrape: '1s ago' },
    { target: 'https://h100-gpu-02.kdo.internal:9400/metrics', job: 'dcgm-gpu-exporter', state: 'UP', scrapeInterval: '5s', lastScrape: '3s ago' },
    { target: 'https://db-replica-08.kdo.internal:9187/metrics', job: 'postgres-exporter', state: 'UP', scrapeInterval: '30s', lastScrape: '12s ago' },
  ];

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

        <Badge variant="amber" size="md">
          v2.52.0 Prometheus LTS
        </Badge>
      </div>

      <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <span className="text-slate-300 font-bold uppercase flex items-center gap-2">
            <Terminal className="w-4 h-4 text-cyan-400" />
            PromQL Query Console
          </span>
          <Button size="sm" variant="primary" onClick={runQuery} icon={<Play className="w-3.5 h-3.5" />}>
            Execute Query
          </Button>
        </div>

        <div className="flex gap-2">
          <Input
            value={promql}
            onChange={(e) => setPromql(e.target.value)}
            className="flex-1 text-cyan-300 font-mono"
          />
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/90 border border-white/5 whitespace-pre-wrap text-emerald-300 font-mono text-xs">
          {queryOutput}
        </div>
      </Card>

      <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Server className="w-4 h-4 text-cyan-400" />
            Scrape Target Pool
          </h2>
          <span className="text-slate-500">4 / 4 Targets Healthy</span>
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
              {TARGETS.map((tgt, i) => (
                <tr key={i} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-3 text-cyan-300 font-semibold">{tgt.target}</td>
                  <td className="py-3 px-3 text-slate-300">{tgt.job}</td>
                  <td className="py-3 px-3 text-slate-400">{tgt.scrapeInterval}</td>
                  <td className="py-3 px-3 text-slate-500">{tgt.lastScrape}</td>
                  <td className="py-3 px-3 text-right">
                    <Badge variant="emerald">UP</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </PageContainer>
  );
}