import { useEffect, useState } from 'react';
import { Activity, ShieldCheck, RefreshCw, Clock3 } from 'lucide-react';
import { api } from '../../lib/apiClient';

type Wave = {
  wave_id?: string; id?: string; status?: string; created_at?: string; updated_at?: string;
  agent_count?: number; selected_agent_count?: number; reserved_agents?: number; completed_agents?: number; estimated_tokens?: number; selected_agent_ids?: string[]; agents?: any[]; result_summary?: any; stop_reason_code?: string; recovery_assessment?: any;
};
type Payload = { waves?: Wave[]; data?: { waves?: Wave[] }; detail?: string; message?: string; read_only?: boolean; automatic_retry_permitted?: boolean };

const label = (v: unknown) => typeof v === 'string' && v.trim() ? v : 'Unknown';
const newRequestIdentity = () => {
  const createId = () => typeof globalThis.crypto?.randomUUID === 'function'
    ? globalThis.crypto.randomUUID()
    : `kdo-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  return { idempotency_key: createId(), correlation_id: createId() };
};
const date = (v: unknown) => { if (!v) return 'Time unavailable'; const d = new Date(String(v)); return Number.isNaN(d.getTime()) ? 'Time unavailable' : d.toLocaleString(); };

export function SwarmMissionControlPanel({ missionId }: { missionId: string }) {
  const [waves, setWaves] = useState<Wave[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [observedAt, setObservedAt] = useState<string | null>(null);
  const [selectedWaveId, setSelectedWaveId] = useState<string | null>(null);
  const [waveDetail, setWaveDetail] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [workspaceScopeVerified, setWorkspaceScopeVerified] = useState(false);
  const [reconciliationReason, setReconciliationReason] = useState('Reconcile eligible stale worker waves for this mission. Preserve uncertain dispatch outcomes; do not retry or republish.');
  const [reconciliationBusy, setReconciliationBusy] = useState(false);
  const [reconciliationMessage, setReconciliationMessage] = useState('');
  const [reconciliationError, setReconciliationError] = useState('');
  const [reconciliationIdentity, setReconciliationIdentity] = useState(newRequestIdentity);

  async function inspectWave(waveId: string) {
    if (selectedWaveId === waveId) { setSelectedWaveId(null); setWaveDetail(null); return; }
    setSelectedWaveId(waveId); setWaveDetail(null); setDetailLoading(true);
    try {
      const raw: any = await api.getDirectorWorkerWave(missionId, waveId);
      const payload = raw?.data ?? raw;
      if (payload?.read_only !== true || payload?.automatic_retry_permitted !== false || payload?.external_action_authority_granted !== false) throw new Error('Wave detail did not confirm the read-only, no-retry, no-authority contract.');
      setWaveDetail(payload?.wave ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Wave detail unavailable');
      setSelectedWaveId(null);
    } finally { setDetailLoading(false); }
  }

  async function refresh() {
    if (!missionId) return;
    setLoading(true); setError(''); setWorkspaceScopeVerified(false);
    setWaves([]); setObservedAt(null); setSelectedWaveId(null); setWaveDetail(null);
    let workspaceScopeVerified = false;
    try {
      // The workspace mission index is authoritative for this read-only endpoint.
      // A platform task's mission_id must never be sent to a workspace-scoped API.
      const missionResponse: any = await api.getDirectorMissions(100, 0);
      const missionFailure = missionResponse?.message ?? missionResponse?.error;
      if (missionResponse?.ok === false || Number(missionResponse?.status) >= 400 || missionFailure) {
        throw new Error(String(missionFailure ?? 'Workspace mission index unavailable'));
      }
      const missionPayload = missionResponse?.data ?? missionResponse;
      if (!Array.isArray(missionPayload?.missions)) {
        throw new Error('Workspace mission index response did not contain a missions list');
      }
      const workspaceMission = missionPayload.missions.find(
        (item: any) => String(item?.mission_id ?? '') === missionId,
      );
      if (!workspaceMission) {
        setError('This mission is not present in the authenticated workspace mission index. Worker-wave observations are workspace-scoped, so no wave request was made.');
        return;
      }
      workspaceScopeVerified = true;
      setWorkspaceScopeVerified(true);
      const raw: Payload = await api.getDirectorWorkerWaves(missionId, 50);
      const payload = (raw as any)?.data ?? raw;
      const rows = Array.isArray(payload?.waves) ? payload.waves : Array.isArray(payload?.data?.waves) ? payload.data.waves : [];
      if (payload?.read_only !== true || payload?.automatic_retry_permitted !== false) throw new Error('Observability response did not confirm the read-only/no-retry contract.');
      setWaves(rows); setObservedAt(new Date().toISOString());
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Mission Control observations unavailable';
      setError(workspaceScopeVerified
        ? message
        : `Workspace scope could not be confirmed; no worker-wave request was made. ${message}`);
    } finally { setLoading(false); }
  }

  async function reconcileStaleWaves() {
    if (!workspaceScopeVerified || !missionId || reconciliationBusy || reconciliationReason.trim().length < 8) return;
    const confirmed = window.confirm(
      'Submit audited reconciliation for eligible stale worker waves in this workspace mission? Uncertain dispatch outcomes will be held for operator review. This action will not retry or republish work.'
    );
    if (!confirmed) return;
    setReconciliationBusy(true);
    setReconciliationError('');
    setReconciliationMessage('');
    try {
      const raw: any = await api.reconcileDirectorWorkerWaves(missionId, {
        reason: reconciliationReason.trim(),
        idempotency_key: reconciliationIdentity.idempotency_key,
        correlation_id: reconciliationIdentity.correlation_id,
        max_waves: 5,
      });
      const payload = raw?.data ?? raw;
      if (payload?.ok === false || payload?.error) {
        const detail = payload?.message ?? payload?.detail ?? payload?.error;
        throw new Error(typeof detail === 'string' ? detail : 'Backend rejected worker-wave reconciliation');
      }
      const result = payload?.result ?? payload;
      const counts = ['scanned', 'held', 'closed'].flatMap((key) =>
        typeof result?.[key] === 'number' ? [`${key}: ${result[key]}`] : []
      );
      const status = typeof result?.status === 'string' ? ` Status: ${result.status}.` : '';
      setReconciliationMessage(`Backend reconciliation request completed.${counts.length ? ` ${counts.join(' · ')}.` : ''}${status} Refreshing wave observations.`);
      setReconciliationIdentity(newRequestIdentity());
      await refresh();
    } catch (e) {
      setReconciliationError(e instanceof Error ? e.message : 'Worker-wave reconciliation failed');
      // Keep the same idempotency key after a transport/unknown outcome so a deliberate retry
      // cannot accidentally become a second independent operator command.
    } finally {
      setReconciliationBusy(false);
    }
  }

  useEffect(() => {
    setReconciliationMessage('');
    setReconciliationError('');
    setReconciliationReason('Reconcile eligible stale worker waves for this mission. Preserve uncertain dispatch outcomes; do not retry or republish.');
    setReconciliationIdentity(newRequestIdentity());
    void refresh();
  }, [missionId]);

  return <section className="rounded-2xl border border-cyan-400/15 bg-slate-950/80 p-4 text-slate-100">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><div className="flex items-center gap-2 text-[9px] uppercase tracking-[.18em] text-cyan-200/70"><Activity size={13}/> Swarm Mission Control</div>
        <h3 className="mt-1 text-base font-semibold">Durable wave observations</h3>
        <p className="mt-1 text-[10px] text-slate-400">Read-only mission evidence. This panel does not dispatch, retry, approve or reconcile work.</p>
      </div>
      <button onClick={() => void refresh()} disabled={loading} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-200 disabled:opacity-50"><RefreshCw size={13}/>{loading ? 'Refreshing…' : 'Refresh'}</button>
    </header>
    <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-400/15 bg-emerald-400/[.04] p-2 text-[10px] text-emerald-100/80"><ShieldCheck size={14}/> Read-only observations · reconciliation is separately authorised</div>
    {workspaceScopeVerified && <section className="mt-3 rounded-xl border border-amber-300/20 bg-amber-300/[.035] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-amber-100">Operator reconciliation</h4>
        <span className="rounded-full border border-amber-300/20 px-2 py-1 text-[9px] text-amber-100/80">Audited · workspace-scoped</span>
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-slate-300">Inspect and reconcile eligible stale worker waves for this mission. Expired or uncertain dispatch outcomes are held for operator review; this control never retries or republishes work.</p>
      <label className="mt-3 block text-[9px] uppercase tracking-wider text-slate-400" htmlFor="worker-wave-reconciliation-reason">Operator reason</label>
      <textarea id="worker-wave-reconciliation-reason" value={reconciliationReason} onChange={(event) => setReconciliationReason(event.target.value)} rows={3} maxLength={1000} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950/80 p-2 text-[10px] leading-relaxed text-slate-200 outline-none focus:border-amber-300/40" />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[9px] text-slate-500">Maximum waves per request: 5 · duplicate-safe request identity</span>
        <button onClick={() => void reconcileStaleWaves()} disabled={reconciliationBusy || reconciliationReason.trim().length < 8} className="rounded-lg border border-amber-300/25 bg-amber-300/10 px-3 py-2 text-[10px] font-semibold text-amber-100 disabled:cursor-not-allowed disabled:opacity-40">{reconciliationBusy ? 'Submitting…' : 'Reconcile stale waves'}</button>
      </div>
      {reconciliationError && <p role="alert" className="mt-2 rounded-lg border border-rose-400/20 bg-rose-400/[.05] p-2 text-[10px] text-rose-100">{reconciliationError}</p>}
      {reconciliationMessage && <p role="status" className="mt-2 rounded-lg border border-emerald-400/20 bg-emerald-400/[.05] p-2 text-[10px] text-emerald-100">{reconciliationMessage}</p>}
    </section>}
    {error && <div role="alert" className="mt-3 rounded-lg border border-amber-400/20 bg-amber-400/[.04] p-3 text-xs text-amber-100">{error}<p className="mt-1 text-[9px] text-amber-200/60">No synthetic observations are shown. Confirm feature flags and authenticated workspace scope.</p></div>}
    {!error && !loading && waves.length === 0 && <div className="mt-3 rounded-lg border border-dashed border-white/10 p-5 text-center text-xs text-slate-400">No wave observations returned for this mission.</div>}
    {waves.length > 0 && <div className="mt-3 space-y-2">{waves.map((wave, i) => <article key={wave.wave_id ?? wave.id ?? i} className="rounded-xl border border-white/10 bg-slate-900/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-mono text-[10px] text-cyan-100">{label(wave.wave_id ?? wave.id)}</span><span className="rounded-full border border-white/10 px-2 py-1 text-[9px] uppercase text-slate-300">{label(wave.status)}</span></div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">{[['Agents',wave.agent_count ?? wave.selected_agent_count ?? wave.selected_agent_ids?.length ?? wave.agents?.length ?? wave.reserved_agents ?? 0],['Completed',wave.completed_agents ?? wave.result_summary?.completed_count ?? 0],['Est. tokens',Number(wave.estimated_tokens ?? 0).toLocaleString()],['Updated',date(wave.updated_at ?? wave.created_at)]].map(([k,v])=><div key={String(k)} className="rounded-lg bg-black/20 p-2"><div className="text-[9px] text-slate-500">{k}</div><div className="mt-1 text-xs font-medium text-slate-200">{v}</div></div>)}</div>
      {wave.recovery_assessment?.classification && <div className="mt-2 rounded-lg border border-amber-400/15 bg-amber-400/[.04] px-2 py-1.5 text-[10px] text-amber-100/80">Recovery assessment: {label(wave.recovery_assessment.classification)} · automatic retry prohibited</div>}
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 text-[9px] text-slate-500"><Clock3 size={11}/> Created {date(wave.created_at)}</div>
        <button onClick={() => void inspectWave(String(wave.wave_id ?? wave.id ?? ''))} className="rounded-md border border-cyan-300/20 px-2 py-1 text-[10px] text-cyan-100 hover:bg-cyan-300/10">{selectedWaveId === String(wave.wave_id ?? wave.id ?? '') ? 'Hide details' : 'Inspect wave'}</button>
      </div>
      {selectedWaveId === String(wave.wave_id ?? wave.id ?? '') && <div className="mt-3 rounded-lg border border-cyan-300/15 bg-black/20 p-3">
        {detailLoading && <p className="text-xs text-slate-400">Loading sanitized wave detail…</p>}
        {!detailLoading && waveDetail && <>
          <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-[10px] font-semibold uppercase tracking-wider text-cyan-100">Agent observations</h4><span className="text-[9px] text-emerald-200/70">Read-only · no automatic retry</span></div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.entries(waveDetail.resource_limits ?? {}).map(([k,v]) => <div key={k} className="rounded bg-slate-950/70 p-2"><div className="text-[8px] text-slate-500">{k.replaceAll('_',' ')}</div><div className="mt-1 text-xs text-slate-200">{String(v)}</div></div>)}</div>
          <div className="mt-3 space-y-2">{(Array.isArray(waveDetail.agents) ? waveDetail.agents : []).map((agent: any, n: number) => <div key={agent.agent_id ?? n} className="rounded-lg border border-white/5 bg-slate-950/60 p-2">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-mono text-[9px] text-cyan-100">{label(agent.agent_id)}</span><span className="text-[9px] uppercase text-slate-400">{label(agent.status)}</span></div>
            <div className="mt-1 text-[9px] text-slate-400">{label(agent.engine_id)} · {label(agent.capability)} · {Number(agent.estimated_tokens ?? 0).toLocaleString()} estimated tokens</div>
            {agent.result_summary?.summary && <p className="mt-1 text-[10px] text-slate-300">{agent.result_summary.summary}</p>}
            {agent.stop_reason_code && <p className="mt-1 text-[9px] text-amber-200/70">Stop reason: {label(agent.stop_reason_code)}</p>}
          </div>)}</div>
          {waveDetail.recovery_assessment?.explanation && <p className="mt-2 text-[10px] text-amber-100/80">{waveDetail.recovery_assessment.explanation}</p>}
          <p className="mt-2 text-[9px] text-slate-500">External action authority: none. These observations cannot dispatch, retry or reconcile agents.</p>
        </>}
      </div>}
    </article>)}</div>}
    <footer className="mt-3 border-t border-white/5 pt-2 text-[9px] text-slate-500">Last observed {observedAt ? date(observedAt) : 'not yet'} · estimates are not provider billing telemetry.</footer>
  </section>;
}