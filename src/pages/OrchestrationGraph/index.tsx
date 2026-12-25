import { useMemo, useState, type KeyboardEvent } from 'react';
import { Network } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { SectionHeader } from '../../components/system/SectionHeader';
import { ModuleTruthBar } from '../../components/system/ModuleTruthBar';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import {
  TOPOLOGY_ENDPOINT,
  deriveGraphViewState,
  normalizeTopologyPayload,
  postureForState,
  type EdgeKind,
  type GraphEdge,
  type GraphNode,
  type GraphRole,
  type NormalizedTopology,
  type StatusVariant,
} from '../../lib/orchestrationGraph';

/**
 * Orchestration Graph — a projection of GET /topology, the authoritative
 * engine-topology read model (canonical dependencies + runtime registration +
 * observed status).
 *
 * Truth discipline: every node and edge shown here comes from the backend
 * response. When the graph is not reported we surface an explicit unavailable
 * state instead of drawing a decorative topology.
 */

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const ROLE_STROKE: Record<GraphRole, string> = {
  control: 'stroke-cyan-400/70',
  agent: 'stroke-sky-400/50',
  synthesis: 'stroke-violet-400/60',
  output: 'stroke-emerald-400/60',
  memory: 'stroke-amber-400/50',
  tool: 'stroke-fuchsia-400/50',
  other: 'stroke-slate-600/60',
};

const ROLE_LABEL: Record<GraphRole, string> = {
  control: 'CONTROL',
  agent: 'AGENTS',
  synthesis: 'SYNTHESIS',
  output: 'OUTPUT',
  memory: 'SHARED MEMORY',
  tool: 'TOOL REGISTRY',
  other: 'OTHER',
};

const EDGE_LABEL: Record<EdgeKind, string> = {
  dependency: 'Declared dependency',
  delegation: 'Delegation',
  status: 'Status / results',
  memory: 'Memory read / write',
  tool: 'Tool access',
  synthesis: 'Synthesis flow',
};

const EDGE_STROKE: Record<EdgeKind, string> = {
  dependency: 'stroke-sky-400/55',
  delegation: 'stroke-cyan-400/50',
  status: 'stroke-slate-500/40',
  memory: 'stroke-amber-400/45',
  tool: 'stroke-fuchsia-400/45',
  synthesis: 'stroke-violet-400/50',
};

const EDGE_MARKER_FILL: Record<EdgeKind, string> = {
  dependency: 'fill-sky-400/60',
  delegation: 'fill-cyan-400/60',
  status: 'fill-slate-400/50',
  memory: 'fill-amber-400/50',
  tool: 'fill-fuchsia-400/50',
  synthesis: 'fill-violet-400/60',
};

const EDGE_DASH: Record<EdgeKind, string | undefined> = {
  dependency: undefined,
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
const MAX_COLS = 3;

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return max <= 1 ? text.slice(0, max) : `${text.slice(0, max - 1)}…`;
}

function statusDotFill(variant: StatusVariant): string {
  if (variant === 'success') return 'fill-emerald-400';
  if (variant === 'warning') return 'fill-amber-400';
  if (variant === 'error') return 'fill-rose-400';
  return 'fill-slate-500';
}

function statusTextClass(variant: StatusVariant): string {
  if (variant === 'success') return 'fill-emerald-300/80';
  if (variant === 'warning') return 'fill-amber-300/80';
  if (variant === 'error') return 'fill-rose-300/80';
  return 'fill-slate-500';
}

function registrationLabel(value: boolean | null): string {
  if (value === true) return 'Observed in runtime registry';
  if (value === false) return 'Not observed in runtime registry';
  return 'Not reported';
}

function nodeTitle(node: GraphNode): string {
  const parts = [node.label, `status: ${node.status}`];
  if (node.runtimeRegistered === true) parts.push('registered');
  if (node.runtimeRegistered === false) parts.push('not registered');
  return parts.join(' · ');
}

export function OrchestrationGraphPage() {
  const setCurrentPage = useStore((state) => state.setCurrentPage);
  const { data, isLoading, isError, error, refetch } = useBackendQuery(
    ['topology', 'orchestration-graph'],
    () => api.getSystemTopology()
  );

  const topology = useMemo<NormalizedTopology>(
    () => normalizeTopologyPayload(data?.data ?? data),
    [data]
  );
  const hasSnapshot = data !== undefined;
  const viewState = deriveGraphViewState({ isLoading, isError, hasSnapshot, topology });
  const nodes = topology.nodes;
  const edges = topology.edges;
  const hasGraph = nodes.length > 0;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedNode = useMemo(
    () => (selectedId ? nodes.find((node) => node.id === selectedId) ?? null : null),
    [nodes, selectedId]
  );

  const selectNode = (id: string) => setSelectedId(id);
  const onNodeKeyDown = (event: KeyboardEvent<SVGGElement>, id: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectNode(id);
    }
  };

  const layout = useMemo(() => {
    const placed = new Map<string, Box>();

    const spineBands: Array<{ role: GraphRole; nodes: GraphNode[] }> = (
      [
        { role: 'control', nodes: nodes.filter((node) => node.role === 'control') },
        { role: 'agent', nodes: nodes.filter((node) => node.role === 'agent') },
        { role: 'synthesis', nodes: nodes.filter((node) => node.role === 'synthesis') },
        { role: 'output', nodes: nodes.filter((node) => node.role === 'output') },
        { role: 'other', nodes: nodes.filter((node) => node.role === 'other') },
      ] as Array<{ role: GraphRole; nodes: GraphNode[] }>
    ).filter((band) => band.nodes.length > 0);

    const bandTitles: Array<{ role: GraphRole; y: number }> = [];
    let y = TOP;

    for (const band of spineBands) {
      const titleY = y + 12;
      const rowY = y + BAND_TITLE_H;
      const cols = Math.min(band.nodes.length, MAX_COLS);
      const chipW = Math.max(66, (SPINE_W - (cols - 1) * CHIP_GAP) / cols);
      const rows = Math.ceil(band.nodes.length / cols);

      band.nodes.forEach((node, index) => {
        const row = Math.floor(index / cols);
        const col = index % cols;
        const itemsInRow = Math.min(cols, band.nodes.length - row * cols);
        const totalW = itemsInRow * chipW + (itemsInRow - 1) * CHIP_GAP;
        const startX = SPINE_X + (SPINE_W - totalW) / 2;
        placed.set(node.id, {
          x: startX + col * (chipW + CHIP_GAP),
          y: rowY + row * (CHIP_H + CHIP_GAP),
          w: chipW,
          h: CHIP_H,
        });
      });

      bandTitles.push({ role: band.role, y: titleY });
      y = rowY + rows * CHIP_H + (rows - 1) * CHIP_GAP + BAND_GAP;
    }

    const spineBottom = y - BAND_GAP;
    const spineTop = TOP;

    const memoryNodes = nodes.filter((node) => node.role === 'memory');
    const toolNodes = nodes.filter((node) => node.role === 'tool');

    const sidePanels: Array<{ role: GraphRole; box: Box; rows: Array<{ node: GraphNode; box: Box }> }> = [];

    const laySide = (role: GraphRole, items: GraphNode[], x: number) => {
      if (items.length === 0) return null;
      const contentHeight = PANEL_PAD * 2 + 18 + items.length * 22;
      const panelH = Math.max(96, spineBottom - spineTop, contentHeight);
      const box: Box = { x, y: spineTop, w: SIDE_W, h: panelH };
      const innerTop = spineTop + PANEL_PAD + 18;
      const innerBottom = spineTop + panelH - PANEL_PAD;
      const gap = 8;
      const rowH = Math.max(14, Math.min(36, (innerBottom - innerTop - (items.length - 1) * gap) / items.length));
      const rows = items.map((node, index) => {
        const rowBox: Box = {
          x: x + PANEL_PAD,
          y: innerTop + index * (rowH + gap),
          w: SIDE_W - 2 * PANEL_PAD,
          h: rowH,
        };
        placed.set(node.id, rowBox);
        return { node, box: rowBox };
      });
      const panel = { role, box, rows };
      sidePanels.push(panel);
      return panel;
    };

    laySide('memory', memoryNodes, LEFT_X);
    laySide('tool', toolNodes, RIGHT_X);

    const panelsBottom = spineTop + Math.max(
      96,
      spineBottom - spineTop,
      ...sidePanels.map((panel) => panel.box.h)
    );
    const height = Math.max(spineBottom, panelsBottom) + 26;

    return { placed, bandTitles, sidePanels, height, spineTop, spineBottom };
  }, [nodes]);

  const drawnEdges = useMemo(() => {
    const result: Array<{ edge: GraphEdge; path: string }> = [];
    for (const edge of edges) {
      const from = layout.placed.get(edge.from);
      const to = layout.placed.get(edge.to);
      if (!from || !to) continue;
      const fx = from.x + from.w / 2;
      const fy = from.y + from.h / 2;
      const tx = to.x + to.w / 2;
      const ty = to.y + to.h / 2;
      const cx = (fx + tx) / 2;
      const cy = (fy + ty) / 2 - 18;
      result.push({ edge, path: `M ${fx} ${fy} Q ${cx} ${cy} ${tx} ${ty}` });
    }
    return result;
  }, [edges, layout]);

  const counts = useMemo(() => {
    const byRole = (role: GraphRole) => nodes.filter((node) => node.role === role).length;
    return {
      total: nodes.length,
      edges: edges.length,
      unresolved: edges.length - drawnEdges.length,
      agents: byRole('agent'),
      memory: byRole('memory'),
      tools: byRole('tool'),
      registered: nodes.filter((node) => node.runtimeRegistered === true).length,
    };
  }, [nodes, edges, drawnEdges]);

  const badgeText =
    viewState === 'loading'
      ? '…'
      : viewState === 'error'
        ? 'unavailable'
        : viewState === 'stale'
          ? `${counts.total} nodes · stale`
          : viewState === 'malformed'
            ? 'malformed payload'
            : viewState === 'unavailable'
              ? 'telemetry unavailable'
              : viewState === 'empty'
                ? 'no graph'
                : `${counts.total} nodes · ${counts.edges} links`;

  const badgeVariant: 'cyan' | 'warning' | 'error' | 'default' =
    viewState === 'ready'
      ? topology.telemetry.status === 'available'
        ? 'cyan'
        : 'warning'
      : viewState === 'stale'
        ? 'warning'
        : viewState === 'error' || viewState === 'malformed'
          ? 'error'
          : 'default';

  return (
    <PageContainer>
      <SectionHeader
        eyebrow="MULTI-AGENT ORCHESTRATION"
        title="Orchestration Graph"
        description="Coordinated intelligence, shared context and unified outcomes — projected from the authoritative backend topology. Nothing is drawn unless the backend reports it."
        action={
          <Badge variant={badgeVariant} size="sm">
            <Network className="h-3.5 w-3.5" />
            {badgeText}
          </Badge>
        }
      />

      <ModuleTruthBar
        source={TOPOLOGY_ENDPOINT}
        posture={postureForState(viewState, topology)}
        detail="Nodes, declared dependencies, runtime registration and observed status are projected from GET /topology (canonical engine topology + runtime registry). Missing health telemetry is shown as unknown; no synthetic topology or health is generated."
      />

      <Card glow={hasGraph ? 'cyan' : 'none'} className="min-h-[320px]">
        {viewState === 'error' ? (
          <AwaitingTelemetry
            error={error ?? new Error('Dependency topology unreachable')}
            label="Dependency topology unreachable"
          />
        ) : viewState === 'loading' ? (
          <AwaitingTelemetry
            label="Loading orchestration graph"
            detail="Waiting for the authoritative topology read model."
          />
        ) : viewState === 'malformed' ? (
          <AwaitingTelemetry
            label="Orchestration graph payload malformed"
            detail={`The backend response did not match ${TOPOLOGY_ENDPOINT}. Nothing was drawn.${
              topology.issues.length ? ` Contract issues: ${topology.issues.slice(0, 3).join(', ')}.` : ''
            }`}
          />
        ) : viewState === 'unavailable' ? (
          <AwaitingTelemetry
            label="Orchestration graph telemetry unavailable"
            detail={
              topology.availabilityReason ??
              'The backend did not report an authoritative topology. No graph is drawn.'
            }
          />
        ) : viewState === 'empty' ? (
          <AwaitingTelemetry
            label="No orchestration graph reported"
            detail="The backend reported an authoritative topology with zero nodes and zero edges; no decorative topology is generated."
          />
        ) : (
          <div className="space-y-4">
            {viewState === 'stale' && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/[0.06] px-3 py-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-amber-300">
                  Refresh failed · showing the last successful topology snapshot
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

            {topology.issues.length > 0 && (
              <div className="rounded-lg border border-amber-500/25 bg-amber-500/[0.05] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-amber-200/90">
                Partial topology payload · {topology.issues.length} malformed graph{' '}
                {topology.issues.length === 1 ? 'entry was' : 'entries were'} ignored.
              </div>
            )}

            {topology.telemetry.status === 'unavailable' && (
              <div className="rounded-lg border border-amber-500/25 bg-amber-500/[0.05] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-amber-200/90">
                Declared topology only · the backend reported no observed engine health, so statuses remain unknown.
              </div>
            )}

            <div className="max-h-[620px] overflow-auto">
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
                      <g
                        key={node.id}
                        role="button"
                        tabIndex={0}
                        aria-label={nodeTitle(node)}
                        aria-pressed={selectedNode?.id === node.id}
                        onClick={() => selectNode(node.id)}
                        onKeyDown={(event) => onNodeKeyDown(event, node.id)}
                        className="cursor-pointer outline-none hover:opacity-90 focus-visible:opacity-70"
                      >
                        <title>{nodeTitle(node)}</title>
                        <rect
                          x={box.x}
                          y={box.y}
                          width={box.w}
                          height={box.h}
                          rx={8}
                          strokeWidth={selectedNode?.id === node.id ? 2.2 : 1}
                          className={cn('fill-white/[0.03] stroke-white/10', ROLE_STROKE[node.role])}
                        />
                        <circle
                          cx={box.x + 12}
                          cy={box.y + box.h / 2}
                          r={3}
                          className={cn('stroke-none', statusDotFill(node.statusVariant))}
                        />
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
                  return (
                    <g
                      key={node.id}
                      role="button"
                      tabIndex={0}
                      aria-label={nodeTitle(node)}
                      aria-pressed={selectedNode?.id === node.id}
                      onClick={() => selectNode(node.id)}
                      onKeyDown={(event) => onNodeKeyDown(event, node.id)}
                      className="cursor-pointer outline-none hover:opacity-90 focus-visible:opacity-70"
                    >
                      <title>{nodeTitle(node)}</title>
                      <rect
                        x={box.x}
                        y={box.y}
                        width={box.w}
                        height={box.h}
                        rx={10}
                        strokeWidth={selectedNode?.id === node.id ? 2.4 : 1.4}
                        className={cn('fill-[#0a0f19]', ROLE_STROKE[node.role])}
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
                        className={cn('font-mono text-[9px]', statusTextClass(node.statusVariant))}
                      >
                        {truncate(node.status, Math.max(6, Math.floor((box.w - 14) / 5.6)))}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {selectedNode ? (
              <div className="rounded-xl border border-cyan-400/20 bg-slate-950/60 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-mono text-sm font-semibold text-slate-100">
                        {selectedNode.label}
                      </span>
                      <Badge variant={selectedNode.statusVariant} size="sm">
                        {selectedNode.status}
                      </Badge>
                    </div>
                    <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
                      {selectedNode.id} · {selectedNode.role}
                      {selectedNode.kind ? ` · ${selectedNode.kind}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCurrentPage('deployment-topology')}
                    className="rounded-md border border-cyan-500/40 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-cyan-200 hover:bg-cyan-500/10"
                  >
                    Open deployment topology
                  </button>
                </div>

                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">
                      Runtime registration
                    </dt>
                    <dd className="mt-1 font-mono text-[11px] text-slate-300">
                      {registrationLabel(selectedNode.runtimeRegistered)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">
                      Reported status
                    </dt>
                    <dd className="mt-1 font-mono text-[11px] text-slate-300">
                      {selectedNode.rawStatus ?? 'not reported'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">
                      Declared dependencies
                    </dt>
                    <dd className="mt-1 font-mono text-[11px] text-slate-300">
                      {selectedNode.dependencies.length ? selectedNode.dependencies.join(', ') : 'None declared'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">
                      Dependents
                    </dt>
                    <dd className="mt-1 font-mono text-[11px] text-slate-300">
                      {selectedNode.dependents.length ? selectedNode.dependents.join(', ') : 'None declared'}
                    </dd>
                  </div>
                </dl>

                {selectedNode.runtimeRegistered === false && (
                  <p className="mt-3 font-mono text-[10px] leading-4 text-amber-300/80">
                    Declared in the canonical topology; not observed in the runtime registry.
                  </p>
                )}
                {selectedNode.runtimeRegistered === null && (
                  <p className="mt-3 font-mono text-[10px] leading-4 text-slate-500">
                    The backend did not report runtime registration for this node.
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-white/5 bg-slate-950/40 px-4 py-3 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500">
                Select a node to inspect its backend-reported registration and declared dependencies.
              </div>
            )}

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
                {counts.registered}/{counts.total} registered · {counts.agents} agents · {counts.memory} memory · {counts.tools} tools
                {counts.unresolved > 0 && ` · ${counts.unresolved} unresolved link${counts.unresolved === 1 ? '' : 's'}`}
              </span>
            </div>

            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">
              Role grouping is a display heuristic. Node identity, dependencies, registration and status are backend-reported.
            </p>
          </div>
        )}
      </Card>
    </PageContainer>
  );
}
