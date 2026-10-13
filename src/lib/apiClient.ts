/** 
 * Kanyoza Control Plane API client — pure projector transport.
 * Single data-access path for server state. Adds auth, workspace, correlation id.
 */
import { useStore } from '../store/useStore';
import { parseLiveDashboard, type LiveDashboard } from './contracts';
import { getKCPGRestBase, isAllowedKCPGUrl } from './kcpgEndpoint';

export interface ApiResponse<T = any> {
  ok?: boolean;
  status?: string;
  data?: T;
  error?: string;
  message?: string;
  detail?: string;
  [key: string]: any;
}

const API_BASE = getKCPGRestBase();

function correlationId(): string {
  const webCrypto = typeof globalThis.crypto !== 'undefined' ? globalThis.crypto : undefined;
  if (webCrypto?.randomUUID) return webCrypto.randomUUID();
  if (webCrypto?.getRandomValues) {
    return `cp-${Date.now()}-${Array.from(webCrypto.getRandomValues(new Uint32Array(2))).join('-')}`;
  }
  return `cp-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export class ApiError extends Error {
  status: number;
  correlationId: string;
  body?: string;

  constructor(status: number, message: string, correlationId: string, body?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.correlationId = correlationId;
    this.body = body;
  }
}

async function request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const store = useStore.getState();
  const configuredBase = (store.restEndpoint || API_BASE).replace(/\/+$/, '');
  const base = isAllowedKCPGUrl(configuredBase) ? configuredBase : API_BASE;
  const workspaceId = store.workspaceId;

  const url = endpoint.startsWith('http')
    ? endpoint
    : endpoint.startsWith('/')
      ? `${base}${endpoint}`
      : `${base}/${endpoint}`;

  if (!isAllowedKCPGUrl(url)) {
    throw new ApiError(400, 'KCPG endpoint policy rejected the request target', 'endpoint-policy');
  }

  const cid = correlationId();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Correlation-ID': cid,
    'X-Control-Plane': 'kdo',
  };

  // Don't force JSON content-type on FormData
  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!isForm) {
    headers['Content-Type'] = 'application/json';
  }

  if (workspaceId) headers['X-Workspace-ID'] = workspaceId;

  const mergedHeaders = {
    ...headers,
    ...(options.headers as Record<string, string> | undefined),
  };

  const response = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: mergedHeaders,
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
    try {
      const errorJson = JSON.parse(errorText);
      errorMessage =
        errorJson.detail || errorJson.error || errorJson.message || errorMessage;
    } catch {
      if (errorText) errorMessage = errorText.slice(0, 300);
    }
    throw new ApiError(response.status, errorMessage, cid, errorText);
  }

  if (response.status === 204) return undefined as T;
  const ct = response.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    return response.json();
  }
  return (await response.text()) as T;
}

export const api = {
  request,
  async createSession(credential: string): Promise<any> {
    return request('/auth/session', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    });
  },
  getSession: () => request('/auth/session'),
  revokeSession: () => request('/auth/session', { method: 'DELETE' }),


  /** Authoritative KCPG command dispatch. The response is an acknowledgement unless the backend explicitly reports verification. */
  executeControlCommand: (commandId: string, body?: Record<string, unknown>) =>
    request(`/commands/${encodeURIComponent(commandId)}`, {
      method: 'POST',
      headers: { 'Idempotency-Key': correlationId() },
      body: JSON.stringify(body || {}),
    }),

  // KCPG public control-plane contracts
  getControlCommands: () => request('/commands'),
  getCommandTransaction: (commandId: string, transactionId: string) =>
    request(`/commands/${encodeURIComponent(commandId)}/transactions/${encodeURIComponent(transactionId)}`),
  getJob: (jobId: string) => request(`/jobs/${encodeURIComponent(jobId)}`),
  getJobs: () => request('/jobs'),

  // Live dashboard (typed)
  async getDashboardLive(): Promise<LiveDashboard | null> {
    const raw = await request('/dashboard/live');
    return parseLiveDashboard(raw);
  },

  // Circulation
  getCirculationStatus: () => request('/circulation/status'),
  getCirculationSnapshot: () => request('/circulation/snapshot'),
  getCirculationBlockages: () => request('/circulation/blockages'),
  getCirculationHistory: (limit = 20) => request(`/circulation/history?limit=${limit}`),
  checkCirculation: () => request('/circulation/check', { method: 'POST' }),
  healBlockage: (blockageId: string) =>
    request(`/circulation/heal/${blockageId}`, { method: 'POST' }),

  // Pulse & metrics
  getPulseStatus: () => request('/pulse/status'),
  updatePulseThresholds: (thresholds: { maxIdleSec: number; maxWriteLagMs: number }) =>
    request('/pulse/thresholds', { method: 'POST', body: JSON.stringify(thresholds) }),
  getPulseTables: () => request('/pulse/tables'),
  getPulseStagnated: () => request('/pulse/stagnated'),
  getPulseAlerts: () => request('/pulse/alerts'),
  getMetrics: () => request('/metrics'),
  getMetricsResources: () => request('/metrics/resources'),
  getDeepHealth: () => request('/health/deep'),
  getSystemHealth: () => request('/system/health'),
  getSystemConnectors: () => request('/system/connectors'),
  getGatewayObservability: () => request('/control-plane/gateway/observability'),
  getGatewaySlo: (availabilityTarget = 0.995, latencyTargetSeconds = 0.5) => request(`/control-plane/gateway/slo?availability_target=${availabilityTarget}&latency_target_seconds=${latencyTargetSeconds}`),

  // Guardian
  getGuardianStatus: () => request('/guardian/status'),
  getGuardianIssues: () => request('/guardian/issues'),
  scanGuardian: () => request('/guardian/scan', { method: 'POST' }),
  triggerSecurityScan: () => request('/security/scan', { method: 'POST' }),
  getReflexTriggers: () => request('/reflexes/triggers'),

  // Condition
  getConditionHealth: () => request('/condition/health'),
  getConditionBaselines: () => request('/condition/baselines'),
  getConditionExperiments: () => request('/condition/experiments'),
  getConditionDecisions: () => request('/condition/decisions'),

  // Predictions / quality / competitors
  getEngagementForecast: () => request('/predictions/forecast'),
  getOptimalPostingTimes: () => request('/predictions/optimal-times'),
  getPredictionConfidence: () => request('/predictions/confidence'),
  getQualityPosts: () => request('/quality/posts'),
  getQualityHistory: () => request('/quality/history'),
  analyzePostQuality: (content: string) =>
    request('/quality/analyze', { method: 'POST', body: JSON.stringify({ content }) }),
  getCompetitorsList: () => request('/competitors/list'),
  getCompetitorGaps: () => request('/competitors/gaps'),
  getCompetitorOpportunities: () => request('/competitors/opportunities'),

  // Content engine
  getContentCandidates: () => request('/content/candidates'),
  getContentQueue: () => request('/content/queue'),
  generateTopicCandidate: (prompt: string, category?: string) =>
    request('/content/candidates', { method: 'POST', body: JSON.stringify({ prompt, category }) }),
  publishContentTopic: (id: string) =>
    request(`/content/candidates/${encodeURIComponent(id)}/publish`, { method: 'POST' }),

  // Dreams
  getDreamsStatus: () => request('/dreams/status'),
  getDreamInsights: () => request('/dreams/insights'),
  getDreamLearningCurve: () => request('/dreams/learning-curve'),
  getDreamPatterns: () => request('/dreams/patterns'),
  applyDreamInsight: (id: string) =>
    request(`/dreams/insights/${encodeURIComponent(id)}/apply`, { method: 'POST' }),

  // Heartbeat
  getHeartbeatStatus: () => request('/heartbeat/status'),
  getHeartbeatServices: () => request('/heartbeat/services'),
  getHeartbeatHistory: () => request('/heartbeat/history'),

  // Meta
  getMetaStatus: () => request('/meta/status'),
  getMetaEngines: () => request('/meta/engines'),
  getMetaDiagnoses: () => request('/meta/diagnoses'),
  getMetaDependencyGraph: () => request('/meta/dependency-graph'),
  runMetaDiagnose: () => request('/meta/diagnose', { method: 'POST' }),
  runMetaHeal: () => request('/meta/heal', { method: 'POST' }),
  getMetaIncidents: () => request('/meta/incidents'),
  resolveMetaIncident: (incidentId: string) =>
    request(`/meta/resolve/${incidentId}`, { method: 'POST' }),

  // Council
  getCouncilMembers: () => request('/council/members'),
  getCouncilStats: () => request('/council/statistics'),
  getCouncilHistory: () => request('/council/history'),
  castCouncilVote: (proposalId: string, vote: 'for' | 'against' | 'abstain') =>
    request('/council/vote', {
      method: 'POST',
      body: JSON.stringify({ proposal_id: proposalId, vote }),
    }),

  // Director
  getDirectorStatus: () => request('/director/status'),
  getDirectorBriefing: () => request('/director/briefing'),
  getDirectorTasks: () => request('/director/tasks'),
  getDirectorApprovals: () => request('/director/approvals'),
  approveDirectorTask: (taskId: string) =>
    request(`/director/tasks/${taskId}/approve`, { method: 'POST' }),
  rejectDirectorTask: (taskId: string) =>
    request(`/director/tasks/${taskId}/reject`, { method: 'POST' }),

  // Workflows
  getWorkflows: () => request('/workflow/status'),
  getWorkflowHistory: () => request('/workflow/history'),
  triggerWorkflow: (name?: string) =>
    request('/workflow/trigger', {
      method: 'POST',
      body: JSON.stringify(name ? { workflow: name } : {}),
    }),
  pauseWorkflow: () => request('/workflow/pause', { method: 'POST' }),

  // Posts / chat / image
  getPosts: () => request('/posts'),
  createPost: (data: any) => request('/posts', { method: 'POST', body: JSON.stringify(data) }),
  deletePost: (id: string) => request(`/posts/${id}`, { method: 'DELETE' }),
  aiChat: (message: string, context?: any) =>
    request('/ai/chat', { method: 'POST', body: JSON.stringify({ message, context }) }),
  generateImage: (prompt: string, style?: string) =>
    request('/image/generate', { method: 'POST', body: JSON.stringify({ prompt, style }) }),

  // Brands / workspaces / users / tenants
  getBrands: () => request('/brands'),
  getBrand: (id: string) => request(`/brands/${id}`),
  getWorkspaces: () => request('/workspaces'),
  getUsers: () => request('/users'),
  getTenants: () => request('/tenants'),

  // Analytics
  getAnalytics: () => request('/analytics'),
  getAnalyticsPerformance: () => request('/analytics/performance'),
  getPostsPerformance: () => request('/analytics/posts-performance'),
  getTokenUsage: () => request('/analytics/token-usage'),
  getEngagementHeatmap: () => request('/analytics/engagement-heatmap'),

  // Schedule / messages / notifications
  getSchedule: () => request('/schedule'),
  getMessages: () => request('/messages'),
  getNotifications: () => request('/notifications'),

  // Logs / monitoring / audit
  getRecentLogs: (limit = 100) => request(`/logs/recent?limit=${limit}`),
  getLogStats: () => request('/logs/stats'),
  getMonitoringStats: () => request('/monitoring/stats'),
  getAuditLogs: () => request('/audit-logs'),

  // Organism body
  getOrganismVitals: () => request('/organism/vitals'),
  getOrganismMind: () => request('/organism/mind'),
  getOrganismHands: () => request('/organism/hands'),
  getOrganismSleep: () => request('/organism/sleep'),
  getOrganismBody: () => request('/organism/body'),
  getOrganismCensus: () => request('/organism/census'),

  getBotStatus: () => request('/bot/status'),
  getFeatures: () => request('/features'),
  getPlugins: () => request('/plugins'),
  getIntegrations: () => request('/integrations'),
  getRules: () => request('/rules'),
  getKeys: () => request('/keys'),
  createKey: (name: string, scopes?: string[]) => request('/keys', { method: 'POST', body: JSON.stringify({ name, scopes }) }),
  revokeKey: (id: string) => request(`/keys/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getAlerts: () => request('/alerts'),
  getEvents: () => request('/events'),
  getServices: () => request('/services'),
  getSLOHealth: () => request('/slo/health'),
  getSLOPlatform: () => request('/slo/platform'),
  getTopology: () => request('/topology'),
  getTracesRecent: () => request('/traces/recent'),
  getAIConfig: () => request('/ai/config'),
  getPersona: () => request('/persona'),
  getAIPersona: () => request('/ai/persona'),
  getRepos: () => request('/repos'),
  getApplications: () => request('/applications'),
  getKnowledge: () => request('/knowledge'),
  getMetabolismStatus: () => request('/metabolism/status'),
  getMetabolismPlans: () => request('/metabolism/plans'),
  getRateLimits: () => request('/rate-limits'),

  // Autonomy / governance (dangerous — never swallow errors as success)
  getAutonomyStatus: () => request('/owner/autonomy'),
  getAutonomousLoop: () => request('/autonomy/loop'),
  getCircuitBreakers: () => request('/autonomy/circuit-breakers'),
  getLearnedPatterns: () => request('/autonomy/patterns'),
  stepAutonomousLoop: () => request('/autonomy/loop/step', { method: 'POST' }),
  resetCircuitBreaker: (id: string) =>
    request(`/autonomy/circuit-breakers/${id}/reset`, { method: 'POST' }),
  /**
   * Set autonomy mode. Throws on failure — callers must NOT treat catch as success.
   * Modes: OBSERVE | SUPERVISED | AUTONOMOUS | EMERGENCY_LOCKDOWN
   */
  setAutonomyMode: (mode: string) =>
    request('/owner/autonomy', {
      method: 'POST',
      body: JSON.stringify({ mode }),
    }),
  setLockdownMode: (value: boolean | string) =>
    request('/owner/lockdown', {
      method: 'POST',
      body: JSON.stringify(typeof value === 'boolean' ? { enabled: value } : { mode: value }),
    }),
};



export default api;
