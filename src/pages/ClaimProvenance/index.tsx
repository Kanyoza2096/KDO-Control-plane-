import { BadgeCheck, FileSearch, GitBranch, ShieldCheck } from 'lucide-react';
import { useMemo } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { CLAIM_PROVENANCE_CONTRACT, CLAIM_PROVENANCE_INVARIANTS } from '../../contracts/claimProvenance';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { Badge } from '../../components/ui/Badge';
import { StructuredRecord } from '../../components/ui/StructuredRecord';

export default function ClaimProvenancePage() {
  const query = useBackendQuery(['operator-evidence-records'], () => api.getOperatorEvidenceRecords(100), { refetchInterval: 30_000 });
  const records = useMemo(() => asList(query.data, ['items', 'records', 'work_items', 'workItems', 'data']), [query.data]);
  return <PageContainer>
    <div className="space-y-5 pb-8">
      <header className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.025] p-4 sm:p-5">
        <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-cyan-300">{CLAIM_PROVENANCE_CONTRACT}</div>
        <h1 className="mt-2 text-lg font-semibold text-slate-100">Claim Provenance</h1>
        <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">Every operational claim carries an explicit evidence posture. Provenance explains why a surface may display a claim without turning the Command Center into an authority.</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><FileSearch className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Source</div><p className="mt-1 text-xs leading-5 text-slate-500">Where the evidence originated: authoritative backend, provider, frontend-derived state, or missing.</p></div>
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><GitBranch className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Derivation</div><p className="mt-1 text-xs leading-5 text-slate-500">Direct, derived, correlated or certification-scoped. Correlation never becomes causation by implication.</p></div>
        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4"><ShieldCheck className="h-4 w-4 text-cyan-300" /><div className="mt-3 text-sm font-semibold text-slate-200">Authority</div><p className="mt-1 text-xs leading-5 text-slate-500">Verified and certified claims require authoritative evidence references; missing evidence remains unproven.</p></div>
      </section>

      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm font-semibold text-slate-200"><BadgeCheck className="h-4 w-4 text-cyan-300" />Observed backend evidence records</div><Badge variant={query.isError ? (records.length ? 'warning' : 'danger') : records.length ? 'success' : 'secondary'}>{query.isError ? (records.length ? 'STALE SNAPSHOT' : 'UNAVAILABLE') : `${records.length} RECORDS`}</Badge></div>
        <p className="mt-2 text-xs leading-5 text-slate-500">These are raw evidence work items from the backend, not synthetic claim examples and not automatically upgraded into verified claims.</p>
        {query.isLoading && !records.length ? <div className="mt-4"><AwaitingTelemetry label="Loading evidence records" detail="GET /operator-evidence/work-items"/></div> : query.isError && !records.length ? <div className="mt-4"><AwaitingTelemetry error={query.error?.message || 'Evidence records unavailable'}/></div> : records.length === 0 ? <div className="mt-4"><AwaitingTelemetry label="No evidence records returned" detail="The backend emitted no work items. No illustrative records are inserted."/></div> : <>{query.isError && <div className="mt-3 text-[10px] text-amber-300">Refresh failed · retained evidence records may be stale.</div>}<div className="mt-4 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">{records.map((record: any, index: number) => <details key={String(record?.id ?? record?.work_item_id ?? index)} className="rounded-xl border border-white/8 bg-black/15 p-3"><summary className="cursor-pointer text-xs text-slate-200">{String(record?.title ?? record?.name ?? record?.id ?? record?.work_item_id ?? `Evidence record ${index + 1}`)} <span className="ml-2 text-[10px] text-slate-500">{String(record?.status ?? record?.state ?? 'state unknown')}</span></summary><StructuredRecord value={record} className="mt-3"/></details>)}</div></>}
      </section>

      <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.025] p-4">
        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Provenance invariants</div>
        <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">{CLAIM_PROVENANCE_INVARIANTS.map((x) => <li key={x} className="text-[11px] leading-5 text-slate-500">• {x}</li>)}</ul>
      </section>
    </div>
  </PageContainer>;
}
