import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { GitBranch, Layers3, Maximize2, Minimize2, Network, Search, ZoomIn, ZoomOut } from 'lucide-react';
import type { CommandCenterSource } from '../../lib/commandCenter';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { cn } from '../../lib/utils';

export interface ObservedTopologyNode {
  id: string;
  label: string;
  state: string;
}

interface PositionedNode extends ObservedTopologyNode {
  x: number;
  y: number;
  tone: 'healthy' | 'degraded' | 'critical' | 'unknown';
}

interface ObservedEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

function arrayData(sourceItem: CommandCenterSource | null, keys: string[]): unknown[] {
  const data = sourceItem?.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  const record = data as Record<string, unknown>;
  for (const key of keys) if (Array.isArray(record[key])) return record[key] as unknown[];
  return [];
}

function classifyNodeTone(state: string): PositionedNode['tone'] {
  const s = state.toLowerCase();
  if (['healthy', 'ok', 'operational', 'alive', 'live', 'ready', 'running', 'up'].includes(s)) return 'healthy';
  if (['degraded', 'warning', 'stale', 'aging', 'busy'].includes(s)) return 'degraded';
  if (['critical', 'failed', 'error', 'offline', 'down', 'unreachable', 'stopped'].includes(s)) return 'critical';
  return 'unknown';
}

const TONE_COLOR: Record<PositionedNode['tone'], { fill: string; stroke: string; text: string }> = {
  healthy: { fill: 'rgba(16, 185, 129, 0.14)', stroke: '#34d399', text: '#a7f3d0' },
  degraded: { fill: 'rgba(245, 158, 11, 0.14)', stroke: '#fbbf24', text: '#fde68a' },
  critical: { fill: 'rgba(244, 63, 94, 0.16)', stroke: '#fb7185', text: '#fecdd3' },
  unknown: { fill: 'rgba(100, 116, 139, 0.14)', stroke: '#64748b', text: '#cbd5e1' },
};

export function InteractiveTopology({
  item,
  onNodeClick,
}: {
  item: CommandCenterSource | null;
  onNodeClick?: (node: ObservedTopologyNode) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [viewMode, setViewMode] = useState<'graph' | 'matrix'>('graph');
  const [stateFilter, setStateFilter] = useState<'ALL' | 'HEALTHY' | 'DEGRADED' | 'UNKNOWN'>('ALL');
  const [query, setQuery] = useState('');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [expanded, setExpanded] = useState(false);

  const parsed = useMemo(() => {
    const rawNodes = arrayData(item, ['nodes', 'services', 'components']);
    const rawEdges = arrayData(item, ['edges', 'links', 'dependencies']);

    const nodes: ObservedTopologyNode[] = rawNodes.map((node, index) => {
      if (typeof node === 'string') return { id: node, label: node, state: 'UNKNOWN' };
      if (!node || typeof node !== 'object') return { id: String(index), label: `NODE ${index + 1}`, state: 'UNKNOWN' };
      const n = node as Record<string, unknown>;
      return {
        id: String(n.id ?? n.name ?? index),
        label: String(n.name ?? n.label ?? n.id ?? `NODE ${index + 1}`),
        state: String(n.status ?? n.state ?? 'UNKNOWN').toUpperCase(),
      };
    });

    const edges: ObservedEdge[] = rawEdges
      .map((edge, idx) => {
        if (!edge || typeof edge !== 'object') return null;
        const e = edge as Record<string, unknown>;
        const source = String(e.source ?? e.from ?? '');
        const target = String(e.target ?? e.to ?? '');
        if (!source || !target) return null;
        return {
          id: `${source}->${target}-${idx}`,
          source,
          target,
          label: typeof e.relation === 'string' ? e.relation : typeof e.type === 'string' ? e.type : undefined,
        };
      })
      .filter(Boolean) as ObservedEdge[];

    return { nodes, edges };
  }, [item]);

  const filteredNodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return parsed.nodes.filter((node) => {
      const tone = classifyNodeTone(node.state);
      if (stateFilter === 'HEALTHY' && tone !== 'healthy') return false;
      if (stateFilter === 'DEGRADED' && tone !== 'degraded' && tone !== 'critical') return false;
      if (stateFilter === 'UNKNOWN' && tone !== 'unknown') return false;
      if (q && !node.label.toLowerCase().includes(q) && !node.id.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [parsed.nodes, stateFilter, query]);

  const positioned = useMemo<PositionedNode[]>(() => {
    const visible = filteredNodes.slice(0, 24);
    const total = visible.length;
    if (total === 0) return [];
    const width = 680;
    const height = 340;
    const cx = width / 2;
    const cy = height / 2;

    if (total === 1) {
      return [{ ...visible[0], x: cx, y: cy, tone: classifyNodeTone(visible[0].state) }];
    }

    // Two concentric rings if > 10 nodes for crisp visual spacing without collisions
    const innerLimit = total > 10 ? Math.min(6, Math.floor(total / 3)) : total;
    return visible.map((node, index) => {
      const isInner = index < innerLimit;
      const ringIndex = isInner ? index : index - innerLimit;
      const ringCount = isInner ? innerLimit : total - innerLimit;
      const rx = total > 10 ? (isInner ? 125 : 255) : Math.min(230, 95 + total * 16);
      const ry = total > 10 ? (isInner ? 72 : 132) : Math.min(126, 62 + total * 8);
      const angle = (ringIndex / Math.max(1, ringCount)) * Math.PI * 2 - Math.PI / 2;
      return {
        ...node,
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
        tone: classifyNodeTone(node.state),
      };
    });
  }, [filteredNodes]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, PositionedNode>();
    for (const n of positioned) {
      map.set(n.id, n);
      map.set(n.label, n);
    }
    return map;
  }, [positioned]);

  const visibleEdges = useMemo(() => {
    return parsed.edges
      .map((edge) => {
        const from = nodeMap.get(edge.source);
        const to = nodeMap.get(edge.target);
        if (!from || !to) return null;
        return { ...edge, from, to };
      })
      .filter(Boolean) as Array<ObservedEdge & { from: PositionedNode; to: PositionedNode }>;
  }, [parsed.edges, nodeMap]);

  const connectedToHover = useMemo(() => {
    if (!hoveredId) return null;
    const set = new Set<string>([hoveredId]);
    for (const edge of visibleEdges) {
      if (edge.from.id === hoveredId) set.add(edge.to.id);
      if (edge.to.id === hoveredId) set.add(edge.from.id);
    }
    return set;
  }, [hoveredId, visibleEdges]);

  if (!parsed.nodes.length && !parsed.edges.length) {
    return (
      <AwaitingTelemetry
        label="Topology schema not reported"
        detail={item?.path ? `${item.path} responded without nodes/edges.` : 'The backend did not provide an authoritative topology graph.'}
      />
    );
  }

  return (
    <div className="kdo-topology">
      <div className="kdo-topology__toolbar">
        <div className="mc-topology-meta mb-0">
          <span><Layers3 className="h-3.5 w-3.5" /> {parsed.nodes.length} observed nodes</span>
          <span><GitBranch className="h-3.5 w-3.5" /> {parsed.edges.length} observed links</span>
          <span>SOURCE {item?.path ?? '—'}</span>
        </div>

        <div className="kdo-topology__controls">
          <div className="kdo-topology__search">
            <Search className="h-3 w-3 text-slate-500" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter nodes…"
              aria-label="Filter topology nodes"
            />
          </div>

          <div className="kdo-segmented" role="group" aria-label="Topology view mode">
            {(['graph', 'matrix'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={cn('kdo-segmented__btn', viewMode === mode && 'is-active')}
                aria-pressed={viewMode === mode}
              >
                {viewMode === mode && (
                  <motion.span
                    layoutId="kdo-topology-mode-pill"
                    className="kdo-segmented__pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{mode === 'graph' ? 'Graph' : 'Matrix'}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="kdo-topology__filters" role="group" aria-label="Filter nodes by observed posture">
        {(['ALL', 'HEALTHY', 'DEGRADED', 'UNKNOWN'] as const).map((state) => (
          <button
            key={state}
            type="button"
            onClick={() => setStateFilter(state)}
            className={cn('kdo-filter-chip', stateFilter === state && 'is-active')}
            aria-pressed={stateFilter === state}
          >
            {state}
          </button>
        ))}

        {viewMode === 'graph' && (
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              className="kdo-mini-icon-btn"
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out topology"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-[9px] text-slate-400 px-1">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              className="kdo-mini-icon-btn"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in topology"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className="kdo-mini-icon-btn"
              onClick={() => setExpanded((e) => !e)}
              aria-label={expanded ? 'Collapse topology height' : 'Expand topology height'}
              title={expanded ? 'Compact graph' : 'Expand graph'}
            >
              {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>
        )}
      </div>

      {viewMode === 'graph' ? (
        <div className={cn('kdo-topology__stage', expanded && 'is-expanded')}>
          {positioned.length === 0 ? (
            <div className="kdo-topology__empty">
              <Network className="h-5 w-5 text-slate-500" aria-hidden="true" />
              <span>No observed nodes match the active filter.</span>
            </div>
          ) : (
            <svg
              viewBox="0 0 680 340"
              className="kdo-topology__svg"
              style={{ transform: `scale(${zoom})` }}
              role="img"
              aria-label="Authoritative operational topology graph"
            >
              <defs>
                <radialGradient id="kdo-topo-core-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(34, 211, 238, 0.12)" />
                  <stop offset="100%" stopColor="rgba(34, 211, 238, 0)" />
                </radialGradient>
              </defs>
              <circle cx="340" cy="170" r="148" fill="url(#kdo-topo-core-glow)" />
              <circle cx="340" cy="170" r="125" fill="none" stroke="rgba(148, 163, 184, 0.08)" strokeDasharray="3 4" />
              <circle cx="340" cy="170" r="245" fill="none" stroke="rgba(148, 163, 184, 0.06)" strokeDasharray="2 6" />

              {visibleEdges.map((edge) => {
                const highlighted = !connectedToHover || (connectedToHover.has(edge.from.id) && connectedToHover.has(edge.to.id));
                const activeEdge = Boolean(hoveredId) && (edge.from.id === hoveredId || edge.to.id === hoveredId);
                const dx = edge.to.x - edge.from.x;
                const dy = edge.to.y - edge.from.y;
                const cx = (edge.from.x + edge.to.x) / 2 - dy * 0.08;
                const cy = (edge.from.y + edge.to.y) / 2 + dx * 0.08;
                const pathD = `M ${edge.from.x} ${edge.from.y} Q ${cx} ${cy} ${edge.to.x} ${edge.to.y}`;
                const liveFlow = !prefersReducedMotion && edge.from.tone === 'healthy' && edge.to.tone === 'healthy';

                return (
                  <g key={edge.id} style={{ opacity: highlighted ? 1 : 0.15, transition: 'opacity 160ms ease' }}>
                    <path
                      d={pathD}
                      fill="none"
                      stroke={activeEdge ? '#22d3ee' : 'rgba(148, 163, 184, 0.24)'}
                      strokeWidth={activeEdge ? 1.8 : 1.1}
                    />
                    {liveFlow && (
                      <circle r="2.2" fill="#67e8f9" opacity="0.85">
                        <animateMotion dur="3.4s" repeatCount="indefinite" path={pathD} />
                      </circle>
                    )}
                  </g>
                );
              })}

              {positioned.map((node) => {
                const palette = TONE_COLOR[node.tone];
                const dimmed = Boolean(connectedToHover && !connectedToHover.has(node.id));
                const isHovered = hoveredId === node.id;
                const shortLabel = node.label.length > 16 ? `${node.label.slice(0, 15)}…` : node.label;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    className="cursor-pointer"
                    style={{ opacity: dimmed ? 0.28 : 1, transition: 'opacity 160ms ease' }}
                    onMouseEnter={() => setHoveredId(node.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() => onNodeClick?.({ id: node.id, label: node.label, state: node.state })}
                    role={onNodeClick ? 'button' : undefined}
                    tabIndex={onNodeClick ? 0 : undefined}
                    onKeyDown={onNodeClick ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onNodeClick({ id: node.id, label: node.label, state: node.state });
                      }
                    } : undefined}
                  >
                    <rect
                      x={-62}
                      y={-19}
                      width={124}
                      height={38}
                      rx={10}
                      fill={isHovered ? 'rgba(15, 29, 48, 0.98)' : palette.fill}
                      stroke={isHovered ? '#67e8f9' : palette.stroke}
                      strokeWidth={isHovered ? 1.6 : 1}
                    />
                    <circle cx={-48} cy={0} r={3.5} fill={palette.stroke} />
                    <text
                      x={-39}
                      y={-2}
                      fill="#f1f5f9"
                      fontSize="9.5"
                      fontWeight="600"
                      fontFamily="Outfit, system-ui, sans-serif"
                    >
                      {shortLabel}
                    </text>
                    <text
                      x={-39}
                      y={10}
                      fill={palette.text}
                      fontSize="7.2"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.state}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      ) : (
        <div className="mc-topology-live">
          <div className="mc-node-grid">
            {filteredNodes.slice(0, 24).map((node) => (
              <div
                key={node.id}
                className={cn('mc-node mc-node-live', onNodeClick && 'cursor-pointer')}
                onClick={() => onNodeClick?.(node)}
                role={onNodeClick ? 'button' : undefined}
                tabIndex={onNodeClick ? 0 : undefined}
                onKeyDown={onNodeClick ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onNodeClick(node);
                  }
                } : undefined}
              >
                <span className="mc-node-dot" />
                {node.label}
                <small>{node.state}</small>
              </div>
            ))}
          </div>
          {parsed.edges.length > 0 && (
            <div className="mc-edge-list">
              {parsed.edges.slice(0, 12).map((edge) => (
                <span key={edge.id}>
                  {edge.source} <b>→</b> {edge.target}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {parsed.nodes.length > 24 && (
        <div className="mc-mini-note">
          Showing first 24 observed topology nodes; the backend reported {parsed.nodes.length}.
        </div>
      )}
      {!parsed.edges.length && (
        <div className="mc-mini-note">
          Node inventory is authoritative; dependency edges were not reported.
        </div>
      )}
    </div>
  );
}
