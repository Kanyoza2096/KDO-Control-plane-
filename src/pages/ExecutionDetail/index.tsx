import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Database, GitBranch, Search, ShieldCheck, ShieldAlert, Radio, Link2, Building2 } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';

const CHAIN = [
  ['intent', 'INTENT'], ['governance', 'GOVERNANCE'], ['actionKernel', 'ACTION KERNEL'],
  ['connector', 'CONNECTOR'], ['providerReceipt', 'PROVIDER RECEIPT'], ['canonicalOutcome', 'CANONICAL OUTCOME'],
  ['verification', 'VERIFICATION'], ['reconciliation', 'RECONCILIATION'],
] as const;

function value(v: unknown) { return v === null || v === undefined || v === '' ? 'UNKNOWN' : String(v); }
function tone(state: string) { return state === 'AVAILABLE' ? 'text-emerald-200 border-emerald-300/15 bg-emerald-300/[.025]' : state === 'REQUIRED' ? 'text-amber-200 border-amber-300/15 bg-amber-300/[.025]' : 'text-slate-300 border-white/[.07] bg-white/[.02]'; }

export function ExecutionDetailPage() {
  const workspaceId = useStore(s => s.workspaceId);
  const [executionId, setExecutionId] = useState('');
  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [investigation, setInvestigation] = useState<any>(null);
  const [investigationError, setInvestigationError] = useState<string | null>(null);

  useEffect(() => {
    const pending = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('kdo.executionDetailId') : null;
    if (pending) { sessionStorage.removeItem('kdo.executionDetailId'); setExecutionId(pending); void inspect(pending); }
  }, []);

  async function inspect(id = executionId) {
    const clean = id.trim();
    if (!clean) { setError('Execution ID is required.'); return; }
    if (!workspaceId) { setError('Workspace scope is required to inspect execution evidence.'); return; }
    setLoading(true); setError(null); setDetail(null); setInvestigation(null); setInvestigationError(null);
    try {
      const executionDetail = await api.getExecutionDetail(clean);
      setDetail(executionDetail);
      try { setInvestigation(await api.getOperatorInvestigation(clean)); }
      catch (causeError) { setInvestigationError(causeError instanceof Error ? causeError.message : 'Operator investigation unavailable.'); }
    }
    catch (e) { setError(e instanceof Error ? e.message : 'Execution detail unavailable.'); }
    finally { setLoading(false); }
  }

  const summary = detail?.summary ?? {};
  const sections = detail?.sections ?? {};
  const identity = sections.identity?.data ?? {};
  const governance = sections.governance?.data;
  const verification = sections.verification?.data ?? {};
  const reconciliation = sections.reconciliation?.data ?? {};
  const outcome = sections.canonicalOutcome?.data ?? {};
  const provider = sections.providerReceipt?.data ?? {};
  const businessSuccess = verification.businessSuccess;
  const posture = useMemo(() => reconciliation.required ? 'RECONCILIATION REQUIRED' : value(summary.status), [summary.status, reconciliation.required]);
  const investigationChain = investigation?.chain ?? {};
  const investigationIdentity = investigation?.identity ?? {};
  const investigationSummary = investigation?.summary ?? {};

  return <PageContainer><div className="kdo-phase6-detail space-y-5">
    <header className="rounded-[2rem] border border-violet-300/15 bg-violet-300/[.025] p-5 sm:p-6">
      <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-violet-300"><GitBranch className="h-4 w-4"/> KDO / EXECUTION / UNIFIED DETAIL</div>
      <h1 className="mt-2 text-3xl font-semibold text-white sm:text-4xl">Execution Detail</h1>
      <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-400">One backend-owned investigation surface for the complete evidence chain. This page observes authoritative state; it does not grant execution or reconciliation authority.</p>
    </header>

    <section className="rounded-3xl border border-white/[.08] bg-white/[.02] p-4 sm:p-5">
      <div className="grid gap-3 md:grid-cols-[1fr_auto]">
        <label className="text-xs text-slate-500"><Search className="mr-2 inline h-3.5 w-3.5"/>Execution ID
          <input value={executionId} onChange={e => setExecutionId(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') void inspect(); }} placeholder="execution…" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-sm text-white outline-none focus:border-violet-300/30" />
        </label>
        <button onClick={() => void inspect()} disabled={loading} className="h-11 self-end rounded-xl border border-violet-300/20 bg-violet-300/[.07] px-4 text-xs font-medium text-violet-100">{loading ? 'Inspecting…' : 'Inspect execution'}</button>
      </div>
      {error && <div className="mt-3 rounded-xl border border-rose-300/20 bg-rose-300/[.04] p-3 text-xs text-rose-200">{error}</div>}
    </section>

    {detail && <>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[['Execution', detail.executionId], ['Status', posture], ['Provider', provider.provider], ['Intent', identity.intentId], ['Decision', identity.decisionId]].map(([label, val]) => <div key={label} className="rounded-2xl border border-white/[.07] bg-white/[.02] p-4"><div className="text-[9px] font-mono uppercase tracking-[.15em] text-slate-600">{label}</div><div className="mt-2 break-all text-xs text-slate-200">{value(val)}</div></div>)}
      </section>

      <section className="rounded-3xl border border-white/[.08] bg-white/[.02] p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-violet-300"><Database className="h-4 w-4"/> Authoritative evidence chain</div>
        <div className="flex flex-col gap-2 xl:flex-row xl:items-stretch">{CHAIN.map(([key, label], i) => { const section = sections[key] ?? {}; return <div key={key} className="flex min-w-0 flex-1 items-center gap-2 xl:items-stretch"><article className={`min-w-0 flex-1 rounded-2xl border p-3 ${tone(String(section.state ?? 'UNKNOWN'))}`}><div className="text-[9px] font-mono uppercase tracking-[.12em] opacity-70">{label}</div><div className="mt-2 break-words text-xs font-medium">{value(section.state)}</div></article>{i < CHAIN.length - 1 && <ArrowRight className="hidden h-4 w-4 shrink-0 self-center text-slate-700 xl:block"/>}</div>; })}</div>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <article className="rounded-3xl border border-cyan-300/15 bg-cyan-300/[.02] p-4 sm:p-5"><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300"><ShieldCheck className="h-4 w-4"/> Governance & identity</div><pre className="mt-4 max-h-[40vh] overflow-auto rounded-2xl border border-white/[.06] bg-black/20 p-4 text-[10px] leading-5 text-slate-300">{JSON.stringify({ governance, identity }, null, 2)}</pre></article>
        <article className={`rounded-3xl border p-4 sm:p-5 ${reconciliation.required ? 'border-amber-300/15 bg-amber-300/[.02]' : 'border-emerald-300/15 bg-emerald-300/[.02]'}`}><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em]">{reconciliation.required ? <AlertTriangle className="h-4 w-4 text-amber-300"/> : <CheckCircle2 className="h-4 w-4 text-emerald-300"/>}<span className={reconciliation.required ? 'text-amber-300' : 'text-emerald-300'}>Outcome & reconciliation</span></div><div className="mt-4 grid gap-2 sm:grid-cols-2"><div><div className="text-[9px] font-mono text-slate-600">CANONICAL OUTCOME</div><div className="mt-1 text-xs text-slate-200">{value(outcome.status)}</div></div><div><div className="text-[9px] font-mono text-slate-600">BUSINESS SUCCESS</div><div className="mt-1 text-xs text-slate-200">{value(businessSuccess)}</div></div><div><div className="text-[9px] font-mono text-slate-600">VERIFICATION</div><div className="mt-1 text-xs text-slate-200">{value(verification.state ?? sections.verification?.state)}</div></div><div><div className="text-[9px] font-mono text-slate-600">RECONCILIATION</div><div className="mt-1 text-xs text-amber-200">{value(reconciliation.state)}</div></div></div><div className="mt-4 rounded-xl border border-white/[.06] bg-black/15 p-3 text-[10px] leading-5 text-slate-500">Provider receipt, canonical outcome, verification, and business success are intentionally separate evidence classes. The UI does not infer success when evidence is missing.</div></article>
      </section>

      <section className="rounded-3xl border border-white/[.07] bg-white/[.02] p-4 sm:p-5"><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-slate-500"><ShieldAlert className="h-4 w-4"/> Authority boundary</div><div className="mt-3 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-white/[.06] p-3 text-xs text-slate-300">Read-only: <b className="text-emerald-200">YES</b></div><div className="rounded-2xl border border-white/[.06] p-3 text-xs text-slate-300">Action authority: <b className="text-amber-200">NOT GRANTED</b></div><div className="rounded-2xl border border-white/[.06] p-3 text-xs text-slate-300">Reconciliation authority: <b className="text-amber-200">BACKEND SERVICE</b></div></div></section>

      <section className="rounded-3xl border border-fuchsia-300/15 bg-fuchsia-300/[.02] p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-fuchsia-300"><Radio className="h-4 w-4"/> Operator investigation</div>
        <p className="mt-2 text-xs leading-5 text-slate-500">One backend-owned association surface joining incident signal, governance, execution, connector evidence, correlated events, and business outcome evidence. Correlation is association only; no root cause is inferred.</p>
        {investigationError && <div className="mt-3 rounded-xl border border-amber-300/15 bg-amber-300/[.03] p-3 text-xs text-amber-200">{investigationError}</div>}
        {investigation && <div className="mt-4 space-y-4">
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
            {[["SIGNAL", investigationChain.signal?.state], ["EVENTS", investigationChain.events?.state], ["CONNECTOR", investigationChain.connector?.state], ["BUSINESS OUTCOME", investigationChain.businessOutcome?.state], ["CAUSALITY", investigation?.causality?.status]].map(([label, state]) => <div key={String(label)} className="rounded-2xl border border-white/[.06] bg-black/15 p-3"><div className="text-[9px] font-mono uppercase tracking-[.12em] text-slate-600">{label}</div><div className="mt-1 text-xs text-slate-200">{value(state)}</div></div>)}
          </div>
          <div className="grid gap-4 xl:grid-cols-3">
            <article className="rounded-2xl border border-white/[.06] bg-black/15 p-4"><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.16em] text-slate-500"><Link2 className="h-4 w-4"/> Identity links</div><pre className="mt-3 max-h-56 overflow-auto text-[10px] leading-5 text-slate-400">{JSON.stringify(investigationIdentity, null, 2)}</pre></article>
            <article className="rounded-2xl border border-white/[.06] bg-black/15 p-4"><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.16em] text-slate-500"><Building2 className="h-4 w-4"/> Connector evidence</div><pre className="mt-3 max-h-56 overflow-auto text-[10px] leading-5 text-slate-400">{JSON.stringify(investigationChain.connector?.data ?? {}, null, 2)}</pre></article>
            <article className="rounded-2xl border border-white/[.06] bg-black/15 p-4"><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.16em] text-slate-500"><CheckCircle2 className="h-4 w-4"/> Outcome evidence</div><pre className="mt-3 max-h-56 overflow-auto text-[10px] leading-5 text-slate-400">{JSON.stringify(investigationChain.businessOutcome?.data ?? {}, null, 2)}</pre></article>
          </div>
          <div className="rounded-2xl border border-cyan-300/10 bg-cyan-300/[.02] p-3 text-[10px] leading-5 text-slate-500">Events linked by explicit execution, command, transaction, or correlation identifiers are shown as <b className="text-cyan-200">association only</b>. No timestamp, health state, provider response, or visual proximity is converted into causal proof.</div>
        </div>}
      </section>
    </>}
    {!detail && !error && <div className="rounded-3xl border border-white/[.07] bg-white/[.02] p-8 text-center text-sm text-slate-500"><GitBranch className="mx-auto mb-3 h-6 w-6 text-slate-600"/>Enter an execution ID to open its canonical evidence chain.</div>}
  </div></PageContainer>;
}
