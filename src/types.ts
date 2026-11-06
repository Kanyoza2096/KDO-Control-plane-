/**
 * Kanyoza Control Plane — core types
 * Truth-first: never invent healthy/zero when the organism is silent.
 */

// ─── Health & Observation (Truth Layer) ───

/** Canonical health states. Prefer UNKNOWN over false HEALTHY. */
export type HealthStatus =
  | 'healthy'
  | 'degraded'
  | 'warning'
  | 'unhealthy'
  | 'critical'
  | 'offline'
  | 'stale'
  | 'unknown';

/** Legacy alias kept for gradual migration */
export type SystemStatus = 'unknown' | 'operational' | 'degraded' | 'critical' | 'calibrating';

export type DataSource = 'backend' | 'websocket' | 'cache' | 'none';

/**
 * Every metric carries provenance. UI must surface source + age.
 * Non-authoritative/demo data is not part of the production data contract.
 */
export interface ObservedMetric<T> {
  value: T | null;
  source: DataSource;
  observedAt: string | null; // ISO
  staleAfterMs: number;
  confidence: number; // 0–1
  status?: HealthStatus;
}

export function makeUnknown<T>(staleAfterMs = 30_000): ObservedMetric<T> {
  return {
    value: null,
    source: 'none',
    observedAt: null,
    staleAfterMs,
    confidence: 0,
    status: 'unknown',
  };
}

export function makeObserved<T>(
  value: T,
  source: DataSource,
  opts?: {
    staleAfterMs?: number;
    confidence?: number;
    status?: HealthStatus;
    observedAt?: string;
  }
): ObservedMetric<T> {
  return {
    value,
    source,
    observedAt: opts?.observedAt ?? new Date().toISOString(),
    staleAfterMs: opts?.staleAfterMs ?? 30_000,
    confidence: opts?.confidence ?? (source === 'backend' || source === 'websocket' ? 1 : 0.3),
    status: opts?.status,
  };
}

export function isStale(m: ObservedMetric<unknown>, now = Date.now()): boolean {
  if (!m.observedAt) return true;
  return now - new Date(m.observedAt).getTime() > m.staleAfterMs;
}

export function effectiveStatus(m: ObservedMetric<unknown>): HealthStatus {
  if (m.source === 'none' || m.value === null || m.value === undefined) return 'unknown';
  if (isStale(m)) return 'stale';
  return m.status ?? 'unknown';
}

// ─── Domain types ───

export type SeverityLevel = 'low' | 'medium' | 'high' | 'critical' | 'unknown';

export interface MetricPoint {
  timestamp: string;
  value: number;
  secondaryValue?: number;
  anomaly?: boolean;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  source: 'guardian' | 'director' | 'council' | 'metaengine' | 'switch' | 'brain' | 'owner' | 'system';
  type: string;
  message: string;
  status: 'success' | 'warning' | 'error' | 'info';
  user?: string;
  metadata?: Record<string, unknown>;
  correlationId?: string;
  traceId?: string;
}

export interface WorkflowItem {
  id: string;
  name: string;
  category: string;
  runtime: string;
  status: 'idle' | 'running' | 'completed' | 'queued' | 'failed' | 'paused' | 'unknown';
  healthScore: number | null;
  throughput: string;
  latencyMs: number | null;
  lastExecuted: string | null;
  activeExecutions?: number;
  failureRate?: number | null;
  p95Ms?: number | null;
}

export interface CouncilMember {
  id: string;
  name: string;
  role: string;
  avatar: string;
  /**
   * Expanded to match values actually returned by the backend and used in UI
   * comparisons. Prefer 'unknown' when the source is silent.
   */
  status:
    | 'voted_approve'
    | 'voted_reject'
    | 'deliberating'
    | 'abstained'
    | 'idle'
    | 'unknown';
  reputationScore: number;
  confidence: number;
  latency: string;
  comment?: string;
}

export interface ProposalItem {
  id: string;
  title: string;
  protocol: string;
  riskScore: number;
  costImpact: string;
  latencyDelta: string;
  /**
   * Expanded to cover backend + UI states. Prefer 'unknown' over invented status.
   */
  status:
    | 'deliberating'
    | 'approved'
    | 'rejected'
    | 'quarantined'
    | 'pending'
    | 'unknown';
  proposedBy: string;
  timeRemainingSec: number;
  totalVotes: number;
  approvalPercentage: number;
  dissentPoints: string[];
}

export interface SubsystemNode {
  id: string;
  name: string;
  code: string;
  orbitRadius: number;
  speed: number;
  status: 'maintenance' | 'nominal' | 'active' | 'warning' | 'offline' | 'unknown';
  loadPercentage: number | null;
  temperatureC: number | null;
  connections: number | null;
  health?: number | null;
  latencyMs?: number | null;
}

export interface TopologyNode {
  id: string;
  label?: string;
  kind?: string;
  status: HealthStatus;
  health?: number | null;
  latencyMs?: number | null;
  meta?: Record<string, unknown>;
}

export interface TopologyEdge {
  source: string;
  target: string;
  status: HealthStatus;
  eventsPerSecond?: number | null;
  latencyMs?: number | null;
}

export interface TopologySnapshot {
  nodes: TopologyNode[];
  edges: TopologyEdge[];
  observedAt: string | null;
  source: DataSource;
}

export interface PowerSwitchNode {
  id: string;
  name: string;
  gridZone: string;
  state: 'active' | 'standby' | 'isolated' | 'overload';
  voltageKv: number;
  loadCurrentA: number;
  frequencyHz: number;
  failoverReady: boolean;
  priority: 'p1' | 'p2' | 'p3';
}

export interface SecurityIncident {
  id: string;
  title?: string;
  severity: SeverityLevel;
  status: 'open' | 'investigating' | 'mitigating' | 'neutralized' | 'resolved' | 'escalated' | 'unknown';
  vector?: string;
  affectedNodes?: number | null;
  detectedAt: string;
  mttr?: string;
  threatActor?: string;
  aiSuggestedAction?: string;
  correlationId?: string;
}

export interface NeuralModelStat {
  id: string;
  name: string;
  parameters: string;
  quantization: string;
  evalLoss: number;
  tokensPerSec: number;
  vramUsageGb: number;
  activeContextTokens: number;
  inferenceDrift: number;
  status: 'healthy' | 'training' | 'fine-tuning' | 'degraded' | 'unknown';
}

export type RiskLevel = 'safe' | 'caution' | 'dangerous';

/** Every owner command carries governance metadata */
export interface ControlCommand {
  id: string;
  label: string;
  risk: RiskLevel;
  requiredRole: string;
  policy?: string;
  target?: string;
  requiresApproval: boolean;
  requiresCouncil: boolean;
  reversible: boolean;
  dryRunSupported: boolean;
}

export interface AuditRecord {
  eventId: string;
  timestamp: string;
  actor: string;
  actorType: 'owner' | 'director' | 'council' | 'system' | 'agent';
  action: string;
  target?: string;
  reason?: string;
  policy?: string;
  authorization?: string;
  risk?: RiskLevel;
  decisionId?: string;
  correlationId?: string;
  traceId?: string;
  result?: string;
  outcome?: string;
}

// ─── Backend API Response Types ───

export interface ApiResponse<T = any> {
  ok?: boolean;
  status?: string;
  data?: T;
  error?: string;
  message?: string;
  [key: string]: any;
}

export interface DashboardLiveStats {
  version?: string;
  environment?: string;
  uptime_seconds?: number;
  api_calls_today?: number;
  posts_published?: number;
  messages_today?: number;
  metrics?: {
    resources?: {
      cpu_percent?: number;
      memory_percent?: number;
      disk_percent?: number;
    };
  };
  counters?: {
    events_emitted?: number;
    posts_today?: number;
    messages_today?: number;
  };
  config?: {
    environment?: string;
    ai_provider?: string;
    gemini_model?: string;
    supabase_enabled?: boolean;
  };
}

export interface WebSocketEvent {
  type: 'ping' | 'pong' | 'telemetry' | 'event' | 'error' | 'auth' | 'subscribe' | 'ack';
  timestamp?: number;
  sequence?: number;
  payload?: DashboardLiveStats;
  data?: any;
}

export interface ConnectionParams {
  wsEndpoint: string;
  restEndpoint: string;
  credentialStatus?: 'active' | 'expired' | 'revoked' | 'disconnected' | 'unknown';
}

/** Telemetry link state for the operator strip */
export type TelemetryLinkState = 'live' | 'degraded' | 'stale' | 'disconnected' | 'unknown';
