import { Activity, Brain, Database, Moon, Workflow } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { StatCard } from '../../components/ui/StatCard';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { StructuredRecord } from '../../components/ui/StructuredRecord';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { OperationalActivityIndicator } from '../../components/ui/OperationalActivityIndicator';

function recentCount(value: any): number | null {
  return Array.isArray(value) ? value.length : null;
}

export function DataFlowVisualizerPage() {
  const query = useBackendQuery(['organism-body', 'live'], () => api.getOrganismBody());
  const payload: any = query.data?.data ?? query.data ?? {};
  const vitals = payload?.vitals ?? {};
  const mind = payload?.mind ?? {};
  const hands = payload?.hands ?? {};
  const sleep = payload?.sleep ?? {};
  const counts = [
    { label: 'Runtime observations', value: recentCount(vitals.recent), icon: <Activity className="h-4 w-4 text-cyan-400"/> },
    { label: 'Mind events', value: recentCount(mind.recent), icon: <Brain className="h-4 w-4 text-violet-400"/> },
    { label: 'Action events', value: recentCount(hands.recent), icon: <Workflow className="h-4 w-4 text-emerald-400"/> },
    { label: 'Sleep / memory events', value: recentCount(sleep.recent), icon: <Moon className="h-4 w-4 text-amber-400"/> },
  ];
  const observed = Boolean(payload?.workspace_id || payload?.at || payload?.vitals || payload?.mind || payload?.hands || payload?.sleep);

  return <PageContainer>
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.2em] text-cyan-300"><Database className="h-4 w-4"/> KDO / SYSTEM / OBSERVABILITY</div>
          <h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">System Data Flow</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">A workspace-scoped snapshot of runtime vitals, decision activity, action events and learning signals. The current backend contract does not expose packet-level topology or network-hop telemetry, so this page does not invent a live pipeline.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2"><OperationalActivityIndicator active={query.isFetching} available={!query.isError && observed} label="System data flow snapshot" activeLabel="UPDATING" idleLabel="OBSERVED"/><Badge variant={query.isError ? (observed ? 'warning' : 'danger') : query.isLoading ? 'warning' : observed ? 'success' : 'secondary'}>{query.isError ? (observed ? 'STALE SNAPSHOT' : 'SOURCE UNAVAILABLE') : query.isLoading ? 'LOADING' : observed ? 'BACKEND SNAPSHOT' : 'UNKNOWN'}</Badge><button type="button" onClick={() => void query.refetch()} disabled={query.isFetching} className="rounded-xl border border-white/10 bg-white/[.03] px-3 py-2 text-xs text-slate-200 disabled:opacity-50">{query.isFetching ? 'Refreshing…' : 'Refresh'}</button></div>
      </header>
      {query.isLoading && !observed ? <AwaitingTelemetry label="Loading workspace system snapshot" detail="GET /organism/body"/> : query.isError && !observed ? <AwaitingTelemetry error={query.error?.message || 'System snapshot unavailable'}/> : !observed ? <AwaitingTelemetry label="No usable system snapshot returned" detail="The backend did not return recognized vitals, mind, hands or sleep sections."/> : <>
        {query.isError && <div role="status" className="rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-xs text-amber-200">Refresh failed · displaying the last successful workspace snapshot. Values may be stale.</div>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {counts.map((item) => <StatCard key={item.label} label={item.label} value={item.value == null ? '—' : item.value.toLocaleString()} delta="GET /organism/body" deltaType="neutral" icon={item.icon} live={item.value != null}/>)}
        </div>
        <BentoGrid>
          <BentoItem span="hero">
            <Card className="h-full space-y-3">
              <div className="flex items-center justify-between gap-2"><h2 className="text-sm font-bold text-slate-100">Runtime vitals</h2><Badge variant="secondary">{recentCount(vitals.recent) ?? '—'} recent observations</Badge></div>
              <StructuredRecord value={{ organism: vitals.organism, metabolism: vitals.metabolism, recent: vitals.recent }}/>
            </Card>
          </BentoItem>
          <BentoItem span="tall-3">
            <Card className="h-full space-y-3"><div className="flex items-center justify-between gap-2"><h2 className="text-sm font-bold text-slate-100">Mind activity</h2><Badge variant="secondary">{recentCount(mind.recent) ?? '—'} events</Badge></div><StructuredRecord value={mind.recent}/></Card>
          </BentoItem>
          <BentoItem span="tall-3">
            <Card className="h-full space-y-3"><div className="flex items-center justify-between gap-2"><h2 className="text-sm font-bold text-slate-100">Action activity</h2><Badge variant="secondary">{recentCount(hands.recent) ?? '—'} events</Badge></div><StructuredRecord value={hands.recent}/></Card>
          </BentoItem>
          <BentoItem span="tall-3">
            <Card className="h-full space-y-3"><div className="flex items-center justify-between gap-2"><h2 className="text-sm font-bold text-slate-100">Learning & memory</h2><Badge variant="secondary">{recentCount(sleep.recent) ?? '—'} events</Badge></div><StructuredRecord value={sleep.recent}/></Card>
          </BentoItem>
          <BentoItem span="wide">
            <Card className="h-full space-y-3"><div className="flex items-center gap-2"><Activity className="h-4 w-4 text-cyan-300"/><h2 className="text-sm font-bold text-slate-100">Message bus & synapse state</h2></div><StructuredRecord value={{ bus: vitals.bus, synapses: vitals.synapses }}/></Card>
          </BentoItem>
        </BentoGrid>
        <div className="border-t border-white/[.07] pt-3 text-[10px] font-mono text-slate-500">WORKSPACE: {String(payload.workspace_id ?? 'UNKNOWN')} · OBSERVED AT: {String(payload.at ?? 'NOT SUPPLIED')} · SOURCE: GET /organism/body</div>
      </>}
    </div>
  </PageContainer>;
}
