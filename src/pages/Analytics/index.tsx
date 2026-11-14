import { useMemo, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EvidenceMetricGrid } from '../../components/ui/EvidenceMetricGrid';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { BarChart3, Download, RefreshCw, Search, X } from 'lucide-react';
import { EvidencePageChrome } from '../../components/evidence/EvidencePageChrome';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';

function searchableText(value: unknown, depth = 0): string {
  if (value == null || depth > 5) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map((item) => searchableText(item, depth + 1)).join(' ');
  if (typeof value === 'object') return Object.entries(value as Record<string, unknown>).map(([key, item]) => key + ' ' + searchableText(item, depth + 1)).join(' ');
  return '';
}

function pick(payload: any, ...keys: string[]) { for (const k of keys) if (payload?.[k] !== undefined && payload?.[k] !== null) return payload[k]; return null; }

export function AnalyticsPage() {
  const [range, setRange] = useState('30d');
  const [search, setSearch] = useState('');
  const query = useBackendQuery(['analytics', 'performance', range], () => api.getAnalyticsPerformance(range), { refetchInterval: 15_000 });
  const payload: any = query.data?.data ?? query.data ?? {};
  const rows = asList(query.data, ['items', 'data', 'results', 'records', 'series', 'events']);
  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row: any) => searchableText(row).toLowerCase().includes(term));
  }, [rows, search]);
  const exportRows = () => {
    if (!filteredRows.length) return;
    const columns = Array.from(new Set(filteredRows.flatMap((row: any) => Object.keys(row ?? {}))));
    const csvCell = (value: unknown) => `\"${String(value ?? '').replace(/\"/g, '\"\"')}\"`;
    const csv = [columns.map(csvCell).join(','), ...filteredRows.map((row: any) => columns.map((key) => csvCell(typeof row?.[key] === 'object' ? JSON.stringify(row[key]) : row?.[key])).join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a'); link.href = url; link.download = `kdo-analytics-${range}.csv`; link.click(); URL.revokeObjectURL(url);
  };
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
      state={query.isError ? (query.data ? 'STALE' : 'ERROR') : query.data ? 'LIVE' : 'UNKNOWN'}
    >
      <div className="flex flex-wrap items-center gap-2">{['7d','30d','90d','1y'].map((r) => <Button key={r} size="sm" variant={range === r ? 'cyber' : 'secondary'} onClick={() => setRange(r)} aria-pressed={range === r}>{r}</Button>)}<Button size="sm" variant="secondary" onClick={() => void query.refetch()} disabled={query.isFetching}><RefreshCw className={`h-3.5 w-3.5 mr-1 ${query.isFetching ? 'animate-spin' : ''}`} />Refresh</Button><Button size="sm" variant="secondary" onClick={exportRows} disabled={!filteredRows.length}><Download className="h-3.5 w-3.5 mr-1" />Export CSV</Button></div>
    </EvidencePageChrome>
    <EvidenceMetricGrid metrics={metrics.map(([label, v]) => ({ label, value: v == null ? '—' : String(v), state: v == null ? 'unknown' : 'observed' as const, detail: 'GET /analytics/performance' }))} />
    {query.isError && !query.data ? <AwaitingTelemetry error={query.error?.message} label="Analytics backend unavailable" /> : <BentoGrid className="mt-4" aria-label="Analytics evidence workspace"><BentoItem span="medium-tall"><Card variant="glass" className="h-full p-4">{query.isError && <div role="status" className="mb-3 rounded-lg border border-amber-400/20 bg-amber-400/5 p-2 text-[10px] text-amber-200">Refresh failed · the last successful analytics snapshot is retained and may be stale.</div>}<div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/5"><h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-cyan-400" />Authoritative series</h2><Badge variant="secondary" size="sm">{filteredRows.length} / {rows.length} RECORDS</Badge></div><div className="mt-3 flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/40 px-3"><Search className="h-4 w-4 text-slate-500" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search observed records…" aria-label="Search analytics records" className="min-w-0 flex-1 bg-transparent py-2 text-xs text-slate-200 outline-none placeholder:text-slate-600" />{search && <button type="button" aria-label="Clear search" onClick={() => setSearch('')} className="text-slate-500 hover:text-white"><X className="h-4 w-4" /></button>}</div>{filteredRows.length === 0 ? <AwaitingTelemetry label={search ? "No matching analytics records" : "Awaiting backend analytics series"} detail={search ? "Try a different search term or clear the search." : "No supported series collection was returned."} className="mt-3" /> : <div className="mt-3 space-y-2">{filteredRows.slice(0, 100).map((row: any, i) => <div key={String(row.id ?? row.timestamp ?? i)} className="grid grid-cols-[1fr_auto] gap-3 rounded-lg border border-slate-800/60 bg-slate-950/30 px-3 py-2 font-mono text-xs"><span className="truncate text-slate-300">{String(row.name ?? row.metric ?? row.label ?? row.id ?? `record-${i}`)}</span><span className="text-slate-500">{String(row.value ?? row.status ?? row.count ?? '—')}</span></div>)}</div>}</Card><Card variant="glass" className="p-4"><h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">Interpretation boundary</h2><div className="mt-4 space-y-3 font-mono text-[10px] text-slate-500"><p><span className="text-emerald-400">OBSERVED</span> values come directly from backend records.</p><p><span className="text-amber-400">DERIVED</span> values may be calculated only from observed backend inputs.</p><p><span className="text-slate-400">UNKNOWN</span> means the backend did not provide sufficient evidence.</p><p>Range selection changes the query contract; it never fabricates historical points.</p></div></Card></BentoItem></BentoGrid>}
  </PageContainer>;
}
