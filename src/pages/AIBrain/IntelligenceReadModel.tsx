import { useMemo } from 'react';
import { Activity, BrainCircuit, FileCheck2, Gavel, RefreshCw, ShieldCheck, Waypoints } from 'lucide-react';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { Button } from '../../components/ui/Button';
import { AIBrainPanel, EvidenceEmpty, ProvenancePill, SourceRoute } from './AIBrainPrimitives';
import { describeActivityType, describeFieldValue } from '../../lib/activityLanguage';

type Payload = Record<string, any>;

function unwrap(value: any): Payload {
  if (!value || typeof value !== 'object') return {};
  const data = value.data && typeof value.data === 'object' ? value.data : value;
  return data as Payload;
}
function itemsOf(value: any): any[] {
  const payload = unwrap(value);
  return Array.isArray(payload.items) ? payload.items : [];
}
function stateOf(value: any): string {
  const payload = unwrap(value);
  return String(payload.source?.state ?? payload.state ?? payload.status ?? 'UNKNOWN').toUpperCase();
}
function countOf(value: any): number | null {
  const payload = unwrap(value);
  const candidates = [payload.page?.total, payload.page?.returned, payload.records, payload.total, payload.count];
  const found = candidates.find((candidate) => typeof candidate === 'number' && Number.isFinite(candidate));
  return typeof found === 'number' ? found : null;
}
function textOf(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}
function formatTime(value: unknown): string {
  if (typeof value !== 'string' || !value) return 'Timestamp not persisted';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Timestamp not persisted' : date.toLocaleString();
}
function stateLabel(state: string): 'OBSERVED' | 'UNAVAILABLE' | 'UNKNOWN' | 'PARTIAL' {
  if (state === 'OBSERVED' || state === 'UNAVAILABLE' || state === 'PARTIAL') return state;
  return 'UNKNOWN';
}

function SourceState({ state }: { state: string }) {
  if (state === 'EMPTY') {
    return <span className="inline-flex rounded-md border border-slate-400/20 bg-slate-400/[.06] px-2 py-1 font-mono text-[9px] uppercase tracking-[.08em] text-slate-400">EMPTY · SOURCE REACHABLE</span>;
  }
  return <ProvenancePill state={stateLabel(state)} />;
}

function RecordList({ rows, emptyTitle, emptyDetail }: { rows: any[]; emptyTitle: string; emptyDetail: string }) {
  if (!rows.length) return <EvidenceEmpty title={emptyTitle} detail={emptyDetail} icon={<Activity className="h-4 w-4" />} />;
  return (
    <div className="space-y-2">
      {rows.slice(0, 8).map((row, index) => {
        const id = textOf(row.id ?? row.decision_id ?? row.receipt_id ?? row.event_id, `record-${index + 1}`);
        const title = textOf(row.title ?? row.topic, row.event_type || row.kind || row.action_name ? describeActivityType(row.event_type ?? row.kind ?? row.action_name) : 'Untitled evidence record');
        const detail = textOf(row.summary ?? row.detail, row.status ?? row.state ? describeFieldValue('status', row.status ?? row.state) : row.provider ? `Provider: ${String(row.provider)}` : 'No descriptive detail was persisted.');
        const timestamp = row.occurred_at ?? row.completed_at ?? row.started_at ?? row.created_at;
        return (
          <article key={id} className="rounded-xl border border-white/[.08] bg-black/15 p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="break-words text-xs font-semibold text-slate-200">{title}</p>
                <p className="mt-1 break-words text-[11px] leading-5 text-slate-400">{detail}</p>
              </div>
              <span className="rounded-md border border-white/10 px-2 py-1 text-[9px] text-slate-500">{describeFieldValue('status', row.status ?? row.state ?? 'recorded')}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-slate-600">
              <span>{formatTime(timestamp)}</span><details><summary className="cursor-pointer">Technical record reference</summary><code className="break-all">{id}</code></details>
              {row.provider && <span>Provider: {String(row.provider)}</span>}
              {row.model && <span>Model: {String(row.model)}</span>}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function IntelligenceReadModel({ workspaceId, enabled }: { workspaceId: string | null; enabled: boolean }) {
  const overview = useBackendQuery(['intelligence-brain', 'overview', workspaceId], () => api.getIntelligenceBrainOverview(), { enabled, refetchInterval: 20_000 });
  const activity = useBackendQuery(['intelligence-brain', 'activity', workspaceId], () => api.getIntelligenceBrainActivity(40), { enabled, refetchInterval: 30_000 });
  const decisions = useBackendQuery(['intelligence-brain', 'decisions', workspaceId], () => api.getIntelligenceBrainDecisions('director_decisions', 40), { enabled, refetchInterval: 30_000 });
  const cognition = useBackendQuery(['intelligence-brain', 'cognition', workspaceId], () => api.getIntelligenceBrainCognition('agent_workforce_events', 40), { enabled, refetchInterval: 30_000 });
  const receipts = useBackendQuery(['intelligence-brain', 'receipts', workspaceId], () => api.getIntelligenceBrainReceipts(40), { enabled, refetchInterval: 45_000 });
  const contract = useBackendQuery(['intelligence-brain', 'contract'], () => api.getIntelligenceBrainContract(), { enabled, refetchInterval: 120_000 });

  const summary = useMemo(() => {
    const payload = unwrap(overview.data);
    const sourceMap = payload.sources && typeof payload.sources === 'object' ? payload.sources : {};
    const sources = Object.entries(sourceMap).map(([name, descriptor]: [string, any]) => ({ name, ...(descriptor && typeof descriptor === 'object' ? descriptor : {}) }));
    return { payload, sources };
  }, [overview.data]);
  const allQueries = [overview, activity, decisions, cognition, receipts, contract];
  const refreshing = allQueries.some((query) => query.isFetching);
  const refresh = () => { allQueries.forEach((query) => { void query.refetch(); }); };
  const sections = [
    { id: 'evidence', label: 'Evidence graph activity', route: 'GET /api/v1/intelligence/brain/activity', query: activity, icon: <Waypoints className="h-4 w-4" /> },
    { id: 'decisions', label: 'Director decisions', route: 'GET /api/v1/intelligence/brain/decisions', query: decisions, icon: <Gavel className="h-4 w-4" /> },
    { id: 'cognition', label: 'Cognition events', route: 'GET /api/v1/intelligence/brain/cognition', query: cognition, icon: <BrainCircuit className="h-4 w-4" /> },
    { id: 'receipts', label: 'Model & provider receipts', route: 'GET /api/v1/intelligence/brain/receipts', query: receipts, icon: <FileCheck2 className="h-4 w-4" /> },
  ];

  return (
    <AIBrainPanel
      id="aib-intelligence-read-model"
      title="Intelligence Read Model"
      subtitle="Live, workspace-scoped evidence from KDO's canonical intelligence stores. These records describe observed cognition and decisions; they do not grant execution authority."
      icon={<BrainCircuit className="h-4 w-4" />}
      badge={<ProvenancePill state={enabled ? stateLabel(stateOf(overview.data)) : 'UNKNOWN'} detail="Backend-reported source state" />}
      actions={<Button type="button" size="sm" variant="outline" onClick={refresh} loading={refreshing} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>Refresh intelligence</Button>}
    >
      {!workspaceId ? (
        <EvidenceEmpty title="Workspace context required" detail="Intelligence reads are disabled until an authenticated workspace is selected." icon={<ShieldCheck className="h-4 w-4" />} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {[
              { label: 'Evidence activity', value: countOf(activity.data), query: activity },
              { label: 'Director decisions', value: countOf(decisions.data), query: decisions },
              { label: 'Cognition events', value: countOf(cognition.data), query: cognition },
              { label: 'Model receipts', value: countOf(receipts.data), query: receipts },
            ].map((metric) => (
              <div key={metric.label} className="rounded-xl border border-white/[.08] bg-white/[.025] p-3">
                <p className="font-mono text-[9px] uppercase tracking-[.1em] text-slate-500">{metric.label}</p>
                <p className="mt-2 text-xl font-semibold tabular-nums text-slate-100">{metric.value == null ? '—' : metric.value}</p>
                <SourceState state={stateOf(metric.query.data)} />
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-xl border border-cyan-300/10 bg-cyan-300/[.025] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[9px] uppercase tracking-[.12em] text-cyan-200/80">Source availability</span>
              <SourceRoute>GET /api/v1/intelligence/brain/overview</SourceRoute>
            </div>
            {summary.sources.length ? (
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {summary.sources.slice(0, 10).map((source: any, index: number) => (
                  <div key={String(source.name ?? source.id ?? index)} className="flex items-center justify-between gap-2 rounded-lg border border-white/[.06] bg-black/15 px-3 py-2">
                    <span className="min-w-0 break-all text-[10px] text-slate-300">{textOf(source.name ?? source.id ?? source.source, 'Unnamed source')}</span>
                    <span className="font-mono text-[9px] text-slate-500">{textOf(source.state, 'UNKNOWN')}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-slate-500">{overview.isError ? 'Overview source unavailable; source inventory is not inferred.' : 'Waiting for backend source inventory.'}</p>
            )}
          </div>
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            {sections.map((section) => {
              const payload = unwrap(section.query.data);
              const rows = itemsOf(section.query.data);
              const error = section.query.isError ? 'This source could not be read. Existing data, if any, is not replaced with synthetic records.' : null;
              return (
                <section key={section.id} className="min-w-0">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">{section.icon}{section.label}</div>
                    <ProvenancePill state={stateLabel(stateOf(section.query.data))} />
                  </div>
                  {error ? <EvidenceEmpty title="Source unavailable" detail={error} /> : (
                    <RecordList rows={rows} emptyTitle={stateOf(section.query.data) === 'EMPTY' ? 'No records observed' : 'No records returned'} emptyDetail="The endpoint returned no records for this query. This is not interpreted as proof that the capability does not exist." />
                  )}
                  <div className="mt-2"><SourceRoute>{section.route}</SourceRoute></div>
                  {Array.isArray(payload.unknowns) && payload.unknowns.length > 0 && <p className="mt-1 text-[10px] text-amber-300/70">Unreported fields: {payload.unknowns.slice(0, 4).join(', ')}</p>}
                </section>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[.06] pt-3">
            <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase text-emerald-300"><ShieldCheck className="h-3 w-3" /> Advisory only</span>
            <span className="font-mono text-[9px] text-slate-500">Execution authority: {String(unwrap(contract.data).execution_authority ?? 'not supplied')}</span>
            <span className="font-mono text-[9px] text-slate-500">Read only: {unwrap(contract.data).read_only === true ? 'yes' : 'not confirmed'}</span>
          </div>
        </>
      )}
    </AIBrainPanel>
  );
}
