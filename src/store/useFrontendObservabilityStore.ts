import { create } from 'zustand';
import {
  getFrontendMetrics,
  subscribeFrontendMetrics,
  type FrontendMetric,
} from '../lib/frontendObservability';

interface FrontendObservabilityState {
  metrics: readonly FrontendMetric[];
  refresh: () => void;
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

export const useFrontendObservabilityStore = create<FrontendObservabilityState>((set) => ({
  metrics: getFrontendMetrics(),
  enabled: true,
  refresh: () => set({ metrics: getFrontendMetrics() }),
  setEnabled: (enabled) => set({ enabled }),
}));

if (typeof window !== 'undefined') {
  subscribeFrontendMetrics(() => {
    useFrontendObservabilityStore.getState().refresh();
  });
}
