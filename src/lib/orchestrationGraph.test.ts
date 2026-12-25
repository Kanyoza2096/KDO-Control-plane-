import { describe, it, expect } from 'vitest';
import {
  classifyEdgeKind,
  classifyRole,
  deriveGraphViewState,
  normalizeStatus,
  normalizeTopologyPayload,
  postureForState,
} from './orchestrationGraph';

const topologyPayload = {
  source: 'canonical_engine_topology',
  nodes: [
    { id: 'director', name: 'director', label: 'director', kind: 'engine', status: 'nominal', runtime_registered: true },
    { id: 'event_bus', name: 'event_bus', label: 'event_bus', kind: 'engine', status: 'unknown', runtime_registered: false },
    { id: 'supabase', name: 'supabase', label: 'supabase', kind: 'engine', status: 'degraded', runtime_registered: true },
  ],
  edges: [
    { from: 'director', to: 'event_bus' },
    { from: 'director', to: 'supabase' },
  ],
  runtime_nodes: ['director', 'supabase'],
  drift: {
    missing_runtime_nodes: ['event_bus'],
    undeclared_runtime_nodes: [],
    invalid_dependencies: [],
    cycles: [],
  },
  healthy: false,
};

describe('normalizeTopologyPayload', () => {
  it('maps backend nodes and edges without inventing fields', () => {
    const topology = normalizeTopologyPayload(topologyPayload);

    expect(topology.malformed).toBe(false);
    expect(topology.availability).toBe('available');
    expect(topology.source).toBe('canonical_engine_topology');
    expect(topology.nodes).toHaveLength(3);
    expect(topology.edges).toHaveLength(2);

    const director = topology.nodes.find((node) => node.id === 'director');
    expect(director).toMatchObject({
      label: 'director',
      role: 'control',
      status: 'healthy',
      rawStatus: 'nominal',
      statusVariant: 'success',
      runtimeRegistered: true,
      kind: 'engine',
    });
    expect(director?.dependencies).toEqual(['event_bus', 'supabase']);

    const eventBus = topology.nodes.find((node) => node.id === 'event_bus');
    expect(eventBus).toMatchObject({
      role: 'tool',
      status: 'unknown',
      runtimeRegistered: false,
    });
    expect(eventBus?.dependents).toEqual(['director']);

    const supabase = topology.nodes.find((node) => node.id === 'supabase');
    expect(supabase).toMatchObject({ role: 'memory', status: 'degraded', statusVariant: 'warning' });

    expect(topology.edges[0]).toMatchObject({ from: 'director', to: 'event_bus', kind: 'dependency', declared: true });
    expect(topology.runtimeNodes).toEqual(['director', 'supabase']);
    expect(topology.drift?.missingRuntimeNodes).toEqual(['event_bus']);
    expect(topology.healthy).toBe(false);
    expect(topology.telemetry.status).toBe('available');
  });

  it('accepts the legacy engine-id node shape without fabricating status', () => {
    const topology = normalizeTopologyPayload({
      ok: true,
      nodes: ['guardian', 'director'],
      edges: [{ from: 'guardian', to: 'director' }],
    });

    expect(topology.nodes).toHaveLength(2);
    expect(topology.nodes[0]).toMatchObject({
      id: 'guardian',
      label: 'guardian',
      status: 'unknown',
      rawStatus: null,
      runtimeRegistered: null,
    });
    expect(topology.telemetry.status).toBe('unavailable');
    expect(topology.edges).toHaveLength(1);
  });

  it('derives edges from backend-reported node dependencies when edges are absent', () => {
    const topology = normalizeTopologyPayload({
      nodes: [{ id: 'director', dependencies: ['event_bus', 'supabase'] }],
    });

    expect(topology.edges.map((edge) => `${edge.from}->${edge.to}`)).toEqual([
      'director->event_bus',
      'director->supabase',
    ]);
    expect(topology.nodes[0].dependencies).toEqual(['event_bus', 'supabase']);
  });

  it('accepts a dependency map edge shape', () => {
    const topology = normalizeTopologyPayload({
      nodes: [{ id: 'director' }, { id: 'event_bus' }],
      edges: { director: ['event_bus'] },
    });

    expect(topology.edges).toEqual([
      { id: 'director->event_bus', from: 'director', to: 'event_bus', kind: 'dependency', declared: true },
    ]);
  });

  it('reports an authoritative empty graph without turning it into a failure', () => {
    const topology = normalizeTopologyPayload({
      source: 'canonical_engine_topology',
      nodes: [],
      edges: [],
      runtime_nodes: [],
    });

    expect(topology.malformed).toBe(false);
    expect(topology.availability).toBe('available');
    expect(topology.nodes).toHaveLength(0);
    expect(deriveGraphViewState({ isLoading: false, isError: false, hasSnapshot: true, topology })).toBe('empty');
  });

  it('distinguishes an unavailable topology provider from an empty graph', () => {
    const topology = normalizeTopologyPayload({ ok: false, source: 'none', message: 'topology provider unavailable' });

    expect(topology.availability).toBe('unavailable');
    expect(topology.availabilityReason).toBe('topology provider unavailable');
    expect(deriveGraphViewState({ isLoading: false, isError: false, hasSnapshot: true, topology })).toBe('unavailable');
  });

  it('does not treat an ok:false empty payload as an authoritative empty graph', () => {
    const topology = normalizeTopologyPayload({ ok: false, nodes: [], edges: [], message: 'provider unavailable' });

    expect(topology.availability).toBe('unavailable');
    expect(deriveGraphViewState({ isLoading: false, isError: false, hasSnapshot: true, topology })).toBe('unavailable');
  });

  it('flags malformed payloads instead of drawing a partial graph', () => {
    for (const payload of [null, 'not-json', [], { nodes: 'nope' }, { nodes: [1, 2, 3] }]) {
      const topology = normalizeTopologyPayload(payload);
      expect(topology.malformed).toBe(true);
      expect(topology.nodes).toHaveLength(0);
      expect(deriveGraphViewState({ isLoading: false, isError: false, hasSnapshot: true, topology })).toBe('malformed');
    }
  });

  it('keeps valid nodes while recording malformed edge entries', () => {
    const topology = normalizeTopologyPayload({
      nodes: [{ id: 'director' }],
      edges: [{ from: 'director' }, 'bad-edge'],
    });

    expect(topology.malformed).toBe(false);
    expect(topology.nodes).toHaveLength(1);
    expect(topology.edges).toHaveLength(0);
    expect(topology.issues).toEqual(['invalid_edge_at_0', 'invalid_edge_at_1']);
  });
});

describe('deriveGraphViewState', () => {
  it('reports request failure separately from an empty graph', () => {
    expect(
      deriveGraphViewState({ isLoading: false, isError: true, hasSnapshot: false, topology: null })
    ).toBe('error');
  });

  it('keeps a stale snapshot visible when a refresh fails', () => {
    const topology = normalizeTopologyPayload(topologyPayload);
    expect(
      deriveGraphViewState({ isLoading: false, isError: true, hasSnapshot: true, topology })
    ).toBe('stale');
    expect(postureForState('stale', topology)).toBe('PARTIAL');
  });

  it('reports loading before the first snapshot', () => {
    expect(
      deriveGraphViewState({ isLoading: true, isError: false, hasSnapshot: false, topology: null })
    ).toBe('loading');
  });

  it('reports ready only for a non-empty valid graph', () => {
    const topology = normalizeTopologyPayload(topologyPayload);
    expect(
      deriveGraphViewState({ isLoading: false, isError: false, hasSnapshot: true, topology })
    ).toBe('ready');
    expect(postureForState('ready', topology)).toBe('LIVE');
  });

  it('marks a ready graph with no observed health as PARTIAL', () => {
    const topology = normalizeTopologyPayload({ nodes: [{ id: 'director' }] });
    expect(topology.telemetry.status).toBe('unavailable');
    expect(postureForState('ready', topology)).toBe('PARTIAL');
  });
});

describe('classification helpers', () => {
  it('normalizes only known health aliases', () => {
    expect(normalizeStatus('nominal')).toMatchObject({ status: 'healthy', variant: 'success' });
    expect(normalizeStatus('stopped')).toMatchObject({ status: 'degraded', variant: 'warning' });
    expect(normalizeStatus('offline')).toMatchObject({ status: 'offline', variant: 'error' });
    expect(normalizeStatus(null)).toMatchObject({ status: 'unknown', rawStatus: null });
  });

  it('classifies canonical engine names into stable display roles', () => {
    expect(classifyRole({ id: 'meta_engine' })).toBe('control');
    expect(classifyRole({ id: 'supabase' })).toBe('memory');
    expect(classifyRole({ id: 'plugin_registry' })).toBe('tool');
    expect(classifyRole({ id: 'content_engine' })).toBe('agent');
    expect(classifyRole({ id: 'card_renderer' })).toBe('output');
    expect(classifyRole({ id: 'unmapped_component' })).toBe('other');
  });

  it('treats a declared dependency edge as a dependency, not decorative semantics', () => {
    expect(classifyEdgeKind({ kind: 'declared_dependency' })).toBe('dependency');
    expect(classifyEdgeKind({})).toBe('dependency');
    expect(classifyEdgeKind({ relation: 'delegates' })).toBe('delegation');
  });
});
