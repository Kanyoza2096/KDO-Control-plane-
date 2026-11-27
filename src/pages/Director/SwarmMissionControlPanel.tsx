import { useEffect, useState } from 'react';
import { Activity, ShieldCheck, RefreshCw, Clock3 } from 'lucide-react';
import { api } from '../../lib/apiClient';

type Wave = {
  wave_id?: string; id?: string; status?: string; created_at?: string; updated_at?: string;
  agent_count?: number; selected_agent_count?: number; reserved_agents?: number; completed_agents?: number; estimated_tokens?: number; selected_agent_ids?: string[]; agents?: any[]; result_summary?: any; stop_reason_code?: string; recovery_assessment?: any;
};
type Payload = { waves?: Wave[]; data?: { waves?: Wave[] }; detail?: string; message?: string; read_only?: boolean; automatic_retry_permitted?: boolean };

const label = (v: unknown) => typeof v === 'string' && v.trim() ? v : 'Unknown';
const date = (v: unknown) => { if (!v) return 'Time unavailable'; const d = new Date(String(v)); return Number.isNaN(d.getTime()) ? 'Time unavailable' : d.toLocaleString(); };

export function SwarmMissionControlPanel({ missionId }: { missionId: string }) {
  const [waves, setWaves] = useState<Wave[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [observedAt, setObservedAt] = useState<string | null>(null);

  async function refresh() {
    if (!missionId) return;
    setLoading(true); setError('');
    try {
      // Read-only endpoint contract; backend implementation is tracked separately.
      const raw: Payload = await api.getDirectorWorkerWaves(missionId, 50);
      const payload = (raw as any)?.data ?? raw;
      const rows = Array.isArray(payload?.waves) ? payload.waves : Array.isArray(payload?.data?.waves) ? payload.data.waves : [];
      if (payload?.read_only !== true || payload?.automatic_retry_permitted !== false) throw new Error('Observability response did not confirm the read-only/no-retry contract.');
      setWaves(rows); setObservedAt(new Date().toISOString());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Mission Control observations unavailable');
    } finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, [missionId]);

  return <section className="rounded-2xl border border-cyan-400/15 bg-slate-950/80 p-4 text-slate-100">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><div className="flex items-center gap-2 text-[9px] uppercase tracking-[.18em] text-cyan-200/70"><Activity size={13}/> Swarm Mission Control</div>
        <h3 className="mt-1 text-base font-semibold">Durable wave observations</h3>
        <p className="mt-1 text-[10px] text-slate-400">Read-only mission evidence. This panel does not dispatch, retry, approve or reconcile work.</p>
      </div>
      <button onClick={() => void refresh()} disabled={loading} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-200 disabled:opacity-50"><RefreshCw size={13}/>{loading ? 'Refreshing…' : 'Refresh'}</button>
    </header>
    <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-400/15 bg-emerald-400/[.04] p-2 text-[10px] text-emerald-100/80"><ShieldCheck size={14}/> Advisory only · no execution authority</div>
    {error && <div role="alert" className="mt-3 rounded-lg border border-amber-400/20 bg-amber-400/[.04] p-3 text-xs text-amber-100">{error}<p className="mt-1 text-[9px] text-amber-200/60">No synthetic observations are shown. Confirm feature flags and authenticated workspace scope.</p></div>}
    {!error && !loading && waves.length === 0 && <div className="mt-3 rounded-lg border border-dashed border-white/10 p-5 text-center text-xs text-slate-400">No wave observations returned for this mission.</div>}
    {waves.length > 0 && <div className="mt-3 space-y-2">{waves.map((wave, i) => <article key={wave.wave_id ?? wave.id ?? i} className="rounded-xl border border-white/10 bg-slate-900/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-mono text-[10px] text-cyan-100">{label(wave.wave_id ?? wave.id)}</span><span className="rounded-full border border-white/10 px-2 py-1 text-[9px] uppercase text-slate-300">{label(wave.status)}</span></div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">{[['Agents',wave.agent_count ?? wave.selected_agent_count ?? wave.selected_agent_ids?.length ?? wave.agents?.length ?? wave.reserved_agents ?? 0],['Completed',wave.completed_agents ?? wave.result_summary?.completed_count ?? 0],['Est. tokens',Number(wave.estimated_tokens ?? 0).toLocaleString()],['Updated',date(wave.updated_at ?? wave.created_at)]].map(([k,v])=><div key={String(k)} className="rounded-lg bg-black/20 p-2"><div className="text-[9px] text-slate-500">{k}</div><div className="mt-1 text-xs font-medium text-slate-200">{v}</div></div>)}</div>
      {wave.recovery_assessment?.classification && <div className="mt-2 rounded-lg border border-amber-400/15 bg-amber-400/[.04] px-2 py-1.5 text-[10px] text-amber-100/80">Recovery assessment: {label(wave.recovery_assessment.classification)} · automatic retry prohibited</div>}\n      <div className="mt-2 flex items-center gap-1 text-[9px] text-slate-500"><Clock3 size={11}/> Created {date(wave.created_at)}</div>
    </article>)}</div>}
    <footer className="mt-3 border-t border-white/5 pt-2 text-[9px] text-slate-500">Last observed {observedAt ? date(observedAt) : 'not yet'} · estimates are not provider billing telemetry.</footer>
  </section>;
}
