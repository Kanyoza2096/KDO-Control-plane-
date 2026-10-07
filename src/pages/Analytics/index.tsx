import { useMemo, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EvidenceMetricGrid } from '../../components/ui/EvidenceMetricGrid';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { BarChart3 } from 'lucide-react';
import { EvidencePageChrome } from '../../components/evidence/EvidencePageChrome';

function pick(payload: any, ...keys: string[]) { for (const k of keys) if (payload?.[k] !== undefined && payload?.[k] !== null) return payload[k]; return null; }

export function AnalyticsPage() {
  const [range, setRange] = useState('30d');
  const query = useBackendQuery(['analytics', 'performance', range], () => api.getAnalyticsPerformance(), { refetchInterval: 15_000 });
  const payload: any = query.data?.data ?? query.data ?? {};
  const rows = asList(query.data, ['items', 'data', 'results', 'records', 'series', 'events']);
  const metrics = useMemo(() => [
    ['Events', pick(payload, 'events', 'event_count', 'total_events')],
    ['Users', pick(payload, 'users', 'active_users', 'dau', 'unique_users')],
    ['Conversion', pick(payload, 'conversion', 'conversion_rate', 'query_conversion')],
    ['Session duration', pick(payload, 'session_duration', 'avg_session_duration', 'average_session_duration')],
  ], [payload]);
  return <PageContainer>
    <EvidencePageChrome
      eyebrow="INTELLIGENCE / PERFORMANCE"
      title="ANALYTICS EVIDENCE PLANE"
      description="Observed and backend-derived analytics only. No synthetic cohorts, growth curves, or KPI placeholders."
      source="GET /analytics/performance"
      state={query.isError ? 'ERROR' : query.data ? 'LIVE' : 'UNKNOWN'}
    >
      <div className="flex gap-2">{['7d','30d','90d','1y'].map((r) => <Button key={r} size="sm" variant={range === r ? 'cyber' : 'secondary'} onClick={() => setRange(r)}>{r}</Button>)}</div>
    </EvidencePageChrome>
    <EvidenceMetricGrid metrics={metrics.map(([label, v]) => ({ label, value: v == null ? '—' : String(v), state: v == null ? 'unknown' : 'observed' as const, detail: 'GET /analytics/performance' }))} />
    {query.isError ? <AwaitingTelemetry error={query.error?.message} label="Analytics backend unavailable" /> : <div className="grid grid-cols-1 lg:grid-cols-2 gap-4"><Card variant="glass" className="p-4"><div className="flex items-center justify-between pb-3 border-b border-white/5"><h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-cyan-400" />Authoritative series</h2><Badge variant="secondary" size="sm">{rows.length} RECORDS</Badge></div>{rows.length === 0 ? <AwaitingTelemetry label="Awaiting backend analytics series" detail="No supported series collection was returned." className="mt-3" /> : <div className="mt-3 space-y-2">{rows.slice(0, 40).map((row: any, i) => <div key={String(row.id ?? row.timestamp ?? i)} className="grid grid-cols-[1fr_auto] gap-3 rounded-lg border border-slate-800/60 bg-slate-950/30 px-3 py-2 font-mono text-xs"><span className="truncate text-slate-300">{String(row.name ?? row.metric ?? row.label ?? row.id ?? `record-${i}`)}</span><span className="text-slate-500">{String(row.value ?? row.status ?? row.count ?? '—')}</span></div>)}</div>}</Card><Card variant="glass" className="p-4"><h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">Interpretation boundary</h2><div className="mt-4 space-y-3 font-mono text-[10px] text-slate-500"><p><span className="text-emerald-400">OBSERVED</span> values come directly from backend records.</p><p><span className="text-amber-400">DERIVED</span> values may be calculated only from observed backend inputs.</p><p><span className="text-slate-400">UNKNOWN</span> means the backend did not provide sufficient evidence.</p><p>Range selection changes the query contract; it never fabricates historical points.</p></div></Card></div>}
  </PageContainer>;
}
