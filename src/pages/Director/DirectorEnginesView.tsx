import { Cpu, Network, RefreshCw } from 'lucide-react';
import { useDirectorEngines } from './useDirectorModeSources';
import { Badge, EmptyState, formatRelative, LoadingState, Metric, Panel, SourceBadge, isSourcePending, toneForStatus } from './DirectorDeckPrimitives';
import type { DirectorCore } from './useDirectorCore';
import type { DirectorSourceState } from './useDirectorSource';

export function DirectorEnginesView({ core }: { core: DirectorCore }) {
  const { engines, capabilities, refresh } = useDirectorEngines();
  const engineCount = core.sources.meta.data?.engine_count;
  const resources = core.sources.meta.data?.resources ?? {};
  const sourceCount = (source: { state: DirectorSourceState; count: number | null }) => isSourcePending(source.state) ? '…' : source.state === 'UNAVAILABLE' || source.state === 'ERROR' ? 'UNAVAILABLE' : source.count ?? 'UNKNOWN';

  return (
    <div className="kdo-dd-engines">
      <section className="kdo-dd-engine-hero">
        <div>
          <span className="kdo-dd-eyebrow">ACTUAL RECORDS · NOT INFERRED TOPOLOGY</span>
          <h2 className="kdo-dd-page-title">Engines & workforce</h2>
          <p>
            The roster below is rendered only from the engine and capability endpoints. A missing
            record is unavailable or unknown; it is never replaced by a static architecture diagram.
          </p>
        </div>
        <button type="button" className="kdo-dd-iconbutton" onClick={refresh} aria-label="Refresh engine roster">
          <RefreshCw size={15} className={engines.refreshing || capabilities.refreshing ? 'is-spinning' : ''} />
        </button>
      </section>

      <div className="kdo-dd-engine-strip">
        <Metric label="Engines tracked" value={engineCount === undefined || engineCount === null ? 'UNKNOWN' : String(engineCount)} detail={core.sources.meta.state} tone={engineCount ? 'active' : 'neutral'} />
        <Metric label="Roster records" value={sourceCount(engines)} detail={engines.state} tone="neutral" />
        <Metric label="Capabilities" value={sourceCount(capabilities)} detail={capabilities.state} tone="neutral" />
        <Metric label="Memory" value={typeof resources.memory_percent === 'number' ? `${Math.round(resources.memory_percent)}%` : 'UNKNOWN'} detail="Meta Engine resource fact" tone="neutral" />
      </div>

      <Panel
        title="Engine roster"
        eyebrow="LIVE SOURCE · UNKNOWN REMAINS UNKNOWN"
        actions={<SourceBadge state={engines.state} />}
      >
        {isSourcePending(engines.state) ? <LoadingState label="Reading engine roster" /> : engines.state === 'UNAVAILABLE' || engines.state === 'ERROR' ? (
          <EmptyState title="Engine roster unavailable" detail={engines.error ?? 'The engine endpoint did not respond.'} tone="caution" icon="warning" />
        ) : !engines.data || engines.data.length === 0 ? (
          <EmptyState title="No engine records returned" detail="The endpoint responded without engine records. No workforce is inferred." />
        ) : (
          <div className="kdo-dd-engine-grid">
            {engines.data.map((engine) => (
              <article key={engine.id} className="kdo-dd-engine-card">
                <div className="kdo-dd-engine-card__head">
                  <span className="kdo-dd-engine-card__icon"><Cpu size={16} /></span>
                  <div>
                    <strong>{engine.id}</strong>
                    <span>{engine.capability ?? 'capability not supplied'}</span>
                  </div>
                  <Badge tone={toneForStatus(engine.status)}>{engine.status ?? 'UNKNOWN'}</Badge>
                </div>
                <div className="kdo-dd-engine-card__meta">
                  <span>last seen {engine.lastSeen ? formatRelative(Date.parse(engine.lastSeen)) : 'not supplied'}</span>
                  <span>{engine.taskCount ?? 'UNKNOWN'} tasks</span>
                  <span>{engine.agentCount ?? 'UNKNOWN'} agents</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </Panel>

      <Panel
        title="Capability registry"
        eyebrow="DECLARED CAPABILITIES · NOT READINESS"
        actions={<SourceBadge state={capabilities.state} />}
      >
        {isSourcePending(capabilities.state) ? <LoadingState label="Reading capability registry" /> : capabilities.state === 'UNAVAILABLE' || capabilities.state === 'ERROR' ? (
          <EmptyState title="Capability registry unavailable" detail={capabilities.error ?? 'The capability endpoint did not respond.'} tone="caution" icon="warning" />
        ) : !capabilities.data || capabilities.data.length === 0 ? (
          <EmptyState title="No capabilities returned" detail="The registry responded without capability records. Configuration is not readiness." />
        ) : (
          <div className="kdo-dd-capability-list">
            {capabilities.data.map((capability) => (
              <div key={capability.id} className="kdo-dd-capability-row">
                <span className="kdo-dd-capability-row__icon"><Network size={14} /></span>
                <strong>{capability.id}</strong>
                <span>{capability.authority ?? 'authority not supplied'}</span>
                <Badge tone={toneForStatus(capability.status)}>{capability.status ?? 'UNKNOWN'}</Badge>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <div className="kdo-dd-note">
        Capability presence is not operational readiness. No engine, agent, workload or dependency is invented when the source is absent.
      </div>
    </div>
  );
}
