import { create } from 'zustand';
import {
  installConnectivityObservers,
  type ConnectivityState,
  type FreshnessState,
} from '../lib/frontendResilience';
import { recordFrontendMetric } from '../lib/frontendObservability';

interface FrontendResilienceState {
  connectivity: ConnectivityState;
  freshness: FreshnessState;
  lastAuthoritativeAt: number | null;
  realtimeConnected: boolean;
  reconnectAttempt: number;
  degradedReason: string | null;
  setConnectivity: (state: ConnectivityState) => void;
  setRealtimeConnected: (connected: boolean) => void;
  markAuthoritative: (observedAt?: number) => void;
  setFreshness: (state: FreshnessState) => void;
  setDegradedReason: (reason: string | null) => void;
  incrementReconnect: () => void;
  resetReconnect: () => void;
}

export const useFrontendResilienceStore = create<FrontendResilienceState>((set) => ({
  connectivity: 'unknown',
  freshness: 'unknown',
  lastAuthoritativeAt: null,
  realtimeConnected: false,
  reconnectAttempt: 0,
  degradedReason: null,

  setConnectivity: (connectivity) => {
    recordFrontendMetric({
      kind: 'realtime',
      name: `connectivity-${connectivity}`,
      value: 1,
      unit: 'count',
    });
    set({ connectivity });
  },

  setRealtimeConnected: (realtimeConnected) => set({ realtimeConnected }),

  markAuthoritative: (observedAt = Date.now()) =>
    set({
      lastAuthoritativeAt: observedAt,
      freshness: 'fresh',
      degradedReason: null,
    }),

  setFreshness: (freshness) => set({ freshness }),
  setDegradedReason: (degradedReason) => set({ degradedReason }),
  incrementReconnect: () =>
    set((state) => ({ reconnectAttempt: state.reconnectAttempt + 1 })),
  resetReconnect: () => set({ reconnectAttempt: 0 }),
}));

export function installFrontendResilience() {
  if (typeof window === 'undefined') return () => undefined;

  return installConnectivityObservers(
    (connectivity) => useFrontendResilienceStore.getState().setConnectivity(connectivity),
    () => useFrontendResilienceStore.getState().realtimeConnected,
  );
}
