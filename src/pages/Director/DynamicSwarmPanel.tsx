import { useMemo, useState } from 'react';
import { Activity, ArrowDownRight, Clock3, Cpu, Network, Radio, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { api } from '../../lib/apiClient';

type Props = {
  missionId: string;
  taskId: string;
  taskLabel: string;
  agents: Record<string, any>;
  events?: any[];
  missionBudget?: Record<string, any>;
  canOperate: boolean;
  onRefresh: () => Promise<void> | void;
};

function unwrap(value: any): any { return value?.data?.data ?? value?.data ?? value; }
function idempotency(): string { return window.crypto.randomUUID(); }
function safeText(value: unknown, fallback = 'Not reported'): string {
  return typeof value === 'string' && value.trim() ? value : fallback;
}
function timeLabel(value: unknown): string {
  if (typeof value !== 'string' && typeof value !== 'number') return 'Time not recorded';
  const date = typeof value === 'number' ? new Date(value < 100000000000 ? value * 1000 : value) : new Date(value);
  return Number.isNaN(date.getTime()) ? 'Time not recorded' : date.toLocaleString();
}
function statusTone(value: unknown): string {
  const status = String(value ?? '').toLowerCase();
  if (status === 'running') return 'border-cyan-400/30 bg-cyan-400/10 text-cyan-200';
  if (status === 'completed') return 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200';
  if (status === 'failed') return 'border-rose-400/30 bg-rose-400/10 text-rose-200';
  if (status === 'terminated') return 'border-slate-500/30 bg-slate-500/10 text-slate-300';
  return 'border-amber-400/30 bg-amber-400/10 text-amber-100';
}

export function DynamicSwarmPanel({ missionId, taskId, taskLabel, agents, events = [], missionBudget = {}, canOperate, onRefresh }: Props) {
  const [assessment, setAssessment] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const agentRows = useMemo(
    () => Object.entries(agents ?? {}).map(([id, value]) => ({ id, ...(value as any) })),
    [agents],
  );
  const agentEvents = useMemo(
    () => (Array.isArray(events) ? events : []).filter((event) => String(event?.event_type ?? '').startsWith('agent.')).slice(0, 10),
    [events],
  );
  const counts = useMemo(() => agentRows.reduce((result, agent) => {
    const status = String(agent.status ?? 'unknown').toLowerCase();
    if (status === 'running') result.running += 1;
    else if (status === 'completed') result.completed += 1;
    else if (status === 'failed') result.failed += 1;
    else if (status === 'spawned') result.spawned += 1;
    return result;
  }, { running: 0, completed: 0, failed: 0, spawned: 0 }), [agentRows]);
  const estimatedTokens = agentRows.reduce((sum, agent) => sum + Math.max(0, Number(agent.estimated_tokens ?? 0)), 0);
  const usedTokens = agentRows.reduce((sum, agent) => sum + Math.max(0, Number(agent.contribution?.usage_tokens ?? 0)), 0);
  const missionTokensUsed = Math.max(0, Number(missionBudget.tokens_used ?? 0));
  const missionTokenLimit = Number(missionBudget.max_tokens ?? 0);

  const assess = async () => {
    if (!missionId || !taskId || busy) return;
    setBusy('assess'); setError(null); setNotice(null);
    try {
      const key = idempotency().replace(/-/g, '').slice(0, 24);
      const response = unwrap(await api.assessDirectorSwarm(missionId, { task_ids: [taskId], idempotency_prefix: key, correlation_id: key }));
      if (!response || response.ok === false || response.error) throw new Error(safeText(response?.message ?? response?.error, 'Director swarm assessment was rejected'));
      setAssessment(response);
      setNotice('Director assessment recorded. Newly spawned specialists remain advisory and have not started execution.');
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
      const response = unwrap(await api.executeDirectorSwarmAgent(missionId, agentId, {
        objective: taskLabel.slice(0, 4000) || 'Provide bounded advisory analysis for the selected mission task',
        inputs: { task_id: taskId }, idempotency_prefix: key, correlation_id: key, timeout_seconds: 75,
      }));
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
  const activeCount = counts.running + counts.spawned;

  return <section className="relative isolate overflow-hidden rounded-2xl border border-cyan-400/20 bg-[#050b18] text-slate-100 shadow-[0_24px_80px_rgba(2,8,23,.55)]">
    <div className="pointer-events-none absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(circle at 12% 0%,rgba(34,211,238,.16),transparent 34%),radial-gradient(circle at 90% 12%,rgba(139,92,246,.16),transparent 32%),linear-gradient(rgba(148,163,184,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(148,163,184,.035) 1px,transparent 1px)', backgroundSize: 'auto,auto,28px 28px,28px 28px' }} />
    <div className="relative space-y-4 p-3 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.22em] text-cyan-200/70"><Network size={13}/> Director · swarm command</div>
          <h4 className="mt-2 text-lg font-semibold tracking-tight text-white sm:text-xl">Live agent operations</h4>
          <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-slate-400">A journal-backed view of specialist registration, execution and advisory results. No simulated agents or synthetic activity.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/[.06] px-3 py-1.5 text-[9px] font-semibold text-cyan-100"><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300 opacity-40"/><span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-300"/></span> JOURNAL POLLING · 4S</div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: 'Registered', value: agentRows.length, icon: Network, tint: 'text-violet-200' },
          { label: 'Active', value: activeCount, icon: Radio, tint: 'text-cyan-200' },
          { label: 'Completed', value: counts.completed, icon: ShieldCheck, tint: 'text-emerald-200' },
          { label: 'Failed', value: counts.failed, icon: Activity, tint: 'text-rose-200' },
        ].map((metric) => <div key={metric.label} className="rounded-xl border border-white/[.09] bg-slate-900/65 p-3">
          <div className={`flex items-center gap-2 text-[9px] uppercase tracking-[.15em] text-slate-500 `}><metric.icon size={13} className={metric.tint}/>{metric.label}</div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-white">{metric.value}</div>
        </div>)}
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(240px,.8fr)]">
        <div className="min-w-0 rounded-xl border border-cyan-300/15 bg-[#071426]/90 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><div className="text-[9px] font-bold uppercase tracking-[.18em] text-cyan-200/60">Swarm topology</div><div className="mt-1 text-xs font-semibold text-white">Mission task · specialist network</div></div>
            <span className="rounded-full border border-white/10 px-2 py-1 text-[9px] text-slate-400">{agentRows.length} persisted nodes</span>
          </div>
          <div className="relative mt-4">
            <div className="mx-auto flex max-w-sm items-center gap-3 rounded-xl border border-cyan-300/30 bg-cyan-400/[.08] p-3 shadow-[0_0_28px_rgba(34,211,238,.08)]">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-cyan-200/30 bg-cyan-300/10 text-cyan-100"><Zap size={17}/></div>
              <div className="min-w-0"><div className="text-[9px] font-bold uppercase tracking-wider text-cyan-100/70">Parent task · {taskId || 'Unselected'}</div><div className="mt-1 line-clamp-2 text-[11px] font-medium text-white">{taskLabel}</div></div>
            </div>
            <div className="mx-auto h-7 w-px bg-gradient-to-b from-cyan-300/60 to-violet-300/50"/>
            <div className="mx-auto h-px w-[82%] bg-gradient-to-r from-transparent via-violet-300/50 to-transparent"/>
            {agentRows.length ? <div className="grid grid-cols-1 gap-2 pt-3 sm:grid-cols-2 xl:grid-cols-3">
              {agentRows.map((agent) => <div key={agent.id} className="relative min-w-0 rounded-xl border border-violet-300/20 bg-slate-950/90 p-3 shadow-[0_8px_30px_rgba(0,0,0,.22)]">
                <div className="absolute -top-3 left-1/2 h-3 w-px bg-violet-300/40"/>
                <div className="flex items-start justify-between gap-2"><div className="flex min-w-0 items-center gap-2"><div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-violet-300/25 bg-violet-400/10 text-violet-100"><Cpu size={15}/></div><div className="min-w-0"><div className="truncate text-[11px] font-semibold text-white">{safeText(agent.role, safeText(agent.engine_id, agent.id))}</div><div className="truncate text-[9px] text-slate-500">{safeText(agent.engine_id)}</div></div></div><span className={`shrink-0 rounded-full border px-2 py-1 text-[8px] font-bold uppercase ${statusTone(agent.status)}`}>{safeText(agent.status, 'unknown')}</span></div>
                <div className="mt-3 space-y-1 text-[9px] text-slate-400"><div className="truncate">Agent · {agent.id}</div><div className="truncate">Capability · {safeText(agent.capability)}</div><div className="flex items-center gap-1"><Clock3 size={10}/> Spawned · {timeLabel(agent.created_at ?? agent.spawned_at)}</div></div>
                {agent.contribution?.summary && <p className="mt-3 line-clamp-3 border-t border-white/[.07] pt-2 text-[10px] leading-relaxed text-slate-300">{String(agent.contribution.summary)}</p>}
                {agent.status === 'spawned' && <button onClick={() => void execute(agent.id)} disabled={!canOperate || !!busy} className="mt-3 w-full rounded-lg border border-cyan-300/25 bg-cyan-300/[.08] px-3 py-2 text-[9px] font-semibold text-cyan-100 transition hover:bg-cyan-300/[.14] disabled:cursor-not-allowed disabled:opacity-40">{busy === agent.id ? 'Consulting specialist…' : 'Run advisory specialist'}</button>}
              </div>)}
            </div> : <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/50 px-4 py-8 text-center"><Sparkles className="mx-auto h-5 w-5 text-violet-300/70"/><div className="mt-2 text-xs font-semibold text-slate-200">No agents registered yet</div><p className="mx-auto mt-1 max-w-sm text-[10px] leading-relaxed text-slate-500">When Director spawns a specialist, its persisted record will appear here with its real lifecycle state.</p></div>}
          </div>
        </div>

        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border border-white/[.09] bg-slate-900/65 p-3 sm:p-4">
            <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.17em] text-violet-200/70"><Cpu size={13}/> Resource telemetry</div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div><div className="text-[9px] text-slate-500">Reserved tokens</div><div className="mt-1 text-lg font-semibold tabular-nums text-white">{estimatedTokens.toLocaleString()}</div></div>
              <div><div className="text-[9px] text-slate-500">Agent usage</div><div className="mt-1 text-lg font-semibold tabular-nums text-white">{usedTokens.toLocaleString()}</div></div>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400" style={{ width: `${estimatedTokens > 0 ? Math.min(100, usedTokens / estimatedTokens * 100) : 0}%` }}/></div>
            <div className="mt-2 flex justify-between gap-2 text-[9px] text-slate-500"><span>Agent reservation consumption</span><span>{estimatedTokens > 0 ? Math.round(usedTokens / estimatedTokens * 100) : 0}%</span></div>
            {missionTokenLimit > 0 && <div className="mt-3 border-t border-white/[.07] pt-3 text-[10px] text-slate-400">Mission budget · {missionTokensUsed.toLocaleString()} / {missionTokenLimit.toLocaleString()} tokens used</div>}
          </div>
          <div className="rounded-xl border border-white/[.09] bg-slate-900/65 p-3 sm:p-4">
            <div className="flex items-center justify-between gap-2"><div className="text-[9px] font-bold uppercase tracking-[.17em] text-cyan-200/70">Lifecycle activity</div><span className="text-[9px] text-slate-500">{agentEvents.length} journal events</span></div>
            {agentEvents.length ? <div className="mt-3 space-y-3">{agentEvents.map((event, index) => <div key={String(event.event_id ?? event.sequence ?? index)} className="relative flex gap-2"><div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,.6)]"/><div className="min-w-0 flex-1"><div className="break-words text-[10px] font-medium text-slate-200">{String(event.event_type).replaceAll('.', ' ')}</div><div className="mt-0.5 break-words text-[9px] text-slate-500">{safeText(event.payload?.agent_id, safeText(event.actor_id, 'Director'))} · {timeLabel(event.created_at ?? event.occurred_at ?? event.timestamp)}</div></div></div>)}</div> : <div className="mt-3 rounded-lg border border-dashed border-slate-700 p-3 text-[10px] text-slate-500">No agent lifecycle events are present in the currently loaded journal window.</div>}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-violet-300/15 bg-violet-400/[.045] p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0"><div className="text-[9px] font-bold uppercase tracking-[.18em] text-violet-200/70">Director intelligence</div><div className="mt-1 text-xs font-semibold text-white">Adaptive swarm assessment</div><p className="mt-1 text-[10px] leading-relaxed text-slate-400">Director selects registered specialists against this task, mission limits and reserved resources. Assessment does not start specialist execution, does not admit a mission or authorize external actions.</p></div>
          <button onClick={() => void assess()} disabled={!canOperate || !missionId || !taskId || !!busy} className="shrink-0 rounded-lg border border-violet-300/30 bg-violet-400/10 px-3 py-2 text-[10px] font-semibold text-violet-100 transition hover:bg-violet-400/15 disabled:cursor-not-allowed disabled:opacity-40">{busy === 'assess' ? 'Assessing…' : 'Assess & assemble swarm'}</button>
        </div>
        {assessment && <div className="mt-3 grid grid-cols-3 gap-2">
          {[['Complexity', complexity], ['Selected', selected.length], ['Deferred', deferred.length]].map(([label, value]) => <div key={label} className="rounded-lg border border-white/[.08] bg-black/20 p-2"><div className="text-[8px] uppercase tracking-wider text-slate-500">{label}</div><div className="mt-1 text-sm font-semibold text-white">{value}</div></div>)}
        </div>}
        {assessment?.rationale && <p className="mt-3 text-[10px] leading-relaxed text-slate-300">{String(assessment.rationale)}</p>}
        {selected.length > 0 && <div className="mt-3 text-[10px] text-violet-100">Director registered: {selected.map((agent: any) => safeText(agent.role, safeText(agent.engine_id, agent.agent_id))).join(' · ')}</div>}
        {deferred.length > 0 && <div className="mt-2 text-[10px] text-amber-200/80">Deferred by capacity or Director selection: {deferred.map((item: any) => typeof item === 'string' ? item : safeText(item.engine_id ?? item.agent_id, 'Specialist')).join(', ')}</div>}
      </div>

      {notice && <div role="status" className="rounded-lg border border-emerald-400/20 bg-emerald-400/[.06] p-3 text-[10px] text-emerald-100">{notice}</div>}
      {error && <div role="alert" className="rounded-lg border border-rose-400/25 bg-rose-400/[.06] p-3 text-[10px] text-rose-100">{error}</div>}
      <div className="flex flex-wrap items-center gap-2 border-t border-white/[.07] pt-3 text-[9px] text-slate-500"><ShieldCheck size={12}/> Advisory-only specialist work · canonical task approval and external-action authority remain separately governed <ArrowDownRight size={12}/></div>
    </div>
  </section>;
}
