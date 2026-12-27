/** 
 * Kanyoza Control Plane API client — pure projector transport.
 * Single data-access path for server state. Adds auth, workspace, correlation id.
 */
import { useStore } from '../store/useStore';
import { parseLiveDashboard, type LiveDashboard } from './contracts';
import { getKCPGRestBase, getKCPGRestOrigin, isAllowedKCPGUrl } from './kcpgEndpoint';
import { unsupportedEndpoint } from './unsupportedEndpoint';
import { normalizeGatewaySession, workspaceMatches } from './sessionContract';
import { requireWorkspaceContext } from './workspaceIsolation';
import { recordBackendPayload } from './backendPayloadRegistry';

export interface ApiResponse<T = any> {
  ok?: boolean;
  status?: string;
  data?: T;
  error?: string;
  message?: string;
  detail?: string;
  [key: string]: any;
}

const KCPG_BASE = getKCPGRestBase();

// Keep the same key after a transport timeout so a retry resolves the original
// durable manual-post job instead of creating a second publishing workflow.
const pendingManualPostKeys = new Map<string, string>();

function correlationId(): string {
  const webCrypto = typeof globalThis.crypto !== 'undefined' ? globalThis.crypto : undefined;
  if (webCrypto?.randomUUID) return webCrypto.randomUUID();
  if (webCrypto?.getRandomValues) {
    return `cp-${Date.now()}-${Array.from(webCrypto.getRandomValues(new Uint32Array(2))).join('-')}`;
  }
  return `cp-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Build an absolute URL that always hits the dedicated /director proxy
 * on the gateway origin (never /api/v1/director via BFF).
 */
function directorUrl(path: string): string {
  const origin = getKCPGRestOrigin().replace(/\/+$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${origin}/director${clean}`;
}

export class ApiError extends Error {
  status: number;
  correlationId: string;
  body?: string;
  path: string;
  method: string;

  constructor(status: number, message: string, correlationId: string, body?: string, path = "", method = "GET") {
    // Defense in depth: Error() accepts any value for `message`, but
    // any downstream consumer that does `String(err.message)` will get
    // "[object Object]" if we let an object through. Coerce to string
    // so the caller always has a real message.
    super(typeof message === 'string' ? message : String(message));
    this.name = 'ApiError';
    this.status = status;
    this.correlationId = correlationId;
    this.body = body;
    this.path = path;
    this.method = method;
  }
}

/**
 * Extract a human-readable string from any error body the backend or
 * gateway might return. Three shapes are known in the wild:
 *
 *   1. FastAPI HTTPException      {"detail": "text"}
 *   2. FastAPI Pydantic validation {"detail": [{loc, msg, type}, ...]}
 *   3. Gateway envelope            {"error": {"code","message","requestId"}}
 *
 * The prior implementation did `errorJson.detail || errorJson.error ||
 * errorJson.message` and handed the result to ApiError. For shape 3 the
 * `||` selected the object, `Error.message` became the object, and every
 * consumer doing `String(err.message)` rendered "[object Object]" in the
 * UI. This helper always returns a string, empty if nothing usable.
 */
function extractErrorMessage(errorJson: unknown): string {
  if (!errorJson || typeof errorJson !== 'object') return '';
  const e = errorJson as Record<string, unknown>;
  const candidate = e.detail ?? e.error ?? e.message;

  if (typeof candidate === 'string') return candidate.trim();

  if (Array.isArray(candidate)) {
    return candidate
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          const o = item as Record<string, unknown>;
          const s = o.msg ?? o.message ?? o.code;
          if (typeof s === 'string') return s;
        }
        return '';
      })
      .filter((s): s is string => Boolean(s))
      .join('; ')
      .trim();
  }

  if (candidate && typeof candidate === 'object') {
    const o = candidate as Record<string, unknown>;
    const inner = o.message ?? o.msg ?? o.code;
    if (typeof inner === 'string') return inner.trim();
  }

  return '';
}

async function request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const store = useStore.getState();
  const isAuth = endpoint.startsWith('/auth') || endpoint.includes('/auth/');
  // The browser is never a direct Python/backend client. KCPG is the sole
  // browser-facing authority boundary for both reads and commands.
  const defaultBase = KCPG_BASE;
  const configuredBase = (store.restEndpoint || defaultBase).replace(/\/+$/, '');
  const base = isAllowedKCPGUrl(configuredBase) ? configuredBase : defaultBase;
  const workspaceId = store.workspaceId;

  const url = endpoint.startsWith('http')
    ? endpoint
    : endpoint.startsWith('/')
      ? `${base}${endpoint}`
      : `${base}/${endpoint}`;

  if (!isAllowedKCPGUrl(url)) {
    throw new ApiError(400, 'KCPG endpoint policy rejected the request target', 'endpoint-policy', undefined, endpoint, String(options.method || 'GET').toUpperCase());
  }

  const cid = correlationId();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Correlation-ID': cid,
    'X-Control-Plane': 'kdo',
  };

  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!isForm) {
    headers['Content-Type'] = 'application/json';
  }

  const isWorkspaceSwitch = /^\/workspaces\/[^/]+\/switch$/.test(endpoint);
  if (workspaceId && !isWorkspaceSwitch) headers['X-Workspace-ID'] = workspaceId;

  const mergedHeaders = {
    ...headers,
    ...(options.headers as Record<string, string> | undefined),
  };

  let response: Response;
  const method = String(options.method || 'GET').toUpperCase();
  try {
    response = await fetch(url, {
      ...options,
      credentials: 'include',
      headers: mergedHeaders,
    });
  } catch (error) {
    // A browser fetch rejection has no HTTP response. Keep the message
    // actionable without echoing the configured host, request headers or body.
    const safePath = endpoint.startsWith('http')
      ? (() => { try { return new URL(endpoint).pathname; } catch { return '/director'; } })()
      : endpoint.split('?')[0];
    const detail = error instanceof TypeError || (error instanceof Error && /fetch|network|load failed/i.test(error.message))
      ? 'Network/CORS/transport failure'
      : 'Request transport failure';
    throw new ApiError(
      0,
      `${detail} contacting KCPG (${method} ${safePath}). Check the configured REST Gateway endpoint and browser network/CORS policy. Correlation ID: ${cid}`,
      cid,
      undefined,
      safePath,
      method,
    );
  }

  if (!response.ok) {
    // A gateway 401 is authoritative session expiry/revocation. Clear the
    // local projector immediately so the UI cannot remain visually authorized
    // after the server has revoked the session. Do not treat 403 the same way:
    // a valid session can legitimately be forbidden for a specific operation.
    if (response.status === 401) {
      try {
        const { useStore } = await import('../store/useStore');
        useStore.getState().setCredentialSession({ status: 'expired', scopes: [] });
      } catch {
        // Authentication cleanup must never mask the authoritative HTTP error.
      }
    }

    const errorText = await response.text();
    let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
    let errorPayload: unknown = { error: errorMessage };
    try {
      const errorJson = JSON.parse(errorText);
      errorPayload = errorJson;
      const extracted = extractErrorMessage(errorJson);
      if (extracted) errorMessage = extracted;
    } catch {
      if (errorText) errorMessage = errorText.slice(0, 300);
      // Do not retain arbitrary non-JSON error bodies: they can contain secrets or HTML.
      errorPayload = { error: errorMessage, body_available: Boolean(errorText) };
    }
    recordBackendPayload({ endpoint, pageId: store.currentPage, method: String(options.method || 'GET'), status: response.status, contentType: response.headers.get('content-type') || 'unknown', correlationId: cid, payload: errorPayload });
    throw new ApiError(response.status, errorMessage, cid, errorText, endpoint, String(options.method || 'GET').toUpperCase());
  }

  if (response.status === 204) {
    recordBackendPayload({ endpoint, pageId: store.currentPage, method: String(options.method || 'GET'), status: response.status, contentType: response.headers.get('content-type') || 'none', correlationId: cid, payload: { no_content: true } });
    return undefined as T;
  }
  const ct = response.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    const payload = await response.json();
    recordBackendPayload({ endpoint, pageId: store.currentPage, method: String(options.method || 'GET'), status: response.status, contentType: ct, correlationId: cid, payload });
    return payload;
  }
  const textPayload = await response.text();
  recordBackendPayload({ endpoint, pageId: store.currentPage, method: String(options.method || 'GET'), status: response.status, contentType: ct || 'text/plain', correlationId: cid, payload: { non_json_response: true, content_length: textPayload.length, preview: textPayload.slice(0, 4000) } });
  return textPayload as T;
}

/** Authoritative KCPG command dispatch — module-level so all api methods can call it directly. */
export function dispatchGovernedCommand(commandId: string, body?: Record<string, unknown>, idempotencyKey = correlationId()) {
  return request(`/commands/${encodeURIComponent(commandId)}`, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(body || {}),
  });
}

export const api = {
  request,
  login: (email: string, password: string) => {
    const workspaceId = useStore.getState().workspacePreferenceId;
    return request('/auth/session', {
      method: 'POST',
      body: JSON.stringify({ email, password, ...(workspaceId ? { workspace_id: workspaceId } : {}) }),
    });
  },
  getSession: () => request('/auth/session'),
  revokeSession: () => request('/auth/session', { method: 'DELETE' }),

  // KDO AI Software Engineering Vertical. These calls deliberately use the
  // same authenticated KCPG transport as the rest of the application.
  getEngineeringCapabilities: () => request('/engineering/console/capabilities'),
  getEngineeringTasks: (limit = 30) => request(`/engineering/console/tasks?limit=${Math.min(Math.max(limit, 1), 100)}`),
  submitEngineeringTask: (payload: { objective: string; acceptance_criteria?: string[]; idempotency_key?: string }) => request('/engineering/console/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  getEngineeringTask: (taskId: string) => request(`/engineering/console/tasks/${encodeURIComponent(taskId)}`),
  getEngineeringTaskEvents: (taskId: string, afterSequence = 0, limit = 200) => request(`/engineering/console/tasks/${encodeURIComponent(taskId)}/events?after_sequence=${Math.max(0, afterSequence)}&limit=${Math.min(Math.max(limit, 1), 500)}`),
  decideEngineeringTask: (taskId: string, decision: 'approve' | 'reject', expectedRevision: number) => request(`/engineering/console/tasks/${encodeURIComponent(taskId)}/decision`, { method: 'POST', body: JSON.stringify({ decision, expected_revision: expectedRevision }) }),
  // Repository binding is routed only through the authenticated KCPG BFF.
  bindEngineeringTaskRepository: (taskId: string, payload: { repository_full_name: string; base_ref?: string; expected_revision: number }) => request(`/engineering/console/tasks/${encodeURIComponent(taskId)}/repository`, { method: 'POST', body: JSON.stringify(payload) }),
  submitEngineeringPlan: (taskId: string, steps: string[]) => request(`/engineering/console/tasks/${encodeURIComponent(taskId)}/plan`, { method: 'POST', body: JSON.stringify({ steps }) }),
  generateEngineeringPlan: (taskId: string) => request(`/engineering/console/tasks/${encodeURIComponent(taskId)}/plan/generate`, { method: 'POST' }),

  getControlCommands: () => request('/commands'),
  getJob: (jobId: string) => request(`/jobs/${encodeURIComponent(jobId)}`),
  getPublishingEvidence: (limit = 100) => request(`/workflow/publishing-evidence?limit=${Math.min(200, Math.max(1, limit))}`),
  getJobs: async () => {
  const raw = await request('/workflow/history');
  const payload = raw?.data ?? raw;
  const runs = Array.isArray(payload) ? payload : (Array.isArray(payload?.history) ? payload.history : (Array.isArray(raw?.history) ? raw.history : []));
  return runs.map((run: any) => ({
    id: run.job_id ?? run.id,
    status: run.state ?? run.status ?? 'unknown',
    name: run.workflow_name ?? 'workflow',
    workspace_id: run.workspace_id,
    brand_id: run.brand_id,
    created_at: run.started_at ?? run.created_at,
    updated_at: run.completed_at ?? run.updated_at,
    ...run,
  }));
},
  getRecentCommandTransactions: (limit = 20, workspaceId?: string) => {
    const query = new URLSearchParams({ limit: String(Math.min(Math.max(limit, 1), 100)) });
    if (workspaceId) query.set('workspace_id', workspaceId);
    return request(`/commands/transactions/recent?${query.toString()}`);
  },
  approveCommandTransaction: (commandId: string, transactionId: string, workspaceId: string) => {
    const activeWorkspaceId = requireWorkspaceContext({ authenticated: useStore.getState().credentialStatus === 'active', workspaceId: useStore.getState().workspaceId }, workspaceId);
    return request(`/commands/${encodeURIComponent(commandId)}/transactions/${encodeURIComponent(transactionId)}/approve`, {
      method: 'POST', body: JSON.stringify({ workspace_id: activeWorkspaceId }),
    });
  },
  getCommandTransactionEvidence: (commandId: string, transactionId: string, limit = 20) =>
    request(`/commands/${encodeURIComponent(commandId)}/transactions/${encodeURIComponent(transactionId)}/evidence?limit=${Math.min(Math.max(limit, 1), 100)}`),
  getOutbox: (workspaceId: string, limit = 100) => {
    const activeWorkspaceId = requireWorkspaceContext({ authenticated: useStore.getState().credentialStatus === 'active', workspaceId: useStore.getState().workspaceId }, workspaceId);
    return request(`/outbox/${encodeURIComponent(activeWorkspaceId)}?limit=${Math.min(Math.max(limit, 1), 100)}`);
  },
  getOutboxItem: (workspaceId: string, itemId: string) => {
    const activeWorkspaceId = requireWorkspaceContext({ authenticated: useStore.getState().credentialStatus === 'active', workspaceId: useStore.getState().workspaceId }, workspaceId);
    return request(`/outbox/${encodeURIComponent(activeWorkspaceId)}/item/${encodeURIComponent(itemId)}`);
  },
  reconcileOutboxItem: (workspaceId: string, itemId: string, body: Record<string, unknown> = {}) =>
    dispatchGovernedCommand('outbox.item.reconcile', { workspace_id: workspaceId, item_id: itemId, ...body }),

  async getDashboardLive(): Promise<LiveDashboard | null> {
    const raw = await request('/dashboard/live');
    return parseLiveDashboard(raw);
  },

  // Circulation
  getCirculationStatus: () => request('/circulation/status'),
  getCirculationSnapshot: () => request('/circulation/snapshot'),
  getCirculationBlockages: () => request('/circulation/blockages'),
  getCirculationHistory: (limit = 20) => request(`/circulation/history?limit=${limit}`),
  checkCirculation: () => dispatchGovernedCommand('circulation.check'),
  healBlockage: (blockageId: string) => dispatchGovernedCommand('circulation.heal', { blockage_id: blockageId }),

  // Pulse & metrics
  getPulseStatus: () => request('/pulse/status'),
  updatePulseThresholds: (thresholds: { maxIdleSec: number; maxWriteLagMs: number }) =>
    dispatchGovernedCommand('pulse.thresholds.update', thresholds),
  getPulseTables: () => request('/pulse/tables'),
  getPulseStagnated: () => request('/pulse/stagnated'),
  getPulseAlerts: () => request('/pulse/alerts'),
  getMetrics: () => request('/metrics'),
  getMetricsResources: () => request('/metrics/resources'),
  queryMetrics: (promql: string) => request(`/metrics/query?q=${encodeURIComponent(promql)}`),
  // AFTER
  getCommandCenterSituation: (scope: 'workspace' | 'species' = 'workspace') =>
    request(`/command-center/situation?scope=${scope}`),
  getBusinessActivationReadiness: async () => {
    const workspaceId = useStore.getState().workspaceId;
    if (!workspaceId) throw new ApiError(403, 'Workspace context required for business activation readiness', 'workspace-required', undefined, '/business-activation/knowledge/read', 'POST');
    const result: any = await request('/business-activation/knowledge/read', {
      method: 'POST',
      body: JSON.stringify({ workspace_id: workspaceId, fact_type: 'business_knowledge', limit: 1 }),
    });
    const data = result?.data ?? result;
    const knowledgeCovered = data?.status === 'COVERED' && data?.answerable === true;
    // Knowledge coverage is one business-intelligence signal, not proof that
    // the workspace runtime has passed its activation gate or is already active.
    return {
      workspace_id: workspaceId,
      activation: { status: 'unknown' },
      activation_ready: false,
      readiness_contract_available: false,
      checks: [{
        key: 'business knowledge coverage',
        state: knowledgeCovered ? 'ready' : 'unknown',
        detail: knowledgeCovered
          ? 'Knowledge Plane confirms answerable business knowledge. Runtime activation readiness is not established by this endpoint.'
          : 'Business knowledge coverage is not confirmed. Runtime activation readiness is not established by this endpoint.',
        required: false,
      }],
      blockers: [],
      source: 'business_activation_knowledge_plane',
      knowledge: data,
    };
  },
  extractBusinessActivationFacts: (body: { workspace_id: string; operator_text: string; fact_types_in_scope: string[] }) => request('/business-activation/extractions', { method: 'POST', body: JSON.stringify(body) }),
  reextractBusinessActivationReview: (body: { workspace_id: string; operator_text: string; fact_type: string; correction_text: string }) => request('/business-activation/review/re-extract', { method: 'POST', body: JSON.stringify(body) }),
  confirmBusinessActivationFacts: async (body: { workspace_id: string; extraction_id: string; proposed_fact_ids: string[] }) => {
    // Keep the durable confirmation behind KCPG authorization, workspace checks,
    // idempotency, and transaction recording. Normalize the gateway envelope to
    // the authoritative Python route payload so callers receive { confirmed, facts }.
    const result: any = await dispatchGovernedCommand('business_activation.facts.confirm', {
      workspace_id: body.workspace_id,
      extraction_id: body.extraction_id,
      proposed_fact_ids: body.proposed_fact_ids,
    });
    return result?.data?.data ?? result?.data ?? result;
  },
  getCurrentBusinessActivationFacts: (body: { workspace_id: string; fact_type: string; subject?: string | null; conditions?: Record<string, unknown> | null; include_superseded?: boolean }) => request('/business-activation/facts/current', { method: 'POST', body: JSON.stringify(body) }),
  readBusinessActivationKnowledge: (body: { workspace_id: string; fact_type: string; subject?: string | null; predicate?: string | null; conditions?: Record<string, unknown> | null; limit?: number }) => request('/business-activation/knowledge/read', { method: 'POST', body: JSON.stringify(body) }),
  answerBusinessActivationQuestion: (body: { workspace_id: string; question: string; fact_type?: string }) => request('/business-activation/agent/answer', { method: 'POST', body: JSON.stringify(body) }),
  understandBusiness: (description: string) => dispatchGovernedCommand('onboarding.understand', { description }),
  planBusiness: (description: string) => dispatchGovernedCommand('onboarding.plan', { description }),
  provisionBusiness: (plan: Record<string, unknown>) => dispatchGovernedCommand('onboarding.provision', { plan }),

  getOperatorEvidenceRecords: (limit = 100) => request(`/operator-evidence/work-items?limit=${Math.min(Math.max(limit, 1), 1000)}`),
  getCausalInvestigation: (correlationId: string, limit = 100) => request(`/command-center/investigations/correlation/${encodeURIComponent(correlationId)}?limit=${Math.min(Math.max(limit, 1), 500)}`),
  getWorkforceExecutionStatus: () => request('/runtime/workforce-execution'),
  getAutonomousWorkforceBridgeStatus: () => request('/runtime/autonomous-workforce-bridge'),
  getCommandCenterReadModel: () => request('/command-center/read-model'),
  getRuntimeDiagnostics: () => request('/command-center/diagnostics'),
  getWorkforceOperationsSources: async () => {
    const results = await Promise.allSettled([
      request('/runtime/workforce-execution'),
      request('/runtime/autonomous-workforce-bridge'),
      request('/command-center/read-model'),
    ]);
    return {
      execution: results[0].status === 'fulfilled' ? results[0].value : null,
      bridge: results[1].status === 'fulfilled' ? results[1].value : null,
      readModel: results[2].status === 'fulfilled' ? results[2].value : null,
    };
  },
  getCommandTransaction: (commandId: string, transactionId: string, workspaceId?: string) => {
    const query = workspaceId ? `?workspace_id=${encodeURIComponent(workspaceId)}` : '';
    return request(`/commands/${encodeURIComponent(commandId)}/transactions/${encodeURIComponent(transactionId)}${query}`);
  },
  getCouncilDecision: (decisionId: string) => request(`/decisions/${encodeURIComponent(decisionId)}`),
  getDecisionExecutionEvidence: (decisionId: string, limit = 20) => request(`/decisions/${encodeURIComponent(decisionId)}/execution-evidence?limit=${limit}`),
  getActionIntentExecutionEvidence: (intentId: string, limit = 20) => request(`/control-plane/action-intents/${encodeURIComponent(intentId)}/evidence?limit=${Math.min(Math.max(limit, 1), 100)}`),
  /** Canonical read-only execution evidence chain: intent → governance → kernel → connector → receipt → outcome → verification → reconciliation. */
  getExecutionDetail: (executionId: string) => request(`/command-center/executions/${encodeURIComponent(executionId)}`),
  getOperatorInvestigation: (executionId: string, limit = 100) => request(`/command-center/investigations/executions/${encodeURIComponent(executionId)}?limit=${Math.min(Math.max(limit, 1), 500)}`),
  getIntegrationsStatus: () => request('/integrations/status'),
  getConnectorFabricReadModel: () => request('/connectors/fabric'),
  getConnectorFabricEvidenceCoverage: () => request('/connectors/fabric/evidence-coverage'),
  getDeepHealth: () => request('/health/deep'),
  getSystemTopology: () => request('/topology'),
  getSystemConnectors: () => request('/system/connectors'),
  getCapabilities: async () => {
    const payload: any = await request('/sector-packs');
    const packs = Array.isArray(payload?.packs) ? payload.packs : [];
    const capabilities = [...new Set(packs.flatMap((pack: any) => Array.isArray(pack?.capabilities) ? pack.capabilities : []))];
    return { capabilities, packs, source: 'sector_pack_portfolio' };
  },
  getAIConfig: () => request('/ai/config'),

  // ─────────────────────────────────────────────────────────────────────────
  // AI Control Plane — read-only projection over the V71 workforce tables.
  // Never executes; never grants authority. Missing tables report UNKNOWN
  // rather than fabricated state. Invariants match src/contracts/aiControlPlane.ts.
  // ─────────────────────────────────────────────────────────────────────────
  getAIControlPlaneSnapshot: () => request('/ai-control-plane/snapshot'),
  getAIControlPlaneKind: (kind: string, limit = 200) =>
    request(
      `/ai-control-plane/kind/${encodeURIComponent(kind)}?limit=${Math.min(Math.max(limit, 1), 500)}`
    ),

  // Failure & Recovery Lab
  getFailureRecoveryContract: () => request('/failure-recovery/contract'),
  getFailureRecoveryRuns: (limit = 50) => request(`/failure-recovery/runs?limit=${limit}`),
  executeFailureScenario: (scenarioId: string, body: Record<string, unknown>) => dispatchGovernedCommand('failure.scenario.execute', { scenario_id: scenarioId, ...body }),
  recoverFailureRun: (runId: string, body: Record<string, unknown> = {}) => dispatchGovernedCommand('failure.run.recover', { run_id: runId, ...body }),
  verifyFailureRun: (runId: string) => dispatchGovernedCommand('failure.run.verify', { run_id: runId }),
  getGovernanceOperationsSources: async () => {
    const results = await Promise.allSettled([
      request('/command-center/read-model'),
      request('/council/history'),
      request('/runtime/autonomous-workforce-bridge'),
    ]);
    return {
      readModel: results[0].status === 'fulfilled' ? results[0].value : null,
      council: results[1].status === 'fulfilled' ? results[1].value : null,
      authority: results[2].status === 'fulfilled' ? results[2].value : null,
    };
  },
  getExecutionOperationsSources: async () => {
    const results = await Promise.allSettled([
      request('/command-center/read-model'),
      request('/runtime/workforce-execution'),
      request('/system/connectors'),
    ]);
    return {
      readModel: results[0].status === 'fulfilled' ? results[0].value : null,
      execution: results[1].status === 'fulfilled' ? results[1].value : null,
      connectors: results[2].status === 'fulfilled' ? results[2].value : null,
    };
  },
  getIntelligenceLearningSources: async () => {
    const results = await Promise.allSettled([
      request('/command-center/read-model'),
      request(directorUrl('/learning/report')),
      request(directorUrl('/learning/contexts')),
      request('/knowledge'),
      request('/dreams/learning-curve'),
      request('/dreams/insights'),
      request('/condition/experiments'),
    ]);
    return {
      readModel: results[0].status === 'fulfilled' ? results[0].value : null,
      learning: results[1].status === 'fulfilled' ? { report: results[1].value, contexts: results[2].status === 'fulfilled' ? results[2].value : null } : null,
      knowledge: results[3].status === 'fulfilled' ? results[3].value : null,
      dreams: results[4].status === 'fulfilled' ? { learning_curve: results[4].value, insights: results[5].status === 'fulfilled' ? results[5].value : null } : null,
      experiments: results[6].status === 'fulfilled' ? results[6].value : null,
    };
  },
  getSystemHealth: () => request('/system/health'),
  getGatewayObservability: () => request('/control-plane/gateway/observability'),
  getGatewaySlo: (availabilityTarget = 0.995, latencyTargetSeconds = 0.5) =>
    request(
      `/control-plane/gateway/slo?availability_target=${availabilityTarget}&latency_target_seconds=${latencyTargetSeconds}`
    ),

  // Guardian
  getCommandAuthorityGuardian: () => request('/control-plane/authority/guardian'),
  getPlatformAuthorityCheck: () => request('/control-plane/authority/platform-check'),
  lockCommandAuthorityGuardian: (reason: string) => request('/control-plane/authority/guardian/lock', { method: 'POST', body: JSON.stringify({ reason }) }),
  unlockCommandAuthorityGuardian: () => request('/control-plane/authority/guardian/unlock', { method: 'POST', body: JSON.stringify({}) }),
  getGuardianStatus: () => request('/guardian/status'),
  getGuardianIssues: () => request('/guardian/issues'),
  getGuardianBlocklist: () => request('/guardian/blocklist'),
  addGuardianBlocklistIp: (ip: string) => dispatchGovernedCommand('guardian.blocklist.add', { ip }),
  removeGuardianBlocklistIp: (ip: string) => dispatchGovernedCommand('guardian.blocklist.remove', { ip }),
  scanGuardian: () => dispatchGovernedCommand('guardian.scan'),
  triggerSecurityScan: () => dispatchGovernedCommand('guardian.security_scan'),
  getReflexTriggers: () => request('/reflexes/triggers'),

  // Condition
  getConditionHealth: () => request('/condition/health'),
  evaluateConditionProbe: (payload: { condition: Record<string, unknown>; event: Record<string, unknown> }) => request('/condition/evaluate', { method: 'POST', body: JSON.stringify(payload) }),
  getConditionBaselines: () => request('/condition/baselines'),
  getConditionExperiments: () => request('/condition/experiments'),
  getConditionDecisions: () => request('/condition/decisions'),

  // Predictions / quality / competitors
  getEngagementForecast: () => request('/predictions/forecast'),
  getOptimalPostingTimes: () => request('/predictions/optimal-times'),
  getPredictionConfidence: () => request('/predictions/confidence'),
  getQualityPosts: () => request('/quality/posts'),
  getQualityHistory: () => request('/quality/history'),
  analyzePostQuality: (content: string) => dispatchGovernedCommand('quality.analyze', { content }),
  getCompetitorsList: () => request('/competitors/list'),
  getCompetitorGaps: () => request('/competitors/gaps'),
  getCompetitorOpportunities: () => request('/competitors/opportunities'),

  // Content engine
  getContentCandidates: () => request('/content/candidates'),
  getContentQueue: () => request('/content/queue'),
  generateTopicCandidate: (prompt: string, category?: string) =>
    dispatchGovernedCommand('content.candidate.stage', { prompt, ...(category ? { category } : {}) }),
  publishContentTopic: (candidateId: string) =>
    dispatchGovernedCommand('publish.execute', { candidate_id: candidateId }),

  // Dreams
  getDreamsStatus: () => request('/dreams/status'),
  getDreamInsights: () => request('/dreams/insights'),
  getDreamLearningCurve: () => request('/dreams/learning-curve'),
  getDreamPatterns: () => request('/dreams/patterns'),
  applyDreamInsight: (insightId: string) => dispatchGovernedCommand('dreams.insight.apply', { insight_id: insightId }),

  // Heartbeat
  getHeartbeatStatus: () => request('/heartbeat/status'),
  getHeartbeatServices: () => request('/heartbeat/services'),
  getHeartbeatHistory: () => request('/heartbeat/history'),

  // Meta
  getMetaStatus: () => request('/meta/status'),
  getMetaEngines: () => request('/meta/engines'),
  getMetaDiagnoses: () => request('/meta/diagnoses'),
  // Legacy endpoint: nodes are engine-id strings, not graph objects. Orchestration
  // views consume getSystemTopology() (GET /topology), the authoritative read model.
  getMetaDependencyGraph: () => request('/meta/dependency-graph'),
  runMetaDiagnose: () => dispatchGovernedCommand('meta.diagnose'),
  runMetaHeal: () => dispatchGovernedCommand('meta.heal'),
  getMetaIncidents: () => request('/meta/incidents'),
  resolveMetaIncident: (incidentId: string) => dispatchGovernedCommand('meta.incident.resolve', { incident_id: incidentId }),

  // Council
  getCouncilMembers: () => request('/council/members'),
  getCouncilStats: () => request('/council/statistics'),
  getCouncilHistory: () => request('/council/history'),
  castCouncilVote: (proposalId: string, vote: 'for' | 'against' | 'abstain') =>
    dispatchGovernedCommand('council.vote', { proposal_id: proposalId, vote }),

  // ─────────────────────────────────────────────────────────────────────────
  // Director — ALWAYS goes through the dedicated /director proxy
  // (role + scope + workspace enforced in directorProxy.js)
  // ─────────────────────────────────────────────────────────────────────────
  // Director — prefer dedicated /director proxy; fall back to BFF /api/v1 path
  getDirectorStatus: async () => {
    try {
      return await request(directorUrl('/status'));
    } catch {
      return request('/director/status');
    }
  },
  getDirectorBriefing: async () => {
    try {
      return await request(directorUrl('/briefing'));
    } catch {
      return request('/director/briefing');
    }
  },
  getDirectorTasks: async () => {
    try {
      return await request(directorUrl('/tasks'));
    } catch {
      return request('/director/tasks');
    }
  },
  getDirectorApprovals: async () => {
    try {
      return await request(directorUrl('/approvals'));
    } catch {
      return request('/director/approvals');
    }
  },
  approveDirectorTask: (taskId: string) => dispatchGovernedCommand('director.task.approve', { task_id: taskId }),
  rejectDirectorTask: (taskId: string) => dispatchGovernedCommand('director.task.reject', { task_id: taskId }),
  verifyDirectorTaskOutcome: (taskId: string, platformScoped = false) => dispatchGovernedCommand(platformScoped ? 'director.platform.task.verify_outcome' : 'director.task.verify_outcome', { task_id: taskId, max_age_seconds: 300 }),
  getDirectorCollaborations: () => request('/director/collaborations'),
  getDirectorHealth: () => request(directorUrl('/health')),
  getDirectorEngines: () => request(directorUrl('/engines')),
  getDirectorDiagnostics: () => request(directorUrl('/diagnostics')),
  getDirectorRootCause: () => request(directorUrl('/diagnostics/root-cause')),
  getDirectorCascading: () => request(directorUrl('/diagnostics/cascading')),
  getDirectorImpact: () => request(directorUrl('/diagnostics/impact')),
  getDirectorRecoveryPlans: () => request(directorUrl('/diagnostics/recovery-plans')),
  getDirectorMissions: (limit = 100, offset = 0) => request(directorUrl(`/missions?limit=${Math.min(100, Math.max(1, limit))}&offset=${Math.max(0, offset)}`)),
  // Skill Ecosystem inspection is workspace-scoped and read-only. The route parameter is an envelope key, not a mission launch.
  getDirectorSkillCatalog: () => request(directorUrl('/missions/workspace/orchestration/skills/catalog?probe_persistence=true')),
  getDirectorSkillOutcomes: (limit = 100) => request(directorUrl(`/missions/workspace/orchestration/skills/outcomes?limit=${Math.min(200, Math.max(1, limit))}`)),
  getDirectorPlatformIncidents: (limit = 25, offset = 0) => request(directorUrl(`/platform/incidents?limit=${Math.min(100, Math.max(1, limit))}&offset=${Math.max(0, offset)}`)),
  getDirectorPlatformIncidentControl: (missionId: string, limit = 100) => request(directorUrl(`/platform/incidents/${encodeURIComponent(missionId)}/control?limit=${Math.min(200, Math.max(1, limit))}`)),
  getDirectorMissionGraph: (missionId?: string) => request(directorUrl(`/missions/graph${missionId ? `?mission_id=${encodeURIComponent(missionId)}` : ''}`)),
  getDirectorMissionControl: (missionId: string, limit = 100, staleAfterSeconds = 300) => request(directorUrl(`/missions/${encodeURIComponent(missionId)}/control?limit=${Math.min(Math.max(limit, 1), 200)}&stale_after_seconds=${Math.min(Math.max(staleAfterSeconds, 1), 86400)}`)),
  getDirectorMissionTimeline: (missionId: string, limit = 100) => request(directorUrl(`/missions/${encodeURIComponent(missionId)}/orchestration/timeline?limit=${limit}`)),
  designDirectorMissionWorkforce: (missionId: string, body: { task_ids: string[]; objective?: string; success_criteria?: string[]; constraints?: string[] }) => request(directorUrl(`/missions/${encodeURIComponent(missionId)}/orchestration/workforce/design`), { method: 'POST', body: JSON.stringify(body) }),
  previewDirectorMissionWorkforce: (missionId: string, body: { task_ids: string[]; objective?: string; success_criteria?: string[]; constraints?: string[] }) => request(directorUrl(`/missions/${encodeURIComponent(missionId)}/orchestration/workforce/preview`), { method: 'POST', body: JSON.stringify(body) }),
  finalizeDirectorAdvisoryMission: (missionId: string) => request(directorUrl(`/missions/${encodeURIComponent(missionId)}/orchestration/advisory/finalize`), { method: 'POST', body: JSON.stringify({}) }),
  stageDirectorMissionEditorialDraft: (missionId: string, taskId?: string) => {
    const query = taskId ? `?task_id=${encodeURIComponent(taskId)}` : '';
    return request(directorUrl(`/missions/${encodeURIComponent(missionId)}/editorial-draft${query}`), {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },
  getDirectorWorkerWaves: (missionId: string, limit = 50) => request(directorUrl(`/missions/${encodeURIComponent(missionId)}/orchestration/worker-waves?limit=${Math.min(Math.max(limit, 1), 100)}`)),
  reconcileDirectorWorkerWaves: (missionId: string, body: { reason: string; idempotency_key: string; correlation_id: string; max_waves: number }) => request(directorUrl(`/missions/${encodeURIComponent(missionId)}/orchestration/worker-waves/reconcile-stale`), { method: 'POST', body: JSON.stringify(body) }),
  getDirectorWorkerWave: (missionId: string, waveId: string) => request(directorUrl(`/missions/${encodeURIComponent(missionId)}/orchestration/worker-waves/${encodeURIComponent(waveId)}`)),
  assessDirectorSwarm: (missionId: string, body: { task_ids: string[]; idempotency_prefix: string; correlation_id: string }) => request(directorUrl(`/missions/${encodeURIComponent(missionId)}/orchestration/swarm/assess`), { method: 'POST', body: JSON.stringify(body) }),
  executeDirectorSwarmAgent: (missionId: string, agentId: string, body: { objective: string; inputs: Record<string, unknown>; idempotency_prefix: string; correlation_id: string; timeout_seconds: number }) => request(directorUrl(`/missions/${encodeURIComponent(missionId)}/orchestration/agents/${encodeURIComponent(agentId)}/execute`), { method: 'POST', body: JSON.stringify(body) }),
  getDirectorCognitionAuthority: () => request(directorUrl('/platform/cognition/authority')),
  runDirectorCognitionAssessment: () => request(directorUrl('/platform/cognition/assessment'), { method: 'POST' }),
  setDirectorCognitionAuthorityMode: (mode: 'off' | 'shadow' | 'adaptive' | 'enforce', reason: string) =>
    request(directorUrl('/platform/cognition/authority/mode'), {
      method: 'POST',
      body: JSON.stringify({ mode, reason }),
    }),
  getDirectorDecisionContext: (maxAgeSeconds = 300) => request(directorUrl(`/decision-context?max_age_seconds=${maxAgeSeconds}`)),
  getDirectorSignals: (limit = 50) => request(directorUrl(`/signals?limit=${limit}`)),
  getDirectorDecisions: (limit = 50) => request(directorUrl(`/decisions?limit=${limit}`)),
  getDirectorAlerts: (limit = 50) => request(directorUrl(`/alerts?limit=${limit}`)),
  getDirectorCapabilities: () => request(directorUrl('/capabilities')),
  getDirectorOutlook: () => request(directorUrl('/outlook')),
  getDirectorAllocation: () => request(directorUrl('/allocation')),
  getDirectorSummary: () => request(directorUrl('/summary')),
  getDirectorInitiatives: () => request(directorUrl('/initiatives')),
  getDirectorStrategicPlans: (limit = 50) => request(directorUrl(`/strategic-plans?limit=${limit}`)),
  getDirectorWorkspaceAdmissionPolicy: () => request(directorUrl('/workspace/admission-policy')),
  saveDirectorWorkspaceAdmissionPolicy: (body: {
    policy: {
      schema_version: 'kdo.director.mission-admission-policy.v1';
      enabled: boolean;
      auto_admit_actions: string[];
      approval_modes: Record<string, 'none' | 'single' | 'dual'>;
      max_estimated_tokens: number;
      max_tasks: number;
      allowed_specialists: Array<{ engine_id: string; capability: string }>;
    };
    expected_revision: number;
    reason: string;
  }) => request(directorUrl('/workspace/admission-policy'), {
    method: 'PUT',
    body: JSON.stringify(body),
  }),
  grantDirectorVerificationAuthority: (body: { reason: string }) => request(directorUrl('/workload/identities/director/verification-authority'), {
    method: 'POST',
    body: JSON.stringify(body),
  }),
  grantDirectorSwarmAuthority: (body: { reason: string }) => request(directorUrl('/workload/identities/director/swarm-authority'), {
    method: 'POST',
    body: JSON.stringify(body),
  }),
  grantDirectorPublishHandoffAuthority: (body: { reason: string }) => request(directorUrl('/workload/identities/director/publish-handoff-authority'), {
    method: 'POST',
    body: JSON.stringify(body),
  }),
  provisionDirectorWorkloadIdentity: (body: { reason: string }) => request(directorUrl('/workload/identities/director'), {
    method: 'POST',
    body: JSON.stringify(body),
  }),
  provisionEngineeringWorkerIdentity: (body: { worker_id: string; reason: string }) => request(directorUrl('/workload/identities/engineering-worker'), {
    method: 'POST',
    body: JSON.stringify(body),
  }),
  activateEngineeringWorkerIdentity: (agentId: string, body: {
    worker_id: string;
    public_jwk: { kty: 'OKP'; crv: 'Ed25519'; x: string };
    environment?: string;
    key_ttl_seconds?: number;
    session_ttl_seconds?: number;
    reason: string;
  }) => request(directorUrl(`/workload/identities/engineering-worker/${encodeURIComponent(agentId)}/activate`), {
    method: 'POST',
    body: JSON.stringify(body),
  }),
  enrollDirectorRuntimeWorkloadKey: (body: { reason: string }) => request(directorUrl('/workload/runtime-key/enroll-and-verify'), {
    method: 'POST',
    body: JSON.stringify(body),
  }),
  probeDirectorWorkloadSessionRenewal: () => request(directorUrl('/workload/session-renewal-probe'), {
    method: 'POST',
  }),
  enrollDirectorWorkloadKey: (body: {
    agent_id: string;
    public_jwk: { kty: 'OKP'; crv: 'Ed25519'; x: string };
    key_ttl_seconds: number | null;
    session_ttl_seconds: number;
    reason: string;
  }) => request(directorUrl('/workload/keys'), {
    method: 'POST',
    body: JSON.stringify(body),
  }),
  renewDirectorWorkloadSession: (body: {
    agent_id: string;
    public_jwk: { kty: 'OKP'; crv: 'Ed25519'; x: string };
    session_ttl_seconds: number;
    reason: string;
  }) => request(directorUrl('/workload/sessions/renew'), {
    method: 'POST',
    body: JSON.stringify(body),
  }),
  getDirectorWorkloadIssuanceNonce: (body: {
    workspace_id: string;
    agent_id: string;
    public_jwk: { kty: 'OKP'; crv: 'Ed25519'; x: string };
  }) => request(directorUrl('/workload/nonce'), {
    method: 'POST',
    body: JSON.stringify(body),
  }),
  issueDirectorWorkloadToken: (body: {
    workspace_id: string;
    agent_id: string;
    public_jwk: { kty: 'OKP'; crv: 'Ed25519'; x: string };
    requested_scopes: string[];
    possession_proof: string;
  }) => request(directorUrl('/workload/token'), {
    method: 'POST',
    body: JSON.stringify(body),
  }),
  getDirectorStrategicPlanVerification: (planId: string, maxAgeSeconds = 300) => request(directorUrl(`/strategic-plans/${encodeURIComponent(planId)}/verification?max_age_seconds=${maxAgeSeconds}`)),
  reviseDirectorStrategicPlan: (planId: string, body: {
    success_criteria: string[];
    constraints: string[];
    expected_source_context_fingerprint: string;
    expected_revision: number;
    idempotency_key: string;
    reason: string;
  }) => request(directorUrl(`/strategic-plans/${encodeURIComponent(planId)}/revise`), {
    method: 'PATCH',
    body: JSON.stringify(body),
  }),
  getDirectorCorrelations: () => request(directorUrl('/correlations')),
  getDirectorDailyBriefing: () => request(directorUrl('/daily-briefing')),
  getDirectorLearningReport: () => request(directorUrl('/learning/report')),
  getDirectorCapabilityLearning: (capability: string) => request(directorUrl(`/learning/capability/${encodeURIComponent(capability)}`)),
  getDirectorLearningContexts: () => request(directorUrl('/learning/contexts')),
  getDirectorLearningTimePatterns: () => request(directorUrl('/learning/time-patterns')),
  getDirectorLearningFailures: (limit = 50) => request(directorUrl(`/learning/failures?limit=${limit}`)),
  getDirectorLearningSlowest: (limit = 50) => request(directorUrl(`/learning/slowest?limit=${limit}`)),
  getDirectorOodaState: () => request(directorUrl('/ooda/state')),
  getDirectorOodaWorldModel: () => request(directorUrl('/ooda/world-model')),
  getDirectorOodaPriorities: () => request(directorUrl('/ooda/priorities')),
  getDirectorOodaActionPreferences: () => request(directorUrl('/ooda/action-preferences')),
  getDirectorOodaCausalInsights: () => request(directorUrl('/ooda/causal-insights')),
  getDirectorOodaLearnerReport: () => request(directorUrl('/ooda/learner-report')),
  getDirectorOodaIntelligenceReport: () => request(directorUrl('/ooda/intelligence-report')),
  getDirectorMetaStatus: () => request(directorUrl('/meta/status')),
  getDirectorMetaImpact: () => request(directorUrl('/meta/impact')),
  getDirectorMetaTopology: () => request(directorUrl('/meta/topology')),
  getDirectorMetaRootCause: () => request(directorUrl('/meta/root-cause')),
  getDirectorMetaCascading: () => request(directorUrl('/meta/cascading')),
  getDirectorMetaRecoveryPlans: () => request(directorUrl('/meta/recovery-plans')),
  getDirectorMetaAlerts: () => request(directorUrl('/meta/alerts')),
  getDirectorMetaIncidents: () => request(directorUrl('/meta/incidents')),
  getDirectorMetaLearningReport: () => request(directorUrl('/meta/learning/report')),
  getDirectorMetaEngineLearning: (engine: string) => request(directorUrl(`/meta/learning/engine/${encodeURIComponent(engine)}`)),
  getDirectorMetaEngineReport: (engine: string) => request(directorUrl(`/meta/engine/${encodeURIComponent(engine)}`)),
  getDirectorSupervisionState: (options: {
    transitionOffset?: number;
    transitionLimit?: number;
    receiptOffset?: number;
    receiptLimit?: number;
  } = {}) => {
    const bounded = {
      transition_offset: Math.min(1_000_000, Math.max(0, Math.trunc(options.transitionOffset ?? 0))),
      transition_limit: Math.min(100, Math.max(1, Math.trunc(options.transitionLimit ?? 25))),
      receipt_offset: Math.min(1_000_000, Math.max(0, Math.trunc(options.receiptOffset ?? 0))),
      receipt_limit: Math.min(100, Math.max(1, Math.trunc(options.receiptLimit ?? 25))),
    };
    const query = new URLSearchParams(Object.entries(bounded).map(([key, value]) => [key, String(value)]));
    return request(directorUrl(`/supervision/state?${query.toString()}`));
  },
  reconcileDirectorSupervisionCycle: (cycleId: string, body: {
    expected_version: number;
    idempotency_key: string;
    evidence_refs: string[];
    reason_code: string;
  }) => request(directorUrl(`/supervision/cycles/${encodeURIComponent(cycleId)}/reconcile`), {
    method: 'POST',
    headers: { 'Idempotency-Key': body.idempotency_key },
    body: JSON.stringify(body),
  }),

  // Workflows
  getWorkflows: () => request('/workflow/status'),
  getWorkflowHistory: () => request('/workflow/history'),

  // Posts / chat / image
  getPosts: () => request('/posts'),
  createPost: (data: any) => dispatchGovernedCommand('posts.create_draft', data),
  deletePost: (postId: string) => dispatchGovernedCommand('posts.delete', { post_id: postId }),
  aiChat: (message: string, context?: any) => dispatchGovernedCommand('ai.chat', { message, ...(context ? { context } : {}) }),
  generateImage: (prompt: string, style?: string) => dispatchGovernedCommand('image.generate', { prompt, ...(style ? { style } : {}) }),

  // Brands / workspaces / users / tenants
  getBrands: () => {
    const workspaceId = useStore.getState().workspaceId;
    return workspaceId ? request(`/workspaces/${encodeURIComponent(workspaceId)}/brands`) : Promise.resolve(unsupportedEndpoint('/brands', 'Workspace context required for brand listing.'));
  },
  getBrand: (brandId: string) => request(`/brands/${brandId}`),
  createBrand: (body: { name: string; slug?: string; domain?: string; voice_tone?: string; theme_color?: string; [k: string]: any }) => {
    const workspaceId = useStore.getState().workspaceId;
    if (!workspaceId) return Promise.reject(new Error('Workspace context required to create a brand'));
    return dispatchGovernedCommand('brand.create', { workspace_id: workspaceId, ...body });
  },
  getWorkspaces: () => request('/workspaces'),
  switchWorkspace: async (workspaceId: string) => {
    const id = workspaceId.trim();
    if (!id) throw new Error('Workspace ID is required');
    // Workspace switching is an authoritative session operation at the gateway,
    // not a backend tenant mutation or local UI state change.
    const result: any = await request('/auth/session/workspace', { method: 'POST', body: JSON.stringify({ workspace_id: id }) });
    const session = normalizeGatewaySession(await request('/auth/session'));
    if (!workspaceMatches(session, id)) {
      throw new Error('Gateway did not confirm the requested workspace session binding');
    }
    return { result, session };
  },
  createWorkspace: (body: { name: string; slug?: string; description?: string; plan?: string }) =>
    dispatchGovernedCommand('workspace.create', body),
  getAIProfiles: (workspaceIdOverride?: string) => {
    const workspaceId = workspaceIdOverride ?? useStore.getState().workspaceId;
    if (!workspaceId) return Promise.reject(new Error('Workspace context required for AI profiles'));
    return request(`/workspaces/${encodeURIComponent(workspaceId)}/ai-profiles`);
  },
  // Runs the backend's synthetic, non-executing provider verification. The
  // request remains workspace-scoped and uses the authenticated KCPG session.
  runAIProviderVerification: () =>
    request('/ai/provider-verification/run', { method: 'POST', body: JSON.stringify({}) }),
  createAIProfile: (body: { name: string; role?: string; system_prompt?: string; base_model?: string; [k: string]: any }) => {
    const workspaceId = useStore.getState().workspaceId;
    if (!workspaceId) return Promise.reject(new Error('Workspace context required to create an AI profile'));
    return dispatchGovernedCommand('ai_profile.create', { workspace_id: workspaceId, ...body });
  },
  indexKnowledge: (body: { title?: string; content: string; doc_type?: string }) =>
    dispatchGovernedCommand('knowledge.create', body),
  getSocialAccounts: () => {
    const workspaceId = useStore.getState().workspaceId;
    if (!workspaceId) return Promise.reject(new Error('Workspace context required for social accounts'));
    return request(`/workspaces/${encodeURIComponent(workspaceId)}/social-accounts`);
  },
  createSocialAccount: (body: { platform: string; [k: string]: any }) => {
    const workspaceId = useStore.getState().workspaceId;
    if (!workspaceId) return Promise.reject(new Error('Workspace context required'));
    return dispatchGovernedCommand('social_account.create', { workspace_id: workspaceId, ...body });
  },
  healthCheckSocialAccount: (accountId: string) =>
    dispatchGovernedCommand('social_account.health_check', { account_id: accountId }),
  getUsers: () => request('/users'),
  getTenants: () => request('/tenants'),

  // Analytics
  getAnalytics: () => request('/analytics'),
  getAnalyticsPerformance: (range?: string) => {
    const allowed = new Set(['7d', '30d', '90d', '1y']);
    const query = range && allowed.has(range) ? `?range=${encodeURIComponent(range)}` : '';
    return request(`/analytics/performance${query}`);
  },
  getPostsPerformance: () => request('/analytics/posts-performance'),
  getTokenUsage: () => request('/analytics/token-usage'),
  getEngagementHeatmap: () => request('/analytics/engagement-heatmap'),

  // Schedule / messages / notifications
  getSchedule: () => request('/schedule'),
  triggerBrandPost: (brandId: string) => {
    const id = String(brandId || '').trim();
    if (!id) return Promise.reject(new Error('Brand ID is required to trigger a post'));
    const workspaceId = useStore.getState().workspaceId;
    if (!workspaceId) return Promise.reject(new Error('Workspace context required to trigger a post'));

    const keyScope = `${workspaceId}:${id}`;
    const idempotencyKey = pendingManualPostKeys.get(keyScope) || correlationId();
    pendingManualPostKeys.set(keyScope, idempotencyKey);

    return request('/workflow/trigger', {
      method: 'POST',
      body: JSON.stringify({ brand_id: id, idempotency_key: idempotencyKey }),
    }).then((response) => {
      if (pendingManualPostKeys.get(keyScope) === idempotencyKey) {
        pendingManualPostKeys.delete(keyScope);
      }
      return response;
    });
  },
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
  // Evidence-backed, workspace-scoped AI Brain read model. All methods are GET-only.
  getIntelligenceBrainOverview: () => request('/intelligence/brain/overview'),
  getIntelligenceBrainActivity: (limit = 50, offset = 0) => request(`/intelligence/brain/activity?limit=${Math.min(Math.max(limit, 1), 200)}&offset=${Math.max(0, offset)}`),
  getIntelligenceBrainDecisions: (source: 'council_decisions' | 'director_decisions' = 'director_decisions', limit = 50, offset = 0) => request(`/intelligence/brain/decisions?source=${source}&limit=${Math.min(Math.max(limit, 1), 200)}&offset=${Math.max(0, offset)}`),
  getIntelligenceBrainCognition: (source: 'agent_workforce_events' | 'director_observations' = 'agent_workforce_events', limit = 50, offset = 0) => request(`/intelligence/brain/cognition?source=${source}&limit=${Math.min(Math.max(limit, 1), 200)}&offset=${Math.max(0, offset)}`),
  getIntelligenceBrainReceipts: (limit = 50, offset = 0) => request(`/intelligence/brain/receipts?limit=${Math.min(Math.max(limit, 1), 200)}&offset=${Math.max(0, offset)}`),
  getIntelligenceBrainContract: () => request('/intelligence/brain/contract'),
  getOrganismHands: () => request('/organism/hands'),
  getOrganismSleep: () => request('/organism/sleep'),
  getOrganismBody: () => request('/organism/body'),
  getOrganismCensus: () => request('/organism/census'),

  getBotStatus: () => request('/bot/status'),
  getFeatures: () => request('/features'),
  getPlugins: () => request('/plugins'),
  uploadPDFsForMerger: (files: File[], workspaceId: string, outputName: string) => {
    const form = new FormData();
    files.forEach((file) => form.append('files', file, file.name));
    form.append('command', 'merge_pdfs');
    form.append('workspace_id', workspaceId);
    form.append('output_name', outputName);
    return request('/plugins/pdf_merger/upload', { method: 'POST', body: form });
  },
  executePDFMerger: (fileIds: string[], workspaceId: string, outputName: string) => request('/plugins/pdf_merger/execute', {
    method: 'POST',
    body: JSON.stringify({ command: 'merge_pdfs', workspace_id: workspaceId, params: { file_ids: fileIds, output_name: outputName } }),
  }),
  getBusinessAutomationRules: () => request('/business-automation/rules'),
  createBusinessAutomationRule: (rule: Record<string, unknown>) => request('/business-automation/rules', { method: 'POST', body: JSON.stringify(rule) }),
  updateBusinessAutomationRule: (ruleId: string, patch: Record<string, unknown>) => request(`/business-automation/rules/${encodeURIComponent(ruleId)}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  getIntegrations: () => request('/integrations'),
  getWebsiteIntegrations: () => request('/website-integrations'),
  registerWebsiteIntegration: (payload: {
    integration_id: string;
    app_name: string;
    environment: string;
    base_url: string;
    publish_path: string;
    event_types: string[];
    capabilities: string[];
    publish_status: 'draft';
    website_api_token: string;
  }) => request('/website-integrations', { method: 'POST', body: JSON.stringify(payload) }),
  issueWebsiteConnectorCredential: (integrationId: string) =>
    request(`/website-integrations/${encodeURIComponent(integrationId)}/credentials`, { method: 'POST', body: JSON.stringify({}) }),
  revokeWebsiteConnectorCredential: (integrationId: string, credentialId: string) =>
    request(`/website-integrations/${encodeURIComponent(integrationId)}/credentials/${encodeURIComponent(credentialId)}`, { method: 'DELETE' }),
  getRules: () => request('/rules'),
  getKeys: () => request('/keys'),
  issueEngineeringWorkerCredential: (payload: { tenant_id: string; expires_in_days: number }) =>
    request('/keys/engineering-worker', { method: 'POST', body: JSON.stringify(payload) }),
  createKey: (name: string, scopes: string[] = ['read'], expiresInDays = 30) =>
    dispatchGovernedCommand('api_key.generate', { label: name, scopes, expires_in_days: expiresInDays }),
  revokeKey: (keyId: string) => dispatchGovernedCommand('api_key.revoke', { key_id: keyId }),
  getAlerts: () => request('/alerts'),
  getEvents: () => request('/events'),
  getServices: () => request('/services'),
  getSLOHealth: () => request('/slo/health'),
  getSLOPlatform: () => request('/slo/platform'),
  getTopology: () => request('/topology'),
  getTracesRecent: () => request('/traces/recent'),
  getPersona: () => request('/persona'),
  getAIPersona: () => request('/ai/persona'),
  getRepos: () => request('/github/repos'),
  getGitHubCI: () => request('/github/ci'),
  getGitHubRepoPullRequests: (owner: string, repo: string, state: 'open' | 'closed' | 'all' = 'open') =>
    request(`/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls?state=${state}`),
  getGitHubRepoIssues: (owner: string, repo: string, state: 'open' | 'closed' | 'all' = 'open') =>
    request(`/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues?state=${state}`),
  getApplications: () => request('/applications'),
  getKnowledge: () => request('/knowledge'),
  // Governed reusable knowledge evidence review. Approval and promotion are
  // separate human-authorized operations; neither is inferred by the UI.
  getBrandKnowledgeEntries: (brandId: string) => request(`/brands/${encodeURIComponent(brandId)}/knowledge`),
  getKnowledgeEvidenceReviews: (brandId: string, status: 'pending' | 'approved' | 'rejected' | 'superseded' | 'all' = 'pending') =>
    request(`/brands/${encodeURIComponent(brandId)}/knowledge-evidence-reviews?status=${status}&limit=100`),
  runLightweightKnowledgeReview: () =>
    request('/admin/knowledge/lightweight-review', { method: 'POST', body: JSON.stringify({}) }),
  applyLightweightKnowledgeReview: () =>
    request('/admin/knowledge/lightweight-review/apply', { method: 'POST', body: JSON.stringify({}) }),
  submitKnowledgeEvidenceReview: (brandId: string, knowledgeId: string, claimScope = 'empirical_claim_support') =>
    request(`/brands/${encodeURIComponent(brandId)}/knowledge/${encodeURIComponent(knowledgeId)}/evidence-review`, { method: 'POST', body: JSON.stringify({ claim_scope: claimScope }) }),
  decideKnowledgeEvidenceReview: (brandId: string, caseId: string, payload: { decision: 'approved' | 'rejected'; notes: string; source_id?: string; source_url?: string; source_title?: string; source_type?: string; trust_class?: string }) =>
    request(`/brands/${encodeURIComponent(brandId)}/knowledge-evidence-reviews/${encodeURIComponent(caseId)}/decision`, { method: 'POST', body: JSON.stringify(payload) }),
  promoteKnowledgeEvidenceReview: (brandId: string, caseId: string) =>
    request(`/brands/${encodeURIComponent(brandId)}/knowledge-evidence-reviews/${encodeURIComponent(caseId)}/promote`, { method: 'POST', body: JSON.stringify({}) }),
  getMetabolismStatus: () => request('/metabolism/status'),
  getMetabolismPlans: () => request('/metabolism/plans'),
  getRateLimits: () => request('/rate-limits'),

  // ─────────────────────────────────────────────────────────────────────────
  // Provider / integration catalog.
  //
  // `/proxy/api/web/providers` does not exist on this backend (404). The
  // canonical integration catalog is `/integrations`, which returns the
  // connected/disconnected state of every provider, platform, and
  // infrastructure dependency in one payload:
  //
  //   { ok, connected: 4,
  //     integrations: [{ id, connected }, ...] }
  //
  // We adapt that shape to `{ providers: [...] }` so callers that expect a
  // providers array (SectorPlatform, twitter status, etc.) keep working.
  // Each entry is decorated with a derived `status`/`state` alias so that
  // filters looking for status='active' still match.
  // ─────────────────────────────────────────────────────────────────────────
  getProviderCatalog: async () => {
    try {
      const payload: any = await request('/integrations');
      const integrations: any[] = Array.isArray(payload?.integrations) ? payload.integrations : [];
      const providers = integrations.map((entry: any) => {
        const connected = entry?.connected === true;
        return {
          id: String(entry?.id ?? 'unknown'),
          connected,
          status: connected ? 'active' : 'inactive',
          state: connected ? 'active' : 'inactive',
        };
      });
      return {
        providers,
        connected: Number(payload?.connected ?? providers.filter((p) => p.connected).length),
        source: 'integrations_catalog',
      };
    } catch {
      // Fail soft: the Sector Platform page treats an empty providers array
      // as UNKNOWN rather than an error.
      return { providers: [], connected: 0, source: 'integrations_catalog_unavailable' };
    }
  },

  getTwitterProviderStatus: async () => {
    try {
      const payload: any = await request('/integrations');
      const integrations: any[] = Array.isArray(payload?.integrations) ? payload.integrations : [];
      const twitter = integrations.find(
        (entry: any) => String(entry?.id ?? entry?.provider ?? '').toLowerCase() === 'twitter' || String(entry?.id ?? entry?.provider ?? '').toLowerCase() === 'x'
      );
      if (!twitter || typeof twitter.connected !== 'boolean') {
        return { provider: 'twitter', available: null, status: 'unknown', message: 'The integrations response did not provide an authoritative X/Twitter connection state.', providers: integrations };
      }
      return {
        provider: 'twitter',
        available: twitter.connected,
        status: twitter.connected ? 'ready' : 'not_ready',
        message: typeof twitter.message === 'string' ? twitter.message : undefined,
        providers: integrations,
      };
    } catch (error: any) {
      return { provider: 'twitter', available: null, status: 'unknown', message: error?.message || 'Integrations endpoint unavailable.', providers: [] };
    }
  },

  // Autonomy / governance — reads go direct to backend; mutations flow through KCPG
  getAutonomyStatus: () => request('/owner/autonomy'),
  getAutonomousLoop: () => request('/autonomy/loop'),
  getCircuitBreakers: () => request('/autonomy/circuit-breakers'),
  getLearnedPatterns: () => request('/autonomy/patterns'),
  stepAutonomousLoop: () => dispatchGovernedCommand('autonomy.loop.step'),
  resetCircuitBreaker: (breakerId: string) => dispatchGovernedCommand('autonomy.circuit_breaker.reset', { breaker_id: breakerId }),
  setAutonomyMode: (mode: string) => dispatchGovernedCommand('autonomy.mode.set', { mode }),
  setLockdownMode: (value: boolean | string) => dispatchGovernedCommand('guardian.lockdown', { lockdown: value === true || value === 'true' }),

};

export { api as apiClient };

export default api;
