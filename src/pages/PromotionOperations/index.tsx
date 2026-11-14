import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, CircleAlert, LockKeyhole, RefreshCw, ShieldCheck } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { buildPromotionSnapshot, PROMOTION_CONTRACT, type PromotionSnapshot } from '../../contracts/promotionOperations';
import { useStore } from '../../store/useStore';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';

const value = (x: unknown) => x == null || x === '' ? 'UNKNOWN' : String(x);

export function PromotionOperationsPage() {
  const workspaceId = useStore((state) => state.workspaceId);
  const requestVersion = useRef(0);
  const rawSnapshot = useRef<{ readModel: any; commands: any; connectors: any }>({ readModel: null, commands: null, connectors: null });
  const [snapshot, setSnapshot] = useState<PromotionSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastCompleteRead, setLastCompleteRead] = useState<string>();
  const [lastPartialRead, setLastPartialRead] = useState<string>();

  const load = useCallback(async () => {
    const requestedWorkspace = workspaceId;
    const version = ++requestVersion.current;
    if (!requestedWorkspace) {
      setLoading(false);
      setError('Select a workspace before loading promotion evidence.');
      return;
    }

    setLoading(true);
    const [read, commands, connectors] = await Promise.allSettled([
      api.getCommandCenterReadModel(),
      api.getControlCommands(),
      api.getSystemConnectors(),
    ]);
    if (version !== requestVersion.current || useStore.getState().workspaceId !== requestedWorkspace) return;

    const valid = (value: any) => value != null && typeof value === 'object' && value.ok !== false && typeof value.error !== 'string';
    const listValid = (value: any) => valid(value) && (Array.isArray(value) || Array.isArray(value.commands) || Array.isArray(value.items) || Array.isArray(value.data) || Array.isArray(value.connectors));
    const readValid = read.status === 'fulfilled' && valid(read.value);
    const commandsValid = commands.status === 'fulfilled' && listValid(commands.value);
    const connectorsValid = connectors.status === 'fulfilled' && listValid(connectors.value);
    const errors: string[] = [];
    if (readValid) rawSnapshot.current.readModel = read.value; else errors.push('command center read model');
    if (commandsValid) rawSnapshot.current.commands = commands.value; else errors.push('command registry');
    if (connectorsValid) rawSnapshot.current.connectors = connectors.value; else errors.push('connector registry');

    if (readValid || commandsValid || connectorsValid) setSnapshot(buildPromotionSnapshot(rawSnapshot.current));
    const readAt = new Date().toISOString();
    if (errors.length === 0) {
      setLastCompleteRead(readAt);
      setLastPartialRead(undefined);
      setError(null);
    } else {
      setLastPartialRead(readAt);
      setError('Partial promotion evidence refresh. Unavailable sources: ' + errors.join(', ') + '. Unavailable truth remains UNKNOWN; prior snapshots are retained when available.');
    }
    setLoading(false);
  }, [workspaceId]);

  useEffect(() => {
    requestVersion.current += 1;
    rawSnapshot.current = { readModel: null, commands: null, connectors: null };
    setSnapshot(null);
    setError(null);
    setLastCompleteRead(undefined);
    setLastPartialRead(undefined);
    void load();
    return () => { requestVersion.current += 1; };
  }, [load]);

  const visible = useMemo(() => snapshot?.capabilities.slice(0, 50) ?? [], [snapshot]);

  return (
    <PageContainer>
      <div className="space-y-5">
        <header className="rounded-3xl border border-cyan-400/15 bg-gradient-to-br from-cyan-400/[.08] via-transparent to-violet-400/[.04] p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-cyan-300">
                <ArrowDownToLine className="h-4 w-4" /> KDO / SYSTEM COMMAND CENTER / PROMOTION
              </div>
              <h1 className="text-2xl font-semibold text-white sm:text-3xl">Capability Promotion</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
                The release boundary between a proven internal capability and customer exposure. Promotion is never inferred from implementation, certification UI, command presence, or a healthy dashboard.
              </p>
            </div>
            <button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs text-slate-200 disabled:opacity-50">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh evidence
            </button>
          </div>
        </header>

        {error && <div role="status" className="rounded-2xl border border-amber-400/20 bg-amber-400/[.04] p-4 text-xs text-amber-200">{error}{lastCompleteRead && <span className="block mt-1 text-[10px] text-amber-200/70">Last complete read: {new Date(lastCompleteRead).toLocaleString()}</span>}{lastPartialRead && <span className="block mt-1 text-[10px] text-amber-200/70">Latest partial read: {new Date(lastPartialRead).toLocaleString()}</span>}</div>}

        <BentoGrid className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 md:auto-rows-[125px]" aria-label="Promotion evidence overview">
          {[
            ['PROMOTION STATE', snapshot?.status ?? (loading ? 'LOADING' : 'UNKNOWN')],
            ['CERTIFIED', snapshot?.certifiedCount ?? 'UNKNOWN'],
            ['ELIGIBLE', snapshot?.eligibleCount ?? 'UNKNOWN'],
            ['CUSTOMER ENABLED', snapshot?.customerEnabledCount ?? 'UNKNOWN'],
            ['MUTATION', 'NOT ADMITTED'],
          ].map(([label, data]) => (
            <BentoItem key={label} span="stat"><div className="h-full rounded-2xl border border-white/10 bg-white/[.025] p-4">
              <div className="text-[9px] font-mono tracking-[.18em] text-slate-600">{label}</div>
              <div className="mt-2 text-sm font-semibold text-white">{value(data)}</div>
            </div></BentoItem>
          ))}
        </BentoGrid>

        <section className="rounded-2xl border border-amber-400/20 bg-amber-400/[.035] p-4">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[.18em] text-amber-300">
            <LockKeyhole className="h-4 w-4" /> Promotion boundary — currently closed
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            The current Control Plane has observation contracts, but no authoritative persisted promotion/exposure command. Consequently no capability is marked certified, eligible, globally enabled, or workspace-enabled here. This is an intentional safety state, not a UI failure.
          </p>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[.025] p-4">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[.18em] text-slate-300">
            <ShieldCheck className="h-4 w-4" /> Required promotion chain
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {['CERTIFIED', 'PROMOTION POLICY', 'WORKSPACE ELIGIBILITY', 'CONFIGURATION', 'CUSTOMER ENABLED'].map((stage, index) => (
              <div key={stage} className="rounded-xl border border-white/[.07] bg-black/15 p-3">
                <div className="text-[9px] font-mono text-slate-600">0{index + 1}</div>
                <div className="mt-1 text-[9px] font-semibold text-slate-200">{stage}</div>
                <div className="mt-2 text-[9px] text-amber-300">NOT PROVEN</div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[.025] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-mono uppercase tracking-[.18em] text-slate-300">Observed promotion candidates</div>
              <div className="mt-1 text-xs text-slate-500">Runtime command visibility is evidence of a candidate surface only.</div>
            </div>
            <div className="text-[10px] font-mono text-slate-600">{visible.length} shown</div>
          </div>
          <div className="mt-4 space-y-2">
            {visible.map((capability) => (
              <div key={capability.capabilityId} className="rounded-xl border border-white/[.07] bg-black/10 p-3">
                <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <div className="text-sm font-semibold text-white">{capability.name}</div>
                    <div className="mt-1 text-[10px] font-mono text-slate-600">{capability.capabilityId}</div>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[9px] font-mono uppercase">
                    <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-2 py-1 text-amber-300">{capability.certification}</span>
                    <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-2 py-1 text-amber-300">{capability.promotionEligibility}</span>
                    <span className="rounded-full border border-slate-400/20 bg-slate-400/5 px-2 py-1 text-slate-400">EXPOSURE {capability.customerExposure}</span>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ['CONNECTORS', capability.requiredConnectors.length ? capability.requiredConnectors.join(', ') : 'NOT PROVEN'],
                    ['PERMISSIONS', capability.requiredPermissions.length ? capability.requiredPermissions.join(', ') : 'NOT PROVEN'],
                    ['POLICIES', capability.requiredPolicies.length ? capability.requiredPolicies.join(', ') : 'NOT PROVEN'],
                    ['WORKFORCE', capability.requiredWorkforce.length ? capability.requiredWorkforce.join(', ') : 'NOT PROVEN'],
                  ].map(([label, data]) => <div key={label} className="rounded-lg border border-white/[.05] bg-white/[.02] p-2"><div className="text-[8px] font-mono text-slate-600">{label}</div><div className="mt-1 text-[10px] text-slate-400">{data}</div></div>)}
                </div>
                <div className="mt-3 flex items-start gap-2 text-[10px] text-amber-300"><CircleAlert className="mt-0.5 h-3 w-3 shrink-0" />{capability.blockers.join(' · ')}</div>
              </div>
            ))}
            {!visible.length && <div className="rounded-xl border border-white/[.07] p-5 text-center text-xs text-slate-500">No runtime capability registry observed.</div>}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[.025] p-4">
          <div className="text-xs font-mono uppercase tracking-[.18em] text-slate-300">Rollback / regression rule</div>
          <p className="mt-3 text-sm leading-6 text-slate-500">A customer-enabled capability must be able to regress to a non-customer state when certification evidence, connector health, policy compliance, workspace eligibility, or execution truth becomes invalid. V2.44 only defines and observes this boundary; it does not create the mutation command.</p>
        </section>

        <div className="text-[10px] font-mono uppercase tracking-[.16em] text-slate-700">schema: {PROMOTION_CONTRACT.schema} · authority: backend observation · mutation: not admitted · customer exposure: not granted</div>
      </div>
    </PageContainer>
  );
}
