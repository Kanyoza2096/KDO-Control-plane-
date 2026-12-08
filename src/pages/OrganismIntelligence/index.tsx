import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, ArrowUpRight, BrainCircuit, CircleDashed, RefreshCw, ShieldCheck, Waypoints } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Button } from '../../components/ui/Button';
import { api } from '../../lib/apiClient';
import { deriveReadiness, readinessTone, type OrganismObservation, type OrganismReadiness } from '../../lib/organismReadiness';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';

type OrganismDescriptor = {
  id: string;
  label: string;
  route: string;
  openLabel?: string;
  path: string;
  purpose: string;
  dependencies: string[];
  load: () => Promise<unknown>;
};

const ORGANISMS: OrganismDescriptor[] = [
  { id: 'director', label: 'Director', route: 'director', path: '/director/status', purpose: 'Strategic direction, mission orchestration and governed task approvals.', dependencies: ['AI Brain', 'Guardian', 'Council'], load: () => api.getDirectorStatus() },
  { id: 'brain', label: 'AI Brain', route: 'brain', path: '/ai-control-plane/snapshot', purpose: 'Workforce cognition, model inventory and agent runtime projection.', dependencies: ['Director', 'AI Fabric'], load: () => api.getAIControlPlaneSnapshot() },
  { id: 'ooda', label: 'OODA', route: 'director', openLabel: 'Director', path: '/director/ooda/state', purpose: 'Observe-orient-decide-act state, priorities and action preferences.', dependencies: ['Director', 'Meta Engine', 'Condition Engine'], load: () => api.getDirectorOodaState() },
  { id: 'content', label: 'Content Engine', route: 'content', path: '/content/queue', purpose: 'Content candidate queue, publishing readiness and delivery evidence.', dependencies: ['Guardian', 'Scheduler', 'Content Quality'], load: () => api.getContentQueue() },
  { id: 'meta', label: 'Meta Engine', route: 'metaengine', path: '/meta/status', purpose: 'Self-diagnosis, dependency graph, incidents and recovery planning.', dependencies: ['Condition Engine', 'Guardian'], load: () => api.getMetaStatus() },
  { id: 'condition', label: 'Condition Engine', route: 'condition', path: '/condition/health', purpose: 'Condition baselines, experiments and decisions.', dependencies: ['Meta Engine', 'Analytics'], load: () => api.getConditionHealth() },
  { id: 'guardian', label: 'Guardian', route: 'guardian', path: '/guardian/status', purpose: 'Security posture, issues and blocklist governance.', dependencies: ['Council', 'Audit'], load: () => api.getGuardianStatus() },
  { id: 'council', label: 'Council', route: 'council', path: '/council/statistics', purpose: 'Governance membership, statistics and decision history.', dependencies: ['Guardian', 'Approvals'], load: () => api.getCouncilStats() },
  { id: 'swarm', label: 'Swarm Runtime', route: 'director', openLabel: 'Director', path: '/runtime/workforce-execution', purpose: 'Swarm execution, worker waves and mission concurrency.', dependencies: ['Director', 'AI Brain', 'Execution'], load: () => api.getWorkforceExecutionStatus() },
  { id: 'agents', label: 'Specialist Agents', route: 'ai-fabric', path: '/workspaces/:id/ai-profiles', purpose: 'Workspace AI profiles and specialist agent configuration.', dependencies: ['AI Brain', 'Workspace'], load: () => api.getAIProfiles() },
  { id: 'tools', label: 'Connected Tools', route: 'connector-fabric', path: '/connectors/fabric', purpose: 'Connected tools, provider inventory and evidence coverage.', dependencies: ['Guardian', 'Execution'], load: () => api.getConnectorFabricReadModel() },
];

const STATES: OrganismReadiness[] = ['READY', 'RUNNING', 'CONFIGURED', 'DEGRADED', 'FAILED', 'DISABLED', 'UNKNOWN'];

type ObservationState = OrganismObservation & { sourceError?: string };

export function OrganismIntelligencePage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const setCurrentPage = useStore((state) => state.setCurrentPage);
  const [observations, setObservations] = useState<Record<string, ObservationState>>({});
  const [loading, setLoading] = useState(true);
  const [lastReadAt, setLastReadAt] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!workspaceId) {
      const unavailable: Record<string, ObservationState> = {};
      for (const organism of ORGANISMS) {
        unavailable[organism.id] = { ...deriveReadiness(null), reason: 'Workspace context is required before readiness can be observed.' };
      }
      setObservations(unavailable);
      setLoading(false);
      setLastReadAt(null);
      return;
    }
    setLoading(true);
    const results = await Promise.allSettled(ORGANISMS.map((organism) => organism.load()));
    const next: Record<string, ObservationState> = {};
    results.forEach((result, index) => {
      const organism = ORGANISMS[index];
      if (result.status === 'rejected') {
        const message = result.reason instanceof Error ? result.reason.message : String(result.reason || 'source unavailable');
        next[organism.id] = { ...deriveReadiness(null), reason: `Source unavailable: ${message}`, sourceError: message };
      } else {
        next[organism.id] = deriveReadiness(result.value);
      }
    });
    setObservations(next);
    setLastReadAt(new Date().toISOString());
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => { void load(); }, 30_000);
    return () => clearInterval(timer);
  }, [load]);

  const counts = useMemo(() => {
    const next: Record<OrganismReadiness, number> = { CONFIGURED: 0, READY: 0, RUNNING: 0, DEGRADED: 0, FAILED: 0, DISABLED: 0, UNKNOWN: 0 };
    for (const organism of ORGANISMS) {
      const state = observations[organism.id]?.state ?? 'UNKNOWN';
      next[state] += 1;
    }
    return next;
  }, [observations]);

  return (
    <PageContainer>
      <div className="space-y-4">
        <header className="rounded-3xl border border-cyan-400/15 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.10),transparent_55%)] p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-300">
                <Waypoints className="h-4 w-4" aria-hidden="true" /> Organism intelligence
              </div>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Verified readiness, not configuration theatre.</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
                Each card is a read-only observation of a real backend surface. A payload without a readiness field stays UNKNOWN. Enabled or configured is never promoted to READY.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => void load()} loading={loading} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>Refresh</Button>
              <span className="font-mono text-[9px] text-slate-500">{lastReadAt ? `read ${new Date(lastReadAt).toLocaleTimeString()}` : 'no completed read'}</span>
            </div>
          </div>
        </header>

        <section className="flex flex-wrap gap-1.5" aria-label="Readiness summary">
          {STATES.map((state) => (
            <span key={state} className={cn('rounded-full border px-2.5 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em]', readinessTone(state))}>
              {state} {counts[state]}
            </span>
          ))}
        </section>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {ORGANISMS.map((organism) => {
            const observation = observations[organism.id] ?? { ...deriveReadiness(null), reason: loading ? 'Read in progress.' : 'Not yet observed.' };
            return (
              <article key={organism.id} className="rounded-2xl border border-white/8 bg-[#070d19]/80 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <BrainCircuit className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                      <h2 className="truncate text-sm font-semibold text-slate-100">{organism.label}</h2>
                    </div>
                    <p className="mt-1 text-[11px] leading-5 text-slate-500">{organism.purpose}</p>
                  </div>
                  <span className={cn('shrink-0 rounded-full border px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.1em]', readinessTone(observation.state))}>
                    {observation.state}
                  </span>
                </div>

                <div className="mt-2 rounded-lg border border-white/8 bg-black/20 px-2.5 py-2">
                  <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-slate-600">Evidence</div>
                  <div className="mt-0.5 text-[10px] leading-4 text-slate-400">{observation.reason}</div>
                  <div className="mt-1 flex flex-wrap gap-2 font-mono text-[8px] text-slate-600">
                    <span>{organism.path}</span>
                    <span>·</span>
                    <span>{observation.observedAt ? new Date(observation.observedAt).toLocaleTimeString() : 'observedAt not reported'}</span>
                  </div>
                  {observation.evidenceKeys.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {observation.evidenceKeys.slice(0, 6).map((key) => <span key={key} className="rounded border border-white/8 bg-white/[0.02] px-1 py-0.5 font-mono text-[8px] text-slate-600">{key}</span>)}
                    </div>
                  )}
                </div>

                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-slate-600">Activity</div>
                    {observation.activity.length ? (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {observation.activity.map((item) => (
                          <span key={item.label} className="inline-flex items-center gap-1 rounded border border-cyan-400/15 bg-cyan-400/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-cyan-200">
                            <Activity className="h-2.5 w-2.5" /> {item.value} {item.label}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-1 font-mono text-[9px] text-slate-600">no numeric activity reported</div>
                    )}
                  </div>
                  <div>
                    <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-slate-600">Declared dependencies</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {organism.dependencies.map((dependency) => <span key={dependency} className="rounded border border-white/8 bg-white/[0.02] px-1.5 py-0.5 font-mono text-[8px] text-slate-500">{dependency}</span>)}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setCurrentPage(organism.route)} rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>Open {organism.openLabel ?? organism.label}</Button>
                  <span className="inline-flex items-center gap-1 font-mono text-[8px] text-slate-600"><ShieldCheck className="h-3 w-3" /> read-only</span>
                </div>
              </article>
            );
          })}
        </div>

        <footer className="flex flex-wrap gap-3 rounded-2xl border border-white/8 bg-white/[0.02] p-3 font-mono text-[9px] text-slate-600">
          <span className="inline-flex items-center gap-1"><CircleDashed className="h-3 w-3" /> UNKNOWN is a valid state.</span>
          <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> Configuration is not readiness.</span>
          <span className="inline-flex items-center gap-1"><Activity className="h-3 w-3" /> Counts are reported numbers, not estimates.</span>
        </footer>
      </div>
    </PageContainer>
  );
}
