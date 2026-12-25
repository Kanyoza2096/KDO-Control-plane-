/**
 * Orchestration graph contract for GET /topology.
 *
 * The Command Center previously read GET /meta/dependency-graph, whose `nodes`
 * field is a list of engine-id strings. The page filtered those strings out as
 * non-objects, so a healthy response rendered as "no graph". GET /topology is
 * the authoritative read model: it projects the canonical engine topology plus
 * observed service status and runtime registration.
 *
 * This module only accepts what the backend reports. It never invents nodes,
 * edges, health, or registration.
 */
import { isRecord } from './contracts';

export const TOPOLOGY_ENDPOINT = 'GET /topology';
export const TOPOLOGY_CONTRACT = 'kdo.topology/v1';

export type GraphRole = 'control' | 'agent' | 'synthesis' | 'memory' | 'tool' | 'output' | 'other';
export type EdgeKind = 'dependency' | 'delegation' | 'status' | 'memory' | 'tool' | 'synthesis';
export type StatusVariant = 'success' | 'warning' | 'error' | 'default';
export type GraphViewState = 'loading' | 'error' | 'stale' | 'malformed' | 'empty' | 'unavailable' | 'ready';

export interface GraphNode {
  id: string;
  label: string;
  role: GraphRole;
  /** Normalized status token for display; `unknown` when the backend reported none. */
  status: string;
  /** Raw backend status string, preserved for detail inspection. */
  rawStatus: string | null;
  statusVariant: StatusVariant;
  /** true/false only when the backend reported runtime registration. */
  runtimeRegistered: boolean | null;
  kind: string | null;
  dependencies: string[];
  dependents: string[];
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  kind: EdgeKind;
  declared: boolean;
}

export interface TopologyDrift {
  missingRuntimeNodes: string[];
  undeclaredRuntimeNodes: string[];
  invalidDependencies: Array<[string, string]>;
  cycles: string[][];
}

export interface GraphTelemetry {
  /** Health/status telemetry, not graph availability. */
  status: 'available' | 'unavailable';
  reason: string | null;
}

export interface NormalizedTopology {
  contract: string;
  source: string | null;
  nodes: GraphNode[];
  edges: GraphEdge[];
  runtimeNodes: string[];
  drift: TopologyDrift | null;
  healthy: boolean | null;
  /** Whether the backend actually reported an authoritative graph. */
  availability: 'available' | 'unavailable';
  availabilityReason: string | null;
  telemetry: GraphTelemetry;
  /** The payload did not match the contract; no graph may be drawn from it. */
  malformed: boolean;
  issues: string[];
}

const HEALTHY_STATUS = new Set(['healthy', 'ok', 'online', 'ready', 'active', 'running', 'up', 'nominal', 'operational', 'alive']);
const WARNING_STATUS = new Set(['degraded', 'warn', 'warning', 'busy', 'pending', 'partial', 'stale', 'stopped']);
const ERROR_STATUS = new Set(['fail', 'failed', 'error', 'down', 'critical', 'unhealthy', 'offline']);

const ROLE_PATTERNS: Array<[GraphRole, RegExp]> = [
  ['control', /supervis|manager|orchestrat|coordinat|director|control|meta_engine|autonomous_loop|health_monitor/i],
  ['synthesis', /synth|aggregat|merge|consensus|reconcil|assemble/i],
  ['memory', /memory|context|store|knowledge|vector|cache|history|artifact|retriev|redis|supabase|recorder/i],
  ['tool', /tool|registry|integration|connector|gateway|plugin|search|executor|file system|cloud|database|\bdb\b|\bapi\b|github|gemini|event_bus|queue|job_|prompt_builder|emitter/i],
  ['output', /response|output|final|deliver|publish|result|render|image/i],
  ['agent', /agent|worker|specialist|research|code|review|\bqa\b|plan|analyst|content_engine|condition_engine|ai_orchestrator|brand_scheduler|email_service|engagement_tracker|guardian|autonomous_content/i],
];

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(asString).filter((item): item is string => item !== null);
}

function emptyTopology(overrides: Partial<NormalizedTopology> = {}): NormalizedTopology {
  return {
    contract: TOPOLOGY_CONTRACT,
    source: null,
    nodes: [],
    edges: [],
    runtimeNodes: [],
    drift: null,
    healthy: null,
    availability: 'available',
    availabilityReason: null,
    telemetry: { status: 'unavailable', reason: 'no_nodes' },
    malformed: false,
    issues: [],
    ...overrides,
  };
}

export function classifyRole(node: Record<string, unknown>): GraphRole {
  const hay = [node.role, node.kind, node.type, node.category, node.name, node.label, node.engine, node.id]
    .filter((value) => typeof value === 'string')
    .join(' ');
  for (const [role, pattern] of ROLE_PATTERNS) {
    if (pattern.test(hay)) return role;
  }
  return 'other';
}

export function classifyEdgeKind(edge: Record<string, unknown>): EdgeKind {
  const hay = [edge.kind, edge.type, edge.label, edge.relation, edge.semantic]
    .filter((value) => typeof value === 'string')
    .join(' ');
  if (/declared|depend/i.test(hay)) return 'dependency';
  if (/deleg|assign|dispatch|route/i.test(hay)) return 'delegation';
  if (/synth|aggregat|merge|assemble|result|response/i.test(hay)) return 'synthesis';
  if (/memory|context|read|write|knowledge/i.test(hay)) return 'memory';
  if (/tool|integration|access|invoke|call/i.test(hay)) return 'tool';
  // Topology edges carry no semantic field; their meaning is declared dependency.
  return 'dependency';
}

export function normalizeStatus(raw: unknown): { status: string; variant: StatusVariant; rawStatus: string | null } {
  const rawStatus = asString(raw);
  if (!rawStatus) return { status: 'unknown', variant: 'default', rawStatus: null };
  const token = rawStatus.toLowerCase();
  if (HEALTHY_STATUS.has(token)) return { status: 'healthy', variant: 'success', rawStatus };
  if (WARNING_STATUS.has(token)) {
    return { status: token === 'stopped' ? 'degraded' : token, variant: 'warning', rawStatus };
  }
  if (ERROR_STATUS.has(token)) return { status: 'offline', variant: 'error', rawStatus };
  return { status: token, variant: 'default', rawStatus };
}

function parseNode(raw: unknown): { node: GraphNode | null; issue: string | null } {
  if (typeof raw === 'string') {
    const id = raw.trim();
    if (!id) return { node: null, issue: 'empty_node_id' };
    // Legacy /meta/dependency-graph shape: ids only. Status and registration
    // are not reported, so they stay unknown/null rather than being invented.
    return {
      node: {
        id,
        label: id,
        role: classifyRole({ id }),
        status: 'unknown',
        rawStatus: null,
        statusVariant: 'default',
        runtimeRegistered: null,
        kind: null,
        dependencies: [],
        dependents: [],
      },
      issue: null,
    };
  }
  if (!isRecord(raw)) return { node: null, issue: 'node_not_object' };

  const id = asString(raw.id) ?? asString(raw.node_id) ?? asString(raw.name) ?? asString(raw.engine) ?? asString(raw.key);
  if (!id) return { node: null, issue: 'node_missing_id' };

  const label = asString(raw.label) ?? asString(raw.name) ?? asString(raw.engine) ?? id;
  const normalized = normalizeStatus(raw.status ?? raw.health ?? raw.state);
  const runtimeRegistered = typeof raw.runtime_registered === 'boolean' ? raw.runtime_registered : null;
  const kind = asString(raw.kind) ?? asString(raw.type) ?? null;

  return {
    node: {
      id,
      label,
      role: classifyRole(raw),
      status: normalized.status,
      rawStatus: normalized.rawStatus,
      statusVariant: normalized.variant,
      runtimeRegistered,
      kind,
      dependencies: asStringArray(raw.dependencies ?? raw.depends_on ?? raw.inputs),
      dependents: [],
    },
    issue: null,
  };
}

interface EdgeCandidate {
  from: string;
  to: string;
  raw: Record<string, unknown> | null;
}

function parseEdgeCandidates(rawEdges: unknown): { candidates: EdgeCandidate[]; issues: string[] } {
  const candidates: EdgeCandidate[] = [];
  const issues: string[] = [];

  if (Array.isArray(rawEdges)) {
    rawEdges.forEach((edge, index) => {
      if (!isRecord(edge)) {
        issues.push(`invalid_edge_at_${index}`);
        return;
      }
      const from = asString(edge.from) ?? asString(edge.source) ?? asString(edge.src);
      const to = asString(edge.to) ?? asString(edge.target) ?? asString(edge.dst);
      if (!from || !to) {
        issues.push(`invalid_edge_at_${index}`);
        return;
      }
      candidates.push({ from, to, raw: edge });
    });
    return { candidates, issues };
  }

  if (isRecord(rawEdges)) {
    // /api/v1/dependency-graph shape: { consumer: [provider, ...] }.
    for (const [from, dependencies] of Object.entries(rawEdges)) {
      if (Array.isArray(dependencies)) {
        dependencies.forEach((dependency, index) => {
          const to = asString(dependency);
          if (to) candidates.push({ from, to, raw: null });
          else issues.push(`invalid_edge_${from}_at_${index}`);
        });
      } else {
        const to = asString(dependencies);
        if (to) candidates.push({ from, to, raw: null });
        else issues.push(`invalid_edge_group_${from}`);
      }
    }
    return { candidates, issues };
  }

  if (rawEdges != null) issues.push('edges_not_array_or_object');
  return { candidates, issues };
}

function parseEdges(rawEdges: unknown, nodes: Map<string, GraphNode>): { edges: GraphEdge[]; issues: string[] } {
  const { candidates, issues } = parseEdgeCandidates(rawEdges);

  // If the payload omitted edges, derive them from backend-reported node
  // dependencies. This is a projection of declared data, not a new topology.
  if (candidates.length === 0 && rawEdges == null) {
    for (const node of nodes.values()) {
      for (const dependency of node.dependencies) {
        candidates.push({ from: node.id, to: dependency, raw: null });
      }
    }
  }

  const seen = new Set<string>();
  const edges: GraphEdge[] = [];
  for (const candidate of candidates) {
    const key = `${candidate.from}\u0000${candidate.to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    edges.push({
      id: `${candidate.from}->${candidate.to}`,
      from: candidate.from,
      to: candidate.to,
      kind: candidate.raw ? classifyEdgeKind(candidate.raw) : 'dependency',
      declared: true,
    });
  }
  return { edges, issues };
}

function parseDrift(raw: unknown): TopologyDrift | null {
  if (!isRecord(raw)) return null;
  const invalidDependencies: Array<[string, string]> = Array.isArray(raw.invalid_dependencies)
    ? raw.invalid_dependencies
        .filter((pair): pair is unknown[] => Array.isArray(pair) && pair.length >= 2)
        .map((pair) => [String(pair[0]), String(pair[1])])
    : [];
  const cycles: string[][] = Array.isArray(raw.cycles)
    ? raw.cycles.filter((cycle): cycle is unknown[] => Array.isArray(cycle)).map((cycle) => cycle.map(String))
    : [];
  return {
    missingRuntimeNodes: asStringArray(raw.missing_runtime_nodes),
    undeclaredRuntimeNodes: asStringArray(raw.undeclared_runtime_nodes),
    invalidDependencies,
    cycles,
  };
}

function reportedTelemetry(raw: unknown): GraphTelemetry | null {
  if (!isRecord(raw)) return null;
  const status = asString(raw.status)?.toLowerCase();
  if (status === 'available' || status === 'unavailable') {
    return { status, reason: asString(raw.reason) };
  }
  return null;
}

export function normalizeTopologyPayload(payload: unknown): NormalizedTopology {
  if (!isRecord(payload)) {
    return emptyTopology({ malformed: true, issues: ['payload_not_object'] });
  }

  const issues: string[] = [];
  const nodesField = payload.nodes;

  if (!Array.isArray(nodesField)) {
    if (payload.ok === false) {
      const reason = asString(payload.message) ?? asString(payload.detail) ?? asString(payload.reason);
      return emptyTopology({
        source: asString(payload.source),
        availability: 'unavailable',
        availabilityReason: reason ?? 'topology_provider_unavailable',
      });
    }
    return emptyTopology({ malformed: true, issues: ['nodes_not_array'] });
  }

  const nodesById = new Map<string, GraphNode>();
  nodesField.forEach((raw, index) => {
    const { node, issue } = parseNode(raw);
    if (issue) {
      issues.push(`${issue}_at_${index}`);
      return;
    }
    if (!node) return;
    if (nodesById.has(node.id)) {
      issues.push(`duplicate_node_id_${node.id}`);
      return;
    }
    nodesById.set(node.id, node);
  });

  const malformed = nodesField.length > 0 && nodesById.size === 0;
  const { edges, issues: edgeIssues } = parseEdges(payload.edges ?? payload.links ?? payload.dependencies, nodesById);
  issues.push(...edgeIssues);

  // Attach declared relations from the backend edges. Reported node
  // dependencies remain included so a payload that only carries one of the two
  // representations still yields useful details.
  for (const node of nodesById.values()) {
    const dependencies = new Set(node.dependencies);
    const dependents = new Set<string>();
    for (const edge of edges) {
      if (edge.from === node.id) dependencies.add(edge.to);
      if (edge.to === node.id) dependents.add(edge.from);
    }
    node.dependencies = [...dependencies];
    node.dependents = [...dependents];
  }

  const nodes = [...nodesById.values()];
  const observed = nodes.some((node) => node.rawStatus !== null && node.rawStatus.toLowerCase() !== 'unknown');
  const telemetry = reportedTelemetry(payload.telemetry)
    ?? (observed
      ? { status: 'available' as const, reason: null }
      : { status: 'unavailable' as const, reason: nodes.length === 0 ? 'no_nodes' : 'no_observed_status' });

  const providerUnavailable = payload.ok === false && nodes.length === 0;
  const availabilityReason = providerUnavailable
    ? asString(payload.message) ?? asString(payload.detail) ?? asString(payload.reason) ?? 'topology_provider_unavailable'
    : null;

  return {
    contract: TOPOLOGY_CONTRACT,
    source: asString(payload.source),
    nodes,
    edges,
    runtimeNodes: asStringArray(payload.runtime_nodes),
    drift: parseDrift(payload.drift),
    healthy: typeof payload.healthy === 'boolean' ? payload.healthy : null,
    availability: providerUnavailable ? 'unavailable' : 'available',
    availabilityReason,
    telemetry,
    malformed,
    issues,
  };
}

export interface GraphViewInput {
  isLoading: boolean;
  isError: boolean;
  hasSnapshot: boolean;
  topology: NormalizedTopology | null;
}

export function deriveGraphViewState(input: GraphViewInput): GraphViewState {
  if (input.isError && !input.hasSnapshot) return 'error';
  if (!input.hasSnapshot) return 'loading';
  if (input.isError) return 'stale';
  const topology = input.topology;
  if (!topology) return 'loading';
  if (topology.malformed) return 'malformed';
  if (topology.nodes.length === 0) {
    return topology.availability === 'unavailable' ? 'unavailable' : 'empty';
  }
  return 'ready';
}

export function postureForState(state: GraphViewState, topology: NormalizedTopology | null): 'LIVE' | 'PARTIAL' | 'UNKNOWN' {
  if (state === 'ready') {
    return topology?.telemetry.status === 'available' ? 'LIVE' : 'PARTIAL';
  }
  if (state === 'empty' || state === 'stale') return 'PARTIAL';
  return 'UNKNOWN';
}
