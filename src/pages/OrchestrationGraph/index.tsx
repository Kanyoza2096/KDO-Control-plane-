import { useMemo } from 'react';
import { Network } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { SectionHeader } from '../../components/system/SectionHeader';
import { ModuleTruthBar } from '../../components/system/ModuleTruthBar';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { cn } from '../../lib/utils';

/**
 * Orchestration Graph — a projection of the backend dependency graph rendered
 * in the multi-agent composition (control → agents → synthesis → output, flanked
 * by memory and tool boundaries).
 *
 * Truth discipline: every node and edge shown here comes from the backend
 * response. When the graph is not reported we surface an explicit unavailable
 * state instead of drawing a decorative topology.
 */

type Role = 'control' | 'agent' | 'synthesis' | 'memory' | 'tool' | 'output' | 'other';
type EdgeKind = 'delegation' | 'status' | 'memory' | 'tool' | 'synthesis';

interface GraphNode {
  id: string;
  label: string;
  role: Role;
  status: string;
}

interface GraphEdge {
  id: string;
  from: string;
  to: string;
  kind: EdgeKind;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const ROLE_PATTERNS: Array<[Role, RegExp]> = [
  ['control', /supervis|manager|orchestrat|coordinat|director|control/i],
  ['synthesis', /synth|aggregat|merge|consensus|reconcil|assemble/i],
  ['memory', /memory|context|store|knowledge|vector|cache|history|artifact|retriev/i],
  ['tool', /tool|registry|integration|connector|gateway|plugin|search|executor|file system|cloud|database|\bdb\b|\bapi\b/i],
  ['output', /response|output|final|deliver|publish|result/i],
  ['agent', /agent|worker|specialist|research|code|review|\bqa\b|plan|analyst/i],
];

const ROLE_STROKE: Record<Role, string> = {
  control: 'stroke-cyan-400/70',
  agent: 'stroke-sky-400/50',
  synthesis: 'stroke-violet-400/60',
  output: 'stroke-emerald-400/60',
  memory: 'stroke-amber-400/50',
  tool: 'stroke-fuchsia-400/50',
  other: 'stroke-slate-600/60',
};

const ROLE_LABEL: Record<Role, string> = {
  control: 'CONTROL',
  agent: 'AGENTS',
  synthesis: 'SYNTHESIS',
  output: 'OUTPUT',
  memory: 'SHARED MEMORY',
  tool: 'TOOL REGISTRY',
  other: 'OTHER',
};

const EDGE_LABEL: Record<EdgeKind, string> = {
  delegation: 'Delegation',
  status: 'Status / results',
  memory: 'Memory read / write',
  tool: 'Tool access',
  synthesis: 'Synthesis flow',
};

const EDGE_STROKE: Record<EdgeKind, string> = {
  delegation: 'stroke-cyan-400/50',
  status: 'stroke-slate-500/40',
  memory: 'stroke-amber-400/45',
  tool: 'stroke-fuchsia-400/45',
  synthesis: 'stroke-violet-400/50',
};

const EDGE_MARKER_FILL: Record<EdgeKind, string> = {
  delegation: 'fill-cyan-400/60',
  status: 'fill-slate-400/50',
  memory: 'fill-amber-400/50',
  tool: 'fill-fuchsia-400/50',
  synthesis: 'fill-violet-400/60',
};

const EDGE_DASH: Record<EdgeKind, string | undefined> = {
  delegation: undefined,
  status: '5 4',
  memory: undefined,
  tool: '5 4',
  synthesis: '1.5 4',
};

// ─── layout constants (viewBox units) ─────────────────────────────
const VIEW_W = 760;
const SPINE_X = 270;
const SPINE_W = 220;
const SIDE_W = 150;
const LEFT_X = 40;
const RIGHT_X = VIEW_W - 40 - SIDE_W;
const TOP = 22;
const CHIP_H = 46;
const CHIP_GAP = 10;
const BAND_TITLE_H = 20;
const BAND_GAP = 22;
const PANEL_PAD = 14;

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return max <= 1 ? text.slice(0, max) : `${text.slice(0, max - 1)}…`;
}

function classifyRole(node: Record<string, any>): Role {
  const hay = [
    node.role,
    node.kind,
    node.type,
    node.category,
    node.name,
    node.engine,
    node.id,
  ]
    .filter((v) => typeof v === 'string')
    .join(' ');
  for (const [role, pattern] of ROLE_PATTERNS) {
    if (pattern.test(hay)) return role;
  }
  return 'other';
}

function classifyEdgeKind(edge: Record<string, any>): EdgeKind {
  const hay = [edge.kind, edge.type, edge.label, edge.relation, edge.semantic]
    .filter((v) => typeof v === 'string')
    .join(' ');
  if (/deleg|assign|dispatch|route/i.test(hay)) return 'delegation';
  if (/synth|aggregat|merge|assemble|result|response/i.test(hay)) return 'synthesis';
  if (/memory|context|read|write|knowledge/i.test(hay)) return 'memory';
  if (/tool|integration|access|invoke|call/i.test(hay)) return 'tool';
  return 'status';
}

function statusVariant(status: string): 'success' | 'warning' | 'error' | 'default' {
  if (/healthy|ok|online|ready|active|running|up/i.test(status)) return 'success';
  if (/degrad|warn|busy|pending|partial/i.test(status)) return 'warning';
  if (/fail|error|down|critical|unhealth|offline/i.test(status)) return 'error';
  return 'default';
}

function nodeIdOf(node: Record<string, any>): string | null {
  const id = node.id ?? node.node_id ?? node.name ?? node.engine ?? node.key;
  return id == null ? null : String(id);
}

function nodeLabelOf(node: Record<string, any>): string {
  return String(node.name ?? node.engine ?? node.label ?? node.id ?? node.node_id ?? 'unnamed');
}

function nodeStatusOf(node: Record<string, any>): string {
  return String(node.status ?? node.health ?? node.state ?? 'unknown');
}

export function OrchestrationGraphPage() {
  const { data, isLoading, isError, error, refetch } = useBackendQuery(
    ['meta', 'dependency-graph'],
    () => api.getMetaDependencyGraph()
  );

  const payload = useMemo<Record<string, any>>(() => data?.data ?? data ?? {}, [data]);

  const nodes = useMemo<GraphNode[]>(() => {
    return asList(payload, ['nodes', 'engines', 'services', 'items'])
      .filter((n) => n && typeof n === 'object')
      .map((n) => {
        const id = nodeIdOf(n);
        if (!id) return null;
        return { id, label: nodeLabelOf(n), role: classifyRole(n), status: nodeStatusOf(n) } as GraphNode;
      })
      .filter((n): n is GraphNode => n !== null);
  }, [payload]);

  const edges = useMemo<GraphEdge[]>(() => {
    return asList(payload, ['edges', 'links', 'dependencies'])
      .filter((e) => e && typeof e === 'object')
      .map((e, i) => {
        const from = e.from ?? e.source ?? e.src;
        const to = e.to ?? e.target ?? e.dst;
        if (from == null || to == null) return null;
        return { id: String(e.id ?? `${from}->${to}-${i}`), from: String(from), to: String(to), kind: classifyEdgeKind(e) } as GraphEdge;
      })
      .filter((e): e is GraphEdge => e !== null);
  }, [payload]);

  const layout = useMemo(() => {
    const placed = new Map<string, Box>();

    const spineBands: Array<{ role: Role; nodes: GraphNode[] }> = (
      [
        { role: 'control', nodes: nodes.filter((n) => n.role === 'control') },
        { role: 'agent', nodes: nodes.filter((n) => n.role === 'agent') },
        { role: 'synthesis', nodes: nodes.filter((n) => n.role === 'synthesis') },
        { role: 'output', nodes: nodes.filter((n) => n.role === 'output') },
        { role: 'other', nodes: nodes.filter((n) => n.role === 'other') },
      ] as Array<{ role: Role; nodes: GraphNode[] }>
    ).filter((b) => b.nodes.length > 0);

    const bandTitles: Array<{ role: Role; y: number }> = [];
    let y = TOP;

    for (const band of spineBands) {
      const titleY = y + 12;
      const rowY = y + BAND_TITLE_H;
      const n = band.nodes.length;
      const chipW = Math.max(66, (SPINE_W - (n - 1) * CHIP_GAP) / n);
      const totalW = n * chipW + (n - 1) * CHIP_GAP;
      const startX = SPINE_X + (SPINE_W - totalW) / 2;
      band.nodes.forEach((node, i) => {
        placed.set(node.id, { x: startX + i * (chipW + CHIP_GAP), y: rowY, w: chipW, h: CHIP_H });
      });
      bandTitles.push({ role: band.role, y: titleY });
      y = rowY + CHIP_H + BAND_GAP;
    }

    const spineBottom = y - BAND_GAP;
    const spineTop = TOP;

    const memoryNodes = nodes.filter((n) => n.role === 'memory');
    const toolNodes = nodes.filter((n) => n.role === 'tool');

    const sidePanels: Array<{ role: Role; box: Box; rows: Array<{ node: GraphNode; box: Box }> }> = [];

    const laySide = (role: Role, items: GraphNode[], x: number) => {
      if (items.length === 0) return null;
      const panelH = Math.max(96, spineBottom - spineTop);
      const box: Box = { x, y: spineTop, w: SIDE_W, h: panelH };
      const innerTop = spineTop + PANEL_PAD + 18;
      const innerBottom = spineTop + panelH - PANEL_PAD;
      const avail = Math.max(items.length * 22, innerBottom - innerTop);
      const gap = 8;
      const rowH = Math.min(36, (avail - (items.length - 1) * gap) / items.length);
      const rows = items.map((node, i) => {
        const rb: Box = { x: x + PANEL_PAD, y: innerTop + i * (rowH + gap), w: SIDE_W - 2 * PANEL_PAD, h: rowH };
        placed.set(node.id, rb);
        return { node, box: rb };
      });
      const panel = { role, box, rows };
      sidePanels.push(panel);
      return panel;
    };

    laySide('memory', memoryNodes, LEFT_X);
    laySide('tool', toolNodes, RIGHT_X);

    const panelsBottom = spineTop + Math.max(96, spineBottom - spineTop);
    const height = Math.max(spineBottom, panelsBottom) + 26;

    return { placed, bandTitles, sidePanels, height, spineTop, spineBottom };
  }, [nodes]);

  const drawnEdges = useMemo(() => {
    const result: Array<{ edge: GraphEdge; path: string }> = [];
    for (const edge of edges) {
      const a = layout.placed.get(edge.from);
      const b = layout.placed.get(edge.to);
      if (!a || !b) continue;
      const fx = a.x + a.w / 2;
      const fy = a.y + a.h / 2;
      const tx = b.x + b.w / 2;
      const ty = b.y + b.h / 2;
      const cx = (fx + tx) / 2;
      const cy = (fy + ty) / 2 - 18;
      result.push({ edge, path: `M ${fx} ${fy} Q ${cx} ${cy} ${tx} ${ty}` });
    }
    return result;
  }, [edges, layout]);

  const counts = useMemo(() => {
    const byRole = (role: Role) => nodes.filter((n) => n.role === role).length;
    return {
      total: nodes.length,
      edges: edges.length,
      unresolved: edges.length - drawnEdges.length,
      agents: byRole('agent'),
      memory: byRole('memory'),
      tools: byRole('tool'),
    };
  }, [nodes, edges, drawnEdges]);

  const hasGraph = nodes.length > 0;

  return (
    <PageContainer>
      <SectionHeader
        eyebrow="MULTI-AGENT ORCHESTRATION"
        title="Orchestration Graph"
        description="Coordinated intelligence, shared context and unified outcomes — projected from the backend dependency graph. Nothing is drawn unless the backend reports it."
        action={
          <Badge variant={hasGraph ? 'cyan' : 'default'} size="sm">
            <Network className="h-3.5 w-3.5" />
            {isLoading && !hasGraph ? '…' : hasGraph ? `${counts.total} nodes · ${counts.edges} links` : 'no graph'}
          </Badge>
        }
      />

      <ModuleTruthBar
        source="GET /meta/dependency-graph"
        posture={isError && !hasGraph ? 'UNKNOWN' : hasGraph ? 'LIVE' : 'PARTIAL'}
        detail="Nodes and edges are a direct projection of the authoritative dependency graph. Missing telemetry is rendered as an explicit unavailable state — no synthetic topology is generated."
      />

      <Card glow={hasGraph ? 'cyan' : 'none'} className="min-h-[320px]">
        {isError && !hasGraph ? (
          <AwaitingTelemetry error={error ?? new Error('Dependency graph unreachable')} label="Dependency graph unreachable" />
        ) : isLoading && !hasGraph ? (
          <AwaitingTelemetry label="Loading orchestration graph" detail="Waiting for the backend dependency graph." />
        ) : !hasGraph ? (
          <AwaitingTelemetry
            label="No orchestration graph reported"
            detail="The backend exposed no nodes or edges; no decorative topology is generated."
          />
        ) : (
          <div className="space-y-4">
            {isError && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/[0.06] px-3 py-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-amber-300">
                  Refresh failed · showing the last successful graph snapshot
                </span>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="rounded-md border border-amber-500/40 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-amber-200 hover:bg-amber-500/10"
                >
                  Retry
                </button>
              </div>
            )}

            <div className="overflow-x-auto">
              <svg
                viewBox={`0 0 ${VIEW_W} ${layout.height}`}
                className="mx-auto block h-auto w-full min-w-[640px] max-w-[900px]"
                role="img"
                aria-label="Multi-agent orchestration graph"
              >
                <defs>
                  {(Object.keys(EDGE_MARKER_FILL) as EdgeKind[]).map((kind) => (
                    <marker
                      key={kind}
                      id={`orw-${kind}`}
                      viewBox="0 0 8 8"
                      refX="7"
                      refY="4"
                      markerWidth="8"
                      markerHeight="8"
                      markerUnits="userSpaceOnUse"
                      orient="auto"
                    >
                      <path d="M1 1 L7 4 L1 7 Z" className={EDGE_MARKER_FILL[kind]} />
                    </marker>
                  ))}
                </defs>

                {/* edges first so nodes render on top */}
                {drawnEdges.map(({ edge, path }) => (
                  <path
                    key={edge.id}
                    d={path}
                    fill="none"
                    strokeWidth={1.4}
                    strokeDasharray={EDGE_DASH[edge.kind]}
                    className={cn(EDGE_STROKE[edge.kind])}
                    markerEnd={`url(#orw-${edge.kind})`}
                    opacity={0.85}
                  />
                ))}

                {/* side boundary panels */}
                {layout.sidePanels.map((panel) => (
                  <g key={panel.role}>
                    <rect
                      x={panel.box.x}
                      y={panel.box.y}
                      width={panel.box.w}
                      height={panel.box.h}
                      rx={12}
                      className="fill-[#070b12] stroke-white/10"
                      strokeDasharray="5 4"
                    />
                    <text
                      x={panel.box.x + PANEL_PAD}
                      y={panel.box.y + PANEL_PAD + 2}
                      className="fill-slate-500 font-mono text-[9px] font-bold tracking-[0.14em]"
                    >
                      {ROLE_LABEL[panel.role]}
                    </text>
                    {panel.rows.map(({ node, box }) => (
                      <g key={node.id}>
                        <rect
                          x={box.x}
                          y={box.y}
                          width={box.w}
                          height={box.h}
                          rx={8}
                          className={cn('fill-white/[0.03] stroke-white/10', ROLE_STROKE[node.role])}
                        />
                        <circle cx={box.x + 12} cy={box.y + box.h / 2} r={3} className={cn('stroke-none', statusDotFill(node.status))} />
                        <text
                          x={box.x + 22}
                          y={box.y + box.h / 2 + 3}
                          className="fill-slate-200 font-mono text-[10px]"
                        >
                          {truncate(node.label, Math.max(6, Math.floor((box.w - 30) / 6)))}
                        </text>
                      </g>
                    ))}
                  </g>
                ))}

                {/* spine band titles */}
                {layout.bandTitles.map((band) => (
                  <text
                    key={band.role}
                    x={SPINE_X}
                    y={band.y}
                    className="fill-slate-500 font-mono text-[9px] font-bold tracking-[0.16em]"
                  >
                    {ROLE_LABEL[band.role]}
                  </text>
                ))}

                {/* spine nodes */}
                {nodes.map((node) => {
                  const box = layout.placed.get(node.id);
                  if (!box || node.role === 'memory' || node.role === 'tool') return null;
                  const variant = statusVariant(node.status);
                  return (
                    <g key={node.id}>
                      <rect
                        x={box.x}
                        y={box.y}
                        width={box.w}
                        height={box.h}
                        rx={10}
                        className={cn('fill-[#0a0f19]', ROLE_STROKE[node.role])}
                        strokeWidth={1.4}
                      />
                      <text
                        x={box.x + box.w / 2}
                        y={box.y + 20}
                        textAnchor="middle"
                        className="fill-slate-100 font-mono text-[11px] font-semibold"
                      >
                        {truncate(node.label, Math.max(6, Math.floor((box.w - 14) / 6.4)))}
                      </text>
                      <text
                        x={box.x + box.w / 2}
                        y={box.y + 35}
                        textAnchor="middle"
                        className={cn('font-mono text-[9px]', statusTextClass(variant))}
                      >
                        {truncate(node.status, Math.max(6, Math.floor((box.w - 14) / 5.6)))}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* legend + counts */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/5 pt-3">
              {(Object.keys(EDGE_LABEL) as EdgeKind[]).map((kind) => (
                <span key={kind} className="inline-flex items-center gap-2 font-mono text-[10px] text-slate-400">
                  <svg width="26" height="8" aria-hidden="true">
                    <line
                      x1="0"
                      y1="4"
                      x2="26"
                      y2="4"
                      strokeWidth="2"
                      strokeDasharray={EDGE_DASH[kind]}
                      className={EDGE_STROKE[kind]}
                    />
                  </svg>
                  {EDGE_LABEL[kind]}
                </span>
              ))}
              <span className="ml-auto font-mono text-[10px] text-slate-500">
                {counts.agents} agents · {counts.memory} memory · {counts.tools} tools
                {counts.unresolved > 0 && ` · ${counts.unresolved} unresolved link${counts.unresolved === 1 ? '' : 's'}`}
              </span>
            </div>
          </div>
        )}
      </Card>
    </PageContainer>
  );
}

function statusDotFill(status: string): string {
  const variant = statusVariant(status);
  if (variant === 'success') return 'fill-emerald-400';
  if (variant === 'warning') return 'fill-amber-400';
  if (variant === 'error') return 'fill-rose-400';
  return 'fill-slate-500';
}

function statusTextClass(variant: 'success' | 'warning' | 'error' | 'default'): string {
  if (variant === 'success') return 'fill-emerald-300/80';
  if (variant === 'warning') return 'fill-amber-300/80';
  if (variant === 'error') return 'fill-rose-300/80';
  return 'fill-slate-500';
}
