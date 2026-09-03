import { create } from 'zustand';

export type InvestigationTab = 'overview' | 'timeline' | 'evidence' | 'metrics' | 'logs' | 'traces' | 'decisions' | 'commands';

export interface InvestigationTarget {
  kind: 'incident' | 'page' | 'subsystem' | 'command';
  id: string;
  label: string;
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
