import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import type { CommandCenterSituation } from '../../lib/commandCenter';
import { useStore } from '../../store/useStore';
import {
  deriveTelemetryLink,
  effectiveStatus,
  formatAge,
  healthTone,
  makeObserved,
  normalizeHealth,
  observeNumber,
  telemetryLabel,
} from '../../lib/observability';
import type { HealthStatus, TopologyEdge, TopologyNode } from '../../types';
import {
  Activity,
  AlertTriangle,
  Cpu,
  Database,
  GitBranch,
  Network,
  Radio,
  Server,
  Shield,
  Brain,
  Layers,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { EvidencePageChrome } from '../../components/evidence/EvidencePageChrome';

/**
 * Organism Map — live topology from GET /topology (+ optional subsystems).
 * Decorative static architecture diagrams are intentionally removed.
 */

type RawNode = {
  id?: string;
  name?: string;
  label?: string;
  kind?: string;
  type?: string;
  status?: string;
  health?: number;
  latency_ms?: number;
  latencyMs?: number;
  meta?: Record<string, unknown>;
};

type RawEdge = {
  source?: string;
  from?: string;
  target?: string;
  to?: string;
  status?: string;
  events_per_second?: number;
  eventsPerSecond?: number;
  latency_ms?: number;
  latencyMs?: number;
};

function parseTopology(raw: unknown): { nodes: TopologyNode[]; edges: TopologyEdge[] } {
  if (!raw || typeof raw !== 'object') return { nodes: [], edges: [] };
  const obj = raw as Record<string, unknown>;
  const nodeList = Array.isArray(obj.nodes)
    ? obj.nodes
    : Array.isArray(obj.components)
      ? obj.components
      : Array.isArray(obj.services)
        ? obj.services
        : [];
  const edgeList = Array.isArray(obj.edges)
    ? obj.edges
    : Array.isArray(obj.links)
      ? obj.links
      : Array.isArray(obj.connections)
        ? obj.connections
        : [];

  const nodes: TopologyNode[] = (nodeList as Array<RawNode | string>).map((n, i) => {
    // Backend historically returned plain engine-name strings; normalize both shapes.
    if (typeof n === 'string') {
      const id = n || `node-${i}`;
      return {
        id,
        label: id,
        kind: 'engine',
        status: normalizeHealth('unknown'),
        health: null,
        latencyMs: null,
        meta: undefined,
      };
    }
    const id = String(n.id ?? n.name ?? n.label ?? `node-${i}`);
    return {
      id,
      label: n.label ?? n.name ?? id,
      kind: n.kind ?? n.type ?? 'component',
      status: normalizeHealth(n.status),
      health: typeof n.health === 'number' ? n.health : null,
      latencyMs:
        typeof n.latency_ms === 'number'
          ? n.latency_ms
          : typeof n.latencyMs === 'number'
            ? n.latencyMs
            : null,
      meta: n.meta,
    };
  });

  const edges: TopologyEdge[] = (edgeList as RawEdge[])
    .map((e) => {
      const source = e.source ?? e.from;
      const target = e.target ?? e.to;
      if (!source || !target) return null;
      return {
        source: String(source),
        target: String(target),
        status: normalizeHealth(e.status),
        eventsPerSecond:
          typeof e.events_per_second === 'number'
            ? e.events_per_second
            : typeof e.eventsPerSecond === 'number'
              ? e.eventsPerSecond
              : null,
        latencyMs:
          typeof e.latency_ms === 'number'
            ? e.latency_ms
            : typeof e.latencyMs === 'number'
              ? e.latencyMs
              : null,
      } as TopologyEdge;
    })
    .filter(Boolean) as TopologyEdge[];

  return { nodes, edges };
}

const KIND_ICON: Record<string, ReactNode> = {
  director: <Brain className="w-4 h-4" />,
  council: <Layers className="w-4 h-4" />,
  meta: <Cpu className="w-4 h-4" />,
  condition: <Activity className="w-4 h-4" />,
  dfmo: <Network className="w-4 h-4" />,
  plugin: <GitBranch className="w-4 h-4" />,
  worker: <Server className="w-4 h-4" />,
  agent: <Radio className="w-4 h-4" />,
  storage: <Database className="w-4 h-4" />,
  security: <Shield className="w-4 h-4" />,
  default: <Server className="w-4 h-4" />,
};

function iconFor(kind?: string) {
  if (!kind) return KIND_ICON.default;
  const k = kind.toLowerCase();
  for (const key of Object.keys(KIND_ICON)) {
    if (k.includes(key)) return KIND_ICON[key];
  }
  return KIND_ICON.default;
}

function toneClasses(status: HealthStatus): string {
  const t = healthTone(status);
  switch (t) {
    case 'emerald':
      return 'border-emerald-500/40 bg-emerald-500/5 text-emerald-300';
    case 'amber':
      return 'border-amber-500/40 bg-amber-500/5 text-amber-300';
    case 'red':
      return 'border-rose-500/40 bg-rose-500/5 text-rose-300';
    case 'cyan':
      return 'border-cyan-500/40 bg-cyan-500/5 text-cyan-300';
    default:
      return 'border-slate-700/60 bg-slate-900/40 text-slate-400';
  }
}

export function SystemArchitecturePage() {
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);
  const subsystems = useStore((s) => s.subsystems);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
  });

  const situationQuery = useBackendQuery<CommandCenterSituation>(
    ['command-center', 'situation'],
    () => api.getCommandCenterSituation() as Promise<CommandCenterSituation>,
    { refetchInterval: 15_000 },
  );

  const situationTopology = (situationQuery.data?.sources?.topology?.data ?? null) as unknown;
  const situationServices = (situationQuery.data?.sources?.services?.data ?? null) as unknown;

  const { nodes, edges } = useMemo(() => {
    if (situationTopology) return parseTopology(situationTopology);

    // Fallback: map store subsystems if topology endpoint empty
    if (subsystems?.length) {
      return {
        nodes: subsystems.map((s) => ({
          id: s.id,
          label: s.name,
          kind: s.code || 'subsystem',
          status: normalizeHealth(s.status === 'nominal' || s.status === 'active' ? 'healthy' : s.status),
          health: s.health ?? s.loadPercentage,
          latencyMs: s.latencyMs ?? null,
        })),
        edges: [] as TopologyEdge[],
      };
    }

    // Fallback: services list
    if (situationServices) {
      const list = Array.isArray(situationServices)
        ? situationServices
        : (situationServices as any)?.services ||
          (situationServices as any)?.items ||
          [];
      if (Array.isArray(list) && list.length) {
        return {
          nodes: list.map((s: any, i: number) => ({
            id: String(s.id ?? s.name ?? s.service ?? `svc-${i}`),
            label: s.name ?? s.service ?? s.id ?? `svc-${i}`,
            kind: s.kind ?? s.type ?? 'service',
            status: normalizeHealth(s.status ?? (s.healthy || s.ok ? 'healthy' : 'unknown')),
            health: typeof s.health === 'number' ? s.health : null,
            latencyMs: typeof s.latency_ms === 'number' ? s.latency_ms : null,
          })),
          edges: [] as TopologyEdge[],
        };
      }
    }

    return { nodes: [] as TopologyNode[], edges: [] as TopologyEdge[] };
  }, [situationTopology, situationServices, subsystems]);

  const observedAt = situationQuery.dataUpdatedAt
    ? new Date(situationQuery.dataUpdatedAt).toISOString()
    : lastSyncAt;

  const error = situationQuery.error?.message || null;
  const loading = situationQuery.isLoading && nodes.length === 0;

  const healthyCount = nodes.filter((n) => n.status === 'healthy').length;
  const degradedCount = nodes.filter((n) =>
    ['degraded', 'warning', 'stale'].includes(n.status)
  ).length;
  const badCount = nodes.filter((n) =>
    ['unhealthy', 'critical', 'offline'].includes(n.status)
  ).length;
  const unknownCount = nodes.filter((n) => n.status === 'unknown').length;

  return (
    <PageContainer>
      <EvidencePageChrome
        eyebrow="OBSERVABILITY / TOPOLOGY"
        title="ORGANISM MAP"
        description="Live topology from authoritative backend evidence. Static architecture illustrations are not used as operational truth."
        source="GET /command-center/situation → topology"
        state={situationQuery.isError ? 'ERROR' : nodes.length ? 'LIVE' : 'UNKNOWN'}
      />
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono">
              ORGANISM MAP
            </h1>
            <Badge
              variant={
                link === 'live'
                  ? 'success'
                  : link === 'stale' || link === 'degraded'
                    ? 'warning'
                    : 'default'
              }
              liveDot={link === 'live'}
            >
              {link === 'live'
                ? `LIVE · ${formatAge(observedAt)}`
                : telemetryLabel(link)}
            </Badge>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Live topology from backend — not a static architecture poster
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
          <span className="text-emerald-400">{healthyCount} healthy</span>
          <span className="text-slate-600">·</span>
          <span className="text-amber-400">{degradedCount} degraded</span>
          <span className="text-slate-600">·</span>
          <span className="text-rose-400">{badCount} bad</span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-500">{unknownCount} unknown</span>
        </div>
      </div>

      {loading && (
        <AwaitingTelemetry label="Loading topology" detail="GET /command-center/situation → sources.topology" />
      )}

      {!loading && nodes.length === 0 && (
        <AwaitingTelemetry
          label="No topology nodes"
          detail="Backend returned empty topology/services — showing honest empty state"
          error={error}
        />
      )}

      {nodes.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mt-4">
            {nodes.map((node) => {
              const healthObs = observeNumber(node.health, isLive ? 'backend' : 'none', {
                status: node.status,
              });
              const latObs = observeNumber(node.latencyMs, isLive ? 'backend' : 'none');
              const status = effectiveStatus(
                makeObserved(node.status, isLive ? 'backend' : 'none', {
                  status: node.status,
                  observedAt: observedAt ?? undefined,
                })
              );

              return (
                <Card
                  key={node.id}
                  variant="glass"
                  className={cn('p-3.5 border', toneClasses(status))}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="shrink-0 opacity-80">{iconFor(node.kind)}</span>
                      <div className="min-w-0">
                        <div className="font-mono text-sm font-semibold truncate text-slate-100">
                          {node.label || node.id}
                        </div>
                        <div className="font-mono text-[10px] text-slate-500 uppercase tracking-wider">
                          {node.kind || 'node'}
                        </div>
                      </div>
                    </div>
                    <Badge
                      size="sm"
                      variant={
                        status === 'healthy'
                          ? 'success'
                          : status === 'unknown' || status === 'stale'
                            ? 'default'
                            : status === 'degraded' || status === 'warning'
                              ? 'warning'
                              : 'error'
                      }
                    >
                      {status.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-400">
                    <div>
                      <div className="text-slate-600 uppercase text-[9px]">Health</div>
                      <div className="text-slate-200">
                        {healthObs.value != null ? `${healthObs.value}%` : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-600 uppercase text-[9px]">Latency</div>
                      <div className="text-slate-200">
                        {latObs.value != null ? `${latObs.value} ms` : '—'}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {edges.length > 0 && (
            <Card variant="glass" className="mt-4 p-4">
              <div className="flex items-center gap-2 mb-3 text-slate-300 font-mono text-xs font-semibold">
                <Network className="w-4 h-4 text-cyan-400" />
                EDGES ({edges.length})
              </div>
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {edges.map((e, i) => (
                  <div
                    key={`${e.source}-${e.target}-${i}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-800/80 bg-slate-950/40 px-3 py-2 font-mono text-[11px]"
                  >
                    <span className="text-slate-300 truncate">
                      {e.source} <span className="text-slate-600">→</span> {e.target}
                    </span>
                    <div className="flex items-center gap-3 shrink-0 text-slate-500">
                      {e.eventsPerSecond != null && (
                        <span>{e.eventsPerSecond} eps</span>
                      )}
                      {e.latencyMs != null && <span>{e.latencyMs} ms</span>}
                      <Badge
                        size="sm"
                        variant={
                          e.status === 'healthy'
                            ? 'success'
                            : e.status === 'unknown'
                              ? 'default'
                              : 'warning'
                        }
                      >
                        {e.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {edges.length === 0 && (
            <p className="mt-3 text-[11px] font-mono text-slate-600 flex items-center gap-1.5">
              <AlertTriangle className="w-3 h-3" />
              No edges in topology payload — nodes only
            </p>
          )}
        </>
      )}
    </PageContainer>
  );
}

export default SystemArchitecturePage;
