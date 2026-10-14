import { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowRight, Database, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { CanonicalReadModelError } from '../../components/diagnostics/CanonicalReadModelError';

const SECTIONS = ['businessHealth','objectives','opportunities','risks','decisions','workforce','operations','outcomes','evidence','governance'];

function stateTone(state: unknown) {
  const s = String(state ?? '').toUpperCase();
  if (s === 'LIVE') return 'text-emerald-300 border-emerald-300/20 bg-emerald-300/[.05]';
  if (s === 'DEGRADED') return 'text-amber-300 border-amber-300/20 bg-amber-300/[.05]';
  return 'text-slate-400 border-white/[.08] bg-white/[.025]';
}
function value(v: unknown) { return v === null || v === undefined || v === '' ? 'UNKNOWN' : String(v); }

export function SystemSituationPage() {
  const [model, setModel] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { setModel(await api.getCommandCenterReadModel()); }
    catch (e) { setModel(null); setError(e instanceof Error ? e.message : 'Canonical situation unavailable.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const sections = model?.sections ?? {};
  return <PageContainer><div className="space-y-5">
    <header className="relative overflow-hidden rounded-[2rem] border border-cyan-300/15 bg-[radial-gradient(circle_at_80%_0%,rgba(34,211,238,.10),transparent_36%),linear-gradient(135deg,rgba(34,211,238,.055),transparent_55%)] p-5 sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><div><div className="mb-2 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-cyan-300"><Activity className="h-4 w-4"/> KDO / SITUATION / CANONICAL READ MODEL</div><h1 className="text-3xl font-semibold tracking-[-.03em] text-white sm:text-4xl">System Situation</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">The operator's read-only view over authoritative KDO state. Missing upstream truth stays unknown; this page does not infer health or grant command authority.</p></div><button type="button" onClick={() => void load()} disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.05] px-4 text-xs font-medium text-slate-200"><RefreshCw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'}/> Refresh evidence</button></div>
    </header>
    {error && <CanonicalReadModelError error={error} onRetry={() => void load()} />}
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Metric label="MODEL STATE" value={value(model?.state)} />
      <Metric label="LIVE SECTIONS" value={value(model?.summary?.live)} />
      <Metric label="UNKNOWN" value={value(model?.summary?.unknown)} />
      <Metric label="AUTHORITY" value={model?.authority?.actionAuthorityGranted === false ? 'READ ONLY' : 'UNKNOWN'} />
    </section>
    <section className="rounded-[2rem] border border-white/[.08] bg-white/[.02] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3"><div><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300"><Database className="h-4 w-4"/> Authoritative sections</div><p className="mt-1 text-xs text-slate-600">Schema: {value(model?.schema)} · workspace: {value(model?.workspaceId)}</p></div><ShieldCheck className="h-5 w-5 text-emerald-300/70"/></div>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{SECTIONS.map((key) => { const s = sections[key] ?? {}; return <article key={key} className="rounded-2xl border border-white/[.07] bg-black/15 p-4"><div className="flex items-center justify-between gap-3"><span className="text-[10px] font-mono uppercase tracking-[.16em] text-slate-500">{key}</span><span className={`rounded-full border px-2 py-1 text-[9px] font-mono ${stateTone(s.state)}`}>{value(s.state)}</span></div><div className="mt-3 text-xs text-slate-300">Authority: {value(s.authoritySource)}</div><div className="mt-1 text-[10px] text-slate-600">Data class: {value(s.dataClass)} · confidence: {value(s.confidence)}</div><div className="mt-3 rounded-xl border border-white/[.05] bg-white/[.015] p-3 text-[10px] leading-5 text-slate-500">{s.data && Object.keys(s.data).length ? `${Object.keys(s.data).length} observed fields` : 'No authoritative data exposed'}</div></article>; })}</div>
    </section>
    <section className="rounded-2xl border border-cyan-300/10 bg-cyan-300/[.02] p-4 text-xs leading-6 text-slate-500"><Sparkles className="mr-2 inline h-3.5 w-3.5 text-cyan-300"/> Situation is a projection, not an execution engine. Consequential commands remain behind KCPG, governance, Action Kernel, durable outbox, connector/provider and reconciliation boundaries.</section>
    <div className="flex items-center gap-2 text-[9px] font-mono uppercase tracking-[.16em] text-slate-700"><span>OBSERVE</span><ArrowRight className="h-3 w-3"/><span>UNDERSTAND</span><ArrowRight className="h-3 w-3"/><span>GOVERN</span></div>
  </div></PageContainer>;
}
function Metric({label,value:val}:{label:string;value:unknown}) { return <div className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4"><div className="text-[9px] font-mono tracking-[.18em] text-slate-600">{label}</div><div className="mt-2 text-xl font-semibold text-white">{String(val)}</div></div>; }
