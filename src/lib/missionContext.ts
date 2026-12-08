import type { CommandCenterSituation, CommandCenterSource } from './commandCenter';
import { classifyFreshness, type FreshnessState } from './frontendResilience';

/**
 * Authoritative mission context shared by the Mission Timeline, the Director
 * context panel and the mission/organism graph. Every projection below reads
 * the same backend payloads; none of them maintains a second mission state.
 *
 * A source state is a statement about observation, not health:
 * - OBSERVED   the source responded with records; this is not a health claim
 * - EMPTY      the source responded successfully with zero records
 * - STALE      records exist but the observation is outside the freshness budget
 * - UNAVAILABLE the source is not exposed or not bound in this environment
 * - ERROR      the source read failed
 * - LOADING    a read is in progress; nothing is asserted yet
 * - UNKNOWN    no observation has been supplied
 */

export type MissionSourceState =
  | 'LOADING'
  | 'OBSERVED'
  | 'EMPTY'
  | 'STALE'
  | 'UNAVAILABLE'
  | 'ERROR'
  | 'UNKNOWN';

export interface MissionTimelineEvent {
  /**
   * Authoritative identifier supplied by the backend, or null when the backend
   * supplied none. UI-generated placeholders must never appear here.
   */
  id: string | null;
  /** Stable, non-authoritative key used only for React rendering and sorting. */
  renderKey: string;
  at: string | null;
  atMs: number | null;
  kind: string;
  title: string;
  detail: string | null;
  status: string | null;
  lifecycle: string | null;
  origin: 'SITUATION' | 'EXECUTION' | 'DIRECTOR';
  sourcePath: string | null;
  evidence: Record<string, unknown>;
  evidenceLinks: string[];
  commandId?: string;
  transactionId?: string;
  correlationId?: string;
}

export interface MissionSourceEvidence {
  id: string;
  label: string;
  state: MissionSourceState;
  detail: string;
  path: string | null;
  observedAt: string | null;
  recordCount: number | null;
  freshness: FreshnessState | 'not_applicable';
}

export interface MissionGraphNode {
  id: string | null;
  label: string;
  status: string | null;
  capability: string | null;
  priority: number | null;
  impact: number | null;
  recoveryPolicy: string | null;
}

export interface MissionGraphEdge {
  prerequisite: string | null;
  dependent: string | null;
  resolved: boolean | null;
}

export interface MissionGraphProjection {
  state: MissionSourceState;
  detail: string;
  path: string;
  version: string | null;
  storageScope: string | null;
  observedAt: string | null;
  freshness: FreshnessState | 'not_applicable';
  nodes: MissionGraphNode[];
  edges: MissionGraphEdge[];
  unresolvedEdges: number;
}

export interface MissionIdentity {
  missionId: string | null;
  status: string | null;
  phase: string | null;
  planId: string | null;
  version: string | null;
  state: MissionSourceState;
  detail: string;
  provenance: string;
  observedAt: string | null;
  /** Number of mission rows returned by the authoritative index, when observed. */
  missionCount: number | null;
  /** True when multiple missions were returned without a current/selected marker. */
  selectionRequired: boolean;
}

export interface MissionConversationContract {
  state: 'UNAVAILABLE';
  detail: string;
  path: string;
  requiredContract: string[];
}

export interface MissionContext {
  workspaceId: string | null;
  generatedAt: string | null;
  identity: MissionIdentity;
  sources: MissionSourceEvidence[];
  timelineSources: MissionSourceEvidence[];
  events: MissionTimelineEvent[];
  graph: MissionGraphProjection;
  conversation: MissionConversationContract;
}

export interface MissionContextInput {
  situation?: CommandCenterSituation;
  situationLoading?: boolean;
  situationError?: string | null;
  directorTasks?: unknown;
  directorTasksLoading?: boolean;
  directorTasksError?: string | null;
  missions?: unknown;
  missionsLoading?: boolean;
  missionsError?: string | null;
  missionGraph?: unknown;
  missionGraphLoading?: boolean;
  missionGraphError?: string | null;
  now?: number;
  staleAfterMs?: number;
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function scalarText(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return text(value);
}

function rows(value: unknown, keys: string[]): unknown[] {
  if (Array.isArray(value)) return value;
  const data = record(value);
  if (!data) return [];
  for (const key of keys) if (Array.isArray(data[key])) return data[key] as unknown[];
  return [];
}

function firstText(data: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = text(data[key]);
    if (value) return value;
  }
  return null;
}

function timestamp(value: unknown): string | null {
  const direct = text(value);
  if (direct) return direct;
  if (typeof value === 'number' && Number.isFinite(value)) {
    const millis = value > 0 && value < 100_000_000_000 ? value * 1000 : value;
    return Number.isFinite(millis) ? new Date(millis).toISOString() : null;
  }
  return null;
}

function firstTimestamp(data: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = timestamp(data[key]);
    if (value) return value;
  }
  return null;
}

function observedAtFrom(payload: Record<string, unknown>): string | null {
  for (const level of [payload, record(payload.data), record(payload.meta)].filter(Boolean) as Record<string, unknown>[]) {
    const value = firstTimestamp(level, ['observedAt', 'observed_at', 'generatedAt', 'generated_at', 'updatedAt', 'updated_at', 'timestamp', 'ts']);
    if (value) return value;
  }
  return null;
}

function primitiveEntries(data: Record<string, unknown>, limit = 10): Array<[string, string]> {
  return Object.entries(data)
    .filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value))
    .slice(0, limit)
    .map(([key, value]) => [key, String(value)]);
}

function evidenceLinks(data: Record<string, unknown>): string[] {
  const links: string[] = [];
  for (const key of ['evidence_url', 'evidenceUrl', 'url', 'link', 'href']) {
    const value = text(data[key]);
    if (value && /^https?:\/\//i.test(value) && !links.includes(value)) links.push(value);
  }
  return links.slice(0, 3);
}

/** A timestamp is usable only when it is non-empty and parses to a finite instant. */
export function parseMissionTimestamp(value: string | null): number | null {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function freshnessOf(observedAt: string | null, now: number, staleAfterMs?: number): FreshnessState {
  const parsed = parseMissionTimestamp(observedAt);
  if (parsed === null) return 'unknown';
  return staleAfterMs === undefined ? classifyFreshness(parsed, now) : classifyFreshness(parsed, now, staleAfterMs);
}

function stateFromFreshness(freshness: FreshnessState, hasRows: boolean): MissionSourceState {
  if (!hasRows) return freshness === 'stale' ? 'STALE' : 'EMPTY';
  return freshness === 'stale' ? 'STALE' : 'OBSERVED';
}

function freshnessDetail(freshness: FreshnessState): string {
  if (freshness === 'stale') return ' The observation is older than the existing freshness budget, so this is not current.';
  if (freshness === 'unknown') return ' No valid observation time was supplied, so freshness is unverified.';
  return '';
}

interface SourceProjection {
  state: MissionSourceState;
  detail: string;
  path: string | null;
  observedAt: string | null;
  recordCount: number | null;
  freshness: FreshnessState | 'not_applicable';
  rows: unknown[];
}

function querySource(
  value: unknown,
  loading: boolean,
  error: string | null | undefined,
  keys: string[],
  label: string,
  path: string,
  now: number,
  staleAfterMs?: number,
): SourceProjection {
  if (loading) {
    return { state: 'LOADING', detail: `${label} is being read. No records or health are asserted while loading.`, path, observedAt: null, recordCount: null, freshness: 'not_applicable', rows: [] };
  }
  if (error) {
    return { state: 'ERROR', detail: `${label} read failed: ${error}`, path, observedAt: null, recordCount: null, freshness: 'not_applicable', rows: [] };
  }
  if (value === undefined || value === null) {
    return { state: 'UNKNOWN', detail: `${label} has not been observed.`, path, observedAt: null, recordCount: null, freshness: 'not_applicable', rows: [] };
  }
  const data = record(value) ?? {};
  const list = rows(value, keys);
  const observedAt = observedAtFrom(data);
  const freshness = freshnessOf(observedAt, now, staleAfterMs);
  const state = stateFromFreshness(freshness, list.length > 0);
  const detail = list.length
    ? `${list.length} record(s) observed from ${label}.${freshnessDetail(freshness)}`
    : `${label} responded successfully with zero records.${freshnessDetail(freshness)}`;
  return { state, detail, path, observedAt, recordCount: list.length, freshness, rows: list };
}

function situationSource(
  source: CommandCenterSource | undefined,
  missingDetail: string,
  keys: string[],
  loading: boolean,
  queryError: string | null | undefined,
  now: number,
  staleAfterMs?: number,
): SourceProjection {
  if (loading) {
    return { state: 'LOADING', detail: 'The command-center situation is being read. No mission records are asserted while loading.', path: source?.path ?? null, observedAt: null, recordCount: null, freshness: 'not_applicable', rows: [] };
  }
  if (queryError) {
    return { state: 'ERROR', detail: `The command-center situation read failed: ${queryError}`, path: source?.path ?? null, observedAt: null, recordCount: null, freshness: 'not_applicable', rows: [] };
  }
  if (!source) {
    return { state: 'UNKNOWN', detail: missingDetail, path: null, observedAt: null, recordCount: null, freshness: 'not_applicable', rows: [] };
  }
  const path = source.path ?? null;
  const observedAt = source.observedAt ?? null;
  if (source.ok !== true || source.dataClass === 'UNAVAILABLE') {
    const detail = source.error
      ? `Source reported an error: ${source.error}`
      : `Source is unavailable (ok=${String(source.ok)}, dataClass=${String(source.dataClass || 'UNKNOWN')}).`;
    return { state: source.error ? 'ERROR' : 'UNAVAILABLE', detail, path, observedAt, recordCount: null, freshness: 'not_applicable', rows: [] };
  }
  const list = rows(source.data, keys);
  const freshness = freshnessOf(observedAt, now, staleAfterMs);
  const state = stateFromFreshness(freshness, list.length > 0);
  const detail = list.length
    ? `${list.length} record(s) observed from this source.${freshnessDetail(freshness)}`
    : `Source responded successfully with zero records.${freshnessDetail(freshness)}`;
  return { state, detail, path, observedAt, recordCount: list.length, freshness, rows: list };
}

function mapSituationEvents(situation: CommandCenterSituation | undefined, eventSource: SourceProjection, executionSource: SourceProjection): MissionTimelineEvent[] {
  if (!situation) return [];
  const events = eventSource.rows.map((value, index) => {
    const data = record(value) ?? { value };
    const kind = firstText(data, ['type', 'event_type', 'event_name', 'name', 'kind']) ?? 'EVENT';
    const at = firstTimestamp(data, ['timestamp', 'created_at', 'createdAt', 'observedAt', 'observed_at', 'occurredAt', 'occurred_at']);
    return {
      id: text(data.id) ?? text(data.event_id) ?? null,
      renderKey: `${kind}-${index}`,
      at,
      atMs: parseMissionTimestamp(at),
      kind,
      title: firstText(data, ['summary', 'message', 'description', 'title']) ?? kind,
      detail: firstText(data, ['detail', 'description', 'summary', 'message']),
      status: firstText(data, ['status', 'state', 'outcome']),
      lifecycle: firstText(data, ['lifecycle', 'phase', 'stage']),
      origin: 'SITUATION' as const,
      sourcePath: eventSource.path,
      evidence: data,
      evidenceLinks: evidenceLinks(data),
      commandId: firstText(data, ['commandId', 'command_id']) ?? undefined,
      transactionId: firstText(data, ['transactionId', 'transaction_id']) ?? undefined,
      correlationId: firstText(data, ['correlationId', 'correlation_id']) ?? undefined,
    };
  });
  const transactions = executionSource.rows.map((value, index) => {
    const data = record(value) ?? { value };
    const commandId = firstText(data, ['commandId', 'command_id', 'command']);
    const kind = commandId ? `COMMAND ${commandId}` : 'EXECUTION';
    const at = firstTimestamp(data, ['updatedAt', 'updated_at', 'createdAt', 'created_at', 'timestamp', 'observedAt', 'observed_at']);
    return {
      id: text(data.transactionId) ?? text(data.transaction_id) ?? text(data.id) ?? null,
      renderKey: `execution-${index}`,
      at,
      atMs: parseMissionTimestamp(at),
      kind,
      title: firstText(data, ['summary', 'description', 'message']) ?? kind,
      detail: firstText(data, ['detail', 'description', 'summary', 'message']),
      status: firstText(data, ['phase', 'status', 'state', 'verification']),
      lifecycle: firstText(data, ['lifecycle', 'phase', 'stage']),
      origin: 'EXECUTION' as const,
      sourcePath: executionSource.path,
      evidence: data,
      evidenceLinks: evidenceLinks(data),
      commandId: commandId ?? undefined,
      transactionId: firstText(data, ['transactionId', 'transaction_id']) ?? undefined,
      correlationId: firstText(data, ['correlationId', 'correlation_id']) ?? undefined,
    };
  });
  return [...events, ...transactions];
}

function mapDirectorTasks(value: unknown): MissionTimelineEvent[] {
  return rows(value, ['tasks', 'items', 'results']).map((task, index) => {
    const data = record(task) ?? { value: task };
    const title = firstText(data, ['title', 'objective', 'name', 'description']) ?? 'Director task';
    const at = firstTimestamp(data, ['updatedAt', 'updated_at', 'createdAt', 'created_at', 'timestamp', 'observedAt', 'observed_at']);
    return {
      id: text(data.id) ?? text(data.task_id) ?? text(data.taskId) ?? null,
      renderKey: `director-task-${index}`,
      at,
      atMs: parseMissionTimestamp(at),
      kind: 'DIRECTOR TASK',
      title,
      detail: firstText(data, ['objective', 'description', 'summary', 'detail']),
      status: firstText(data, ['status', 'state', 'phase']),
      lifecycle: firstText(data, ['lifecycle', 'phase', 'stage']),
      origin: 'DIRECTOR' as const,
      sourcePath: 'director/tasks',
      evidence: data,
      evidenceLinks: evidenceLinks(data),
      commandId: firstText(data, ['commandId', 'command_id']) ?? undefined,
      transactionId: firstText(data, ['transactionId', 'transaction_id']) ?? undefined,
      correlationId: firstText(data, ['correlationId', 'correlation_id']) ?? undefined,
    };
  });
}

function directorTaskSource(value: unknown, loading: boolean, error: string | null | undefined, now: number, staleAfterMs?: number): SourceProjection {
  if (loading) {
    return { state: 'LOADING', detail: 'Director tasks are being read. No task records are asserted while loading.', path: 'director/tasks', observedAt: null, recordCount: null, freshness: 'not_applicable', rows: [] };
  }
  if (error) {
    return { state: 'ERROR', detail: `Director task feed unavailable: ${error}`, path: 'director/tasks', observedAt: null, recordCount: null, freshness: 'not_applicable', rows: [] };
  }
  if (value === undefined || value === null) {
    return { state: 'UNKNOWN', detail: 'The Director task feed has not been observed.', path: 'director/tasks', observedAt: null, recordCount: null, freshness: 'not_applicable', rows: [] };
  }
  const data = record(value) ?? {};
  const list = rows(value, ['tasks', 'items', 'results']);
  const observedAt = observedAtFrom(data);
  const freshness = freshnessOf(observedAt, now, staleAfterMs);
  const state = stateFromFreshness(freshness, list.length > 0);
  const detail = list.length
    ? `${list.length} Director task record(s) observed.${freshnessDetail(freshness)}`
    : `Director task feed responded successfully with zero records.${freshnessDetail(freshness)}`;
  return { state, detail, path: 'director/tasks', observedAt, recordCount: list.length, freshness, rows: list };
}

function projectMissionGraph(value: unknown, loading: boolean, error: string | null | undefined, now: number, staleAfterMs?: number): MissionGraphProjection {
  const path = 'director/missions/graph';
  const base = { path, version: null, storageScope: null, observedAt: null, freshness: 'not_applicable' as const, nodes: [] as MissionGraphNode[], edges: [] as MissionGraphEdge[], unresolvedEdges: 0 };
  if (loading) return { ...base, state: 'LOADING', detail: 'The authoritative mission graph is being read. No topology is asserted while loading.' };
  if (error) return { ...base, state: 'ERROR', detail: `Mission graph read failed: ${error}` };
  if (value === undefined || value === null) return { ...base, state: 'UNKNOWN', detail: 'The authoritative mission graph has not been observed.' };
  const data = record(value);
  if (!data) return { ...base, state: 'UNAVAILABLE', detail: 'The mission graph payload is not a recognised object. No topology is inferred.' };
  const rawNodes = Array.isArray(data.nodes) ? data.nodes : null;
  const rawEdges = Array.isArray(data.edges) ? data.edges : null;
  if (rawNodes === null || rawEdges === null) {
    return { ...base, state: 'UNAVAILABLE', detail: 'The backend did not return recognised nodes and edges. No dependency structure is inferred.' };
  }
  const nodes: MissionGraphNode[] = rawNodes.map((node) => {
    const item = record(node) ?? {};
    return {
      id: firstText(item, ['task_id', 'taskId', 'id']),
      label: firstText(item, ['description', 'capability', 'title']) ?? 'Task',
      status: firstText(item, ['status', 'state']),
      capability: firstText(item, ['capability']),
      priority: typeof item.mission_priority === 'number' ? item.mission_priority : null,
      impact: typeof item.impact_score === 'number' ? item.impact_score : null,
      recoveryPolicy: firstText(item, ['recovery_policy']),
    };
  });
  const edges: MissionGraphEdge[] = rawEdges.map((edge) => {
    const item = record(edge) ?? {};
    return {
      prerequisite: firstText(item, ['prerequisite', 'from']),
      dependent: firstText(item, ['dependent', 'to']),
      resolved: typeof item.resolved === 'boolean' ? item.resolved : null,
    };
  });
  const observedAt = observedAtFrom(data);
  const freshness = freshnessOf(observedAt, now, staleAfterMs);
  const state = stateFromFreshness(freshness, nodes.length > 0 || edges.length > 0);
  const detail = nodes.length || edges.length
    ? `${nodes.length} task node(s) and ${edges.length} dependency edge(s) observed.${freshnessDetail(freshness)}`
    : `The authoritative mission graph responded successfully with zero nodes and zero edges.${freshnessDetail(freshness)}`;
  return {
    state,
    detail,
    path,
    version: scalarText(data.version),
    storageScope: firstText(data, ['storage_scope', 'storageScope']),
    observedAt,
    freshness,
    nodes,
    edges,
    unresolvedEdges: edges.filter((edge) => edge.resolved === false).length,
  };
}

const CURRENT_MISSION_MARKERS = ['current', 'is_current', 'isCurrent', 'selected', 'is_selected', 'isSelected', 'active_mission', 'activeMission'];

function isMarkedCurrentMission(row: Record<string, unknown>): boolean {
  return CURRENT_MISSION_MARKERS.some((key) => row[key] === true);
}

function deriveIdentity(missions: unknown, source: SourceProjection): MissionIdentity {
  const list = rows(missions, ['missions', 'items', 'results']);
  const observedAt = source.observedAt;
  const missionCount = missions === undefined || missions === null ? null : list.length;
  const base = {
    state: source.state,
    provenance: 'GET /director/missions',
    observedAt,
    missionCount,
    selectionRequired: false,
  };

  if (!list.length) {
    return {
      ...base,
      missionId: null,
      status: null,
      phase: null,
      planId: null,
      version: null,
      detail: source.state === 'EMPTY'
        ? 'The authoritative mission index responded with zero missions. No mission identity is asserted.'
        : 'No mission identity was supplied by the authoritative mission index.',
    };
  }

  const records = list
    .map((value) => record(value))
    .filter((value): value is Record<string, unknown> => value !== null);
  const marked = records.filter(isMarkedCurrentMission);

  if (marked.length > 1) {
    return {
      ...base,
      missionId: null,
      status: null,
      phase: null,
      planId: null,
      version: null,
      selectionRequired: true,
      detail: `MISSION SELECTION REQUIRED — ${records.length} missions were returned and ${marked.length} claim to be current. No mission identity is asserted.`,
    };
  }

  let selected: Record<string, unknown>;
  let detail: string;
  if (marked.length === 1) {
    selected = marked[0];
    detail = 'Mission identity projected from the row marked current by the authoritative mission index.';
  } else if (records.length === 1) {
    selected = records[0];
    detail = 'Mission identity projected from the only mission returned by the authoritative mission index.';
  } else {
    return {
      ...base,
      missionId: null,
      status: null,
      phase: null,
      planId: null,
      version: null,
      selectionRequired: true,
      detail: `MISSION SELECTION REQUIRED — ${records.length} missions were returned without a current marker. No mission identity is asserted; select a mission in the Director surface.`,
    };
  }

  const missionId = firstText(selected, ['mission_id', 'missionId', 'id']);
  return {
    ...base,
    missionId,
    status: firstText(selected, ['status', 'state']),
    phase: firstText(selected, ['phase', 'lifecycle']),
    planId: firstText(selected, ['plan_id', 'planId']),
    version: scalarText(selected.version),
    detail: missionId
      ? detail
      : 'The authoritative mission index returned a row without a mission identifier.',
  };
}

export interface MissionEvidenceIdentity {
  id: string | null;
  eventId: string | null;
  transactionId: string | null;
  correlationId: string | null;
  commandId: string | null;
}

/**
 * Only backend-supplied identifiers are exposed. A UI render key is never
 * promoted to an evidence identity, so a generated placeholder can never be
 * passed into investigation or evidence fields.
 */
export function missionEvidenceIdentity(event: MissionTimelineEvent): MissionEvidenceIdentity {
  return {
    id: event.id,
    eventId: event.origin === 'SITUATION' ? event.id : null,
    transactionId: event.transactionId ?? (event.origin === 'EXECUTION' ? event.id : null),
    correlationId: event.correlationId ?? null,
    commandId: event.commandId ?? null,
  };
}

export function buildMissionContext(input: MissionContextInput): MissionContext {
  const now = input.now ?? Date.now();
  const situation = input.situation;
  const eventSource = situationSource(situation?.sources?.events, 'The situation aggregate did not report an events source.', ['events', 'items', 'records', 'recent'], Boolean(input.situationLoading), input.situationError, now, input.staleAfterMs);
  const executionSource = situationSource(situation?.sources?.execution, 'The situation aggregate did not report an execution source.', ['transactions', 'commands', 'items', 'recent'], Boolean(input.situationLoading), input.situationError, now, input.staleAfterMs);
  const directorSource = directorTaskSource(input.directorTasks, Boolean(input.directorTasksLoading), input.directorTasksError, now, input.staleAfterMs);
  const missionsSource = querySource(input.missions, Boolean(input.missionsLoading), input.missionsError, ['missions', 'items', 'results'], 'the authoritative mission index', 'director/missions', now, input.staleAfterMs);
  const graph = projectMissionGraph(input.missionGraph, Boolean(input.missionGraphLoading), input.missionGraphError, now, input.staleAfterMs);

  const events = [...mapSituationEvents(situation, eventSource, executionSource), ...mapDirectorTasks(input.directorTasks)].sort((a, b) => {
    if (a.atMs !== null && b.atMs !== null) return b.atMs - a.atMs || a.renderKey.localeCompare(b.renderKey);
    if (a.atMs !== null) return -1;
    if (b.atMs !== null) return 1;
    return a.renderKey.localeCompare(b.renderKey);
  });

  const timelineSources: MissionSourceEvidence[] = [
    { id: 'events', label: 'Situation events', state: eventSource.state, detail: eventSource.detail, path: eventSource.path, observedAt: eventSource.observedAt, recordCount: eventSource.recordCount, freshness: eventSource.freshness },
    { id: 'execution', label: 'Execution ledger', state: executionSource.state, detail: executionSource.detail, path: executionSource.path, observedAt: executionSource.observedAt, recordCount: executionSource.recordCount, freshness: executionSource.freshness },
    { id: 'director', label: 'Director tasks', state: directorSource.state, detail: directorSource.detail, path: directorSource.path, observedAt: directorSource.observedAt, recordCount: directorSource.recordCount, freshness: directorSource.freshness },
  ];
  const missionSources: MissionSourceEvidence[] = [
    { id: 'missions', label: 'Mission index', state: missionsSource.state, detail: missionsSource.detail, path: missionsSource.path, observedAt: missionsSource.observedAt, recordCount: missionsSource.recordCount, freshness: missionsSource.freshness },
    { id: 'graph', label: 'Mission graph', state: graph.state, detail: graph.detail, path: graph.path, observedAt: graph.observedAt, recordCount: graph.nodes.length, freshness: graph.freshness },
  ];

  return {
    workspaceId: situation?.workspaceId ?? null,
    generatedAt: situation?.generatedAt ?? null,
    identity: deriveIdentity(input.missions, missionsSource),
    sources: [...timelineSources, ...missionSources],
    timelineSources,
    events,
    graph,
    conversation: {
      state: 'UNAVAILABLE',
      detail: 'No read-only Director conversation transcript contract is registered in this build. The link opens the authoritative Director surface; no transcript or mission state is fabricated here.',
      path: 'director/conversations/:id/messages',
      requiredContract: [
        'GET /director/conversations/{conversation_id}/messages',
        'Workspace-scoped authorization with read-only semantics',
        'Message fields: message_id, mission_id, role, content, created_at, provenance',
      ],
    },
  };
}

// Green is reserved for verified healthy outcomes. Completed or active work is
// activity, not proof of health, so it stays cyan.
const POSITIVE_STATUS = new Set(['verified', 'healthy']);
const INFO_STATUS = new Set([
  'completed', 'complete', 'success', 'succeeded', 'approved', 'active', 'ready',
  'ok', 'operational', 'nominal', 'online', 'up', 'done', 'resolved',
]);
const NEGATIVE_STATUS = new Set([
  'failed', 'failure', 'error', 'denied', 'blocked', 'critical', 'unhealthy', 'inactive',
  'not_completed', 'not_complete', 'incomplete', 'cancelled', 'canceled', 'aborted',
  'rejected', 'revoked', 'timeout', 'unavailable', 'down', 'offline', 'expired',
]);
const WARNING_STATUS = new Set([
  'pending', 'queued', 'executing', 'verifying', 'uncertain', 'awaiting', 'awaiting_approval',
  'approval', 'in_progress', 'running', 'started', 'processing', 'degraded', 'warning',
  'warn', 'partial', 'stale', 'retry_pending',
]);

function normalizeStatus(status: string | null): string {
  return String(status ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

/**
 * Exact token mapping. Substring checks are unsafe here: "unhealthy" contains
 * "healthy", "inactive" contains "active", and "not completed" contains
 * "completed". Unknown or negative values must never become green by accident.
 */
export function statusTone(status: string | null): string {
  const key = normalizeStatus(status);
  if (!key) return 'border-slate-600/40 bg-slate-500/[0.05] text-slate-300';
  if (NEGATIVE_STATUS.has(key)) return 'border-rose-400/25 bg-rose-400/[0.05] text-rose-200';
  if (POSITIVE_STATUS.has(key)) return 'border-emerald-400/25 bg-emerald-400/[0.05] text-emerald-200';
  if (INFO_STATUS.has(key)) return 'border-cyan-400/25 bg-cyan-400/[0.05] text-cyan-200';
  if (WARNING_STATUS.has(key)) return 'border-amber-400/25 bg-amber-400/[0.05] text-amber-200';
  return 'border-slate-600/40 bg-slate-500/[0.05] text-slate-300';
}

/**
 * Source observation tones. Green is reserved for verified positive outcomes.
 * OBSERVED means records were returned, not that the organism is healthy.
 */
export function missionSourceTone(state: MissionSourceState): string {
  if (state === 'OBSERVED') return 'border-cyan-400/25 bg-cyan-400/[0.05] text-cyan-200';
  if (state === 'EMPTY') return 'border-slate-600/40 bg-slate-500/[0.05] text-slate-300';
  if (state === 'LOADING') return 'border-cyan-400/20 bg-cyan-400/[0.035] text-cyan-200';
  if (state === 'STALE') return 'border-amber-400/25 bg-amber-400/[0.05] text-amber-200';
  if (state === 'UNAVAILABLE' || state === 'ERROR') return 'border-rose-400/25 bg-rose-400/[0.05] text-rose-200';
  return 'border-slate-600/40 bg-slate-500/[0.05] text-slate-300';
}

export function missionSourceLabel(state: MissionSourceState): string {
  if (state === 'OBSERVED') return 'OBSERVED';
  if (state === 'EMPTY') return 'EMPTY';
  if (state === 'LOADING') return 'LOADING';
  if (state === 'STALE') return 'STALE';
  if (state === 'UNAVAILABLE') return 'UNAVAILABLE';
  if (state === 'ERROR') return 'ERROR';
  return 'UNKNOWN';
}

export { primitiveEntries, evidenceLinks };
