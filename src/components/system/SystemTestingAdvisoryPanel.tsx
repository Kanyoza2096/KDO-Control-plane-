import { useState } from 'react';
import { AlertTriangle, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import { api } from '../../lib/apiClient';

type AdvisoryPayload = {
  outcome?: string;
  source?: string;
  run_id?: string;
  findings?: Array<{ test_id?: string; outcome?: string; severity?: string; recommendation?: string }>;
  recommendations?: string[];
  evidence_binding?: Record<string, unknown>;
  authority?: string;
  advisory_only?: boolean;
  can_execute?: boolean;
  can_authorize?: boolean;
  can_change_production_flags?: boolean;
  note?: string;
};

function outcomeClass(outcome: string | undefined): string {
  if (outcome === 'passed') return 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200';
  if (outcome === 'failed' || outcome === 'blocked') return 'border-rose-400/25 bg-rose-400/10 text-rose-200';
  if (outcome === 'uncertain' || outcome === 'insufficient_evidence') return 'border-amber-400/25 bg-amber-400/10 text-amber-200';
  return 'border-slate-500/25 bg-slate-500/10 text-slate-300';
}

export function SystemTestingAdvisoryPanel({ compact = false }: { compact?: boolean }) {
  const [payload, setPayload] = useState<AdvisoryPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.request('/system-testing/director/advisory', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setPayload((response as any)?.data ?? response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Advisory request failed');
    } finally {
      setLoading(false);
    }
  };

  const findings = Array.isArray(payload?.findings) ? payload.findings : [];
  const recommendations = Array.isArray(payload?.recommendations) ? payload.recommendations : [];

  return <section className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.035] p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300"><Sparkles className="h-3.5 w-3.5" /> Director advisory</div>
        <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400">Reads independently verified system-testing evidence. This is diagnosis and recommendation only; it cannot execute, repair, deploy or change production flags.</p>
      </div>
      <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/[0.07] px-3 py-2 text-xs text-cyan-200 disabled:opacity-50">
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
        {loading ? 'Verifying evidence…' : 'Load verified advisory'}
      </button>
    </div>

    <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-mono">
      <span className={`rounded-full border px-2 py-1 uppercase tracking-wider ${outcomeClass(payload?.outcome)}`}>{payload?.outcome ?? 'not loaded'}</span>
      <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-1 text-slate-400">authority: {payload?.authority ?? 'none'}</span>
      <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-1 text-slate-400">execute: {String(payload?.can_execute ?? false)}</span>
      <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-1 text-slate-400">advisory only: {String(payload?.advisory_only ?? true)}</span>
    </div>

    {error && <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.05] p-3 text-xs text-amber-200"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{error}</div>}

    {payload && <div className={compact ? 'mt-3 space-y-3' : 'mt-4 grid gap-3 lg:grid-cols-2'}>
      <div className="rounded-xl border border-white/10 bg-black/15 p-3">
        <div className="text-[9px] font-mono uppercase tracking-[.16em] text-slate-500">Verified findings · {findings.length}</div>
        {findings.length ? <ul className="mt-2 space-y-2">{findings.map((finding, index) => <li key={`${finding.test_id ?? 'finding'}-${index}`} className="text-[11px] leading-5 text-slate-300"><span className="font-mono text-slate-400">{finding.test_id ?? 'unknown test'}</span> · {finding.outcome ?? 'unknown'} · {finding.severity ?? 'unknown'} severity{finding.recommendation ? ` — ${finding.recommendation}` : ''}</li>)}</ul> : <p className="mt-2 text-[11px] text-slate-500">No failed or non-pass findings were returned.</p>}
      </div>
      <div className="rounded-xl border border-white/10 bg-black/15 p-3">
        <div className="text-[9px] font-mono uppercase tracking-[.16em] text-slate-500">Recommendations · {recommendations.length}</div>
        {recommendations.length ? <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-slate-300">{recommendations.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="mt-2 text-[11px] text-slate-500">No recommendations returned.</p>}
        <div className="mt-3 break-words font-mono text-[9px] text-slate-600">source: {payload.source ?? 'unknown'} · run: {payload.run_id ?? 'latest verified run'}</div>
      </div>
    </div>}

    {payload?.note && <p className="mt-3 text-[10px] leading-4 text-slate-500">{payload.note}</p>}
  </section>;
}
