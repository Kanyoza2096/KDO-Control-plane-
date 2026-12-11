import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertTriangle, CheckCircle2, Circle, Cpu, Database,
  GitBranch, Globe, HardDrive, Layers, Network, RefreshCw, Server,
  Shield, Signal, Target, Unplug, XCircle, Zap,
} from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { StructuredRecord } from '../../components/ui/StructuredRecord';
import { Card } from '../../components/ui/Card';
import { StatCard } from '../../components/ui/StatCard';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { api } from '../../lib/apiClient';
import { cn } from '../../lib/utils';

/* ─── Helpers ─── */
function val(v: unknown) { return v === null || v === undefined || v === '' ? '—' : String(v); }

type NodeHealth = 'HEALTHY' | 'DEGRADED' | 'UNHEALTHY' | 'UNKNOWN';

const HEALTH_CONFIG: Record<NodeHealth, { color: string; bg: string; border: string; dot: string }> = {
  HEALTHY:   { color: 'text-emerald-300', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', dot: 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]' },
  DEGRADED:  { color: 'text-amber-300',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20',   dot: 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]' },
  UNHEALTHY: { color: 'text-rose-300',    bg: 'bg-rose-500/10',    border: 'border-rose-500/20',    dot: 'bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.8)]' },
  UNKNOWN:   { color: 'text-slate-400',   bg: 'bg-slate-500/10',   border: 'border-slate-500/20',   dot: 'bg-slate-500' },
};

function deriveHealth(node: any): NodeHealth {
  const s = String(node?.status ?? node?.state ?? node?.health ?? 'unknown').toUpperCase();
  if (['HEALTHY', 'UP', 'RUNNING', 'OK', 'OPERATIONAL', 'ACTIVE'].includes(s)) return 'HEALTHY';
  if (['DEGRADED', 'WARNING', 'PARTIAL'].includes(s)) return 'DEGRADED';
  if (['UNHEALTHY', 'DOWN', 'ERROR', 'FAILED', 'CRITICAL'].includes(s)) return 'UNHEALTHY';
  return 'UNKNOWN';
}

const LAYER_ICONS: Record<string, typeof Server> = {
  gateway: Globe, api: Server, database: Database, cache: HardDrive,
  worker: Cpu, queue: Layers, compute: Cpu, storage: Database,
};

/* ─── Topology Node ─── */
function TopologyNode({ node, index }: { node: any; index: number }) {
  const health = deriveHealth(node);
  const cfg = HEALTH_CONFIG[health];
  const name = val(node?.name ?? node?.label ?? node?.id);
  const layer = String(node?.layer ?? node?.type ?? node?.kind ?? 'service').toLowerCase();
  const LayerIcon = LAYER_ICONS[layer] || Server;

  return (
    <div className={cn(
      'relative rounded-xl border p-4 group transition-all duration-300',
      cfg.border, 'bg-white/[.02] hover:bg-white/[.04]',
      'hover:border-cyan-500/25 hover:shadow-[0_0_20px_rgba(6,182,212,0.1)]',
      `animate-fade-in-up stagger-${Math.min(index % 5 + 1, 5)}`
    )}>
      {/* Status dot */}
      <div className={cn('absolute top-3 right-3 w-2 h-2 rounded-full', cfg.dot)} />

      <div className="flex items-center gap-3 mb-3">
        <div className={cn('p-2 rounded-lg border', cfg.border, cfg.bg, 'transition-transform group-hover:scale-110')}>
          <LayerIcon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-white truncate">{name}</div>
          <div className="text-[9px] font-mono uppercase tracking-widest text-slate-500">{layer}</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <div className="rounded-md bg-white/[.02] px-2 py-1 text-center">
          <div className="text-[7px] font-mono uppercase text-slate-600">STATUS</div>
          <div className={cn('text-[9px] font-mono font-bold', cfg.color)}>{health}</div>
        </div>
        <div className="rounded-md bg-white/[.02] px-2 py-1 text-center">
          <div className="text-[7px] font-mono uppercase text-slate-600">LATENCY</div>
          <div className="text-[9px] font-mono text-slate-300">{node?.latency_ms ? `${node.latency_ms}ms` : '—'}</div>
        </div>
        <div className="rounded-md bg-white/[.02] px-2 py-1 text-center">
          <div className="text-[7px] font-mono uppercase text-slate-600">LOAD</div>
          <div className="text-[9px] font-mono text-slate-300">{node?.load ? `${node.load}%` : '—'}</div>
        </div>
      </div>
    </div>
  );
}

/* ─── Dependency Edge ─── */
function DependencyEdge({ edge }: { edge: any }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[.015] border border-white/[.04] text-[10px] font-mono">
      <span className="text-cyan-300 truncate">{val(edge?.source ?? edge?.from)}</span>
      <GitBranch className="h-3 w-3 text-slate-600 shrink-0" />
      <span className="text-violet-300 truncate">{val(edge?.target ?? edge?.to)}</span>
      {edge?.protocol && <Badge variant="outline" size="sm" className="ml-auto text-[8px]">{edge.protocol}</Badge>}
    </div>
  );
}

/* ─── Main Page ─── */
export function DeploymentTopologyPage() {
  const requestVersion = useRef(0);
  const [topology, setTopology] = useState<any>(null);
  const [topologyObserved, setTopologyObserved] = useState(false);
  const [topologyNodesExposed, setTopologyNodesExposed] = useState(false);
  const [topologyEdgesExposed, setTopologyEdgesExposed] = useState(false);
  const [topologyObservedAt, setTopologyObservedAt] = useState<string>();
  const [deepHealth, setDeepHealth] = useState<any>(null);
  const [deepHealthObserved, setDeepHealthObserved] = useState(false);
  const [deepHealthObservedAt, setDeepHealthObservedAt] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [lastCompleteRead, setLastCompleteRead] = useState<string>();
  const [lastPartialRead, setLastPartialRead] = useState<string>();

  const load = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    const results = await Promise.allSettled([api.getSystemTopology(), api.getDeepHealth()]);
    if (version !== requestVersion.current) return;

    const valid = (value: any) => value != null && typeof value === 'object' && value.ok !== false && typeof value.error !== 'string';
    const errors: string[] = [];
    if (results[0].status === 'fulfilled' && valid(results[0].value)) {
      const snapshot = results[0].value;
      setTopology(snapshot);
      setTopologyObserved(true);
      setTopologyNodesExposed(Array.isArray(snapshot) || ['nodes', 'services', 'components'].some((key) => Array.isArray(snapshot?.[key])));
      setTopologyEdgesExposed(['edges', 'links', 'dependencies'].some((key) => Array.isArray(snapshot?.[key])));
      setTopologyObservedAt(new Date().toISOString());
    } else errors.push('system topology');
    if (results[1].status === 'fulfilled' && valid(results[1].value)) {
      setDeepHealth(results[1].value);
      setDeepHealthObserved(true);
      setDeepHealthObservedAt(new Date().toISOString());
    } else errors.push('deep health');

    const readAt = new Date().toISOString();
    if (errors.length === 0) {
      setLastCompleteRead(readAt);
      setLastPartialRead(undefined);
      setError(null);
    } else {
      setLastPartialRead(readAt);
      setError('Partial topology refresh. Unavailable sources: ' + errors.join(', ') + '. Previously observed evidence is retained and may be stale.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    return () => { requestVersion.current += 1; };
  }, [load]);

  const nodes = useMemo(() => {
    if (!topology || !topologyNodesExposed) return [];
    const raw = Array.isArray(topology) ? topology : topology?.nodes ?? topology?.services ?? topology?.components ?? [];
    return Array.isArray(raw) ? raw.map((n: any, i: number) => {
      if (typeof n === 'string') return { id: n, name: n };
      return { id: n?.id ?? i, ...n };
    }) : [];
  }, [topology, topologyNodesExposed]);

  const edges = useMemo(() => {
    if (!topology || !topologyEdgesExposed) return [];
    const raw = topology?.edges ?? topology?.links ?? topology?.dependencies ?? [];
    return Array.isArray(raw) ? raw : [];
  }, [topology, topologyEdgesExposed]);

  const healthyNodes = nodes.filter(n => deriveHealth(n) === 'HEALTHY').length;
  const degradedNodes = nodes.filter(n => deriveHealth(n) === 'DEGRADED').length;
  const unhealthyNodes = nodes.filter(n => deriveHealth(n) === 'UNHEALTHY').length;

  // Group nodes by layer
  const layerGroups = useMemo(() => {
    const groups: Record<string, any[]> = {};
    nodes.forEach((n: any) => {
      const layer = String(n?.layer ?? n?.type ?? n?.kind ?? 'service').toLowerCase();
      (groups[layer] ??= []).push(n);
    });
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [nodes]);

  return (
    <PageContainer>
      <div className="space-y-6 pb-8">
        {/* Hero */}
        <header className="relative rounded-[2rem] border border-cyan-400/10 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/[.04] via-transparent to-indigo-500/[.03]" />
          <div className="absolute bottom-0 right-0 w-80 h-80 bg-cyan-500/[.03] rounded-full blur-3xl" />

          <div className="relative p-6 sm:p-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-cyan-300">
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                  KDO / ORGANISM / DEPLOYMENT TOPOLOGY
                </div>
                <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight" style={{ letterSpacing: '-0.03em' }}>
                  Deployment Topology
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
                  Live infrastructure graph showing service nodes, dependency edges, and health observations.
                  Topology is evidence — it does not grant deployment or scaling authority.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="flex rounded-xl border border-white/[.08] overflow-hidden">
                  <button onClick={() => setViewMode('grid')} className={cn('px-3 py-1.5 text-xs font-mono', viewMode === 'grid' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-500 hover:text-slate-300')}>Grid</button>
                  <button onClick={() => setViewMode('list')} className={cn('px-3 py-1.5 text-xs font-mono border-l border-white/[.08]', viewMode === 'list' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-500 hover:text-slate-300')}>List</button>
                </div>
                <Button variant="outline" size="sm" onClick={() => void load()} leftIcon={<RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />}>
                  Refresh
                </Button>
              </div>
            </div>
          </div>
        </header>

        {error && (
          <div role="status" className="rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-4 text-xs text-amber-200 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />{error}
          </div>
        )}

        {/* KPI Strip */}
        <BentoGrid className="grid-cols-2 sm:grid-cols-4 md:auto-rows-[130px]" aria-label="Deployment topology overview">
          <BentoItem span="stat"><StatCard label="Total Nodes" value={topologyNodesExposed ? nodes.length : topologyObserved ? 'NOT EXPOSED' : 'UNKNOWN'} icon={<Network className="h-5 w-5" />} glow="cyan" subtext="observed services" /></BentoItem>
          <BentoItem span="stat"><StatCard label="Healthy" value={topologyNodesExposed ? healthyNodes : topologyObserved ? 'NOT EXPOSED' : 'UNKNOWN'} icon={<CheckCircle2 className="h-5 w-5" />} glow="emerald" subtext="operational" live={healthyNodes > 0} /></BentoItem>
          <BentoItem span="stat"><StatCard label="Degraded" value={topologyNodesExposed ? degradedNodes : topologyObserved ? 'NOT EXPOSED' : 'UNKNOWN'} icon={<Signal className="h-5 w-5" />} glow={degradedNodes > 0 ? 'amber' : 'none'} subtext="warning state" /></BentoItem>
          <BentoItem span="stat"><StatCard label="Dependencies" value={topologyEdgesExposed ? edges.length : topologyObserved ? 'NOT EXPOSED' : 'UNKNOWN'} icon={<GitBranch className="h-5 w-5" />} subtext="observed links" /></BentoItem>
        </BentoGrid>
        {(lastCompleteRead || lastPartialRead) && <div className="text-[10px] font-mono text-slate-500">Last complete read: {lastCompleteRead ? new Date(lastCompleteRead).toLocaleString() : "NOT CONFIRMED"}{lastPartialRead ? " · Latest partial read: " + new Date(lastPartialRead).toLocaleString() : ""}</div>}

        <Card variant="glass">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[.18em] text-cyan-300">TOPOLOGY EVIDENCE COVERAGE</div>
              <p className="mt-1 text-xs text-slate-500">Collection availability is evaluated separately from record count. A missing collection is not treated as an empty one.</p>
            </div>
            <Badge variant={topologyObserved ? 'success' : 'outline'} size="sm">{topologyObserved ? 'SNAPSHOT OBSERVED' : 'SNAPSHOT UNKNOWN'}</Badge>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-lg border border-white/[.06] bg-white/[.02] p-3"><div className="text-[9px] font-mono uppercase tracking-wider text-slate-500">Node collection</div><div className="mt-1 text-sm font-semibold text-slate-200">{topologyNodesExposed ? (nodes.length === 0 ? 'EMPTY · 0' : `${nodes.length} RECORDS`) : topologyObserved ? 'NOT EXPOSED' : 'UNKNOWN'}</div></div>
            <div className="rounded-lg border border-white/[.06] bg-white/[.02] p-3"><div className="text-[9px] font-mono uppercase tracking-wider text-slate-500">Dependency collection</div><div className="mt-1 text-sm font-semibold text-slate-200">{topologyEdgesExposed ? (edges.length === 0 ? 'EMPTY · 0' : `${edges.length} RECORDS`) : topologyObserved ? 'NOT EXPOSED' : 'UNKNOWN'}</div></div>
            <div className="rounded-lg border border-white/[.06] bg-white/[.02] p-3"><div className="text-[9px] font-mono uppercase tracking-wider text-slate-500">Topology observation</div><div className="mt-1 text-sm font-semibold text-slate-200">{topologyObservedAt ? new Date(topologyObservedAt).toLocaleString() : 'NOT OBSERVED'}</div></div>
            <div className="rounded-lg border border-white/[.06] bg-white/[.02] p-3"><div className="text-[9px] font-mono uppercase tracking-wider text-slate-500">Deep health observation</div><div className="mt-1 text-sm font-semibold text-slate-200">{deepHealthObserved ? (deepHealthObservedAt ? new Date(deepHealthObservedAt).toLocaleString() : 'OBSERVED') : 'NOT OBSERVED'}</div></div>
          </div>
        </Card>

        {/* Node Grid / List */}
        {layerGroups.length > 0 ? layerGroups.map(([layer, layerNodes]) => (
          <section key={layer}>
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-sm font-semibold text-white capitalize">{layer} Layer</h2>
              <Badge variant="outline" size="sm">{layerNodes.length}</Badge>
            </div>
            <div className={cn(
              viewMode === 'grid' ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-4' : 'space-y-2'
            )}>
              {layerNodes.map((node: any, i: number) => (
                <TopologyNode key={node.id ?? i} node={node} index={i} />
              ))}
            </div>
          </section>
        )) : (
          <Card variant="glass">
            <div className="text-center py-12">
              <Network className="h-10 w-10 text-slate-600 mx-auto mb-3" />
              <div className="text-sm text-slate-400">{!topologyObserved ? 'No valid topology snapshot has been observed.' : !topologyNodesExposed ? 'The topology response did not expose a node collection.' : 'The backend returned an empty node collection.'}</div>
              <div className="text-[10px] text-slate-600 mt-1">{!topologyObserved ? 'Node inventory is unknown until an authoritative snapshot is available.' : !topologyNodesExposed ? 'No node count is inferred from missing fields.' : 'Zero nodes were returned in the exposed collection.'}</div>
            </div>
          </Card>
        )}

        {/* Dependency Edges */}
        {edges.length > 0 && (
          <Card variant="glass">
            <div className="flex items-center gap-2 mb-4">
              <GitBranch className="h-5 w-5 text-violet-300" />
              <span className="text-[10px] font-mono uppercase tracking-[.18em] text-violet-300">DEPENDENCY GRAPH</span>
              <Badge variant="outline" size="sm" className="ml-auto">{edges.length} edges</Badge>
            </div>
            <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {edges.slice(0, 18).map((edge: any, i: number) => (
                <DependencyEdge key={i} edge={edge} />
              ))}
            </div>
            {edges.length > 18 && (
              <div className="mt-3 text-[10px] font-mono text-slate-500 text-center">
                Showing 18 of {edges.length} observed dependencies.
              </div>
            )}
          </Card>
        )}

        {/* Deep Health Panel */}
        {deepHealth && (
          <Card variant="glass" className="border-emerald-500/10">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="h-5 w-5 text-emerald-300" />
              <span className="text-[10px] font-mono uppercase tracking-[.18em] text-emerald-300">DEEP HEALTH</span>
            </div>
            <StructuredRecord value={deepHealth}/>
          </Card>
        )}

        {/* Footer */}
        <footer className="flex flex-wrap gap-4 pt-2 text-[9px] font-mono uppercase tracking-widest text-slate-600">
          <span className="inline-flex items-center gap-1.5"><Shield className="h-3 w-3" /> Topology is evidence, not authority</span>
          <span className="inline-flex items-center gap-1.5"><Zap className="h-3 w-3" /> Infrastructure changes require KCPG</span>
          <span className="inline-flex items-center gap-1.5"><Target className="h-3 w-3" /> Backend-observed graph only</span>
        </footer>
      </div>
    </PageContainer>
  );
}
