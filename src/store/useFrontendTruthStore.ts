import { create } from 'zustand';
import {
  createTruthSnapshot,
  reduceTruth,
  type TruthEvent,
  type TruthSnapshot,
} from '../lib/frontendTruth';
import { recordFrontendMetric } from '../lib/frontendObservability';

interface FrontendTruthState {
  surfaces: Record<string, TruthSnapshot>;
  dispatch: (surface: string, event: TruthEvent) => void;
  reset: (surface: string) => void;
  get: (surface: string) => TruthSnapshot;
}

export const useFrontendTruthStore = create<FrontendTruthState>((set, get) => ({
  surfaces: {},

  dispatch: (surface, event) => {
    if (!surface.trim()) return;

    const current = get().surfaces[surface] ?? createTruthSnapshot(surface);
    const next = reduceTruth(current, event);

    if (next.state === current.state && next.reason?.startsWith('Rejected transition')) {
      recordFrontendMetric({
        kind: 'error',
        name: 'truth-transition-rejected',
        value: 1,
        unit: 'count',
        detail: `${surface}:${event.type}`,
      });
      return;
    }

    set((state) => ({
      surfaces: {
        ...state.surfaces,
        [surface]: next,
      },
    }));
  },

  reset: (surface) =>
    set((state) => ({
      surfaces: {
        ...state.surfaces,
        [surface]: createTruthSnapshot(surface),
      },
    })),

  get: (surface) => get().surfaces[surface] ?? createTruthSnapshot(surface),
}));
