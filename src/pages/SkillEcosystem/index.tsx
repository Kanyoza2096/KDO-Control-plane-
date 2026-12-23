import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Layers, ShieldCheck, AlertCircle, Clock3 } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';

type Skill = {
  skill_id?: string;
  id?: string;
  name?: string;
  version?: string;
  lifecycle?: string;
  trust_level?: string;
  capabilities?: string[];
  description?: string;
};
type Outcome = Record<string, unknown>;

function records(payload: any, key: string): any[] {
  const value = payload?.[key] ?? payload?.data?.[key];
  return Array.isArray(value) ? value : [];
}
function value(payload: any, key: string) {
  return payload?.[key] ?? payload?.data?.[key] ?? null;
}
function statusTone(status: unknown) {
  const s = String(status ?? 'unknown').toLowerCase();
  if (['active', 'completed', 'ready', 'healthy', 'verified'].includes(s)) return 'text-emerald-300 border-emerald-400/20 bg-emerald-400/5';
  if (['disabled', 'failed', 'blocked', 'unknown', 'unavailable'].includes(s)) return 'text-amber-300 border-amber-400/20 bg-amber-400/5';
  return 'text-slate-300 border-white/10 bg-white/[.03]';
}

export function SkillEcosystemPage() {
  const workspaceId = useStore((s) => s.workspaceId);
  const [catalogue, setCatalogue] = useState<any>(null);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!workspaceId) {
      setError('An authenticated workspace is required to inspect the Skill Ecosystem.');
      return;
    }
    setLoading(true);
    setError(null);
    const [catalogueResult, outcomesResult] = await Promise.allSettled([
      api.getDirectorSkillCatalog(),
      api.getDirectorSkillOutcomes(100),
    ]);
    if (catalogueResult.status === 'fulfilled') setCatalogue(catalogueResult.value);
    else setError(catalogueResult.reason instanceof Error ? catalogueResult.reason.message : 'Skill catalogue could not be loaded.');
    if (outcomesResult.status === 'fulfilled') setOutcomes(records(outcomesResult.value, 'outcomes'));
    else if (catalogueResult.status === 'fulfilled') setError(outcomesResult.reason instanceof Error ? outcomesResult.reason.message : 'Skill outcomes could not be loaded.');
    setUpdatedAt(new Date().toISOString());
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const skills = records(catalogue, 'skills') as Skill[];
  const persistence = value(catalogue, 'persistence') ?? {};
  const durable = value(catalogue, 'durable');
  const durableVerified = value(catalogue, 'durable_verified');
  const authority = value(catalogue, 'authority') ?? 'unknown';

  return (
    <div className="h-full min-h-0 overflow-y-auto p-4 md:p-6 space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold uppercase tracking-[.18em]"><Layers size={15}/> Director / Capability Runtime</div>
          <h1 className="mt-2 text-2xl font-semibold text-white">Skill Ecosystem</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">Inspect the real workspace skill registry, durable execution posture, and recorded outcomes. This page is observational; Director continues to select and execute skills autonomously.</p>
        </div>
        <button type="button" onClick={() => void refresh()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-lg border border-cyan-300/20 bg-cyan-300/[.06] px-3 py-2 text-sm text-cyan-100 disabled:opacity-50"><RefreshCw size={14} className={loading ? 'animate-spin' : ''}/> Refresh</button>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          ['Workspace', workspaceId || 'Unavailable'],
          ['Registered skills', String(skills.length)],
          ['Durable store attached', durable === true ? 'Yes' : durable === false ? 'No' : 'Unknown'],
          ['Last durable write', durableVerified === true ? 'Verified' : durableVerified === false ? 'Not verified' : 'Unknown'],
        ].map(([label, valueText]) => <div key={label} className="rounded-xl border border-white/10 bg-white/[.025] p-4"><div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div><div className="mt-2 break-all text-lg font-semibold text-slate-100">{valueText}</div></div>)}
      </section>

      <section className="rounded-xl border border-white/10 bg-slate-950/40">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3"><div><h2 className="font-semibold text-white">Skill registry</h2><p className="text-xs text-slate-500">Source: authenticated Director SkillService catalogue</p></div><span className={`rounded-full border px-2 py-1 text-[10px] uppercase ${statusTone(authority)}`}>{String(authority).replaceAll('_',' ')}</span></div>
        {error && <div className="m-4 flex items-start gap-2 rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-sm text-amber-200"><AlertCircle size={16} className="mt-0.5 shrink-0"/>{error}</div>}
        {loading && !catalogue && <div className="p-6 text-sm text-slate-400">Loading authoritative skill records…</div>}
        {!loading && !error && skills.length === 0 && <div className="p-6 text-sm text-slate-400">The backend returned no registered skill records for this workspace. No placeholder skills are displayed.</div>}
        {skills.length > 0 && <div className="divide-y divide-white/[.06]">{skills.map((skill, index) => <article key={skill.skill_id || skill.id || index} className="grid gap-2 p-4 sm:grid-cols-[1fr_auto] sm:items-center"><div><div className="font-medium text-slate-100">{skill.name || skill.skill_id || skill.id || 'Unnamed skill'}</div><div className="mt-1 text-xs text-slate-500">{skill.skill_id || 'No skill identifier'} · v{skill.version || 'unknown'} · {skill.trust_level || 'trust unknown'}</div>{skill.description && <p className="mt-2 text-sm text-slate-400">{skill.description}</p>}{Array.isArray(skill.capabilities) && <div className="mt-2 flex flex-wrap gap-1">{skill.capabilities.map((cap) => <span key={cap} className="rounded bg-white/[.04] px-2 py-1 text-[10px] text-slate-400">{cap}</span>)}</div>}</div><span className={`w-fit rounded-full border px-2 py-1 text-[10px] uppercase ${statusTone(skill.lifecycle)}`}>{skill.lifecycle || 'lifecycle unknown'}</span></article>)}</div>}
      </section>

      <section className="rounded-xl border border-white/10 bg-slate-950/40">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3"><ShieldCheck size={16} className="text-cyan-300"/><div><h2 className="font-semibold text-white">Persistence and authority</h2><p className="text-xs text-slate-500">Attachment is not the same as a verified durable write.</p></div></div>
        <pre className="overflow-x-auto whitespace-pre-wrap break-words p-4 text-xs text-slate-400">{JSON.stringify({ durable, durable_verified: durableVerified, persistence, authority, execution_authority_granted: value(catalogue, 'execution_authority_granted'), publish_permitted: value(catalogue, 'publish_permitted') }, null, 2)}</pre>
      </section>

      <section className="rounded-xl border border-white/10 bg-slate-950/40">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3"><div><h2 className="font-semibold text-white">Recorded outcomes</h2><p className="text-xs text-slate-500">Durable/advisory outcome ledger returned by Director</p></div><span className="text-xs text-slate-500">{outcomes.length} records</span></div>
        {outcomes.length === 0 ? <div className="p-6 text-sm text-slate-400">No skill outcomes have been recorded for this workspace yet.</div> : <div className="divide-y divide-white/[.06]">{outcomes.map((outcome, index) => <article key={String(outcome.outcome_id || outcome.id || index)} className="p-4"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-slate-100">{String(outcome.skill_id || outcome.skill_name || outcome.plan_id || 'Skill outcome')}</strong><span className={`rounded-full border px-2 py-1 text-[10px] uppercase ${statusTone(outcome.status || outcome.outcome)}`}>{String(outcome.status || outcome.outcome || 'status unknown')}</span></div><p className="mt-2 text-xs text-slate-500">{String(outcome.created_at || outcome.recorded_at || outcome.execution_id || 'Timestamp not supplied by backend')}</p><pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words text-xs text-slate-400">{JSON.stringify(outcome, null, 2)}</pre></article>)}</div>}
      </section>

      <footer className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500"><Clock3 size={13}/> {updatedAt ? `Last checked ${new Date(updatedAt).toLocaleString()}` : 'Not yet checked'} · Read-only view · No execution or publishing controls</footer>
    </div>
  );
}

export default SkillEcosystemPage;
