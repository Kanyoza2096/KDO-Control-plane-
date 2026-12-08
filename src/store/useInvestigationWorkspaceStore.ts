import { create } from 'zustand';

export type InvestigationTab = 'overview' | 'timeline' | 'evidence' | 'cause' | 'execution' | 'verification' | 'metrics' | 'logs' | 'traces' | 'decisions' | 'commands';

export interface InvestigationEvidence {
  source?: string;
  state?: string;
  status?: string | number;
  observedAt?: string;
  latencyMs?: number;
  summary?: string;
  facts?: Array<{ label: string; value: string }>;
}

export interface InvestigationTarget {
  kind: 'incident' | 'page' | 'subsystem' | 'command';
  /**
   * Authoritative subject identifier. Omit it when the backend supplied none;
   * UI-generated render keys must never be presented as evidence identity.
   */
  id?: string;
  label: string;
  evidence?: InvestigationEvidence;
  commandId?: string;
  transactionId?: string;
  eventId?: string;
  decisionId?: string;
  correlationId?: string;
}

interface InvestigationWorkspaceState {
  open: boolean;
  target: InvestigationTarget | null;
  tab: InvestigationTab;
  openInvestigation: (target: InvestigationTarget) => void;
  closeInvestigation: () => void;
  setTab: (tab: InvestigationTab) => void;
}

export const useInvestigationWorkspaceStore = create<InvestigationWorkspaceState>((set) => ({
  open: false,
  target: null,
  tab: 'overview',
  openInvestigation: (target) => set({ open: true, target, tab: 'overview' }),
  closeInvestigation: () => set({ open: false }),
  setTab: (tab) => set({ tab }),
}));
