import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowUpRight, BrainCircuit, CircleDashed, Network, RefreshCw, ShieldCheck, Waypoints } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Button } from '../../components/ui/Button';
import { api } from '../../lib/apiClient';
import { deriveReadiness, ObservationCoordinator, readinessTone, type OrganismObservation, type OrganismReadiness } from '../../lib/organismReadiness';
import { ORGANISM_SOURCES, type OrganismSourceDescriptor } from '../../lib/organismSources';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';

type OrganismDescriptor = OrganismSourceDescriptor & { load: (workspaceId: string) => Promise<unknown> };

const LOADERS: Record<string, (workspaceId: string) => Promise<unknown>> = {
  director: () => api.getDirectorStatus(),
  brain: () => api.getAIControlPlaneSnapshot(),
  ooda: () => api.getDirectorOodaState(),
  content: () => api.getContentQueue(),
  meta: () => api.getMetaStatus(),
  condition: () => api.getConditionHealth(),
  guardian: () => api.getGuardianStatus(),
  council: () => api.getCouncilStats(),
  swarm: () => api.getWorkforceExecutionStatus(),
  agents: (workspaceId) => api.getAIProfiles(workspaceId),
  tools: () => api.getConnectorFabricReadModel(),
};

const ORGANISMS: OrganismDescriptor[] = ORGANISM_SOURCES.map((source) => ({ ...source, load: LOADERS[source.id] }));

const STATES: OrganismReadiness[] = ['READY', 'RUNNING', 'STALE', 'CONFIGURED', 'DEGRADED', 'FAILED', 'DISABLED', 'UNAVAILABLE', 'UNKNOWN'];

type ObservationState = OrganismObservation & { sourceError?: string };

function formatObservedAt(value: string | null): string {
  if (!value) return 'observedAt not reported';
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? new Date(parsed).toLocaleTimeString() : `invalid observedAt: ${value}`;
}

function unavailableObservation(reason: string, sourceError?: string): ObservationState {
  return { ...deriveReadiness(null), state: 'UNAVAILABLE', reason, sourceError };
}

export function OrganismIntelligencePage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const setCurrentPage = useStore((state) => state.setCurrentPage);
  const [observations, setObservations] = useState<Record<string, ObservationState>>({});
  const [loading, setLoading] = useState(true);
  const [lastReadAt, setLastReadAt] = useState<string | null>(null);
  const coordinator = useRef(new ObservationCoordinator());
  const workspaceRef = useRef(workspaceId);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      coordinator.current.reset();
    };
  }, []);

  const load = useCallback(async () => {
    const workspaceAtStart = workspaceId;
    if (!workspaceAtStart) {
      coordinator.current.reset();
      const unavailable: Record<string, ObservationState> = {};
      for (const organism of ORGANISMS) {
        unavailable[organism.id] = unavailableObservation('Workspace context is required before readiness can be observed.');
      }
      setObservations(unavailable);
      setLoading(false);
      setLastReadAt(null);
      return;
    }

    const token = coordinator.current.begin(workspaceAtStart);
    if (!token) return;

    setLoading(true);
    try {
      const results = await Promise.allSettled(ORGANISMS.map((organism) => organism.load(workspaceAtStart)));
      if (!mounted.current || !coordinator.current.canPublish(token, workspaceRef.current)) return;
      const next: Record<string, ObservationState> = {};
      results.forEach((result, index) => {
        const organism = ORGANISMS[index];
        if (result.status === 'rejected') {
          const message = result.reason instanceof Error ? result.reason.message : String(result.reason || 'source unavailable');
          next[organism.id] = unavailableObservation(`Source unavailable: ${message}`, message);
        } else {
          next[organism.id] = deriveReadiness(result.value);
        }
      });
      setObservations(next);
      setLastReadAt(new Date().toISOString());
      setLoading(false);
    } finally {
      coordinator.current.finish(token, workspaceRef.current);
    }
  }, [workspaceId]);

  useEffect(() => {
    workspaceRef.current = workspaceId;
    coordinator.current.switchWorkspace(workspaceId || null);
    setObservations({});
    setLastReadAt(null);
    setLoading(Boolean(workspaceId));
    void load();
    const timer = setInterval(() => { void load(); }, 30_000);
    return () => clearInterval(timer);
  }, [workspaceId, load]);

  const counts = useMemo(() => {
    const next: Record<OrganismReadiness, number> = { CONFIGURED: 0, READY: 0, RUNNING: 0, STALE: 0, DEGRADED: 0, FAILED: 0, DISABLED: 0, UNAVAILABLE: 0, UNKNOWN: 0 };
    for (const organism of ORGANISMS) {
      const state = observations[organism.id]?.state ?? 'UNKNOWN';
      next[state] += 1;
    }
    return next;
  }, [observations]);

  const loadingCount = loading ? ORGANISMS.filter((organism) => !observations[organism.id]).length : 0;

  return (
    <PageContainer>
      <div className="space-y-4">
        <header className="rounded-3xl border border-cyan-400/15 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.10),transparent_55%)] p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-300">
                <Waypoints className="h-4 w-4" aria-hidden="true" /> Organism intelligence
              </div>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Verified readiness, not configuration theatre.</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
                Each card is a read-only, workspace-scoped observation of a real backend surface. A payload without a readiness field stays UNKNOWN. Enabled or configured is never promoted to READY.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[9px] text-slate-500">
                <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5">workspace {workspaceId || 'UNBOUND'}</span>
                <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5">{ORGANISMS.length} sources</span>
                {loadingCount > 0 && <span className="rounded-full border border-cyan-400/25 bg-cyan-400/[0.05] px-2 py-0.5 text-cyan-200" role="status">LOADING {loadingCount}</span>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => void load()} loading={loading} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>Refresh</Button>
              <span className="font-mono text-[9px] text-slate-500">{lastReadAt ? `read at ${new Date(lastReadAt).toLocaleTimeString()}` : 'no completed read'}</span>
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

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" aria-live="polite">
          {ORGANISMS.map((organism) => {
            const observation = observations[organism.id];
            const isLoading = loading && !observation;
            const state = observation?.state ?? 'UNKNOWN';
            const reason = isLoading ? 'Read in progress. No readiness is asserted while loading.' : (observation?.reason ?? 'Not yet observed.');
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
                  <span className={cn('shrink-0 rounded-full border px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.1em]', isLoading ? 'border-cyan-400/25 bg-cyan-400/[0.05] text-cyan-200 animate-pulse' : readinessTone(state))}>
                    {isLoading ? 'LOADING' : state}
                  </span>
                </div>

                <div className="mt-2 rounded-lg border border-white/8 bg-black/20 px-2.5 py-2">
                  <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-slate-600">Evidence</div>
                  <div className="mt-0.5 break-words text-[10px] leading-4 text-slate-400">{reason}</div>
                  {observation?.sourceError && <div className="mt-1 break-words font-mono text-[9px] text-rose-200/80">{observation.sourceError}</div>}
                  <div className="mt-1 flex flex-wrap gap-2 font-mono text-[8px] text-slate-600">
                    <span className="break-all">{organism.path}{organism.pathTemplate ? ' (workspace template)' : ''}</span>
                    <span>·</span>
                    <span>{formatObservedAt(observation?.observedAt ?? null)}</span>
                  </div>
                  {observation && observation.evidenceKeys.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {observation.evidenceKeys.slice(0, 6).map((key) => <span key={key} className="rounded border border-white/8 bg-white/[0.02] px-1 py-0.5 font-mono text-[8px] text-slate-600">{key}</span>)}
                    </div>
                  )}
                </div>

                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-slate-600">Activity</div>
                    {observation?.activity.length ? (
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
                    <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-slate-600">Static architecture metadata · declared dependencies</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {organism.dependencies.map((dependency) => <span key={dependency} className="rounded border border-white/8 bg-white/[0.02] px-1.5 py-0.5 font-mono text-[8px] text-slate-500">{dependency}</span>)}
                    </div>
                    <div className="mt-1 font-mono text-[8px] leading-3 text-slate-600">Not live topology. This list comes from static contract metadata, not an authoritative graph.</div>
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
          <span className="inline-flex items-center gap-1"><Network className="h-3 w-3" /> Mission topology is projected on Mission Control from GET /director/missions and GET /director/missions/graph; this page does not infer it.</span>
        </footer>
      </div>
    </PageContainer>
  );
}
