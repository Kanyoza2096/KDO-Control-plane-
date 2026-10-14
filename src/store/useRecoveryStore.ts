import { create } from 'zustand';
import {
  boundedPendingOperations,
  createPendingOperation,
  deriveFreshness,
  type ConnectivityState,
  type DataFreshness,
  type PendingOperation,
} from '../lib/recoveryState';

interface RecoveryState {
  connectivity: ConnectivityState;
  freshness: DataFreshness;
  lastSuccessfulSyncAt: number | null;
  lastReceivedSequence: number | null;
  pendingOperations: PendingOperation[];
  setConnectivity: (state: ConnectivityState) => void;
  markSyncSuccess: (sequence: number | null, at?: number) => void;
  queueOperation: (operationType: string, correlationId: string) => string | null;
  resolveOperation: (
    id: string,
    outcome: PendingOperation['outcome'],
  ) => void;
}

export const useRecoveryStore = create<RecoveryState>((set) => ({
  connectivity: 'online',
  freshness: 'unknown',
  lastSuccessfulSyncAt: null,
  lastReceivedSequence: null,
  pendingOperations: [],

  setConnectivity: (connectivity) =>
    set((state) => ({
      connectivity,
      freshness:
        connectivity === 'online'
          ? deriveFreshness(state.lastSuccessfulSyncAt)
          : state.freshness === 'live'
            ? 'recent'
            : state.freshness,
    })),

  markSyncSuccess: (sequence, at = Date.now()) =>
    set({
      connectivity: 'online',
      freshness: 'live',
      lastSuccessfulSyncAt: at,
      lastReceivedSequence: sequence,
    }),

  queueOperation: (operationType, correlationId) => {
    const operation = createPendingOperation(operationType, correlationId);
    if (!operation) return null;

    set((state) => ({
      pendingOperations: boundedPendingOperations([
        ...state.pendingOperations,
        operation,
      ]),
    }));

    return operation.id;
  },

  resolveOperation: (id, outcome) =>
    set((state) => ({
      pendingOperations: state.pendingOperations.map((operation) =>
        operation.id === id ? { ...operation, outcome } : operation,
      ),
    })),
}));
