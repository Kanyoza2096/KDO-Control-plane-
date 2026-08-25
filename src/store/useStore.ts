import { create } from 'zustand';
import { confirmAction } from './useConfirmStore';
import { 
  SystemStatus, 
  ActivityEvent, 
  WorkflowItem, 
  CouncilMember, 
  ProposalItem, 
  SubsystemNode, 
  PowerSwitchNode, 
  SecurityIncident, 
  NeuralModelStat 
} from '../types';

interface ControlCenterState {
  // ─── Navigation ───
  currentPage: string;
  setCurrentPage: (page: string) => void;
  isAuthenticated: boolean;
  setIsAuthenticated: (auth: boolean) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;

  // ─── System Status ───
  systemStatus: SystemStatus;
  setSystemStatus: (status: SystemStatus) => void;

  // ─── Real-Time Activities ───
  activities: ActivityEvent[];
  setActivities: (activities: ActivityEvent[]) => void;
  addActivity: (activity: Omit<ActivityEvent, 'id' | 'timestamp'>) => void;
  clearActivities: () => void;

  // ─── Workflows ───
  workflows: WorkflowItem[];
  setWorkflows: (workflows: WorkflowItem[]) => void;
  toggleWorkflowStatus: (id: string) => Promise<void>;

  // ─── Council ───
  activeProposal: ProposalItem | null;
  setActiveProposal: (proposal: ProposalItem | null) => void;
  councilMembers: CouncilMember[];
  setCouncilMembers: (members: CouncilMember[]) => void;
  castVote: (memberId: string, vote: 'voted_approve' | 'voted_reject') => Promise<void>;
  authorizeProposal: () => Promise<void>;
  quarantineProposal: () => Promise<void>;

  // ─── Guardian Security ───
  incidents: SecurityIncident[];
  setIncidents: (incidents: SecurityIncident[]) => void;
  neutralizeIncident: (id: string) => Promise<void>;
  threatLevel: number;
  setThreatLevel: (level: number) => void;

  // ─── Director Subsystems ───
  subsystems: SubsystemNode[];
  setSubsystems: (subsystems: SubsystemNode[]) => void;
  selectedSubsystem: SubsystemNode | null;
  setSelectedSubsystem: (node: SubsystemNode | null) => void;
  recalibrateSubsystem: (id: string) => Promise<void>;

  // ─── Universal Switch ───
  switches: PowerSwitchNode[];
  setSwitches: (switches: PowerSwitchNode[]) => void;
  toggleSwitch: (id: string) => Promise<void>;
  emergencyGridScram: () => Promise<void>;

  // ─── AI Brain Models ───
  models: NeuralModelStat[];
  setModels: (models: NeuralModelStat[]) => void;
  triggerModelOptimization: (id: string) => Promise<void>;

  // ─── Connection & Engine Parameters ───
  wsEndpoint: string;
  restEndpoint: string;
  masterToken: string;
  setConnectionParams: (params: { wsEndpoint?: string; restEndpoint?: string; masterToken?: string }) => void;
  socketConnected: boolean;
  setSocketConnected: (connected: boolean) => void;
  socketTransport: string;
  setSocketTransport: (transport: string) => void;
  isUsingLiveBackendData: boolean;
  setIsUsingLiveBackendData: (live: boolean) => void;

  // ─── Backend Config & Stats ───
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

  // ─── Toast Notifications ───
  toastMessage: string | null;
  showToast: (msg: string) => void;
  hideToast: () => void;

  metricsHistory: [],
  lastSyncAt: null,
  setLastSyncAt: (ts) => set({ lastSyncAt: ts }),
  workspaceId: typeof window !== 'undefined' ? localStorage.getItem('workspace_id') || '' : '',
  setWorkspaceId: (id) => {
    set({ workspaceId: id });
    if (typeof window !== 'undefined') localStorage.setItem('workspace_id', id);
  },
  operatorRole: (typeof window !== 'undefined'
    ? (localStorage.getItem('operator_role') as any)
    : null) || 'operator',
  setOperatorRole: (role) => {
    set({ operatorRole: role });
    if (typeof window !== 'undefined') localStorage.setItem('operator_role', role);
  },

  // ─── Live Stats Updater ───
  updateLiveStats:
 (stats: any) => void;
  lastSyncAt: string | null;
  setLastSyncAt: (ts: string | null) => void;
  workspaceId: string;
  setWorkspaceId: (id: string) => void;
  operatorRole: 'viewer' | 'operator' | 'admin';
  setOperatorRole: (role: 'viewer' | 'operator' | 'admin') => void;
}


// ─── Helper: Get Auth Headers ───
const getAuthHeaders = (token: string) => ({
  'Authorization': `Bearer ${token}`,
  'Content-Type': 'application/json',
});

// ─── Helper: Fetch with error handling ───
const apiFetch = async (url: string, options: RequestInit = {}) => {
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error(`API Error: ${response.status} ${response.statusText}`);
  }
  return response.json();
};

export const useStore = create<ControlCenterState>((set, get) => ({
  // ─── Navigation ───
  currentPage: 'dashboard',
  setCurrentPage: (page) => set({ currentPage: page }),
  isAuthenticated: false,
  setIsAuthenticated: (auth) => set({ isAuthenticated: auth }),
  commandPaletteOpen: false,
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

  // ─── System Status ───
  systemStatus: 'unknown',
  setSystemStatus: (status) => set({ systemStatus: status }),

  // ─── Real-Time Activities (EMPTY - Filled by backend) ───
  activities: [],
  setActivities: (activities) => set({ activities }),
  addActivity: (act) => {
    const newAct: ActivityEvent = {
      ...act,
      id: `evt-${Date.now()}`,
      timestamp: new Date().toISOString()
    };
    set((state) => ({ activities: [newAct, ...state.activities.slice(0, 49)] }));
  },
  clearActivities: () => set({ activities: [] }),

  // ─── Workflows (EMPTY - Filled by backend) ───
  workflows: [],
  setWorkflows: (workflows) => set({ workflows }),
  toggleWorkflowStatus: async (id) => {
    const ok = await confirmAction({
      title: 'Toggle workflow',
      body: `This will toggle workflow ${id} on the Kanyoza backend.`,
      confirmLabel: 'Toggle',
      minRole: 'operator',
    });
    if (!ok) return;
    const { restEndpoint, masterToken } = get();
    try {
      await apiFetch(`${restEndpoint}/workflows/${id}/toggle`, {
        method: 'POST',
        headers: getAuthHeaders(masterToken),
      });
      // Refresh workflows from backend
      const data = await apiFetch(`${restEndpoint}/workflows`, {
        headers: getAuthHeaders(masterToken),
      });
      set({ workflows: data.workflows || data });
    } catch (error) {
      console.error('Failed to toggle workflow:', error);
      get().showToast('Failed to toggle workflow status');
    }
  },

  // ─── Council (EMPTY - Filled by backend) ───
  activeProposal: null,
  setActiveProposal: (proposal) => set({ activeProposal: proposal }),
  councilMembers: [],
  setCouncilMembers: (members) => set({ councilMembers: members }),
  
  castVote: async (memberId, vote) => {
    const { restEndpoint, masterToken, activeProposal } = get();
    if (!activeProposal) return;
    const ok = await confirmAction({
      title: 'Cast council vote',
      body: `Record vote (${vote}) for member ${memberId} on proposal ${activeProposal.id}?`,
      confirmLabel: 'Cast vote',
      minRole: 'operator',
    });
    if (!ok) return;
    try {
      const result = await apiFetch(`${restEndpoint}/council/vote`, {
        method: 'POST',
        headers: getAuthHeaders(masterToken),
        body: JSON.stringify({ 
          proposalId: activeProposal.id, 
          memberId, 
          vote 
        }),
      });
      
      // Update with REAL backend response
      if (result.councilMembers) set({ councilMembers: result.councilMembers });
      if (result.activeProposal) set({ activeProposal: result.activeProposal });
      
      get().showToast(`Vote recorded: ${vote === 'voted_approve' ? 'APPROVED' : 'REJECTED'}`);
    } catch (error) {
      console.error('Failed to cast vote:', error);
      get().showToast('Failed to record vote');
    }
  },
  
  authorizeProposal: async () => {
    const { restEndpoint, masterToken, activeProposal } = get();
    if (!activeProposal) return;
    const ok = await confirmAction({
      title: 'Authorize proposal',
      body: `Authorize and execute proposal "${activeProposal.title || activeProposal.id}"? This is a live governance action.`,
      confirmLabel: 'Authorize',
      danger: true,
      minRole: 'admin',
    });
    if (!ok) return;
    try {
      const result = await apiFetch(`${restEndpoint}/council/authorize`, {
        method: 'POST',
        headers: getAuthHeaders(masterToken),
        body: JSON.stringify({ proposalId: activeProposal.id }),
      });
      
      if (result.activeProposal) set({ activeProposal: result.activeProposal });
      get().showToast('Proposal Authorized & Executed.');
    } catch (error) {
      console.error('Failed to authorize proposal:', error);
      get().showToast('Failed to authorize proposal');
    }
  },
  
  quarantineProposal: async () => {
    const { restEndpoint, masterToken, activeProposal } = get();
    if (!activeProposal) return;
    const ok = await confirmAction({
      title: 'Quarantine proposal',
      body: `Quarantine proposal "${activeProposal.title || activeProposal.id}"?`,
      confirmLabel: 'Quarantine',
      danger: true,
      minRole: 'admin',
    });
    if (!ok) return;
    try {
      const result = await apiFetch(`${restEndpoint}/council/quarantine`, {
        method: 'POST',
        headers: getAuthHeaders(masterToken),
        body: JSON.stringify({ proposalId: activeProposal.id }),
      });
      
      if (result.activeProposal) set({ activeProposal: result.activeProposal });
      get().showToast('Proposal Quarantined.');
    } catch (error) {
      console.error('Failed to quarantine proposal:', error);
      get().showToast('Failed to quarantine proposal');
    }
  },

  // ─── Guardian Security (EMPTY - Filled by backend) ───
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
    if (!ok) return;
    const { restEndpoint, masterToken } = get();
    try {
      const result = await apiFetch(`${restEndpoint}/guardian/incidents/${id}/neutralize`, {
        method: 'POST',
        headers: getAuthHeaders(masterToken),
      });
      
      if (result.incidents) set({ incidents: result.incidents });
      get().showToast(`Security Incident ${id} neutralized.`);
    } catch (error) {
      console.error('Failed to neutralize incident:', error);
      get().showToast('Failed to neutralize incident');
    }
  },
  threatLevel: 0,
  setThreatLevel: (level) => set({ threatLevel: level }),

  // ─── Director Subsystems (EMPTY - Filled by backend) ───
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
    const { restEndpoint, masterToken } = get();
    try {
      const result = await apiFetch(`${restEndpoint}/director/subsystems/${id}/recalibrate`, {
        method: 'POST',
        headers: getAuthHeaders(masterToken),
      });
      
      if (result.subsystems) set({ subsystems: result.subsystems });
      get().showToast(`Subsystem ${id} recalibrated.`);
    } catch (error) {
      console.error('Failed to recalibrate subsystem:', error);
      get().showToast('Failed to recalibrate subsystem');
    }
  },

  // ─── Universal Switch (EMPTY - Filled by backend) ───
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
    const { restEndpoint, masterToken } = get();
    try {
      const result = await apiFetch(`${restEndpoint}/switch/${id}/toggle`, {
        method: 'POST',
        headers: getAuthHeaders(masterToken),
      });
      
      if (result.switches) set({ switches: result.switches });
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
    const { restEndpoint, masterToken } = get();
    try {
      const result = await apiFetch(`${restEndpoint}/switch/scram`, {
        method: 'POST',
        headers: getAuthHeaders(masterToken),
      });
      
      if (result.switches) set({ switches: result.switches });
      get().showToast('EMERGENCY SCRAM ACTIVATED.');
    } catch (error) {
      console.error('Failed to SCRAM grid:', error);
      get().showToast('Failed to SCRAM grid');
    }
  },

  // ─── AI Brain Models (EMPTY - Filled by backend) ───
  models: [],
  setModels: (models) => set({ models }),
  triggerModelOptimization: async (id) => {
    const { restEndpoint, masterToken } = get();
    try {
      const result = await apiFetch(`${restEndpoint}/models/${id}/optimize`, {
        method: 'POST',
        headers: getAuthHeaders(masterToken),
      });
      
      if (result.models) set({ models: result.models });
      get().showToast(`Model ${id} optimized.`);
    } catch (error) {
      console.error('Failed to optimize model:', error);
      get().showToast('Failed to optimize model');
    }
  },

  // ─── Connection & Engine Parameters ───
  wsEndpoint: typeof window !== 'undefined' 
    ? (localStorage.getItem('ws_endpoint') || `wss://${window.location.host}/socket`)
    : 'wss://localhost:8000/socket',
  restEndpoint: typeof window !== 'undefined'
    ? (localStorage.getItem('rest_endpoint') || `${window.location.origin}/api/v1`)
    : 'http://localhost:8000/api/v1',
  masterToken: typeof window !== 'undefined'
    ? (localStorage.getItem('master_token') || '')
    : '',
  
  setConnectionParams: (params) => {
    set((state) => ({
      wsEndpoint: params.wsEndpoint ?? state.wsEndpoint,
      restEndpoint: params.restEndpoint ?? state.restEndpoint,
      masterToken: params.masterToken ?? state.masterToken,
    }));
    
    // Persist to localStorage
    if (typeof window !== 'undefined') {
      if (params.wsEndpoint) localStorage.setItem('ws_endpoint', params.wsEndpoint);
      if (params.restEndpoint) localStorage.setItem('rest_endpoint', params.restEndpoint);
      if (params.masterToken !== undefined) {
        const sessionOnly = localStorage.getItem('token_session_only') === '1';
        if (sessionOnly) {
          sessionStorage.setItem('master_token', params.masterToken);
          localStorage.removeItem('master_token');
        } else {
          localStorage.setItem('master_token', params.masterToken);
          sessionStorage.removeItem('master_token');
        }
      }
    }
  },
  
  socketConnected: false,
  setSocketConnected: (connected) => set({ socketConnected: connected }),
  socketTransport: 'websocket',
  setSocketTransport: (transport) => set({ socketTransport: transport }),
  isUsingLiveBackendData: false,
  setIsUsingLiveBackendData: (live) => set({ isUsingLiveBackendData: live }),

  // ─── Backend Config & Stats (EMPTY - Filled by backend) ───
  backendConfig: null,
  setBackendConfig: (config) => set({ backendConfig: config }),
  
  stats: { apiCalls: 0, postsPublished: 0, messagesToday: 0 },
  setStats: (stats) => set({ stats }),
  
  healthMatrix: [],
  setHealthMatrix: (matrix) => set({ healthMatrix: matrix }),
  
  latencyHistory: [],
  setLatencyHistory: (history) => set({ latencyHistory: history }),
  
  dataChannelStatus: { socketIO: 'disconnected', restPolling: 'inactive', supabaseRealtime: 'unsubscribed' },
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

  // ─── Toast Notifications ───
  toastMessage: null,
  showToast: (msg) => {
    set({ toastMessage: msg });
    setTimeout(() => {
      if (get().toastMessage === msg) {
        set({ toastMessage: null });
      }
    }, 3200);
  },
  hideToast: () => set({ toastMessage: null }),

  metricsHistory: [],
  lastSyncAt: null,
  setLastSyncAt: (ts) => set({ lastSyncAt: ts }),
  workspaceId: typeof window !== 'undefined' ? localStorage.getItem('workspace_id') || '' : '',
  setWorkspaceId: (id) => {
    set({ workspaceId: id });
    if (typeof window !== 'undefined') localStorage.setItem('workspace_id', id);
  },
  operatorRole: (typeof window !== 'undefined'
    ? (localStorage.getItem('operator_role') as any)
    : null) || 'operator',
  setOperatorRole: (role) => {
    set({ operatorRole: role });
    if (typeof window !== 'undefined') localStorage.setItem('operator_role', role);
  },

  // ─── Live Stats Updater ───
  updateLiveStats:
 (stats) => {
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

      // Derive coarse system status from backend signals only
      let systemStatus = state.systemStatus;
      if (stats.status === 'ok' || stats.status === 'operational') systemStatus = 'operational';
      else if (stats.status === 'degraded') systemStatus = 'degraded';
      else if (stats.status === 'critical') systemStatus = 'critical';

      const point = {
        t: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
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
          uptime_seconds:
            stats.uptime_seconds ?? state.backendConfig?.uptime_seconds,
          server_time: stats.server_time,
          services: stats.services || state.backendConfig?.services,
        },
      };
    });
  },
}));
