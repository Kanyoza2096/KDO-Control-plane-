import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { getKCPGOrigin, getKCPGRestBase, isAllowedKCPGUrl } from '../lib/kcpgEndpoint';
import { INITIAL_AUTHORITY_SNAPSHOT, deriveAuthorityState, type AuthoritySnapshot } from '../lib/authorityState';
import { INITIAL_GUARDIAN, type GuardianSnapshot } from '../lib/commandGuardian';
import type { AutonomyLevel } from '../lib/autonomyPolicy';
import { runGovernedCommand, type CommandRunResult } from '../lib/controlPlaneCommands';

// ─── TYPES ──────────────────────────────────────────────────────

export interface SystemStatus {
  status: 'operational' | 'degraded' | 'critical' | 'unknown';
  version?: string;
  uptime_seconds?: number;
  server_time?: string;
}

export interface ActivityEvent {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  message: string;
  source?: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

export interface WorkflowItem {
  id: string;
  name: string;
  category: string;
  runtime: string;
  status: 'idle' | 'running' | 'completed' | 'queued' | 'failed' | 'paused' | 'unknown' | 'active' | 'stopped' | 'error';
  healthScore: number | null;
  throughput: string;
  latencyMs: number | null;
  lastExecuted: string | null;
  activeExecutions?: number;
  failureRate?: number | null;
  p95Ms?: number | null;
  type?: string;
  lastRun?: string;
  nextRun?: string;
  description?: string;
}

export interface CouncilMember {
  id: string;
  name: string;
  role: string;
  status: 'active' | 'inactive' | 'unknown' | 'voted_approve' | 'voted_reject' | 'deliberating' | 'abstained' | 'idle';
  voteStatus?: 'voted_approve' | 'voted_reject' | 'abstain' | 'pending';
  reputationScore?: number | null;
  confidence?: number | null;
  latency?: string;
  avatar?: string;
  comment?: string;
}

export interface ProposalItem {
  id: string;
  title: string;
  description?: string;
  status: 'pending' | 'approved' | 'rejected' | 'quarantined' | 'executed' | 'deliberating' | 'unknown';
  protocol?: string;
  riskScore?: number | null;
  costImpact?: string;
  latencyDelta?: string;
  proposedBy?: string;
  timeRemainingSec?: number | null;
  totalVotes?: number | null;
  approvalPercentage?: number | null;
  dissentPoints?: string[];
  votes?: {
    for: number;
    against: number;
    abstain: number;
  };
  createdBy?: string;
  createdAt?: string;
  expiresAt?: string;
}

export interface SubsystemNode {
  id: string;
  name: string;
  status: 'online' | 'degraded' | 'offline' | 'recovering' | 'nominal' | 'active' | 'warning' | 'maintenance' | 'unknown' | 'operational';
  type?: string;
  code?: string;
  /** Presentation geometry is optional and is never inferred from missing backend fields. */
  orbitRadius?: number | null;
  speed?: number | null;
  loadPercentage?: number | null;
  temperatureC?: number | null;
  connections?: number | null;
  health?: number | null;
  latencyMs?: number | null;
  metrics?: Record<string, any>;
  children?: SubsystemNode[];
}

export interface PowerSwitchNode {
  id: string;
  name: string;
  status: 'on' | 'off' | 'error' | 'transitioning';
  type: string;
  lastToggled?: string;
  enabled: boolean;
}

export interface SecurityIncident {
  id: string;
  type?: string;
  title?: string;
  severity: 'low' | 'medium' | 'high' | 'critical' | 'unknown';
  status: 'open' | 'investigating' | 'mitigating' | 'neutralized' | 'resolved' | 'escalated' | 'unknown';
  description?: string;
  vector?: string;
  affectedNodes?: number | null;
  detectedAt: string;
  mttr?: string;
  threatActor?: string;
  aiSuggestedAction?: string;
  resolvedAt?: string;
  source?: string;
  correlationId?: string;
}

export interface NeuralModelStat {
  id: string;
  name: string;
  status: 'active' | 'training' | 'error' | 'optimizing' | 'inactive';
  accuracy: number;
  latency: number;
  version: string;
  lastOptimized?: string;
}

/**
 * A single sample in the rolling metrics history.
 *
 * `t` is a locale time string (HH:MM:SS) used for display only.
 * `epochMs` is the authoritative monotonic timestamp — it makes
 * cross-midnight delta computation safe. It's optional so persisted
 * history from older app versions remains loadable; `computeDelta`
 * falls back to HH:MM:SS wrap detection when it's absent.
 */
export interface MetricsHistoryPoint {
  t: string;
  epochMs?: number;
  apiCalls: number;
  posts: number;
  cpu: number;
}

// ─── URL HELPERS ────────────────────────────────────────────────

function normalizeRestEndpoint(raw: string): string {
  let url = (raw || '').trim().replace(/\/+$/, '');
  if (!url) return '';
  url = url.replace(/^ws:\/\//i, 'http://').replace(/^wss:\/\//i, 'https://');
  if (!/\/api\/v1$/i.test(url)) url = `${url}/api/v1`;
  return url;
}

// ─── CONFIGURATION ─────────────────────────────────────────────

const DEFAULT_GATEWAY = typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:3100';

export const API_CONFIG = {
  get REST_BASE() {
    // Keep every frontend data path on the same gateway. Previously this client
    // ignored VITE_KCPG_ORIGIN while apiClient.ts honored it.
    try {
      return getKCPGRestBase();
    } catch {
      return normalizeRestEndpoint(DEFAULT_GATEWAY);
    }
  },
  get WS_BASE() {
    return (
      import.meta.env.VITE_KCPG_WS_BASE ||
      `${getKCPGOrigin()}/socket.io`
    );
  },
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
};

// ─── SAFE STORAGE ──────────────────────────────────────────────

export const safeStorage = {
  getItem<T>(key: string, fallback: T): T {
    if (typeof window === 'undefined') return fallback;
    try {
      const item = localStorage.getItem(key);
      if (!item) return fallback;
      return JSON.parse(item) as T;
    } catch {
      return fallback;
    }
  },
  setItem<T>(key: string, value: T): boolean {
    if (typeof window === 'undefined') return false;
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  removeItem(key: string): boolean {
    if (typeof window === 'undefined') return false;
    try {
      localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  },
};

// ─── API CLIENT ─────────────────────────────────────────────────

export interface HttpLog {
  id: string;
  method: string;
  url: string;
  status: number | null;
  error: string;
  page: string;
  timestamp: string;
  durationMs?: number | null;
  contentType?: string | null;
  correlationId?: string | null;
}

function sanitizeHttpDiagnosticText(value: unknown): string {
  let text = typeof value === 'string' ? value : String(value ?? '');
  text = text
    .replace(/\bBearer\s+[^\s,;]+/gi, 'Bearer [REDACTED]')
    .replace(/(authorization|cookie|set-cookie|x-api-key|access[_-]?token|refresh[_-]?token|master[_-]?token)(\s*[:=]\s*)[^\s,;]+/gi, '$1$2[REDACTED]')
    .replace(/\beyJ[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}\.[a-zA-Z0-9_-]{8,}\b/g, '[REDACTED_JWT]')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ');
  return text.slice(0, 1000);
}

export class APIError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    public data?: any
  ) {
    super(`API Error ${status}: ${statusText}`);
    this.name = 'APIError';
  }
}

export class RequestAbortedError extends Error {
  constructor(message: string = 'Request was cancelled') {
    super(message);
    this.name = 'RequestAbortedError';
  }
}

export interface RequestOptions extends RequestInit {
  timeout?: number;
  retries?: number;
}

function clearLegacyAuthStorage() {
  if (typeof window === 'undefined') return;
  for (const key of ['token', 'auth_token', 'master_token', 'x-api-key', 'supabase_token', 'user', 'control-center-storage']) {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  }
}

export class APIClient {
  private baseURL: string;
  private abortControllers: Map<string, AbortController> = new Map();
  private pendingRequests: Map<string, Promise<any>> = new Map();

  constructor(baseURL: string) { this.baseURL = normalizeRestEndpoint(baseURL); }

  /** @deprecated Authentication is cookie-based. */
  setToken(_token: string | null) { clearLegacyAuthStorage(); }

  private getAuthHeaders(): HeadersInit { 
    const headers: Record<string, string> = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
    return headers;
  }

  private getRequestKey(url: string, options: RequestInit): string {
    return `${options.method || 'GET'}:${url}`;
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const {
      timeout = API_CONFIG.TIMEOUT,
      retries = 0,
      ...fetchOptions
    } = options;

    // Resolve the gateway base at request time so the store client and the
    // dedicated apiClient cannot silently drift to different authorities.
    const isAuth = path.startsWith('/auth') || path.includes('/auth/');
    // Browser transport is gateway-only. Python/backend services remain behind KCPG.
    const defaultBase = getKCPGRestBase();
    const configuredBase = useStore.getState().restEndpoint || defaultBase;
    const base = isAllowedKCPGUrl(configuredBase) ? configuredBase.replace(/\/+$/, '') : defaultBase.replace(/\/+$/, '');
    const url = path.startsWith('http')
      ? path
      : path.startsWith('/')
        ? `${base}${path}`
        : `${base}/${path}`;

    if (!isAllowedKCPGUrl(url)) {
      throw new APIError(400, 'KCPG endpoint policy rejected the request target');
    }

    const key = this.getRequestKey(url, fetchOptions);

    if (this.pendingRequests.has(key)) {
      return this.pendingRequests.get(key) as Promise<T>;
    }

    const controller = new AbortController();
    const signal = controller.signal;
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    const requestId = crypto.randomUUID?.() || `req-${Date.now()}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`;
    this.abortControllers.set(requestId, controller);

    const promise = this.executeRequest<T>(url, {
      ...fetchOptions,
      signal,
      headers: {
        ...this.getAuthHeaders(),
        ...fetchOptions.headers,
      },
    })
      .then((result) => {
        this.pendingRequests.delete(key);
        return result;
      })
      .catch(async (error) => {
        this.pendingRequests.delete(key);
        
        if (retries < API_CONFIG.RETRY_ATTEMPTS) {
          const isNetworkError = error instanceof TypeError || error instanceof DOMException;
          const isServerError = error instanceof APIError && error.status >= 500;
          
          if (isNetworkError || isServerError) {
            const delay = API_CONFIG.RETRY_DELAY * Math.pow(2, retries);
            await new Promise((resolve) => setTimeout(resolve, delay));
            return this.request<T>(path, { ...options, retries: retries + 1 });
          }
        }

        if (error instanceof DOMException && error.name === 'AbortError') {
          throw new RequestAbortedError('Request timed out');
        }

        if (error instanceof APIError && error.status === 401) {
          this.setToken(null);
          throw error;
        }

        throw error;
      })
      .finally(() => {
        clearTimeout(timeoutId);
        this.abortControllers.delete(requestId);
      });

    this.pendingRequests.set(key, promise);
    return promise;
  }

  private async executeRequest<T>(url: string, options: RequestInit): Promise<T> {
    const startedAt = Date.now();
    const method = String(options.method || 'GET').toUpperCase();
    const logId = globalThis.crypto?.randomUUID?.() || `http-${startedAt}-${Math.random().toString(36).slice(2, 9)}`;
    const pathname = (() => {
      try { return new URL(url).pathname; } catch { return url.split('?')[0]; }
    })();
    const initialLog: HttpLog = {
      id: logId,
      method,
      url: pathname,
      status: null,
      error: '',
      page: typeof window !== 'undefined' ? (useStore.getState().currentPage || 'unknown') : 'server',
      timestamp: new Date(startedAt).toISOString(),
      durationMs: null,
      contentType: null,
    };
    useStore.getState().addHttpLog(initialLog);

    try {
      const response = await fetch(url, {
        ...options,
        credentials: 'include',
      });

      let data: any = null;
      let contentType = response.headers.get('content-type');
      if (response.status !== 204) {
        try {
          const text = await response.text();
          if (text && contentType && contentType.includes('application/json')) {
            try { data = JSON.parse(text); } catch { data = text; }
          } else {
            data = text;
          }
        } catch {
          data = null;
        }
      }

      let errorMessage = '';
      if (!response.ok) {
        errorMessage = response.statusText || 'Request failed';
        if (data) {
          if (typeof data === 'string') errorMessage = data;
          else if (typeof data === 'object') errorMessage = data.message || data.error || data.detail || errorMessage;
        }
      }
      useStore.getState().updateHttpLog(logId, {
        status: response.status,
        error: sanitizeHttpDiagnosticText(errorMessage),
        durationMs: Date.now() - startedAt,
        contentType,
        correlationId: response.headers.get('x-correlation-id') || response.headers.get('x-request-id'),
      });

      if (!response.ok) throw new APIError(response.status, errorMessage, data);
      if (response.status === 204) return {} as T;
      return data as T;
    } catch (error) {
      const status = error instanceof APIError ? error.status : null;
      const message = error instanceof Error ? error.message : 'Unknown request failure';
      useStore.getState().updateHttpLog(logId, {
        status,
        error: sanitizeHttpDiagnosticText(message),
        durationMs: Date.now() - startedAt,
      });
      throw error;
    }
  }

  cancelRequest(requestId: string): boolean {
    const controller = this.abortControllers.get(requestId);
    if (controller) {
      controller.abort();
      this.abortControllers.delete(requestId);
      return true;
    }
    return false;
  }

  cancelAllRequests(): void {
    for (const [id, controller] of this.abortControllers) {
      controller.abort();
    }
    this.abortControllers.clear();
    this.pendingRequests.clear();
  }

  async get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  async post<T>(path: string, data?: any, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(path: string, data?: any, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }

  async patch<T>(path: string, data?: any, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }
}

// Singleton instance
export const apiClient = new APIClient(API_CONFIG.REST_BASE);

// ─── STORE STATE INTERFACE ─────────────────────────────────────

interface ControlCenterState {
  // Ephemeral, in-memory handoff from AI Chat to the governed Director plan builder.
  directorPlanHandoff: { instruction: string; sourceConversationId: string | null; sourceCollaborationRunId?: string | null; createdAt: string } | null;
  setDirectorPlanHandoff: (handoff: ControlCenterState['directorPlanHandoff']) => void;
  guardianConversationHandoff: { instruction: string; sourceConversationId: string | null; createdAt: string } | null;
  setGuardianConversationHandoff: (handoff: ControlCenterState['guardianConversationHandoff']) => void;
  contentConversationHandoff: { instruction: string; sourceConversationId: string | null; createdAt: string } | null;
  setContentConversationHandoff: (handoff: ControlCenterState['contentConversationHandoff']) => void;
  councilConversationHandoff: { instruction: string; sourceConversationId: string | null; createdAt: string } | null;
  setCouncilConversationHandoff: (handoff: ControlCenterState['councilConversationHandoff']) => void;
  aiBrainConversationHandoff: { instruction: string; sourceConversationId: string | null; createdAt: string } | null;
  setAIBrainConversationHandoff: (handoff: ControlCenterState['aiBrainConversationHandoff']) => void;
  // Frontend HTTP diagnostics (metadata only; never store response bodies or credentials)
  httpLogs: HttpLog[];
  addHttpLog: (log: HttpLog) => void;
  updateHttpLog: (id: string, patch: Partial<HttpLog>) => void;
  clearHttpLogs: () => void;

  // Navigation
  currentPage: string;
  setCurrentPage: (page: string) => void;
  isAuthenticated: boolean;
  setIsAuthenticated: (auth: boolean) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;

  // System Status
  systemStatus: SystemStatus['status'];
  setSystemStatus: (status: SystemStatus['status']) => void;

  // Activities
  activities: ActivityEvent[];
  setActivities: (activities: ActivityEvent[]) => void;
  addActivity: (activity: Omit<ActivityEvent, 'id' | 'timestamp'>) => void;
  clearActivities: () => void;

  // Workflows
  workflows: WorkflowItem[];
  setWorkflows: (workflows: WorkflowItem[]) => void;
  toggleWorkflowStatus: (id: string) => Promise<CommandRunResult>;

  // Council
  activeProposal: ProposalItem | null;
  setActiveProposal: (proposal: ProposalItem | null) => void;
  councilMembers: CouncilMember[];
  setCouncilMembers: (members: CouncilMember[]) => void;
  castVote: (memberId: string, vote: 'voted_approve' | 'voted_reject') => Promise<void>;
  authorizeProposal: () => Promise<void>;
  quarantineProposal: () => Promise<void>;

  // Guardian Security
  incidents: SecurityIncident[];
  incidentsLoaded: boolean;
  setIncidents: (incidents: SecurityIncident[]) => void;
  neutralizeIncident: (id: string) => Promise<void>;
  threatLevel: number;
  setThreatLevel: (level: number) => void;

  // Director Subsystems
  subsystems: SubsystemNode[];
  setSubsystems: (subsystems: SubsystemNode[]) => void;
  selectedSubsystem: SubsystemNode | null;
  setSelectedSubsystem: (node: SubsystemNode | null) => void;
  recalibrateSubsystem: (id: string) => Promise<void>;

  // Universal Switch
  switches: PowerSwitchNode[];
  setSwitches: (switches: PowerSwitchNode[]) => void;
  toggleSwitch: (id: string) => Promise<void>;
  emergencyGridScram: () => Promise<void>;

  // AI Brain Models
  models: NeuralModelStat[];
  setModels: (models: NeuralModelStat[]) => void;
  triggerModelOptimization: (id: string) => Promise<void>;

  // Connection
  wsEndpoint: string;
  restEndpoint: string;
  setWsEndpoint: (url: string) => void;
  setRestEndpoint: (url: string) => void;
  setWorkspaceId: (id: string) => void;

  // Hybrid Command Center scope
  commandCenterScope: 'workspace' | 'species';
  setCommandCenterScope: (scope: 'workspace' | 'species') => void;

  credentialStatus: 'active' | 'expired' | 'revoked' | 'disconnected' | 'unknown';
  credentialScopes: string[];
  /** Verified KCPG subject; memory-only identity metadata, never an authority grant. */
  principalId?: string;
  setCredentialSession: (session: { status: 'active' | 'expired' | 'revoked' | 'disconnected' | 'unknown'; scopes?: string[];
  role?: 'viewer' | 'operator' | 'owner' | 'admin';
  workspaceId?: string;
  principalId?: string;
  }) => void;
  socketConnected: boolean;
  setSocketConnected: (connected: boolean) => void;
  socketTransport: string;
  setSocketTransport: (transport: string) => void;
  isUsingLiveBackendData: boolean;
  setIsUsingLiveBackendData: (live: boolean) => void;
  wsConnected: boolean;
  setWsConnected: (v: boolean) => void;

  // Backend Config & Stats
  backendConfig: any;
  setBackendConfig: (config: any) => void;
  stats: { apiCalls: number; postsPublished: number; messagesToday: number };
  setStats: (stats: { apiCalls: number; postsPublished: number; messagesToday: number }) => void;
  healthMatrix: Array<{ service: string; status: string; latency_ms: number }>;
  setHealthMatrix: (matrix: Array<{ service: string; status: string; latency_ms: number }>) => void;
  latencyHistory: number[];
  setLatencyHistory: (history: number[]) => void;
  dataChannelStatus: { socketIO: string; restPolling: string; supabaseRealtime: string };
  authorityState: AuthoritySnapshot;
  autonomyLevel: AutonomyLevel;
  setAutonomyLevel: (level: AutonomyLevel) => void;
  guardian: GuardianSnapshot;
  setGuardian: (guardian: GuardianSnapshot) => void;
  setAuthorityEvidence: (evidence: Partial<AuthoritySnapshot>) => void;
  setDataChannelStatus: (status: { socketIO: string; restPolling: string; supabaseRealtime: string }) => void;
  pluginStatus: Array<{ name: string; status: string; commands: number }>;
  setPluginStatus: (status: Array<{ name: string; status: string; commands: number }>) => void;
  aiProviderHealth: Array<{ provider: string; model: string; available: boolean; latency_ms: number }>;
  setAIProviderHealth: (health: Array<{ provider: string; model: string; available: boolean; latency_ms: number }>) => void;
  workflowMetrics: { running: number; queued: number; failed_today: number; completed_today: number };
  setWorkflowMetrics: (metrics: { running: number; queued: number; failed_today: number; completed_today: number }) => void;
  systemResources: { cpu_percent: number; memory_percent: number; disk_percent: number };
  setSystemResources: (resources: { cpu_percent: number; memory_percent: number; disk_percent: number }) => void;
  integrationStatus: Array<{ id: string; platform: string; healthy: boolean }>;
  setIntegrationStatus: (status: Array<{ id: string; platform: string; healthy: boolean }>) => void;

  // Command authority telemetry
  lastCommand: { id: string; lifecycle: string; message: string; at: string; transactionId?: string; correlationId?: string } | null;
  setLastCommand: (command: { id: string; lifecycle: string; message: string; at: string; transactionId?: string; correlationId?: string } | null) => void;

  // Toast Notifications
  toastMessage: string | null;
  toastTimer: NodeJS.Timeout | null;
  showToast: (msg: string, duration?: number) => void;
  hideToast: () => void;

  // Metrics & Workspace
  metricsHistory: MetricsHistoryPoint[];
  lastSyncAt: string | null;
  setLastSyncAt: (ts: string | null) => void;
  workspaceId: string;
  workspacePreferenceId: string;
  operatorRole: 'viewer' | 'operator' | 'owner' | 'admin';

  // Live Stats Updater
  updateLiveStats: (stats: any) => void;
}

// ─── CONFIRM ACTION HELPER ─────────────────────────────────────

const confirmAction = async (options: {
  title: string;
  body: string;
  confirmLabel?: string;
  danger?: boolean;
  minRole?: 'viewer' | 'operator' | 'admin' | 'owner' | 'species';
}): Promise<boolean> => {
  return window.confirm(`${options.title}\n\n${options.body}`);
};

// ─── CREATE STORE ──────────────────────────────────────────────

export const useStore = create<ControlCenterState>()(
  devtools(
    persist(
      (set, get) => ({
      // ─── HTTP Diagnostics ─────────────────────────────────
      directorPlanHandoff: null,
      setDirectorPlanHandoff: (handoff) => set({ directorPlanHandoff: handoff }),
      guardianConversationHandoff: null,
      setGuardianConversationHandoff: (handoff) => set({ guardianConversationHandoff: handoff }),
      contentConversationHandoff: null,
      setContentConversationHandoff: (handoff) => set({ contentConversationHandoff: handoff }),
      councilConversationHandoff: null,
      setCouncilConversationHandoff: (handoff) => set({ councilConversationHandoff: handoff }),
      aiBrainConversationHandoff: null,
      setAIBrainConversationHandoff: (handoff) => set({ aiBrainConversationHandoff: handoff }),
      httpLogs: [],
      addHttpLog: (log) => set((state) => ({ httpLogs: [log, ...state.httpLogs].slice(0, 500) })),
      updateHttpLog: (id, patch) => set((state) => ({
        httpLogs: state.httpLogs.map((log) => log.id === id ? { ...log, ...patch } : log),
      })),
      clearHttpLogs: () => set({ httpLogs: [] }),

      // ─── Navigation ──────────────────────────────────────
      currentPage: 'system-command-center',
      setCurrentPage: (page) => set({ currentPage: page }),
      isAuthenticated: false,
      setIsAuthenticated: (auth) => set({ isAuthenticated: auth }),
      commandPaletteOpen: false,
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
      mobileNavOpen: false,
      setMobileNavOpen: (open) => set({ mobileNavOpen: open }),

      // ─── System Status ──────────────────────────────────
      systemStatus: 'unknown',
      setSystemStatus: (status) => set({ systemStatus: status }),

      // ─── Activities ──────────────────────────────────────
      activities: [],
      setActivities: (activities) => set({ activities }),
      addActivity: (act) => {
        const newAct: ActivityEvent = {
          ...act,
          id: `evt-${Date.now()}-${crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`,
          timestamp: new Date().toISOString()
        };
        set((state) => ({
          activities: [newAct, ...state.activities.slice(0, 49)]
        }));
      },
      clearActivities: () => set({ activities: [] }),

      // ─── Workflows ──────────────────────────────────────
      workflows: [],
      setWorkflows: (workflows) => set({ workflows }),
      toggleWorkflowStatus: async (id) => {
        const result = await runGovernedCommand('workflow.toggle', { workflow_id: id });
        if (!result.ok) throw new Error(result.message);
        return result;
      },

      // ─── Council ─────────────────────────────────────────
      activeProposal: null,
      setActiveProposal: (proposal) => set({ activeProposal: proposal }),
      councilMembers: [],
      setCouncilMembers: (members) => set({ councilMembers: members }),
      
      castVote: async (memberId, vote) => {
        const { activeProposal } = get();
        if (!activeProposal) throw new Error('No active proposal');
        const mapped = vote === 'voted_approve' ? 'for' : 'against';
        const result = await runGovernedCommand('council.vote.cast', { proposal_id: activeProposal.id, member_id: memberId, vote: mapped });
        get().showToast(result.message);
        if (!result.ok) throw new Error(result.message);
      },

      authorizeProposal: async () => {
        const { activeProposal } = get();
        if (!activeProposal) throw new Error('No active proposal');
        const result = await runGovernedCommand('council.proposal.authorize', { proposal_id: activeProposal.id });
        get().showToast(result.message);
        if (!result.ok) throw new Error(result.message);
      },

      quarantineProposal: async () => {
        const { activeProposal } = get();
        if (!activeProposal) throw new Error('No active proposal');
        const result = await runGovernedCommand('council.proposal.quarantine', { proposal_id: activeProposal.id });
        get().showToast(result.message);
        if (!result.ok) throw new Error(result.message);
      },

      // ─── Guardian Security ──────────────────────────────
      incidents: [],
      incidentsLoaded: false,
      setIncidents: (incidents) => set({ incidents, incidentsLoaded: true }),
      neutralizeIncident: async (id) => {
        const result = await runGovernedCommand('guardian.incident.neutralize', { incident_id: id });
        get().showToast(result.message);
        if (!result.ok) throw new Error(result.message);
      },
      threatLevel: 0,
      setThreatLevel: (level) => set({ threatLevel: level }),

      // ─── Director Subsystems ─────────────────────────────
      subsystems: [],
      setSubsystems: (subsystems) => set({ subsystems }),
      selectedSubsystem: null,
      setSelectedSubsystem: (node) => set({ selectedSubsystem: node }),
      recalibrateSubsystem: async (id) => {
        const result = await runGovernedCommand('director.subsystem.recalibrate', { subsystem_id: id });
        get().showToast(result.message);
        if (!result.ok) throw new Error(result.message);
      },

      // ─── Universal Switch ────────────────────────────────
      switches: [],
      setSwitches: (switches) => set({ switches }),
      toggleSwitch: async (id) => {
        const result = await runGovernedCommand('switch.toggle', { switch_id: id });
        get().showToast(result.message);
        if (!result.ok) throw new Error(result.message);
      },
      emergencyGridScram: async () => {
        const result = await runGovernedCommand('switch.scram');
        get().showToast(result.message);
        if (!result.ok) throw new Error(result.message);
      },

      // ─── AI Brain Models ──────────────────────────────────
      models: [],
      setModels: (models) => set({ models }),
      triggerModelOptimization: async (id) => {
        const result = await runGovernedCommand('model.optimize', { model_id: id });
        get().showToast(result.message);
        if (!result.ok) throw new Error(result.message);
      },

      // ─── Connection ──────────────────────────────────────
      wsEndpoint: API_CONFIG.WS_BASE,
      restEndpoint: API_CONFIG.REST_BASE,
      setWsEndpoint: (url) => set({ wsEndpoint: url.trim() }),
      setRestEndpoint: (url) => {
        const normalized = url.trim().replace(/\/+$/, '');
        const withApiV1 = normalized.endsWith('/api/v1') ? normalized : `${normalized}/api/v1`;
        set({ restEndpoint: withApiV1 });
      },
      setWorkspaceId: (id) => set({ workspaceId: id.trim() }),

      // ─── Hybrid Command Center scope ─────────────────────
      commandCenterScope: 'workspace',
      setCommandCenterScope: (scope) => set({ commandCenterScope: scope }),

      credentialStatus: 'disconnected',
      credentialScopes: [],
      principalId: undefined,
      setCredentialSession: (session) => {
        clearLegacyAuthStorage();

        // The gateway session is the only source of identity and authority.
        // Missing role/scopes/workspace are UNKNOWN, never implicit owner,
        // wildcard access, or a previously selected workspace.
        const authenticated = session.status === 'active';
        const validRoles = new Set(['viewer', 'operator', 'admin', 'owner']);
        const role = authenticated && validRoles.has(String(session.role || '').toLowerCase())
          ? String(session.role).toLowerCase() as 'viewer' | 'operator' | 'admin' | 'owner'
          : undefined;
        const scopes = Array.isArray(session.scopes)
          ? [...new Set(session.scopes.filter((scope): scope is string => typeof scope === 'string' && scope.trim().length > 0))]
          : [];
        const authorized = authenticated && Boolean(role) && scopes.length > 0;
        const workspaceId = authenticated && typeof session.workspaceId === 'string'
          ? session.workspaceId.trim()
          : '';

        set({
          ...(authenticated && workspaceId ? { workspacePreferenceId: workspaceId } : {}),
          isAuthenticated: authenticated,
          credentialStatus: session.status,
          credentialScopes: authorized ? scopes : [],
          // This comes only from the authoritative GET /auth/session response.
          // It is intentionally memory-only and is cleared on disconnect.
          principalId: authenticated && typeof session.principalId === 'string' && session.principalId.trim()
            ? session.principalId.trim()
            : undefined,
          operatorRole: role || 'viewer',
          workspaceId,
          authorityState: deriveAuthorityState({
            ...get().authorityState,
            authenticated,
            authorized,
            rest: get().authorityState.rest,
          }),
        });
        safeStorage.removeItem('workspace_id');
      },
      socketConnected: false,
      setSocketConnected: (connected) => {
        set({ socketConnected: connected, wsConnected: connected });
      },
      socketTransport: 'websocket',
      setSocketTransport: (transport) => set({ socketTransport: transport }),
      isUsingLiveBackendData: false,
      setIsUsingLiveBackendData: (live) => set({ isUsingLiveBackendData: live }),
      wsConnected: false,
      setWsConnected: (v) => set({ wsConnected: v, socketConnected: v }),

      // ─── Backend Config & Stats ──────────────────────────
      backendConfig: null,
      setBackendConfig: (config) => set({ backendConfig: config }),
      
      stats: { apiCalls: 0, postsPublished: 0, messagesToday: 0 },
      setStats: (stats) => set({ stats }),
      
      healthMatrix: [],
      setHealthMatrix: (matrix) => set({ healthMatrix: matrix }),
      
      latencyHistory: [],
      setLatencyHistory: (history) => set({ latencyHistory: history }),
      
      dataChannelStatus: {
        socketIO: 'disconnected',
        restPolling: 'inactive',
        supabaseRealtime: 'unsubscribed',
      },
      authorityState: INITIAL_AUTHORITY_SNAPSHOT,
      autonomyLevel: 'L1',
      setAutonomyLevel: (level) => set({ autonomyLevel: level }),
      guardian: INITIAL_GUARDIAN,
      setGuardian: (guardian) => set({ guardian }),
      setAuthorityEvidence: (evidence) => set({ authorityState: deriveAuthorityState({ ...get().authorityState, ...evidence }) }),
      setDataChannelStatus: (status) => set({ dataChannelStatus: status }),
      
      pluginStatus: [],
      setPluginStatus: (status) => set({ pluginStatus: status }),
      
      aiProviderHealth: [],
      setAIProviderHealth: (health) => set({ aiProviderHealth: health }),
      
      workflowMetrics: { running: 0, queued: 0, failed_today: 0, completed_today: 0 },
      setWorkflowMetrics: (metrics) => set({ workflowMetrics: metrics }),
      
      systemResources: { cpu_percent: 0, memory_percent: 0, disk_percent: 0 },
      setSystemResources: (resources) => set({ systemResources: resources }),
      
      integrationStatus: [],
      setIntegrationStatus: (status) => set({ integrationStatus: status }),

      // ─── Command authority telemetry ─────────────────────
      lastCommand: null,
      setLastCommand: (command) => set({ lastCommand: command }),

      // ─── Toast Notifications ─────────────────────────────
      toastMessage: null,
      toastTimer: null,
      showToast: (msg, duration = 3200) => {
        const { toastTimer } = get();
        if (toastTimer) clearTimeout(toastTimer);

        set({ toastMessage: msg });

        const timer = setTimeout(() => {
          if (get().toastMessage === msg) {
            set({ toastMessage: null, toastTimer: null });
          }
        }, duration);

        set({ toastTimer: timer });
      },
      hideToast: () => {
        const { toastTimer } = get();
        if (toastTimer) clearTimeout(toastTimer);
        set({ toastMessage: null, toastTimer: null });
      },

      // ─── Metrics & Workspace ─────────────────────────────
      metricsHistory: [],
      lastSyncAt: null,
      setLastSyncAt: (ts) => set({ lastSyncAt: ts }),
      // Security context is session-authoritative. Never hydrate workspace/role from browser storage.
      workspaceId: '',
      workspacePreferenceId: '',
      operatorRole: 'viewer',

      // ─── Live Stats Updater ──────────────────────────────
      updateLiveStats: (stats) => {
        if (!stats) return;

        set((state) => {
          const apiCalls = stats.api_calls_today ?? stats.counters?.events_emitted ?? state.stats.apiCalls;
          const postsPublished = stats.posts_published ?? stats.counters?.posts_today ?? state.stats.postsPublished;
          const messagesToday = stats.messages_today ?? stats.counters?.messages_today ?? state.stats.messagesToday;

          const resources = stats.metrics?.resources || stats.resources;
          const systemResources = resources
            ? {
                cpu_percent: resources.cpu_percent ?? state.systemResources.cpu_percent,
                memory_percent: resources.memory_percent ?? state.systemResources.memory_percent,
                disk_percent: resources.disk_percent ?? state.systemResources.disk_percent,
              }
            : state.systemResources;

          const integrationStatus = stats.integration_status ||
            (stats.services
              ? Object.entries(stats.services).map(([platform, v]: [string, any]) => ({
                  id: platform,
                  platform,
                  healthy: Boolean(v?.ok ?? v?.healthy ?? v),
                }))
              : state.integrationStatus);

          let systemStatus = state.systemStatus;
          if (stats.status === 'ok' || stats.status === 'operational') systemStatus = 'operational';
          else if (stats.status === 'degraded') systemStatus = 'degraded';
          else if (stats.status === 'critical') systemStatus = 'critical';

          // `epochMs` is the monotonic timestamp used by computeDelta to make
          // trailing-window math safe across midnight boundaries. `t` remains
          // display-only.
          const nowMs = Date.now();
          const point: MetricsHistoryPoint = {
            t: new Date(nowMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            epochMs: nowMs,
            apiCalls: Number(apiCalls) || 0,
            posts: Number(postsPublished) || 0,
            cpu: Number(systemResources.cpu_percent) || 0,
          };
          const metricsHistory = [...(state.metricsHistory || []), point].slice(-60);

          return {
            stats: { apiCalls, postsPublished, messagesToday },
            systemResources,
            integrationStatus,
            systemStatus,
            isUsingLiveBackendData: true,
            lastSyncAt: new Date(nowMs).toISOString(),
            metricsHistory,
            backendConfig: {
              version: stats.version || state.backendConfig?.version,
              config: stats.config || state.backendConfig?.config,
              uptime_seconds: stats.uptime_seconds ?? state.backendConfig?.uptime_seconds,
              server_time: stats.server_time,
              services: stats.services || state.backendConfig?.services,
            },
          };
        });
      },
      }),
      {
        name: 'control-center-storage',
        // Persist only non-security config. Security context comes from the Gateway session.
        partialize: (state) => ({
          commandCenterScope: state.commandCenterScope,
          restEndpoint: state.restEndpoint,
          wsEndpoint: state.wsEndpoint,
          // Persist only as a hint; it never grants workspace access.
          workspacePreferenceId: state.workspacePreferenceId,
        }),
      }
    ),
    { name: 'ControlCenterStore' }
  )
);
