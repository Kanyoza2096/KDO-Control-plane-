import { useMemo, useState } from 'react';
import { api } from '../../lib/apiClient';

type Props = {
  missionId: string;
  taskId: string;
  taskLabel: string;
  agents: Record<string, any>;
  canOperate: boolean;
  onRefresh: () => Promise<void> | void;
};

function unwrap(value: any): any { return value?.data?.data ?? value?.data ?? value; }
function idempotency(): string { return window.crypto.randomUUID(); }
function safeText(value: unknown, fallback = 'Not reported'): string {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

export function DynamicSwarmPanel({ missionId, taskId, taskLabel, agents, canOperate, onRefresh }: Props) {
  const [assessment, setAssessment] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const agentRows = useMemo(() => Object.entries(agents ?? {}).map(([id, value]) => ({ id, ...(value as any) })), [agents]);
  const assess = async () => {
    if (!missionId || !taskId || busy) return;
    setBusy('assess'); setError(null); setNotice(null);
    try {
      const key = idempotency().replace(/-/g, '').slice(0, 24);
      const response = unwrap(await api.assessDirectorSwarm(missionId, { task_ids: [taskId], idempotency_prefix: key, correlation_id: key }));
      if (!response || response.ok === false || response.error) throw new Error(safeText(response?.message ?? response?.error, 'Director swarm assessment was rejected'));
      setAssessment(response);
      setNotice('Assessment recorded. Specialist execution has not started.');
      await onRefresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Swarm assessment unavailable');
    } finally { setBusy(null); }
  };
  const execute = async (agentId: string) => {
    if (!missionId || !agentId || busy) return;
    setBusy(agentId); setError(null); setNotice(null);
    try {
      const key = idempotency();
      const response = unwrap(await api.executeDirectorSwarmAgent(missionId, agentId, { objective: taskLabel.slice(0, 4000) || 'Provide bounded advisory analysis for the selected mission task', inputs: { task_id: taskId }, idempotency_prefix: key, correlation_id: key, timeout_seconds: 75 }));
      if (!response || response.ok === false || response.error) throw new Error(safeText(response?.message ?? response?.error, 'Specialist execution was rejected'));
      setNotice(`Advisory specialist ${agentId} returned: ${safeText(response?.contribution?.status ?? response?.status, 'response recorded')}.`);
      await onRefresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Specialist execution unavailable');
    } finally { setBusy(null); }
  };
  const spawnedIds = Array.isArray(assessment?.spawned_agents) ? assessment.spawned_agents : [];
  const selected = spawnedIds.map((id: string) => ({ agent_id: id, ...(assessment?.agents?.[id] ?? {}) }));
  const deferred = Array.isArray(assessment?.deferred_agents) ? assessment.deferred_agents : [];
  const complexity = typeof assessment?.complexity_score === 'number' ? `${Math.round(assessment.complexity_score * 100)}%` : 'Not assessed';

  return <section className="rounded-xl border border-violet-500/20 bg-violet-950/10 p-3 space-y-3">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="text-[10px] font-semibold uppercase tracking-[.16em] text-violet-200/70">Director · dynamic swarm</div>
        <h4 className="mt-1 text-xs font-semibold text-slate-100">Adaptive specialist consultation</h4>
        <p className="mt-1 text-[10px] leading-relaxed text-slate-400">Director assesses task complexity and selects only the registered specialists needed. Assessment is advisory; it does not admit a mission or authorize external actions.</p>
      </div>
      <button onClick={() => void assess()} disabled={!canOperate || !missionId || !taskId || !!busy} className="shrink-0 rounded-lg border border-violet-500/40 bg-violet-500/10 px-3 py-2 text-[10px] text-violet-100 disabled:opacity-40">{busy === 'assess' ? 'Assessing…' : 'Assess & assemble swarm'}</button>
    </div>
    {assessment && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      <div className="rounded-lg border border-white/10 bg-black/15 p-2"><div className="text-[9px] uppercase text-slate-500">Complexity</div><div className="mt-1 text-xs font-semibold text-slate-100">{complexity}</div></div>
      <div className="rounded-lg border border-white/10 bg-black/15 p-2"><div className="text-[9px] uppercase text-slate-500">Selected</div><div className="mt-1 text-xs font-semibold text-slate-100">{selected.length}</div></div>
      <div className="rounded-lg border border-white/10 bg-black/15 p-2"><div className="text-[9px] uppercase text-slate-500">Deferred</div><div className="mt-1 text-xs font-semibold text-slate-100">{deferred.length}</div></div>
    </div>}
    {assessment?.rationale && <p className="text-[10px] leading-relaxed text-slate-300">{String(assessment.rationale)}</p>}
    {selected.length > 0 && <div className="space-y-2">
      <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Director-selected specialists</div>
      {selected.map((agent: any, index: number) => <div key={String(agent.agent_id ?? agent.id ?? index)} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-violet-500/15 bg-black/15 p-2">
        <div className="min-w-0"><div className="text-[10px] font-medium text-violet-100">{safeText(agent.role ?? agent.engine_id, 'Specialist')}</div><div className="mt-1 break-all text-[9px] text-slate-500">{safeText(agent.engine_id)} · {safeText(agent.capability)} · {Number(agent.estimated_tokens ?? 0).toLocaleString()} estimated tokens</div></div>
        <span className="text-[9px] text-slate-400">{safeText(agent.agent_id ?? agent.id, 'Registered')}</span>
      </div>)}
    </div>}
    {deferred.length > 0 && <div className="text-[10px] text-slate-400">Deferred by capacity or Director selection: {deferred.map((item: any) => typeof item === 'string' ? item : safeText(item.engine_id ?? item.agent_id, 'Specialist')).join(', ')}</div>}
    <div className="space-y-2">
      <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Persisted specialist roster · {agentRows.length}</div>
      {agentRows.length ? agentRows.map((agent) => <div key={agent.id} className="rounded-lg border border-white/10 bg-black/15 p-2">
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="min-w-0"><div className="text-[10px] font-medium text-slate-100">{safeText(agent.engine_id, agent.id)}</div><div className="mt-1 text-[9px] text-slate-500">{safeText(agent.capability)} · {safeText(agent.task_id)}</div></div><span className="rounded border border-white/10 px-2 py-1 text-[9px] text-slate-300">{safeText(agent.status, 'UNKNOWN').toUpperCase()}</span></div>
        {agent.contribution?.summary && <p className="mt-2 text-[10px] leading-relaxed text-slate-300">{String(agent.contribution.summary)}</p>}
        {agent.contribution?.findings && <pre className="mt-2 whitespace-pre-wrap break-words text-[9px] text-slate-400">{JSON.stringify(agent.contribution.findings, null, 2)}</pre>}
        {agent.status === 'spawned' && <button onClick={() => void execute(agent.id)} disabled={!canOperate || !!busy} className="mt-2 rounded-lg border border-cyan-700/40 px-2 py-1.5 text-[9px] text-cyan-100 disabled:opacity-40">{busy === agent.id ? 'Consulting…' : 'Run advisory specialist'}</button>}
      </div>) : <div className="rounded-lg border border-dashed border-slate-700 p-3 text-[10px] text-slate-500">No specialist agents have been registered for this mission yet. Run an assessment to let Director choose a bounded roster.</div>}
    </div>
    {notice && <div className="rounded-lg border border-emerald-700/30 bg-emerald-950/15 p-2 text-[10px] text-emerald-100">{notice}</div>}
    {error && <div className="rounded-lg border border-rose-700/30 bg-rose-950/15 p-2 text-[10px] text-rose-100">{error}</div>}
    <div className="text-[9px] text-slate-500">Task: {taskLabel}. Specialist outputs are persisted as advisory contributions. Execution, publishing, payments, and other external effects remain separately governed.</div>
  </section>;
}
