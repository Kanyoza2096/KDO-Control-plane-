import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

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
  status: 'active' | 'paused' | 'stopped' | 'error';
  type: string;
  lastRun?: string;
  nextRun?: string;
  description?: string;
}

export interface CouncilMember {
  id: string;
  name: string;
  role: string;
  status: 'active' | 'inactive';
  voteStatus?: 'voted_approve' | 'voted_reject' | 'abstain' | 'pending';
  avatar?: string;
}

export interface ProposalItem {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'approved' | 'rejected' | 'quarantined' | 'executed';
  votes: {
    for: number;
    against: number;
    abstain: number;
  };
  createdBy: string;
  createdAt: string;
  expiresAt?: string;
}

export interface SubsystemNode {
  id: string;
  name: string;
  status: 'online' | 'degraded' | 'offline' | 'recovering';
  type: string;
  health: number;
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
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'investigating' | 'neutralized' | 'resolved';
  description: string;
  detectedAt: string;
  resolvedAt?: string;
  source?: string;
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

// ─── CONFIGURATION ─────────────────────────────────────────────

export const API_CONFIG = {
  get REST_BASE() {
    return (
      import.meta.env.VITE_KCPG_REST_BASE ||
      import.meta.env.VITE_API_URL ||
      (process.env.NODE_ENV === 'development'
        ? 'http://localhost:3100/api/v1'
        : 'https://kanyoza-digital-organism-gateway.onrender.com/api/v1')
    );
  },
  get WS_BASE() {
    return (
      import.meta.env.VITE_WS_URL ||
      (process.env.NODE_ENV === 'development'
        ? 'ws://localhost:3100/socket.io'
        : 'wss://kanyoza-digital-organism-gateway.onrender.com/socket.io')
    );
  },
  TIMEOUT: 30000,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
  MASTER_API_TOKEN: import.meta.env.VITE_MASTER_API_TOKEN || 'sk_live_sokxvhusu5im875wnh6z4',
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

export class APIClient {
  private baseURL: string;
  private token: string | null = null;
  private abortControllers: Map<string, AbortController> = new Map();
  private pendingRequests: Map<string, Promise<any>> = new Map();

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    // Load token from storage, localStorage, or environment
    this.token = safeStorage.getItem<string | null>('token', null) ||
                 localStorage.getItem('auth_token') ||
                 import.meta.env.VITE_MASTER_API_TOKEN ||
                 'sk_live_sokxvhusu5im875wnh6z4';
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      safeStorage.setItem('token', token);
      localStorage.setItem('auth_token', token);
    } else {
      safeStorage.removeItem('token');
      localStorage.removeItem('auth_token');
    }
  }

  getToken(): string | null {
    if (this.token) return this.token;
    
    // Try multiple sources
    const storedToken = safeStorage.getItem<string | null>('token', null) ||
                        localStorage.getItem('auth_token') ||
                        import.meta.env.VITE_MASTER_API_TOKEN ||
                        'sk_live_sokxvhusu5im875wnh6z4';
    
    if (storedToken) {
      this.token = storedToken;
    }
    
    return this.token;
  }

  private getAuthHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    
    // Get token from multiple sources
    const token = this.getToken() || 
                  localStorage.getItem('auth_token') ||
                  import.meta.env.VITE_MASTER_API_TOKEN ||
                  'sk_live_sokxvhusu5im875wnh6z4';
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
      headers['X-API-Key'] = token;
    }
    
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

    const url = `${this.baseURL}${path}`;
    const key = this.getRequestKey(url, fetchOptions);

    // Deduplicate identical requests
    if (this.pendingRequests.has(key)) {
      return this.pendingRequests.get(key) as Promise<T>;
    }

    const controller = new AbortController();
    const signal = controller.signal;
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, timeout);

    const requestId = crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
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
        
        // Handle retries for network errors or 5xx
        if (retries < API_CONFIG.RETRY_ATTEMPTS) {
          const isNetworkError = error instanceof TypeError || 
                                 error instanceof DOMException;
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
          // Clear invalid token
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

  private async executeRequest<T>(
    url: string,
    options: RequestInit
  ): Promise<T> {
    const response = await fetch(url, {
      ...options,
      credentials: 'include',
    });

    // Handle 204 No Content
    if (response.status === 204) {
      return {} as T;
    }

    // Read the body ONCE, before checking status
    let data: any = null;
    
    try {
      const text = await response.text();
      const contentType = response.headers.get('content-type');
      if (text && contentType && contentType.includes('application/json')) {
        try {
          data = JSON.parse(text);
        } catch {
          data = text;
        }
      } else {
        data = text;
      }
    } catch (error) {
      data = null;
    }

    // Check if response is not ok AFTER reading body
    if (!response.ok) {
      let errorMessage = response.statusText || 'Request failed';
      
      if (data) {
        if (typeof data === 'string') {
          errorMessage = data;
        } else if (typeof data === 'object') {
          errorMessage = data.message || data.error || data.detail || 
                        data.statusText || errorMessage;
        }
      }
      
      throw new APIError(response.status, errorMessage, data);
    }

    return data as T;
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
  toggleWorkflowStatus: (id: string) => Promise<void>;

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
  credentialStatus: 'active' | 'expired' | 'revoked' | 'disconnected' | 'unknown';
  credentialScopes: string[];
  setCredentialSession: (session: {
    status: 'active' | 'expired' | 'revoked' | 'disconnected' | 'unknown';
    scopes?: string[];
    role?: 'viewer' | 'operator' | 'admin';
    workspaceId?: string;
    token?: string;
  }) => void;
  setConnectionParams: (params: { wsEndpoint?: string; restEndpoint?: string }) => void;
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
  metricsHistory: Array<{ t: string; apiCalls: number; posts: number; cpu: number }>;
  lastSyncAt: string | null;
  setLastSyncAt: (ts: string | null) => void;
  workspaceId: string;
  setWorkspaceId: (id: string) => void;
  operatorRole: 'viewer' | 'operator' | 'admin';
  setOperatorRole: (role: 'viewer' | 'operator' | 'admin') => void;

  // Live Stats Updater
  updateLiveStats: (stats: any) => void;
}

// ─── CONFIRM ACTION HELPER ─────────────────────────────────────

const confirmAction = async (options: {
  title: string;
  body: string;
  confirmLabel?: string;
  danger?: boolean;
  minRole?: 'viewer' | 'operator' | 'admin';
}): Promise<boolean> => {
  return window.confirm(`${options.title}\n\n${options.body}`);
};

// ─── CREATE STORE ──────────────────────────────────────────────

export const useStore = create<ControlCenterState>()(
  devtools(
    (set, get) => ({
      // ─── Navigation ──────────────────────────────────────
      currentPage: 'dashboard',
      setCurrentPage: (page) => set({ currentPage: page }),
      isAuthenticated: !!safeStorage.getItem('token', null),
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
          id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
        const ok = await confirmAction({
          title: 'Toggle workflow',
          body: `This will toggle workflow ${id} on the Kanyoza backend.`,
          confirmLabel: 'Toggle',
          minRole: 'operator',
        });
        if (!ok) throw new Error('Cancelled by operator');

        try {
          await apiClient.post(`/workflows/${id}/toggle`);
          const data = await apiClient.get<{ workflows: WorkflowItem[] }>('/workflows');
          set({ workflows: data.workflows || [] });
          get().showToast(`Workflow ${id} toggle accepted`);
        } catch (error: any) {
          console.error('Failed to toggle workflow:', error);
          get().showToast('Failed to toggle workflow status');
          throw error;
        }
      },

      // ─── Council ─────────────────────────────────────────
      activeProposal: null,
      setActiveProposal: (proposal) => set({ activeProposal: proposal }),
      councilMembers: [],
      setCouncilMembers: (members) => set({ councilMembers: members }),
      
      castVote: async (memberId, vote) => {
        const { activeProposal } = get();
        if (!activeProposal) throw new Error('No active proposal');
        
        const ok = await confirmAction({
          title: 'Cast council vote',
          body: `Record vote (${vote}) for member ${memberId} on proposal ${activeProposal.id}?`,
          confirmLabel: 'Cast vote',
          minRole: 'operator',
        });
        if (!ok) throw new Error('Cancelled by operator');

        try {
          const mapped = vote === 'voted_approve' ? 'for' : 'against';
          const result = await apiClient.post<{
            councilMembers: CouncilMember[];
            activeProposal: ProposalItem;
          }>('/council/vote', {
            proposalId: activeProposal.id,
            memberId,
            vote: mapped,
          });
          
          set({
            councilMembers: result.councilMembers,
            activeProposal: result.activeProposal,
          });
          get().showToast(`Vote recorded: ${vote === 'voted_approve' ? 'APPROVED' : 'REJECTED'}`);
        } catch (error: any) {
          console.error('Failed to cast vote:', error);
          get().showToast('Failed to record vote');
          throw error;
        }
      },

      authorizeProposal: async () => {
        const { activeProposal } = get();
        if (!activeProposal) throw new Error('No active proposal');
        
        const ok = await confirmAction({
          title: 'Authorize proposal',
          body: `Authorize and execute proposal "${activeProposal.title || activeProposal.id}"? This is a live governance action.`,
          confirmLabel: 'Authorize',
          danger: true,
          minRole: 'admin',
        });
        if (!ok) throw new Error('Cancelled by operator');

        try {
          const result = await apiClient.post<{ activeProposal: ProposalItem }>(
            '/council/authorize',
            { proposalId: activeProposal.id }
          );
          set({ activeProposal: result.activeProposal });
          get().showToast('Proposal authorize accepted by backend.');
        } catch (error: any) {
          console.error('Failed to authorize proposal:', error);
          get().showToast('Failed to authorize proposal');
          throw error;
        }
      },

      quarantineProposal: async () => {
        const { activeProposal } = get();
        if (!activeProposal) throw new Error('No active proposal');
        
        const ok = await confirmAction({
          title: 'Quarantine proposal',
          body: `Quarantine proposal "${activeProposal.title || activeProposal.id}"?`,
          confirmLabel: 'Quarantine',
          danger: true,
          minRole: 'admin',
        });
        if (!ok) throw new Error('Cancelled by operator');

        try {
          const result = await apiClient.post<{ activeProposal: ProposalItem }>(
            '/council/quarantine',
            { proposalId: activeProposal.id }
          );
          set({ activeProposal: result.activeProposal });
          get().showToast('Proposal quarantine accepted by backend.');
        } catch (error: any) {
          console.error('Failed to quarantine proposal:', error);
          get().showToast('Failed to quarantine proposal');
          throw error;
        }
      },

      // ─── Guardian Security ──────────────────────────────
      incidents: [],
      setIncidents: (incidents) => set({ incidents }),
      neutralizeIncident: async (id) => {
        const ok = await confirmAction({
          title: 'Neutralize incident',
          body: `Send neutralize command for incident ${id} to the backend?`,
          confirmLabel: 'Neutralize',
          danger: true,
          minRole: 'operator',
        });
        if (!ok) throw new Error('Cancelled by operator');

        try {
          const result = await apiClient.post<{ incidents: SecurityIncident[] }>(
            `/guardian/incidents/${id}/neutralize`
          );
          set({ incidents: result.incidents });
          get().showToast(`Security Incident ${id} neutralize accepted.`);
        } catch (error: any) {
          console.error('Failed to neutralize incident:', error);
          get().showToast('Failed to neutralize incident');
          throw error;
        }
      },
      threatLevel: 0,
      setThreatLevel: (level) => set({ threatLevel: level }),

      // ─── Director Subsystems ─────────────────────────────
      subsystems: [],
      setSubsystems: (subsystems) => set({ subsystems }),
      selectedSubsystem: null,
      setSelectedSubsystem: (node) => set({ selectedSubsystem: node }),
      recalibrateSubsystem: async (id) => {
        const ok = await confirmAction({
          title: 'Recalibrate subsystem',
          body: `Recalibrate subsystem ${id} via Director?`,
          confirmLabel: 'Recalibrate',
          minRole: 'operator',
        });
        if (!ok) return;

        try {
          const result = await apiClient.post<{ subsystems: SubsystemNode[] }>(
            `/director/subsystems/${id}/recalibrate`
          );
          set({ subsystems: result.subsystems });
          get().showToast(`Subsystem ${id} recalibrated.`);
        } catch (error) {
          console.error('Failed to recalibrate subsystem:', error);
          get().showToast('Failed to recalibrate subsystem');
        }
      },

      // ─── Universal Switch ────────────────────────────────
      switches: [],
      setSwitches: (switches) => set({ switches }),
      toggleSwitch: async (id) => {
        const ok = await confirmAction({
          title: 'Toggle switch',
          body: `Toggle power switch ${id} on the backend?`,
          confirmLabel: 'Toggle',
          danger: true,
          minRole: 'admin',
        });
        if (!ok) return;

        try {
          const result = await apiClient.post<{ switches: PowerSwitchNode[] }>(
            `/switch/${id}/toggle`
          );
          set({ switches: result.switches });
          get().showToast(`Switch ${id} toggled.`);
        } catch (error) {
          console.error('Failed to toggle switch:', error);
          get().showToast('Failed to toggle switch');
        }
      },
      emergencyGridScram: async () => {
        const ok = await confirmAction({
          title: 'EMERGENCY SCRAM',
          body: 'This issues an emergency scram command to the backend. Only proceed if you intend a production emergency stop.',
          confirmLabel: 'SCRAM NOW',
          danger: true,
          minRole: 'admin',
        });
        if (!ok) return;

        try {
          const result = await apiClient.post<{ switches: PowerSwitchNode[] }>(
            '/switch/scram'
          );
          set({ switches: result.switches });
          get().showToast('EMERGENCY SCRAM ACTIVATED.');
        } catch (error) {
          console.error('Failed to SCRAM grid:', error);
          get().showToast('Failed to SCRAM grid');
        }
      },

      // ─── AI Brain Models ──────────────────────────────────
      models: [],
      setModels: (models) => set({ models }),
      triggerModelOptimization: async (id) => {
        try {
          const result = await apiClient.post<{ models: NeuralModelStat[] }>(
            `/models/${id}/optimize`
          );
          set({ models: result.models });
          get().showToast(`Model ${id} optimized.`);
        } catch (error) {
          console.error('Failed to optimize model:', error);
          get().showToast('Failed to optimize model');
        }
      },

      // ─── Connection ──────────────────────────────────────
      wsEndpoint: API_CONFIG.WS_BASE,
      restEndpoint: API_CONFIG.REST_BASE,
      credentialStatus: 'disconnected',
      credentialScopes: [],
      setCredentialSession: (session) => {
        const token = session.token || safeStorage.getItem('token', null);
        if (token) {
          apiClient.setToken(token);
          safeStorage.setItem('token', token);
        }
        
        set({
          isAuthenticated: session.status === 'active',
          credentialStatus: session.status,
          credentialScopes: session.scopes || [],
          operatorRole: session.role || get().operatorRole,
          workspaceId: session.workspaceId || get().workspaceId,
        });

        if (session.workspaceId) {
          safeStorage.setItem('workspace_id', session.workspaceId);
        }
      },
      setConnectionParams: () => {
        set({
          wsEndpoint: API_CONFIG.WS_BASE,
          restEndpoint: API_CONFIG.REST_BASE,
        });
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
        if (toastTimer) {
          clearTimeout(toastTimer);
        }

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
        if (toastTimer) {
          clearTimeout(toastTimer);
        }
        set({ toastMessage: null, toastTimer: null });
      },

      // ─── Metrics & Workspace ─────────────────────────────
      metricsHistory: [],
      lastSyncAt: null,
      setLastSyncAt: (ts) => set({ lastSyncAt: ts }),
      workspaceId: safeStorage.getItem('workspace_id', ''),
      setWorkspaceId: (id) => {
        set({ workspaceId: id });
        safeStorage.setItem('workspace_id', id);
      },
      operatorRole: 'viewer',
      setOperatorRole: (role) => set({ operatorRole: role }),

      // ─── Live Stats Updater ──────────────────────────────
      updateLiveStats: (stats) => {
        if (!stats) return;

        set((state) => {
          const apiCalls =
            stats.api_calls_today ??
            stats.counters?.events_emitted ??
            state.stats.apiCalls;
          const postsPublished =
            stats.posts_published ??
            stats.counters?.posts_today ??
            state.stats.postsPublished;
          const messagesToday =
            stats.messages_today ??
            stats.counters?.messages_today ??
            state.stats.messagesToday;

          const resources = stats.metrics?.resources || stats.resources;
          const systemResources = resources
            ? {
                cpu_percent: resources.cpu_percent ?? state.systemResources.cpu_percent,
                memory_percent: resources.memory_percent ?? state.systemResources.memory_percent,
                disk_percent: resources.disk_percent ?? state.systemResources.disk_percent,
              }
            : state.systemResources;

          const integrationStatus =
            stats.integration_status ||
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

          const point = {
            t: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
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
            lastSyncAt: new Date().toISOString(),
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
      partialize: (state) => ({
        workspaceId: state.workspaceId,
        operatorRole: state.operatorRole,
      }),
    }
  ),
  { name: 'ControlCenterStore' }
);
