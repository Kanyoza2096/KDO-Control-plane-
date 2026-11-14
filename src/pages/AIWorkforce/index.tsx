import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bot, BrainCircuit, CheckCircle2, CircleAlert, Gauge, GitBranch, LockKeyhole, RefreshCw, ShieldCheck, Users, Workflow } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';

function stateLabel(value: unknown): string {
  const s = String(value ?? 'UNKNOWN').replace(/_/g, ' ').toUpperCase();
  return s || 'UNKNOWN';
}

function StatusPill({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-mono tracking-wider ${ok ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300' : 'border-amber-400/25 bg-amber-400/10 text-amber-300'}`}>
      {ok ? <CheckCircle2 className="h-3 w-3" /> : <CircleAlert className="h-3 w-3" />}
      {children}
    </span>
  );
}

function Card({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-4 shadow-[0_12px_40px_rgba(0,0,0,.18)]">
      <div className="mb-4 flex items-center gap-2 text-xs font-mono uppercase tracking-[.18em] text-slate-300">
        {icon}
        {title}
      </div>
      {children}
    </section>
  );
}

export function AIWorkforcePage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const requestVersion = useRef(0);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [lastPartialSync, setLastPartialSync] = useState<string | null>(null);
  const [execution, setExecution] = useState<any>(null);
  const [bridge, setBridge] = useState<any>(null);
  const [readModel, setReadModel] = useState<any>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [lastSync, setLastSync] = useState<string | null>(null);

  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    if (!requestedWorkspace) {
      setState('error');
      setLoadErrors(['workspace context']);
      return;
    }

    setState('loading');
    const results = await Promise.allSettled([
      api.getWorkforceExecutionStatus(),
      api.getAutonomousWorkforceBridgeStatus(),
      api.getCommandCenterReadModel(),
    ]);
    if (version !== requestVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;

    const [executionResult, bridgeResult, readModelResult] = results;
    const valid = (value: any) => value && typeof value === 'object' && value.ok !== false && typeof value.error !== 'string';
    const errors: string[] = [];
    if (executionResult.status === 'fulfilled' && valid(executionResult.value)) setExecution(executionResult.value);
    else errors.push('workforce execution');
    if (bridgeResult.status === 'fulfilled' && valid(bridgeResult.value)) setBridge(bridgeResult.value);
    else errors.push('autonomous workforce bridge');
    if (readModelResult.status === 'fulfilled' && valid(readModelResult.value)) setReadModel(readModelResult.value);
    else errors.push('command center read model');

    const observed = [
      readModelResult.status === 'fulfilled' && valid(readModelResult.value) ? readModelResult.value : null,
      executionResult.status === 'fulfilled' && valid(executionResult.value) ? executionResult.value : null,
      bridgeResult.status === 'fulfilled' && valid(bridgeResult.value) ? bridgeResult.value : null,
    ].filter(Boolean).map((value: any) => value.observedAt ?? value.observed_at ?? value.timestamp).find((value) => typeof value === 'string');
    const readAt = new Date().toISOString();
    setLoadErrors(errors);
    if (errors.length === 0) {
      setLastSync(typeof observed === 'string' ? observed : readAt);
      setLastPartialSync(null);
    } else {
      setLastPartialSync(readAt);
    }
    setState(errors.length === results.length ? 'error' : 'loaded');
  }, [workspaceId]);

  useEffect(() => {
    requestVersion.current += 1;
    setExecution(null);
    setBridge(null);
    setReadModel(null);
    setState('loading');
    setLastSync(null);
    setLastPartialSync(null);
    setLoadErrors([]);
    void load();
    const id = window.setInterval(() => void load(), 20_000);
    return () => {
      window.clearInterval(id);
      requestVersion.current += 1;
    };
  }, [load]);

  const workforce = readModel?.sections?.workforce?.data ?? readModel?.sources?.workforce ?? readModel?.workforce ?? null;
  const layers = workforce?.layers ?? workforce?.runtime?.layers ?? [];
  const bootVerified = workforce?.boot_verified ?? workforce?.bootVerified;
  const bridgeCanonical = bridge?.canonical === true;
  const bridgeExecutionSignal = bridge?.authority_granted_by_bridge === true || bridge?.execution_requested_by_bridge === true
    ? true
    : bridge?.authority_granted_by_bridge === false && bridge?.execution_requested_by_bridge === false ? false : undefined;
  const bridgeCanExecute = bridgeExecutionSignal === true;
  const parallelSignal = execution?.parallel_execution_plane === true || execution?.parallel_executor === true
    ? true
    : execution?.parallel_execution_plane === false && execution?.parallel_executor === false ? false : undefined;
  const executionCanonical = execution?.canonical === true;
  const parallelPlane = execution?.parallel_execution_plane === true || execution?.parallel_executor === true;
  const certification = execution?.certification ?? workforce?.certification ?? 'NOT_PROVEN';

  const layerRows = useMemo(() => Array.isArray(layers) ? layers : [], [layers]);

  return (
    <PageContainer className="elite-ai-workforce-page">
      <div className="elite-page-heading mb-5 rounded-3xl border border-cyan-400/15 bg-gradient-to-br from-cyan-400/[0.08] via-transparent to-violet-400/[0.06] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-cyan-300">
              <BrainCircuit className="h-4 w-4" />
              AI Workforce Command Surface
            </div>
            <h1 className="text-2xl font-semibold text-white sm:text-3xl">Agents → Teams → Governance → Action Kernel</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
              Operator visibility into the governed workforce runtime. This surface deliberately shows only contracts the backend currently exposes; it does not invent agent state or expose a second execution authority.
            </p>
          </div>
          <button onClick={() => void load()} disabled={state === 'loading'} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-mono text-slate-200 hover:bg-white/10 disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 ${state === 'loading' ? 'animate-spin' : ''}`} />
            SYNC WORKFORCE
          </button>
        </div>
      </div>

      {loadErrors.length > 0 && <div role="status" className="mb-4 rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-xs text-amber-200">Partial workforce refresh. Unavailable sources: {loadErrors.join(', ')}. Previously observed workspace evidence is retained and may be stale.{lastSync && <span className="block mt-1 text-[10px] text-amber-200/70">Last complete read: {new Date(lastSync).toLocaleString()}</span>}{lastPartialSync && <span className="block mt-1 text-[10px] text-amber-200/70">Latest partial read: {new Date(lastPartialSync).toLocaleString()}</span>}</div>}
      <BentoGrid className="mb-5 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 md:auto-rows-[130px]" aria-label="AI workforce status">
        <BentoItem span="stat"><div className="h-full rounded-2xl border border-white/10 bg-white/[0.025] p-4"><div className="text-[10px] font-mono text-slate-500">RUNTIME</div><div className="mt-2 text-lg font-semibold text-white">{executionCanonical ? 'CANONICAL' : 'UNKNOWN'}</div><div className="mt-1 text-xs text-slate-500">V71 durable execution</div></div></BentoItem>
        <BentoItem span="stat"><div className="h-full rounded-2xl border border-white/10 bg-white/[0.025] p-4"><div className="text-[10px] font-mono text-slate-500">BRIDGE</div><div className="mt-2 text-lg font-semibold text-white">{bridgeCanonical ? 'OBSERVED' : 'UNKNOWN'}</div><div className="mt-1 text-xs text-slate-500">AutonomousLoop → workforce proposal</div></div></BentoItem>
        <BentoItem span="stat"><div className="h-full rounded-2xl border border-white/10 bg-white/[0.025] p-4"><div className="text-[10px] font-mono text-slate-500">PARALLEL AUTHORITY</div><div className="mt-2 text-lg font-semibold text-white">{parallelSignal === true ? 'DETECTED' : parallelSignal === false ? 'NONE' : 'UNKNOWN'}</div><div className="mt-1 text-xs text-slate-500">Must remain false</div></div></BentoItem>
        <BentoItem span="stat"><div className="h-full rounded-2xl border border-white/10 bg-white/[0.025] p-4"><div className="text-[10px] font-mono text-slate-500">CERTIFICATION</div><div className="mt-2 text-lg font-semibold text-amber-300">{stateLabel(certification)}</div><div className="mt-1 text-xs text-slate-500">Runtime evidence, not provider proof</div></div></BentoItem>
      </BentoGrid>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title="Agents" icon={<Bot className="h-4 w-4 text-cyan-300" />}>
          <div className="space-y-3 text-sm">
            <StatusPill ok={bootVerified === true}>IDENTITY / PLAN LAYER {bootVerified === true ? 'WIRED' : 'NOT PROVEN'}</StatusPill>
            <p className="text-slate-400">The current control-plane read model does not expose per-capability readiness or individual agent records. Each capability is therefore listed as NOT EXPOSED until its own backend evidence is available.</p>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              {['identity', 'permissions', 'memory', 'planning', 'evaluation', 'budgets'].map((name) => (
                <div key={name} className="rounded-lg border border-white/8 bg-black/15 px-3 py-2 text-slate-400">{name.toUpperCase()} <span className="text-slate-500">NOT EXPOSED</span></div>
              ))}
            </div>
          </div>
        </Card>

        <Card title="Teams & Coordination" icon={<Users className="h-4 w-4 text-violet-300" />}>
          <div className="space-y-3 text-sm">
            <StatusPill ok={bootVerified === true}>MULTI-AGENT COORDINATION {bootVerified === true ? 'WIRED' : 'NOT PROVEN'}</StatusPill>
            <p className="text-slate-400">Coordination exists as a governed backend subsystem. The current public operator contract does not expose a team roster or live delegation graph, so the surface reports capability wiring rather than invented activity.</p>
            <div className="rounded-xl border border-violet-400/15 bg-violet-400/[0.04] p-3 text-xs font-mono text-violet-200">DELEGATION → PERMISSIONS → PLAN → GOVERNANCE → DURABLE RUN</div>
          </div>
        </Card>

        <Card title="Governance Boundary" icon={<ShieldCheck className="h-4 w-4 text-emerald-300" />}>
          <div className="space-y-3 text-sm">
            <StatusPill ok={executionCanonical}>ACTION KERNEL AUTHORITY {executionCanonical ? 'BOUND' : 'UNKNOWN'}</StatusPill>
            <div className="space-y-2 text-xs font-mono text-slate-400">
              <div className="flex justify-between"><span>bridge may execute</span><span className={bridgeCanExecute ? 'text-rose-300' : 'text-emerald-300'}>{bridgeExecutionSignal === true ? 'YES — INVESTIGATE' : bridgeExecutionSignal === false ? 'NO' : 'UNKNOWN'}</span></div>
              <div className="flex justify-between"><span>parallel executor</span><span className={parallelPlane ? 'text-rose-300' : 'text-emerald-300'}>{parallelSignal === true ? 'DETECTED' : parallelSignal === false ? 'FALSE' : 'UNKNOWN'}</span></div>
              <div className="flex justify-between"><span>provider calls here</span><span className="text-emerald-300">NO</span></div>
              <div className="flex justify-between"><span>durable outbox reused</span><span className="text-emerald-300">YES</span></div>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.04] p-3 text-xs text-emerald-200"><LockKeyhole className="h-4 w-4" />No workforce UI mutation is exposed in UI-6.</div>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title="Canonical Runtime Path" icon={<Workflow className="h-4 w-4 text-cyan-300" />}>
          <div className="space-y-2">
            {['Business objective', 'Operating layer', 'AI workforce', 'Governance', 'Action Kernel', 'Durable outbox', 'Connector / provider', 'Reconciliation', 'Outcome'].map((step, i) => (
              <div key={step} className="flex items-center gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black/20 text-[10px] font-mono text-cyan-300">{String(i + 1).padStart(2, '0')}</div>
                <div className="flex-1 rounded-lg border border-white/8 bg-black/15 px-3 py-2 text-xs text-slate-300">{step}</div>
                {i < 8 && <GitBranch className="h-3 w-3 rotate-90 text-slate-600" />}
              </div>
            ))}
          </div>
        </Card>

        <Card title="Runtime Evidence" icon={<Gauge className="h-4 w-4 text-amber-300" />}>
          {layerRows.length ? (
            <div className="space-y-2">
              {layerRows.map((layer: any, i: number) => (
                <div key={`${layer.name ?? 'layer'}-${i}`} className="flex items-center justify-between rounded-lg border border-white/8 bg-black/15 px-3 py-2 text-xs">
                  <span className="text-slate-300">{String(layer.name ?? layer.layer ?? `Layer ${i + 1}`)}</span>
                  <span className={layer.healthy === false ? 'text-rose-300' : 'text-emerald-300'}>{stateLabel(layer.status ?? (layer.healthy === false ? 'DEGRADED' : 'OBSERVED'))}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-amber-400/15 bg-amber-400/[0.04] p-4 text-sm text-slate-400">No runtime layer detail was returned by the current read-model contract. This is UNKNOWN, not an empty/healthy workforce.</div>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-500">
            <div>READ MODEL: {readModel ? 'BOUND' : 'UNAVAILABLE'}</div>
            <div>LAST SYNC: {lastSync ? new Date(lastSync).toLocaleTimeString() : '—'}</div>
          </div>
        </Card>
      </div>

      <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-xs leading-5 text-slate-500">
        <strong className="text-slate-300">Operator note:</strong> UI-6 is intentionally read-only. Agent rosters, team membership, budgets, plans and takeover cases should become first-class operator views only after an authoritative workspace-scoped read contract exists. Execution remains behind governance and the existing Action Kernel.
      </div>
    </PageContainer>
  );
}

export default AIWorkforcePage;
