import { useMemo } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { Network, ArrowRight } from 'lucide-react';
import {
  TOPOLOGY_ENDPOINT,
  deriveGraphViewState,
  normalizeTopologyPayload,
  type NormalizedTopology,
} from '../../lib/orchestrationGraph';

export function OrchestrationTopology() {
  const { data, isLoading, isError, error } = useBackendQuery(
    ['topology', 'meta-engine'],
    () => api.getSystemTopology()
  );

  const topology = useMemo<NormalizedTopology>(
    () => normalizeTopologyPayload(data?.data ?? data),
    [data]
  );
  const viewState = deriveGraphViewState({
    isLoading,
    isError,
    hasSnapshot: data !== undefined,
    topology,
  });
  const nodes = topology.nodes;
  const edges = topology.edges;

  const badgeVariant: 'cyan' | 'warning' | 'error' | 'secondary' =
    viewState === 'ready'
      ? topology.telemetry.status === 'available'
        ? 'cyan'
        : 'warning'
      : viewState === 'stale'
        ? 'warning'
        : viewState === 'error' || viewState === 'malformed'
          ? 'error'
          : 'secondary';

  const badgeText =
    viewState === 'loading'
      ? '…'
      : viewState === 'error'
        ? 'UNAVAILABLE'
        : viewState === 'stale'
          ? 'STALE SNAPSHOT'
          : viewState === 'malformed'
            ? 'MALFORMED'
            : viewState === 'unavailable'
              ? 'UNAVAILABLE'
              : viewState === 'empty'
                ? 'NO TOPOLOGY'
                : `${nodes.length} nodes · ${edges.length} links`;

  return (
    <Card className="min-h-[280px]" glow={nodes.length ? 'cyan' : 'none'}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-cyan-400" />
          <div>
            <h2 className="font-mono text-sm font-bold uppercase tracking-wide text-white">
              Engine dependency topology
            </h2>
            <p className="font-mono text-[11px] text-slate-500">
              {TOPOLOGY_ENDPOINT} · canonical topology + runtime registry
            </p>
          </div>
        </div>
        <Badge variant={badgeVariant} size="sm">
          {badgeText}
        </Badge>
      </div>

      {viewState === 'error' ? (
        <AwaitingTelemetry
          error={error ?? new Error('Meta dependency topology is unreachable')}
          label="Meta dependency topology is unreachable"
        />
      ) : viewState === 'loading' ? (
        <AwaitingTelemetry label="Loading dependency topology" />
      ) : viewState === 'malformed' ? (
        <AwaitingTelemetry
          label="Dependency topology payload malformed"
          detail={`The backend response did not match ${TOPOLOGY_ENDPOINT}. Nothing was drawn.`}
        />
      ) : viewState === 'unavailable' ? (
        <AwaitingTelemetry
          label="Dependency topology unavailable"
          detail={topology.availabilityReason ?? 'The backend did not report an authoritative topology.'}
        />
      ) : viewState === 'empty' ? (
        <AwaitingTelemetry
          label="No dependency topology reported"
          detail="The backend reported an authoritative topology with zero nodes; no decorative topology is generated."
        />
      ) : (
        <div>
          {viewState === 'stale' && (
            <div className="mb-2 font-mono text-[10px] text-amber-300">
              Refresh failed · showing the last successful dependency snapshot.
            </div>
          )}
          {topology.telemetry.status === 'unavailable' && (
            <div className="mb-2 font-mono text-[10px] text-amber-300/80">
              Declared topology only · no observed engine health was reported.
            </div>
          )}
          <div className="max-h-[330px] space-y-2 overflow-y-auto pr-1">
            {nodes.map((node) => (
              <div key={node.id} className="rounded-xl border border-white/5 bg-slate-950/50 p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="truncate font-mono text-sm text-slate-100">{node.label}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={node.statusVariant} size="sm">
                      {node.status}
                    </Badge>
                    <Badge variant={node.runtimeRegistered ? 'success' : 'secondary'} size="sm">
                      {node.runtimeRegistered === true ? 'registered' : node.runtimeRegistered === false ? 'not registered' : 'registration unknown'}
                    </Badge>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 font-mono text-[11px] text-slate-500">
                  {node.dependencies.length > 0 ? (
                    node.dependencies.slice(0, 6).map((dependency) => (
                      <span
                        key={dependency}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-1"
                      >
                        {dependency}
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    ))
                  ) : (
                    <span>No declared dependencies</span>
                  )}
                  {node.dependents.length > 0 && <span>{node.dependents.length} dependent{node.dependents.length === 1 ? '' : 's'}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
