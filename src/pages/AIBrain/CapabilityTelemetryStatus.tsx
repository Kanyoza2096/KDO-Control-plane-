import { useMemo, useState, type ReactNode } from 'react';
import {
  Activity,
  ArrowUpRight,
  ChevronDown,
  CircleHelp,
  Database,
  Gauge,
  Layers,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { AIBrainPanel, EvidenceEmpty, ProvenancePill, SourceRoute } from './AIBrainPrimitives';
import { formatUptime } from '../../utils/formatters';
import {
  filterCapabilities,
  formatTimestamp,
  NOT_EXPOSED_CAPABILITIES,
  type BrainSource,
  type CapabilityProjection,
  type ControlPlaneProjection,
  type HealthProjection,
  type Provenance,
} from './brainProjection';

function SummaryTile({
  label,
  value,
  state,
  detail,
  icon,
}: {
  label: string;
  value: string;
  state: Provenance;
  detail: string;
  icon: ReactNode;
}) {
  return (
    <article className="min-w-0 rounded-xl border border-white/[.08] bg-white/[.022] p-3">
      <div className="flex items-start justify-between gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 bg-black/20 text-cyan-300">
          {icon}
        </span>
        <ProvenancePill state={state} />
      </div>
      <div className="mt-3 break-words font-mono text-lg font-semibold text-slate-100">{value}</div>
      <div className="font-mono text-[8px] uppercase tracking-[.12em] text-slate-600">{label}</div>
      <p className="mt-1 text-[10px] leading-4 text-slate-500">{detail}</p>
    </article>
  );
}

export function CapabilityTelemetryStatus({
  capabilities,
  health,
  controlPlane,
  sources,
  capabilityState,
  healthState,
  controlPlaneState,
  isFetching,
  onRefresh,
  onOpenPage,
}: {
  capabilities: CapabilityProjection;
  health: HealthProjection;
  controlPlane: ControlPlaneProjection;
  sources: BrainSource[];
  capabilityState: Provenance;
  healthState: Provenance;
  controlPlaneState: Provenance;
  isFetching: boolean;
  onRefresh: () => void;
  onOpenPage: (page: string) => void;
}) {
  const [capabilityQuery, setCapabilityQuery] = useState('');
  const [showServices, setShowServices] = useState(false);

  const visibleCapabilities = useMemo(
    () => filterCapabilities(capabilities.rows, capabilityQuery),
    [capabilities.rows, capabilityQuery],
  );
  const capabilityGroups = useMemo(() => {
    const groups = new Map<string, typeof visibleCapabilities>();
    for (const row of visibleCapabilities) {
      const key = row.pack ?? 'Unassigned pack';
      groups.set(key, [...(groups.get(key) ?? []), row]);
    }
    return Array.from(groups.entries()).sort(([left], [right]) => left.localeCompare(right));
  }, [visibleCapabilities]);

  return (
    <AIBrainPanel
      id="aib-capability-telemetry"
      title="Capability & Telemetry Status"
      subtitle="A source ledger for what this workspace can observe, a derived capability portfolio, gateway health, and an explicit register of backend gaps."
      icon={<Gauge className="h-4 w-4" aria-hidden="true" />}
      badge={<ProvenancePill state={healthState} />}
      actions={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRefresh}
          loading={isFetching}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Refresh
        </Button>
      }
    >
      <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryTile
          label="Gateway status"
          value={health.status ?? '—'}
          state={healthState}
          detail={health.summary}
          icon={<Activity className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <SummaryTile
          label="Healthy services"
          value={health.serviceCount == null ? '—' : `${health.healthyCount ?? '—'} / ${health.serviceCount}`}
          state={healthState}
          detail={health.serviceCount == null ? 'Service inventory not supplied by the gateway contract.' : 'Counts only services with an explicit healthy status.'}
          icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <SummaryTile
          label="AI resources"
          value={controlPlane.resourceCount == null ? '—' : String(controlPlane.resourceCount)}
          state={controlPlaneState}
          detail={controlPlane.summary}
          icon={<Layers className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <SummaryTile
          label="Capability rows"
          value={capabilities.observed ? String(capabilities.rows.length) : '—'}
          state={capabilityState}
          detail={capabilities.summary}
          icon={<Database className="h-3.5 w-3.5" aria-hidden="true" />}
        />
      </div>

      <section aria-label="AI Brain source ledger" className="mt-4 min-w-0">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-mono text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">Source ledger</h3>
          <span className="font-mono text-[9px] uppercase tracking-[.08em] text-slate-600">{sources.length} read contracts</span>
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {sources.map((source) => (
            <article key={source.id} className="aib-source-card min-w-0 rounded-xl border border-white/[.08] bg-black/15 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="break-words text-xs font-semibold text-slate-200">{source.label}</div>
                  <SourceRoute className="mt-0.5">{source.route}</SourceRoute>
                </div>
                <ProvenancePill state={source.state} />
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <div className="font-mono text-[8px] uppercase tracking-[.1em] text-slate-600">Scope</div>
                  <div className="font-mono text-[10px] text-slate-400">{source.scope}</div>
                </div>
                <div>
                  <div className="font-mono text-[8px] uppercase tracking-[.1em] text-slate-600">Rows</div>
                  <div className="font-mono text-[10px] text-slate-400">{source.rows ?? '—'}</div>
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[8px] uppercase tracking-[.1em] text-slate-600">Payload observed</div>
                  <div className="break-words font-mono text-[10px] text-slate-400">{formatTimestamp(source.payloadObservedAt)}</div>
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[8px] uppercase tracking-[.1em] text-slate-600">Query read</div>
                  <div className="break-words font-mono text-[10px] text-slate-400">{formatTimestamp(source.readAt)}</div>
                </div>
              </div>
              <p className="mt-2 text-[10px] leading-4 text-slate-500">{source.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
        <section aria-label="Capability portfolio" className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">Capability portfolio</h3>
            <ProvenancePill state={capabilityState} />
          </div>
          <div className="rounded-2xl border border-white/[.08] bg-black/15 p-3">
            <label className="relative block min-w-0">
              <span className="sr-only">Search capability portfolio</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" aria-hidden="true" />
              <input
                type="search"
                value={capabilityQuery}
                onChange={(event) => setCapabilityQuery(event.target.value)}
                placeholder="Search capability or sector pack…"
                aria-label="Search capability portfolio"
                className="min-h-10 w-full rounded-xl border border-white/10 bg-slate-950/50 py-2 pl-9 pr-3 text-xs text-slate-200 placeholder-slate-600 focus:border-cyan-400/40 focus:outline-none"
              />
            </label>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[.08em] text-slate-600">
              <span aria-live="polite">{visibleCapabilities.length} of {capabilities.rows.length} capabilities</span>
              <span>{capabilities.packCount == null ? 'pack count not supplied' : `${capabilities.packCount} sector packs`}</span>
            </div>
            {capabilities.derived && (
              <p className="mt-2 rounded-lg border border-violet-400/15 bg-violet-400/[.03] p-2 text-[10px] leading-4 text-violet-200/80">
                Derived from the sector-pack portfolio ({capabilities.source ?? 'source not supplied'}), not a first-class capability table.
              </p>
            )}
            <div className="mt-3 max-h-80 space-y-3 overflow-auto pr-1">
              {capabilityState === 'LOADING' && capabilities.rows.length === 0 ? (
                <EvidenceEmpty title="Loading capability portfolio" detail="The sector-pack portfolio is being read." icon={<Database className="h-4 w-4" />} />
              ) : capabilityState === 'UNAVAILABLE' && capabilities.rows.length === 0 ? (
                <EvidenceEmpty title="Capability portfolio unavailable" detail="The sector-pack contract could not be read." icon={<Database className="h-4 w-4" />} />
              ) : capabilityState === 'UNKNOWN' && capabilities.rows.length === 0 ? (
                <EvidenceEmpty title="Capability source not observed" detail="No capability portfolio is bound. This is not interpreted as zero platform capabilities." icon={<Database className="h-4 w-4" />} />
              ) : capabilities.rows.length === 0 ? (
                <EvidenceEmpty title="No capability rows returned" detail="This is not interpreted as zero platform capabilities." icon={<CircleHelp className="h-4 w-4" />} />
              ) : visibleCapabilities.length === 0 ? (
                <EvidenceEmpty title="No capabilities match this search" detail="Adjust the capability search. The underlying portfolio is still present." icon={<Search className="h-4 w-4" />} />
              ) : (
                capabilityGroups.map(([pack, rows]) => (
                  <div key={pack}>
                    <div className="mb-1 font-mono text-[8px] uppercase tracking-[.12em] text-slate-600">{pack}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {rows.map((row) => (
                        <span
                          key={`${pack}-${row.name}`}
                          className="rounded-lg border border-white/[.08] bg-white/[.025] px-2 py-1 font-mono text-[10px] text-slate-300"
                          title={row.id}
                        >
                          {row.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        <section aria-label="Gateway health" className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">Gateway health</h3>
            <ProvenancePill state={healthState} />
          </div>
          <div className="rounded-2xl border border-white/[.08] bg-black/15 p-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="rounded-xl border border-white/[.08] bg-black/20 p-3">
                <div className="font-mono text-[8px] uppercase tracking-[.12em] text-slate-600">Status</div>
                <div className="mt-1 break-words font-mono text-sm text-slate-200">{health.status ?? '—'}</div>
              </div>
              <div className="rounded-xl border border-white/[.08] bg-black/20 p-3">
                <div className="font-mono text-[8px] uppercase tracking-[.12em] text-slate-600">Uptime</div>
                <div className="mt-1 font-mono text-sm text-slate-200">{formatUptime(health.uptimeSeconds)}</div>
              </div>
              <div className="rounded-xl border border-white/[.08] bg-black/20 p-3">
                <div className="font-mono text-[8px] uppercase tracking-[.12em] text-slate-600">Payload observed</div>
                <div className="mt-1 break-words font-mono text-[10px] text-slate-400">{formatTimestamp(health.observedAt)}</div>
              </div>
            </div>
            <div className="mt-3">
              {health.services.length === 0 ? (
                <EvidenceEmpty title="Service inventory not supplied" detail="The gateway health contract returned no service-level rows. No service state is inferred." icon={<Activity className="h-4 w-4" />} />
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setShowServices((current) => !current)}
                    aria-expanded={showServices}
                    className="inline-flex min-h-9 w-full items-center justify-between gap-2 rounded-xl border border-white/[.08] bg-white/[.02] px-3 font-mono text-[9px] uppercase tracking-[.08em] text-slate-400 transition-colors hover:border-white/20 hover:text-slate-200"
                  >
                    <span>{showServices ? 'Hide' : 'Show'} {health.services.length} service records</span>
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showServices ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                  {showServices && (
                    <div className="mt-2 space-y-1.5">
                      {health.services.map((service) => (
                        <div key={service.name} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[.06] bg-black/15 px-2.5 py-2">
                          <span className="min-w-0 break-words font-mono text-[10px] text-slate-300">{service.name}</span>
                          <span className="flex items-center gap-2">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                service.healthy === true
                                  ? 'bg-emerald-400'
                                  : service.healthy === false
                                    ? 'bg-rose-400'
                                    : 'bg-slate-500'
                              }`}
                              aria-hidden="true"
                            />
                            <span className="font-mono text-[9px] uppercase tracking-[.08em] text-slate-500">
                              {service.status ?? (service.healthy === true ? 'healthy' : service.healthy === false ? 'unhealthy' : 'unknown')}
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </section>
      </div>

      <section aria-label="Capabilities not exposed by backend contracts" className="mt-4 min-w-0">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            Not exposed by current contracts
          </h3>
          <ProvenancePill state="NOT_EXPOSED" />
        </div>
        <div className="rounded-2xl border border-amber-400/15 bg-amber-400/[.025] p-3">
          <p className="text-[10px] leading-4 text-amber-200/70">
            These capabilities are intentionally absent. No synthetic topology, activity, performance, training, memory or
            learning metric is rendered in their place.
          </p>
          <div className="mt-3 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {NOT_EXPOSED_CAPABILITIES.map((gap) => (
              <div key={gap.id} className="min-w-0 rounded-xl border border-white/[.07] bg-black/15 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="break-words text-[11px] font-semibold text-slate-300">{gap.label}</span>
                  <ProvenancePill state="NOT_EXPOSED" />
                </div>
                <p className="mt-1 text-[10px] leading-4 text-slate-500">{gap.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[.06] pt-3">
        <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[.08em] text-slate-600">
          <ShieldCheck className="h-3 w-3 text-emerald-300" aria-hidden="true" /> Source surfaces
        </span>
        <Button type="button" variant="ghost" size="sm" onClick={() => onOpenPage('capabilities')} rightIcon={<ArrowUpRight className="h-3 w-3" />}>
          Capabilities
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => onOpenPage('system-command-center')} rightIcon={<ArrowUpRight className="h-3 w-3" />}>
          System Command Center
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => onOpenPage('organism-intelligence')} rightIcon={<ArrowUpRight className="h-3 w-3" />}>
          Organism Intelligence
        </Button>
      </div>
    </AIBrainPanel>
  );
}
