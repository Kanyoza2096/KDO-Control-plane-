import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, Clock3, GitMerge, PackageCheck, RefreshCw, Server, ShieldAlert, Sparkles } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { api } from '../../lib/apiClient';
import { buildExecutionOperationsSnapshot, EXECUTION_OPERATIONS_CONTRACT, type ExecutionOperationsSnapshot } from '../../contracts/executionOperations';

const text = (v: unknown) => v === undefined || v === null || v === '' ? 'UNKNOWN' : String(v);
const count = (v: unknown) => typeof v === 'number' ? v.toLocaleString() : text(v);

function Metric({ label, value, detail }: { label: string; value: unknown; detail: string }) {
  return <div className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4 transition hover:border-cyan-300/20 hover:bg-white/[.04]">
    <div className="text-[9px] font-mono uppercase tracking-[.18em] text-slate-600">{label}</div>
    <div className="mt-2 text-xl font-semibold tracking-tight text-white">{text(value)}</div>
    <div className="mt-1 text-[10px] text-slate-600">{detail}</div>
  </div>;
}
function Card({ title, kicker, icon, children, tone = 'default' }: { title: string; kicker?: string; icon: React.ReactNode; children: React.ReactNode; tone?: 'default' | 'cyan' | 'amber' | 'emerald' }) {
  const border = tone === 'cyan' ? 'border-cyan-300/15' : tone === 'amber' ? 'border-amber-300/15' : tone === 'emerald' ? 'border-emerald-300/15' : 'border-white/[.08]';
  return <section className={`rounded-3xl border ${border} bg-white/[.025] p-4 sm:p-5`}>
    <div className="mb-4 flex items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-slate-300">{icon}{title}</div>{kicker && <div className="mt-1 text-[10px] text-slate-600">{kicker}</div>}</div></div>
    {children}
  </section>;
}
function Row({ label, value, accent }: { label: string; value: unknown; accent?: boolean }) { return <div className="flex items-center justify-between gap-4 border-b border-white/[.06] py-2.5 last:border-0"><span className="text-xs text-slate-500">{label}</span><span className={`text-xs ${accent ? 'text-cyan-200' : 'text-slate-200'}`}>{text(value)}</span></div>; }

export function ExecutionOperationsPage() {
  const [snapshot, setSnapshot] = useState<ExecutionOperationsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { setLoading(true); setError(null); try { const raw = await api.getExecutionOperationsSources(); const next = buildExecutionOperationsSnapshot(raw); if (!raw.readModel && !raw.execution && !raw.connectors) throw new Error('No authoritative execution source is available.'); setSnapshot(next); } catch (e) { setError(e instanceof Error ? e.message : 'Execution operations are unavailable.'); } finally { setLoading(false); } }, []);
  useEffect(() => { void load(); const id = window.setInterval(() => void load(), 15000); return () => window.clearInterval(id); }, [load]);
  const metrics = useMemo<Array<[string, string | number, string]>>(() => [
    ['POSTURE', snapshot?.state ?? (loading ? 'LOADING' : 'UNKNOWN'), 'authoritative snapshot'],
    ['INTENTS', snapshot?.actionIntents.length ?? 'NOT EXPOSED', 'governed intent records'],
    ['OUTBOX', snapshot?.outbox.length ?? 'NOT EXPOSED', 'durable handoff'],
    ['RECEIPTS', snapshot?.receipts.length ?? 'NOT EXPOSED', 'provider evidence'],
    ['UNCERTAIN', snapshot?.uncertain.length ?? 'NOT EXPOSED', 'awaiting reconciliation'],
    ['RECOVERY', snapshot?.reconciliation.length ?? 'NOT EXPOSED', 'reconciliation records'],
  ], [snapshot, loading]);
  return <PageContainer><div className="kdo-execution-operations space-y-5">
    <header className="relative overflow-hidden rounded-[2rem] border border-cyan-300/15 bg-[radial-gradient(circle_at_80%_0%,rgba(34,211,238,.10),transparent_36%),linear-gradient(135deg,rgba(34,211,238,.055),transparent_55%)] p-5 sm:p-6">
      <div className="absolute right-5 top-5 hidden text-[9px] font-mono tracking-[.2em] text-cyan-300/40 sm:block">EXECUTION PLANE / OBSERVATORY</div>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"><div className="max-w-4xl"><div className="mb-2 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-cyan-300"><Activity className="h-4 w-4" /> KDO / COMMAND CENTER / EXECUTION</div><h1 className="text-3xl font-semibold tracking-[-.03em] text-white sm:text-4xl">Execution Operations</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">The durable execution plane, viewed from above. Follow intent into the outbox, worker, connector, receipt, verification and reconciliation without creating a second executor.</p></div><button onClick={() => void load()} disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.05] px-4 text-xs font-medium text-slate-200 transition hover:border-cyan-300/25 hover:bg-cyan-300/[.06]"><RefreshCw className="h-3.5 w-3.5" /> Refresh evidence</button></div>
    </header>

    <BentoGrid aria-label="Execution operations metrics">{metrics.map(([l,v,d]) => <BentoItem key={l} span="stat"><Metric label={l} value={v} detail={d} /></BentoItem>)}</BentoGrid>
    {error && <div role="status" className={`rounded-2xl border p-4 text-xs ${snapshot ? 'border-amber-300/20 bg-amber-300/[.04] text-amber-100' : 'border-rose-400/20 bg-rose-400/[.04] text-rose-200'}`}><span className="font-mono">{snapshot ? 'STALE SNAPSHOT:' : 'EVIDENCE GAP:'}</span> {error}{snapshot ? ' Previously observed execution records remain visible; refresh before relying on current posture.' : ''}</div>}

    <section className="rounded-[2rem] border border-white/[.08] bg-white/[.02] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-4"><div><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300"><GitMerge className="h-4 w-4" /> Canonical action path</div><p className="mt-1 text-xs text-slate-600">The command center observes each stage; authority remains downstream.</p></div><span className="rounded-full border border-white/[.07] px-2.5 py-1 text-[9px] font-mono text-slate-600">BACKEND AUTHORITY</span></div>
      <div className="mt-5 flex gap-2 overflow-x-auto pb-1">{EXECUTION_OPERATIONS_CONTRACT.lifecycle.map((step, i) => <div key={step} className="flex min-w-[112px] flex-1 items-center gap-2"><div className="min-w-0 flex-1 rounded-xl border border-white/[.07] bg-black/15 p-3"><div className="text-[8px] font-mono text-slate-600">0{i + 1}</div><div className="mt-1 text-[9px] font-semibold uppercase tracking-wide text-slate-300">{step}</div></div>{i < EXECUTION_OPERATIONS_CONTRACT.lifecycle.length - 1 && <ArrowRight className="hidden h-3 w-3 shrink-0 text-slate-700 lg:block" />}</div>)}</div>
    </section>

    <div className="grid gap-4 xl:grid-cols-12">
      <div className="space-y-4 xl:col-span-7">
        <Card title="Intent → Outbox" kicker="DURABLE EXECUTION HANDOFF" icon={<PackageCheck className="h-4 w-4 text-cyan-300" />} tone="cyan"><Row label="Action intents" value={count(snapshot?.actionIntents.length)} /><Row label="Durable outbox" value={count(snapshot?.outbox.length)} /><Row label="Execution authority" value="BACKEND ONLY" accent /><Row label="UI mutation authority" value="NONE" /><div className="mt-4 rounded-2xl border border-cyan-300/10 bg-cyan-300/[.025] p-4 text-xs leading-5 text-slate-500">An ActionIntent is evidence of governed intent. The outbox is the durable handoff. The Command Center can inspect these states but cannot manufacture or bypass them.</div></Card>
        <Card title="Receipts → Verification" kicker="EXTERNAL WORLD EVIDENCE" icon={<CheckCircle2 className="h-4 w-4 text-emerald-300" />} tone="emerald"><Row label="Provider receipts" value={count(snapshot?.receipts.length)} /><Row label="Uncertain actions" value={count(snapshot?.uncertain.length)} /><Row label="Reconciliation records" value={count(snapshot?.reconciliation.length)} /><div className="mt-4 grid gap-2 sm:grid-cols-3"><div className="rounded-xl border border-white/[.07] bg-black/15 p-3"><div className="text-[9px] font-mono text-slate-600">RECEIPT</div><div className="mt-1 text-xs text-slate-300">Provider evidence</div></div><div className="rounded-xl border border-white/[.07] bg-black/15 p-3"><div className="text-[9px] font-mono text-slate-600">VERIFY</div><div className="mt-1 text-xs text-slate-300">Independent truth</div></div><div className="rounded-xl border border-white/[.07] bg-black/15 p-3"><div className="text-[9px] font-mono text-slate-600">OUTCOME</div><div className="mt-1 text-xs text-slate-300">Business evidence</div></div></div></Card>
      </div>
      <div className="space-y-4 xl:col-span-5">
        <Card title="Workers & Connectors" kicker="EXECUTION PLANE TOPOLOGY" icon={<Server className="h-4 w-4 text-violet-300" />}><Row label="Workers observed" value={count(snapshot?.workers.length)} /><Row label="Connectors observed" value={count(snapshot?.connectors.length)} /><Row label="Provider mutation path" value="CANONICAL CONNECTOR" accent /><div className="mt-4 rounded-2xl border border-violet-300/10 bg-violet-300/[.025] p-4 text-xs leading-5 text-slate-500">Availability is not proof of execution. Provider truth is established through receipts, verification and reconciliation.</div></Card>
        <Card title="Failure & Recovery" kicker="UNCERTAINTY IS A STATE, NOT A RETRY BUTTON" icon={<AlertTriangle className="h-4 w-4 text-amber-300" />} tone="amber"><Row label="Failures / DLQ evidence" value={count(snapshot?.failures.length)} /><Row label="Uncertain actions" value={count(snapshot?.uncertain.length)} /><Row label="Recovery authority" value="CANONICAL COMMAND" accent /><div className="mt-4 flex gap-3 rounded-2xl border border-amber-300/10 bg-amber-300/[.025] p-4 text-xs leading-5 text-slate-500"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />Blind retry is not recovery. Reconciliation establishes whether an external action happened before a governed recovery path proceeds.</div></Card>
      </div>
    </div>

    <Card title="Execution Truth" kicker="STATE TRANSITIONS ARE NOT BUSINESS OUTCOMES" icon={<Clock3 className="h-4 w-4 text-cyan-300" />}><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">{['REQUESTED','QUEUED','STARTED','PROVIDER CONFIRMED','VERIFIED','OUTCOME ATTRIBUTED'].map((s,i)=><div key={s} className={`relative rounded-2xl border p-3 ${i === 0 ? 'border-cyan-300/20 bg-cyan-300/[.035]' : 'border-white/[.07] bg-black/15'}`}><div className="font-mono text-[9px] text-slate-300">{s}</div><div className="mt-1 text-[9px] leading-4 text-slate-600">{i < 3 ? 'execution state' : i < 5 ? 'external evidence' : 'business evidence'}</div></div>)}</div><div className="mt-4 rounded-2xl border border-white/[.06] bg-black/15 p-4 text-xs leading-5 text-slate-500"><Sparkles className="mr-2 inline h-3.5 w-3.5 text-cyan-300" />{EXECUTION_OPERATIONS_CONTRACT.truthBoundary}</div></Card>
    {snapshot?.unavailableAreas.length ? <div className="rounded-2xl border border-amber-300/15 bg-amber-300/[.025] p-4 text-xs text-slate-500"><span className="font-mono text-amber-300">NOT EXPOSED:</span> {snapshot.unavailableAreas.join(' · ')}</div> : null}
    <div className="flex items-center justify-between gap-4 text-[9px] font-mono uppercase tracking-[.16em] text-slate-700"><span>schema: KDO.ExecutionOperationsContract/v1</span><span>side effects: none · authority: backend observation</span></div>
  </div></PageContainer>;
}
