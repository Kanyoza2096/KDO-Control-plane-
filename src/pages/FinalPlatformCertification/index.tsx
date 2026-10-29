import { useMemo } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, CircleAlert, CheckCircle2, RefreshCw, Database } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { buildFinalPlatformGate, FINAL_PLATFORM_CONTRACT } from '../../contracts/finalPlatformCertification';
import { api } from '../../lib/apiClient';
import { sanitizeBackendPayload } from '../../lib/backendPayloadRegistry';

export function FinalPlatformCertificationPage() {
  const gate = buildFinalPlatformGate();
  const [readModel, setReadModel] = useState<unknown>(null);
  const [deepHealth, setDeepHealth] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const loadRuntimeEvidence = useCallback(async () => {
    setLoading(true);
    const [read, health] = await Promise.allSettled([api.getCommandCenterReadModel(), api.getDeepHealth()]);
    const errors: string[] = [];
    if (read.status === 'fulfilled') setReadModel(read.value); else { setReadModel(null); errors.push(`Command Center read model: ${read.reason instanceof Error ? read.reason.message : 'request failed'}`); }
    if (health.status === 'fulfilled') setDeepHealth(health.value); else { setDeepHealth(null); errors.push(`Deep health: ${health.reason instanceof Error ? health.reason.message : 'request failed'}`); }
    setLoadErrors(errors); setLoaded(true); setLoading(false);
  }, []);
  useEffect(() => { void loadRuntimeEvidence(); }, [loadRuntimeEvidence]);
  const formatPayload = (value: unknown) => JSON.stringify(sanitizeBackendPayload(value), null, 2);
  return <PageContainer><div className="kdo-lab-page space-y-5">
    <header className="rounded-3xl border border-cyan-400/15 bg-gradient-to-br from-cyan-400/[.08] via-transparent to-violet-400/[.04] p-5">
      <div className="flex items-start gap-3"><ShieldCheck className="mt-1 h-5 w-5 text-cyan-300"/><div><div className="text-[10px] font-mono uppercase tracking-[.22em] text-cyan-300">KDO / SYSTEM COMMAND CENTER / FINAL GATE</div><h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">Platform Certification & Exposure</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">The final internal gate for the converged platform. It distinguishes structural convergence from live production proof and never grants customer exposure.</p></div></div>
    </header>
    <section className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[.025] p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm font-semibold text-slate-200"><Database className="h-4 w-4 text-cyan-300"/>Supporting runtime payloads</div><button type="button" onClick={() => void loadRuntimeEvidence()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs text-slate-200 disabled:opacity-50"><RefreshCw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'}/>{loading ? 'Refreshing…' : 'Refresh payloads'}</button></div><p className="mt-2 text-xs leading-5 text-slate-500">These are real responses from existing Command Center read-model and deep-health endpoints when available. They are supporting runtime observations only, not final-certification evidence.</p>{loadErrors.length > 0 && <div role="status" className="mt-3 rounded-lg border border-rose-400/20 bg-rose-400/[.03] p-3 text-xs text-rose-200">{loadErrors.map((error) => <div key={error}>{error}</div>)}</div>}{!loaded && loading && <p className="mt-3 text-xs text-slate-400">Loading authoritative runtime responses…</p>}{loaded && !readModel && !deepHealth && <p className="mt-3 text-xs text-amber-200">No runtime payload was received successfully. The final gate remains NOT_PROVEN.</p>}<div className="mt-4 grid gap-3 lg:grid-cols-2"><details className="min-w-0 rounded-xl border border-white/[.08] bg-black/20 p-3"><summary className="cursor-pointer text-xs font-semibold text-slate-200">Command Center read model · sanitized response</summary>{readModel !== null ? <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words text-[10px] leading-5 text-slate-400">{formatPayload(readModel)}</pre> : <p className="mt-3 text-xs text-slate-500">No successful response captured for this endpoint.</p>}</details><details className="min-w-0 rounded-xl border border-white/[.08] bg-black/20 p-3"><summary className="cursor-pointer text-xs font-semibold text-slate-200">Deep health · sanitized response</summary>{deepHealth !== null ? <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words text-[10px] leading-5 text-slate-400">{formatPayload(deepHealth)}</pre> : <p className="mt-3 text-xs text-slate-500">No successful response captured for this endpoint.</p>}</details></div></section>
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {[
        ['CONTROL PLANE', gate.commandCenter], ['RUNTIME', gate.backendContracts], ['PRODUCTION AUTONOMY', gate.productionAutonomy], ['CUSTOMER EXPOSURE', gate.customerExposure],
      ].map(([label, value]) => <div key={label} className="rounded-2xl border border-white/10 bg-white/[.025] p-4"><div className="text-[9px] font-mono tracking-[.18em] text-slate-600">{label}</div><div className="mt-2 text-sm font-semibold text-white">{value}</div></div>)}
    </section>
    <section className="rounded-2xl border border-amber-400/20 bg-amber-400/[.035] p-5"><div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[.18em] text-amber-300"><CircleAlert className="h-4 w-4"/> Production gate</div><p className="mt-3 text-sm leading-6 text-slate-400">IPC-19 remains NOT_PROVEN until real PostgreSQL concurrency, crash boundaries, multi-instance behavior and provider uncertainty are exercised in a suitable environment. The Command Center must display that state rather than infer a green production posture.</p></section>
    <section className="rounded-2xl border border-white/[.08] bg-white/[.02] p-4 sm:p-5"><div className="text-[10px] font-mono uppercase tracking-[.18em] text-slate-400">Certification evidence</div>{gate.evidence.length ? <div className="mt-3 grid gap-3 lg:grid-cols-2">{gate.evidence.map((x) => <div key={x} className="flex gap-2 rounded-xl border border-white/[.07] bg-white/[.02] p-3 text-xs text-slate-300"><CheckCircle2 className="h-4 w-4 shrink-0 text-slate-400"/>{x}</div>)}</div> : <p className="mt-3 text-sm leading-6 text-amber-200">No authoritative certification evidence is loaded. This page is showing the contract fallback only; no platform convergence is asserted.</p>}</section>
    <section className="rounded-2xl border border-rose-400/15 bg-rose-400/[.025] p-5"><div className="text-xs font-mono uppercase tracking-[.18em] text-rose-300">Exposure blockers</div><ul className="mt-3 space-y-2 text-sm leading-6 text-slate-400">{gate.blockers.map((x) => <li key={x}>• {x}</li>)}</ul></section>
    <div className="text-[10px] font-mono uppercase tracking-[.16em] text-slate-700">schema: {FINAL_PLATFORM_CONTRACT.schema} · mutation: denied · exposure: not admitted · authority: backend lifecycle only</div>
  </div></PageContainer>;
}
