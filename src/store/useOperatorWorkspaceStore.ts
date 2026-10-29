import { recordFrontendMetric } from '../lib/frontendObservability';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type DensityMode = 'comfortable' | 'compact' | 'wallboard';
export type OwnerWorkspaceMode = 'command' | 'product' | 'unified';

interface OperatorWorkspaceState {
  density: DensityMode;
  workspaceMode: OwnerWorkspaceMode;
  focusMode: boolean;
  inspectorOpen: boolean;
  commandConsoleOpen: boolean;
  commandConsoleCommandId: string | null;
  missionCenterOpen: boolean;
  setDensity: (density: DensityMode) => void;
  setWorkspaceMode: (mode: OwnerWorkspaceMode) => void;
  toggleFocusMode: () => void;
  setInspectorOpen: (open: boolean) => void;
  toggleInspector: () => void;
  openCommandConsole: (commandId?: string) => void;
  closeCommandConsole: () => void;
  setMissionCenterOpen: (open: boolean) => void;
}

export const useOperatorWorkspaceStore = create<OperatorWorkspaceState>()(
  persist(
    (set) => ({
      density: 'comfortable',
      workspaceMode: 'unified',
      focusMode: false,
      inspectorOpen: false,
      commandConsoleOpen: false,
      commandConsoleCommandId: null,
      missionCenterOpen: false,
      setDensity: (density) => set({ density }),
      setWorkspaceMode: (workspaceMode) => set({ workspaceMode }),
      toggleFocusMode: () => set((state) => ({ focusMode: !state.focusMode })),
      setInspectorOpen: (open) => set({ inspectorOpen: open }),
      toggleInspector: () => set((state) => ({ inspectorOpen: !state.inspectorOpen })),
      openCommandConsole: (commandId) => { recordFrontendMetric({ kind: 'command', name: 'command-console-open', value: 1, unit: 'count', detail: commandId ?? 'unknown' }); set({ commandConsoleOpen: true, commandConsoleCommandId: commandId ?? null }); },
      closeCommandConsole: () => set({ commandConsoleOpen: false, commandConsoleCommandId: null }),
      setMissionCenterOpen: (open) => set({ missionCenterOpen: open }),
    }),
    {
      name: 'kdo-operator-workspace',
      partialize: (state) => ({ density: state.density, focusMode: state.focusMode, workspaceMode: state.workspaceMode }),
    },
  ),
);
