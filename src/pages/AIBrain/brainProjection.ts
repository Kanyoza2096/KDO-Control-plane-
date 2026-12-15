/**
 * Pure projection helpers for the AI Brain surface.
 *
 * The page renders only what these helpers can find in a backend payload.
 * Missing collections stay null/UNKNOWN; they are never coerced to zero.
 * Static architecture metadata is labelled separately from observed data.
 */

export type Provenance =
  | 'VERIFIED'
  | 'OBSERVED'
  | 'DERIVED'
  | 'PARTIAL'
  | 'STALE'
  | 'LOADING'
  | 'ARCHITECTURE'
  | 'NOT_EXPOSED'
  | 'UNAVAILABLE'
  | 'UNKNOWN';

export const PROVENANCE_LABELS: Record<Provenance, string> = {
  VERIFIED: 'VERIFIED',
  OBSERVED: 'OBSERVED',
  DERIVED: 'DERIVED',
  PARTIAL: 'PARTIAL',
  STALE: 'STALE',
  LOADING: 'LOADING',
  ARCHITECTURE: 'ARCH ONLY',
  NOT_EXPOSED: 'NOT EXPOSED',
  UNAVAILABLE: 'UNAVAILABLE',
  UNKNOWN: 'UNKNOWN',
};

export const PROVENANCE_DESCRIPTIONS: Record<Provenance, string> = {
  VERIFIED: 'An explicit backend field or status supplied this value.',
  OBSERVED: 'Derived from records actually returned by the backend.',
  DERIVED: 'Derived from an existing backend read model; not a first-class field.',
  PARTIAL: 'Only part of the expected contract was returned.',
  STALE: 'A previous successful read is retained after a failed refresh.',
  LOADING: 'A read is in progress. No value is asserted yet.',
  ARCHITECTURE: 'Static KDO architecture metadata. This is not runtime telemetry.',
  NOT_EXPOSED: 'The current backend contract does not expose this capability.',
  UNAVAILABLE: 'The source could not be read.',
  UNKNOWN: 'The backend did not supply enough evidence to assert a value.',
};

export function provenanceLabel(state: Provenance): string {
  return PROVENANCE_LABELS[state] ?? PROVENANCE_LABELS.UNKNOWN;
}

export function provenanceDescription(state: Provenance): string {
  return PROVENANCE_DESCRIPTIONS[state] ?? PROVENANCE_DESCRIPTIONS.UNKNOWN;
}

export function isRecord(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** Unwrap common `{ data: ... }` gateway envelopes without hiding payload keys. */
export function unwrapPayload(payload: unknown): Record<string, any> {
  if (!isRecord(payload)) return {};
  const knownKeys = [
    'recent_decisions',
    'recent_proposals',
    'recent_conditions',
    'recent_events',
    'resources',
    'services',
    'provider',
    'model',
    'capabilities',
    'packs',
    'profiles',
    'ai_profiles',
    'personas',
    'items',
  ];
  if (knownKeys.some((key) => key in payload)) return payload;
  if (isRecord(payload.data)) return payload.data;
  return payload;
}

function pickString(source: Record<string, any>, keys: string[]): string | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && value.trim()) return value;
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return null;
}

function pickNumber(source: Record<string, any>, keys: string[]): number | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  }
  return null;
}

function pickBoolean(source: Record<string, any>, keys: string[]): boolean | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'boolean') return value;
    if (value === 'true') return true;
    if (value === 'false') return false;
  }
  return null;
}

const TIMESTAMP_KEYS = [
  'created_at',
  'createdAt',
  'timestamp',
  'occurred_at',
  'occurredAt',
  'observed_at',
  'observedAt',
  'updated_at',
  'updatedAt',
  'at',
  'time',
];

function pickTimestamp(source: Record<string, any>): string | null {
  return pickString(source, TIMESTAMP_KEYS);
}

function findArray(payload: unknown, keys: string[]): unknown[] | null {
  if (Array.isArray(payload)) return payload;
  if (!isRecord(payload)) return null;
  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key] as unknown[];
  }
  if (isRecord(payload.data)) return findArray(payload.data, keys);
  return null;
}

export function isoFromMs(ms: number | null | undefined): string | null {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return null;
  return new Date(ms).toISOString();
}

export function formatTimestamp(value: string | null): string {
  if (!value) return 'not supplied';
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return value;
  return new Date(parsed).toLocaleString();
}

export function resolveSourceState(input: {
  isError: boolean;
  isLoading: boolean;
  hasData: boolean;
  payloadState: Provenance;
}): Provenance {
  if (input.isError) return input.hasData ? 'STALE' : 'UNAVAILABLE';
  if (input.isLoading && !input.hasData) return 'LOADING';
  if (!input.hasData) return 'UNKNOWN';
  return input.payloadState;
}

// ─── Mind activity ────────────────────────────────────────────────────────

export type MindCategory = 'decision' | 'proposal' | 'condition' | 'event';

export const MIND_CATEGORY_LABELS: Record<MindCategory, string> = {
  decision: 'Decision',
  proposal: 'Proposal',
  condition: 'Condition',
  event: 'Mind event',
};

export interface MindEvent {
  id: string;
  channelKey: string;
  category: MindCategory;
  categoryLabel: string;
  title: string;
  detail: string;
  timestamp: string | null;
  raw: Record<string, any>;
}

export interface MindChannel {
  key: string;
  category: MindCategory;
  label: string;
  shortLabel: string;
  rows: MindEvent[];
  rowsPresent: boolean;
  explicitCount: number | null;
  count: number | null;
  countState: 'VERIFIED' | 'OBSERVED' | 'UNKNOWN';
  present: boolean;
  latestTimestamp: string | null;
  sourcePage: string | null;
  sourcePageLabel: string | null;
}

interface MindChannelDefinition {
  key: string;
  category: MindCategory;
  label: string;
  shortLabel: string;
  explicitCountKeys: string[];
  sourcePage: string | null;
  sourcePageLabel: string | null;
}

const MIND_CHANNEL_DEFINITIONS: MindChannelDefinition[] = [
  {
    key: 'recent_decisions',
    category: 'decision',
    label: 'Council decisions',
    shortLabel: 'Decisions',
    explicitCountKeys: ['decisions', 'decision', 'council_decisions'],
    sourcePage: 'council',
    sourcePageLabel: 'Council',
  },
  {
    key: 'recent_proposals',
    category: 'proposal',
    label: 'Director proposals',
    shortLabel: 'Proposals',
    explicitCountKeys: ['proposals', 'proposal', 'director_proposals'],
    sourcePage: 'director',
    sourcePageLabel: 'Director',
  },
  {
    key: 'recent_conditions',
    category: 'condition',
    label: 'Condition changes',
    shortLabel: 'Conditions',
    explicitCountKeys: ['conditions', 'condition', 'condition_events'],
    sourcePage: 'condition',
    sourcePageLabel: 'Condition Engine',
  },
];

const GENERIC_MIND_CHANNEL: MindChannelDefinition = {
  key: 'recent_events',
  category: 'event',
  label: 'Recent mind events',
  shortLabel: 'Events',
  explicitCountKeys: ['events', 'mind_events'],
  sourcePage: null,
  sourcePageLabel: null,
};

export interface MindProjection {
  channels: MindChannel[];
  events: MindEvent[];
  total: number | null;
  totalState: Provenance;
  provenance: Provenance;
  observedAt: string | null;
  presentChannels: number;
  channelCount: number;
  counts: Record<MindCategory, number | null>;
  summary: string;
}

function inferCategory(record: Record<string, any>): MindCategory {
  const raw = pickString(record, ['category', 'type', 'kind', 'event_type', 'event_name'])?.toLowerCase() ?? '';
  if (raw.includes('decision')) return 'decision';
  if (raw.includes('proposal')) return 'proposal';
  if (raw.includes('condition')) return 'condition';
  if (record.decision_id !== undefined) return 'decision';
  if (record.proposal_id !== undefined) return 'proposal';
  if (record.condition_id !== undefined) return 'condition';
  return 'event';
}

function toMindEvent(raw: unknown, category: MindCategory, label: string, index: number, channelKey: string): MindEvent {
  const record = isRecord(raw) ? raw : { value: raw };
  const inferredCategory = category === 'event' ? inferCategory(record) : category;
  const title = pickString(record, [
    'title',
    'summary',
    'event_name',
    'event_type',
    'name',
    'decision',
    'proposal',
    'condition',
    'label',
  ]) ?? `${label} record ${index + 1}`;
  const detail = pickString(record, [
    'description',
    'message',
    'reason',
    'status',
    'state',
    'detail',
    'outcome',
    'rationale',
  ]) ?? 'No additional detail was supplied by the backend.';
  const id = pickString(record, [
    'id',
    'event_id',
    'decision_id',
    'proposal_id',
    'condition_id',
    'uuid',
    'key',
  ]) ?? `${inferredCategory}-${index}`;
  return {
    id,
    channelKey,
    category: inferredCategory,
    categoryLabel: MIND_CATEGORY_LABELS[inferredCategory],
    title,
    detail,
    timestamp: pickTimestamp(record),
    raw: record,
  };
}

function latestTimestamp(rows: MindEvent[]): string | null {
  let latest: { raw: string; parsed: number } | null = null;
  for (const row of rows) {
    if (!row.timestamp) continue;
    const parsed = Date.parse(row.timestamp);
    if (!Number.isFinite(parsed)) continue;
    if (!latest || parsed > latest.parsed) latest = { raw: row.timestamp, parsed };
  }
  return latest?.raw ?? null;
}

function buildMindChannel(
  root: Record<string, any>,
  definition: MindChannelDefinition,
  counts: Record<string, any>,
): MindChannel {
  const rowsRaw = Array.isArray(root[definition.key]) ? (root[definition.key] as unknown[]) : null;
  const rowsPresent = rowsRaw !== null;
  const explicitCount = pickNumber(counts, definition.explicitCountKeys);
  const rows = rowsRaw ? rowsRaw.map((event, index) => toMindEvent(event, definition.category, definition.label, index, definition.key)) : [];
  const count = explicitCount ?? (rowsPresent ? rows.length : null);
  return {
    key: definition.key,
    category: definition.category,
    label: definition.label,
    shortLabel: definition.shortLabel,
    rows,
    rowsPresent,
    explicitCount,
    count,
    countState: explicitCount != null ? 'VERIFIED' : rowsPresent ? 'OBSERVED' : 'UNKNOWN',
    present: rowsPresent || explicitCount != null,
    latestTimestamp: latestTimestamp(rows),
    sourcePage: definition.sourcePage,
    sourcePageLabel: definition.sourcePageLabel,
  };
}

export function projectMind(payload: unknown): MindProjection {
  const root = unwrapPayload(payload);
  const counts = isRecord(root.counts) ? root.counts : {};
  const primaryChannels = MIND_CHANNEL_DEFINITIONS.map((definition) =>
    buildMindChannel(root, definition, counts),
  );
  const genericRows = Array.isArray(root.recent_events) ? (root.recent_events as unknown[]) : null;
  const hasPrimaryEvidence = primaryChannels.some((channel) => channel.present);
  const channels = !hasPrimaryEvidence && genericRows
    ? [buildMindChannel(root, GENERIC_MIND_CHANNEL, counts)]
    : primaryChannels;

  const explicitTotal = pickNumber(counts, ['total', 'events', 'mind_events'])
    ?? pickNumber(root, ['total_events', 'event_count']);
  const genericTotal = genericRows?.length ?? null;
  const presentChannels = channels.filter((channel) => channel.present).length;
  const channelCount = channels.length;

  const countedTotal = presentChannels > 0
    ? channels.reduce((sum, channel) => sum + (channel.count ?? 0), 0)
    : null;
  const total = explicitTotal ?? genericTotal ?? countedTotal;
  const totalState: Provenance = explicitTotal != null
    ? 'VERIFIED'
    : genericTotal != null
      ? 'OBSERVED'
      : presentChannels === 0
        ? 'UNKNOWN'
        : presentChannels < channelCount
          ? 'PARTIAL'
          : 'OBSERVED';

  const provenance: Provenance = presentChannels === 0
    ? 'UNKNOWN'
    : presentChannels < channelCount
      ? 'PARTIAL'
      : channels.every((channel) => channel.countState === 'VERIFIED')
        ? 'VERIFIED'
        : 'OBSERVED';

  const events = channels.flatMap((channel) => channel.rows);
  const countsByCategory: Record<MindCategory, number | null> = {
    decision: null,
    proposal: null,
    condition: null,
    event: null,
  };
  for (const channel of channels) {
    countsByCategory[channel.category] = channel.count;
  }

  const summary = presentChannels === 0
    ? 'No mind event collection was returned by GET /organism/mind.'
    : `${presentChannels} of ${channelCount} mind channels present; ${events.length} event rows returned.`;

  return {
    channels,
    events,
    total,
    totalState,
    provenance,
    observedAt: pickTimestamp(root),
    presentChannels,
    channelCount,
    counts: countsByCategory,
    summary,
  };
}

export function findMindChannel(mind: MindProjection, category: MindCategory): MindChannel | null {
  return mind.channels.find((channel) => channel.category === category) ?? null;
}

export function filterMindEvents(
  events: MindEvent[],
  query: string,
  category: MindCategory | 'all',
): MindEvent[] {
  const needle = query.trim().toLowerCase();
  return events.filter((event) => {
    if (category !== 'all' && event.category !== category) return false;
    if (!needle) return true;
    return [event.title, event.detail, event.categoryLabel, event.timestamp, event.id]
      .some((value) => String(value ?? '').toLowerCase().includes(needle));
  });
}

export const MIND_SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'title', label: 'Title A–Z' },
] as const;

export type MindSort = (typeof MIND_SORT_OPTIONS)[number]['value'];

export function sortMindEvents(events: MindEvent[], sort: MindSort): MindEvent[] {
  const copy = [...events];
  if (sort === 'title') return copy.sort((a, b) => a.title.localeCompare(b.title));
  const timeOf = (event: MindEvent): number | null => {
    if (!event.timestamp) return null;
    const parsed = Date.parse(event.timestamp);
    return Number.isFinite(parsed) ? parsed : null;
  };
  return copy.sort((a, b) => {
    const left = timeOf(a);
    const right = timeOf(b);
    if (left === null && right === null) return a.title.localeCompare(b.title);
    if (left === null) return 1;
    if (right === null) return -1;
    return sort === 'newest' ? right - left : left - right;
  });
}

// ─── AI profiles ──────────────────────────────────────────────────────────

export interface ProfileRow {
  id: string;
  name: string;
  role: string | null;
  status: string | null;
  baseModel: string | null;
  createdAt: string | null;
  raw: Record<string, any>;
}

export interface ProfileProjection {
  rows: ProfileRow[];
  observed: boolean;
  provenance: Provenance;
  statuses: string[];
  observedAt: string | null;
  summary: string;
}

const PROFILE_KEYS = ['ai_profiles', 'profiles', 'personas', 'agents', 'items', 'results', 'records', 'data'];

function toProfileRow(raw: unknown, index: number): ProfileRow {
  const record = isRecord(raw) ? raw : { value: raw };
  const name = typeof raw === 'string'
    ? raw
    : pickString(record, ['name', 'display_name', 'displayName', 'title', 'id']) ?? `Profile ${index + 1}`;
  const enabled = pickBoolean(record, ['enabled']);
  return {
    id: pickString(record, ['id', 'profile_id', 'profileId', 'uuid']) ?? `profile-${index}`,
    name,
    role: pickString(record, ['role', 'type', 'persona', 'capability']),
    status: pickString(record, ['status', 'state', 'lifecycle']) ?? (enabled == null ? null : enabled ? 'enabled' : 'disabled'),
    baseModel: pickString(record, ['base_model', 'baseModel', 'model', 'model_name', 'modelName', 'provider_model']),
    createdAt: pickString(record, ['created_at', 'createdAt', 'updated_at', 'updatedAt']),
    raw: record,
  };
}

export function projectProfiles(payload: unknown): ProfileProjection {
  const root = unwrapPayload(payload);
  const rowsRaw = findArray(payload, PROFILE_KEYS);
  const rows = (rowsRaw ?? []).map((row, index) => toProfileRow(row, index));
  const observed = rowsRaw !== null;
  const statuses = Array.from(new Set(rows.map((row) => row.status).filter((value): value is string => Boolean(value)))).sort();
  return {
    rows,
    observed,
    provenance: observed ? 'OBSERVED' : 'UNKNOWN',
    statuses,
    observedAt: pickTimestamp(root),
    summary: observed
      ? `${rows.length} workspace profile rows returned by the AI profile contract.`
      : 'No workspace AI profile collection was returned.',
  };
}

export function filterProfiles(rows: ProfileRow[], query: string, status: string): ProfileRow[] {
  const needle = query.trim().toLowerCase();
  return rows.filter((row) => {
    if (status !== 'all' && (row.status ?? 'unknown').toLowerCase() !== status.toLowerCase()) return false;
    if (!needle) return true;
    return [row.name, row.id, row.role, row.status, row.baseModel]
      .some((value) => String(value ?? '').toLowerCase().includes(needle));
  });
}

export type ProfileSort = 'name' | 'status';

export function sortProfiles(rows: ProfileRow[], sort: ProfileSort): ProfileRow[] {
  const copy = [...rows];
  if (sort === 'status') {
    return copy.sort((a, b) => {
      const left = a.status ?? '\uffff';
      const right = b.status ?? '\uffff';
      return left.localeCompare(right) || a.name.localeCompare(b.name);
    });
  }
  return copy.sort((a, b) => a.name.localeCompare(b.name));
}

// ─── AI routing configuration ─────────────────────────────────────────────

export interface AIConfigField {
  label: string;
  value: string;
}

export interface AIConfigProjection {
  observed: boolean;
  provenance: Provenance;
  provider: string | null;
  model: string | null;
  configured: boolean | null;
  status: string | null;
  fields: AIConfigField[];
  raw: Record<string, any>;
  observedAt: string | null;
  summary: string;
}

const CONFIG_FIELDS: Array<[string, string, string[]]> = [
  ['provider', 'Provider', ['provider', 'ai_provider', 'vendor']],
  ['model', 'Model', ['model', 'gemini_model', 'default_model', 'model_name', 'modelName']],
  ['configured', 'Configured', ['configured', 'enabled']],
  ['status', 'Status', ['status', 'state']],
  ['mode', 'Mode', ['mode']],
  ['region', 'Region', ['region']],
  ['routing_strategy', 'Routing strategy', ['routing_strategy', 'routingStrategy']],
  ['fallback_model', 'Fallback model', ['fallback_model', 'fallbackModel']],
];

function configValue(record: Record<string, any>, keys: string[]): string | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value;
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
    if (typeof value === 'boolean') return value ? 'yes' : 'no';
  }
  return null;
}

export function projectAIConfig(payload: unknown): AIConfigProjection {
  const root = unwrapPayload(payload);
  const config = isRecord(root.config) ? root.config : root;
  const signalKeys = [
    'provider',
    'ai_provider',
    'model',
    'gemini_model',
    'default_model',
    'model_name',
    'configured',
    'enabled',
    'status',
    'state',
    'mode',
  ];
  const observed = isRecord(root.config) || signalKeys.some((key) => config[key] !== undefined);
  const fields = CONFIG_FIELDS
    .map(([id, label, keys]) => ({ id, label, value: configValue(config, keys) }))
    .filter((field): field is { id: string; label: string; value: string } => Boolean(field.value));
  const provider = configValue(config, ['provider', 'ai_provider', 'vendor']);
  const model = configValue(config, ['model', 'gemini_model', 'default_model', 'model_name', 'modelName']);
  const configured = pickBoolean(config, ['configured', 'enabled']);
  const status = configValue(config, ['status', 'state']);
  return {
    observed,
    provenance: observed
      ? provider || model || configured != null || status
        ? 'VERIFIED'
        : 'PARTIAL'
      : 'UNKNOWN',
    provider,
    model,
    configured,
    status,
    fields,
    raw: config,
    observedAt: pickTimestamp(root),
    summary: observed
      ? 'Configured route fields returned by the gateway AI configuration contract.'
      : 'No AI configuration fields were returned by the gateway contract.',
  };
}

// ─── Capability portfolio ─────────────────────────────────────────────────

export interface CapabilityRow {
  id: string;
  name: string;
  pack: string | null;
  raw: unknown;
}

export interface CapabilityProjection {
  rows: CapabilityRow[];
  observed: boolean;
  derived: boolean;
  provenance: Provenance;
  packCount: number | null;
  source: string | null;
  observedAt: string | null;
  summary: string;
}

function addCapability(
  target: Map<string, CapabilityRow>,
  raw: unknown,
  packName: string | null,
  index: number,
): void {
  const record = isRecord(raw) ? raw : { name: String(raw) };
  const name = pickString(record, ['name', 'capability', 'id', 'label', 'title']) ?? `Capability ${index + 1}`;
  const pack = packName ?? pickString(record, ['pack', 'pack_name', 'sector_pack']);
  const id = pickString(record, ['id', 'capability_id', 'key', 'name']) ?? name;
  const key = `${pack ?? ''}::${name}`;
  if (!target.has(key)) target.set(key, { id, name, pack, raw });
}

export function projectCapabilities(payload: unknown): CapabilityProjection {
  const root = unwrapPayload(payload);
  const capsRaw = findArray(root, ['capabilities', 'items', 'data']);
  const packsRaw = findArray(root, ['packs', 'sector_packs']);
  const source = pickString(root, ['source']);
  const topLevelCapabilities = capsRaw !== null && capsRaw.length > 0;
  const derived = source === 'sector_pack_portfolio' || (!topLevelCapabilities && packsRaw !== null);
  const observed = capsRaw !== null || packsRaw !== null;
  const rows = new Map<string, CapabilityRow>();

  if (topLevelCapabilities && capsRaw) {
    capsRaw.forEach((capability, index) => addCapability(rows, capability, null, index));
  } else if (packsRaw) {
    packsRaw.forEach((packRaw, packIndex) => {
      const pack = isRecord(packRaw) ? packRaw : { name: String(packRaw) };
      const packName = pickString(pack, ['name', 'slug', 'id', 'pack_id', 'label']) ?? `Pack ${packIndex + 1}`;
      const capabilities = Array.isArray(pack.capabilities) ? pack.capabilities : [];
      capabilities.forEach((capability, index) => addCapability(rows, capability, packName, index));
    });
  }

  const packCount = packsRaw?.length ?? null;
  return {
    rows: Array.from(rows.values()),
    observed,
    derived,
    provenance: observed ? (derived ? 'DERIVED' : 'OBSERVED') : 'UNKNOWN',
    packCount,
    source,
    observedAt: pickTimestamp(root),
    summary: observed
      ? `${rows.size} capability rows${packCount == null ? '' : ` across ${packCount} sector packs`}.`
      : 'No capability portfolio was returned.',
  };
}

export function filterCapabilities(rows: CapabilityRow[], query: string): CapabilityRow[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return rows;
  return rows.filter((row) =>
    [row.name, row.id, row.pack].some((value) => String(value ?? '').toLowerCase().includes(needle)),
  );
}

// ─── Gateway health ───────────────────────────────────────────────────────

export interface HealthService {
  name: string;
  status: string | null;
  healthy: boolean | null;
  raw: Record<string, any>;
}

export interface HealthProjection {
  observed: boolean;
  provenance: Provenance;
  status: string | null;
  services: HealthService[];
  serviceCount: number | null;
  healthyCount: number | null;
  uptimeSeconds: number | null;
  observedAt: string | null;
  summary: string;
}

const HEALTHY_SERVICE_STATES = new Set(['healthy', 'ok', 'up', 'operational', 'ready']);
const UNHEALTHY_SERVICE_STATES = new Set(['degraded', 'error', 'failed', 'down', 'offline', 'unavailable', 'unhealthy']);

function toHealthService(name: string, raw: unknown): HealthService {
  const record = isRecord(raw) ? raw : { value: raw };
  const status = pickString(record, ['status', 'state', 'health']);
  const normalized = status?.toLowerCase() ?? '';
  const healthy = pickBoolean(record, ['ok', 'healthy'])
    ?? (HEALTHY_SERVICE_STATES.has(normalized)
      ? true
      : UNHEALTHY_SERVICE_STATES.has(normalized)
        ? false
        : null);
  return {
    name: pickString(record, ['name', 'service', 'id']) ?? name,
    status,
    healthy,
    raw: record,
  };
}

export function projectHealth(payload: unknown): HealthProjection {
  const root = unwrapPayload(payload);
  const servicesRaw = root.services ?? root.dependencies ?? root.components;
  let services: HealthService[] = [];
  if (Array.isArray(servicesRaw)) {
    services = servicesRaw.map((service, index) => toHealthService(`Service ${index + 1}`, service));
  } else if (isRecord(servicesRaw)) {
    services = Object.entries(servicesRaw).map(([name, service]) => toHealthService(name, service));
  }
  const serviceCount = Array.isArray(servicesRaw) || isRecord(servicesRaw) ? services.length : null;
  const healthyCount = serviceCount == null ? null : services.filter((service) => service.healthy === true).length;
  const status = pickString(root, ['status', 'health', 'state']);
  const uptimeSeconds = pickNumber(root, ['uptime', 'uptime_seconds', 'uptimeSeconds', 'uptime_s']);
  const observedAt = pickTimestamp(root);
  const observed = status != null || serviceCount != null || uptimeSeconds != null || observedAt != null;
  return {
    observed,
    provenance: observed
      ? status != null && serviceCount != null
        ? 'VERIFIED'
        : 'PARTIAL'
      : 'UNKNOWN',
    status,
    services,
    serviceCount,
    healthyCount,
    uptimeSeconds,
    observedAt,
    summary: observed
      ? `${status ?? 'status not supplied'}; ${healthyCount ?? 'unknown'} of ${serviceCount ?? 'unknown'} services explicitly healthy.`
      : 'No gateway health fields were returned.',
  };
}

// ─── AI control-plane resource projection ─────────────────────────────────

export interface ControlPlaneProjection {
  observed: boolean;
  provenance: Provenance;
  truth: string | null;
  authority: string | null;
  resources: Record<string, any>[];
  resourceCount: number | null;
  kindStatus: Record<string, string>;
  kindCounts: Record<string, number>;
  observedAt: string | null;
  summary: string;
}

export function projectControlPlane(payload: unknown): ControlPlaneProjection {
  const root = unwrapPayload(payload);
  const resourcesRaw = Array.isArray(root.resources) ? (root.resources as unknown[]) : null;
  const resources = (resourcesRaw ?? []).filter(isRecord);
  const truth = pickString(root, ['truth']);
  const authority = pickString(root, ['authority', 'executionAuthority']);
  const kindStatus: Record<string, string> = {};
  if (isRecord(root.kindStatus)) {
    for (const [kind, state] of Object.entries(root.kindStatus)) {
      if (typeof state === 'string') kindStatus[kind] = state;
    }
  }
  const kindCounts: Record<string, number> = {};
  for (const resource of resources) {
    const kind = typeof resource.kind === 'string' ? resource.kind : 'unknown';
    kindCounts[kind] = (kindCounts[kind] ?? 0) + 1;
  }
  const resourceCount = resourcesRaw?.length ?? null;
  const observed = resourcesRaw != null || truth != null || Object.keys(kindStatus).length > 0;
  return {
    observed,
    provenance: observed
      ? truth === 'OBSERVED' && resourceCount != null
        ? 'VERIFIED'
        : 'PARTIAL'
      : 'UNKNOWN',
    truth,
    authority,
    resources,
    resourceCount,
    kindStatus,
    kindCounts,
    observedAt: pickTimestamp(root),
    summary: observed
      ? `${resourceCount ?? 'unknown'} AI resource records; projection truth ${truth ?? 'not supplied'}.`
      : 'No AI control-plane projection was returned.',
  };
}

// ─── Source ledger ────────────────────────────────────────────────────────

export interface BrainSource {
  id: string;
  label: string;
  route: string;
  scope: 'workspace' | 'gateway';
  state: Provenance;
  detail: string;
  rows: number | null;
  payloadObservedAt: string | null;
  readAt: string | null;
}

// ─── Architecture-only path and known backend gaps ────────────────────────

export interface ArchitectureStep {
  id: string;
  label: string;
  detail: string;
}

export const ARCHITECTURE_PATH_SOURCE = 'Static KDO AI control contract metadata';

export const COGNITIVE_ARCHITECTURE_PATH: ArchitectureStep[] = [
  {
    id: 'signal',
    label: 'Objective / signal',
    detail: 'An operator objective or workspace signal enters the intelligence surface.',
  },
  {
    id: 'route',
    label: 'Model / provider route',
    detail: 'A configured model route is selected. Configuration is not performance evidence.',
  },
  {
    id: 'profile',
    label: 'AI profile / identity',
    detail: 'A workspace profile constrains role, context and bounded responsibility.',
  },
  {
    id: 'proposal',
    label: 'Proposal / cognition output',
    detail: 'AI may propose analysis, plans or action intents. It does not execute.',
  },
  {
    id: 'governance',
    label: 'Governance + authorization',
    detail: 'Deterministic policy, identity and authority evaluate the proposal.',
  },
  {
    id: 'kernel',
    label: 'Action Kernel',
    detail: 'Only authorized intents reach the execution kernel.',
  },
  {
    id: 'evidence',
    label: 'Receipt + verification',
    detail: 'Provider receipts and postconditions become evidence for review.',
  },
];

export const NOT_EXPOSED_CAPABILITIES = [
  {
    id: 'neural-topology',
    label: 'Neural topology / layer graph',
    detail: 'No backend contract exposes layers, neurons, weights or graph edges for this workspace.',
  },
  {
    id: 'live-cognition',
    label: 'Live cognition stream',
    detail: 'GET /organism/mind returns recent decision, proposal and condition records, not a token-level or streaming trace.',
  },
  {
    id: 'model-performance',
    label: 'Model performance',
    detail: 'No latency, throughput, quality, token-cost or VRAM telemetry is supplied by the current contracts.',
  },
  {
    id: 'training',
    label: 'Training progress / checkpoints',
    detail: 'No training, fine-tuning or checkpoint contract is registered for this surface.',
  },
  {
    id: 'memory',
    label: 'Memory / learning metrics',
    detail: 'No memory, retention, adaptation or learning-curve telemetry is supplied for this surface.',
  },
  {
    id: 'routing-telemetry',
    label: 'Per-model routing telemetry',
    detail: 'GET /ai/config exposes configured route fields only; it does not report runtime routing decisions or performance.',
  },
] as const;

// ─── Deliberate raw-JSON disclosure ───────────────────────────────────────

const SENSITIVE_KEY = /(secret|token|password|passwd|authorization|credential|api[_-]?key|private[_-]?key|system[_-]?prompt)/i;

export function redactForDisclosure(value: unknown, depth = 0): unknown {
  if (depth > 6) return '[depth limit]';
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => redactForDisclosure(item, depth + 1));
  if (!isRecord(value)) return value;
  const output: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    if (SENSITIVE_KEY.test(key) || key.toLowerCase() === 'prompt') {
      output[key] = '[redacted]';
      continue;
    }
    output[key] = redactForDisclosure(item, depth + 1);
  }
  return output;
}

export function rawJsonForDisclosure(value: unknown): string {
  try {
    return JSON.stringify(redactForDisclosure(value), null, 2);
  } catch {
    return '[unserializable payload]';
  }
}
