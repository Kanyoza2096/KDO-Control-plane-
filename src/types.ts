export type SystemStatus = 'unknown' | 'operational' | 'degraded' | 'critical' | 'calibrating';

export type SeverityLevel = 'low' | 'medium' | 'high' | 'critical';

export interface MetricPoint {
  timestamp: string;
  value: number;
  secondaryValue?: number;
  anomaly?: boolean;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  source: 'guardian' | 'director' | 'council' | 'metaengine' | 'switch' | 'brain';
  type: string;
  message: string;
  status: 'success' | 'warning' | 'error' | 'info';
  user?: string;
  metadata?: Record<string, unknown>;
}

export interface WorkflowItem {
  id: string;
  name: string;
  category: string;
  runtime: string;
  status: 'idle' | 'running' | 'completed' | 'queued' | 'failed' | 'paused';
  healthScore: number;
  throughput: string;
  latencyMs: number;
  lastExecuted: string;
}

export interface CouncilMember {
  id: string;
  name: string;
  role: string;
  avatar: string;
  status: 'voted_approve' | 'voted_reject' | 'deliberating' | 'abstained';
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
  status: 'deliberating' | 'approved' | 'rejected' | 'quarantined';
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
  status: 'maintenance' | 'nominal' | 'active' | 'warning' | 'offline';
  loadPercentage: number;
  temperatureC: number;
  connections: number;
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
  title: string;
  severity: SeverityLevel;
  status: 'investigating' | 'mitigating' | 'resolved' | 'escalated';
  vector: string;
  affectedNodes: number;
  detectedAt: string;
  mttr: string;
  threatActor?: string;
  aiSuggestedAction: string;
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
  status: 'healthy' | 'training' | 'fine-tuning' | 'degraded';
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
  type: 'ping' | 'pong' | 'telemetry' | 'event' | 'error';
  timestamp?: number;
  payload?: DashboardLiveStats;
  data?: any;
}

export interface ConnectionParams {
  wsEndpoint: string;
  restEndpoint: string;
  masterToken: string;
}
