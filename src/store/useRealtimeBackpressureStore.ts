import { create } from 'zustand';
import {
  RealtimeBackpressureQueue,
  type RealtimeEvent,
} from '../lib/realtimeBackpressure';
import { recordFrontendMetric } from '../lib/frontendObservability';

interface RealtimeBackpressureState {
  queued: number;
  dropped: number;
  coalesced: number;
  processed: number;
  saturated: boolean;
  ingest: (event: RealtimeEvent) => boolean;
  drain: () => RealtimeEvent[];
  resetMetrics: () => void;
}

const queue = new RealtimeBackpressureQueue({
  maxQueueSize: 2_000,
  maxBatchSize: 100,
  flushIntervalMs: 50,
  coalesceWindowMs: 100,
});

export const useRealtimeBackpressureStore = create<RealtimeBackpressureState>((set) => ({
  queued: 0,
  dropped: 0,
  coalesced: 0,
  processed: 0,
  saturated: false,

  ingest: (event) => {
    const accepted = queue.push(event);
    const queued = queue.size();
    const saturated = queued >= queue.maxQueueSize;

    if (!accepted) {
      recordFrontendMetric({
        kind: 'realtime',
        name: 'realtime-event-dropped',
        value: 1,
        unit: 'count',
      });
    }

    set({ queued, saturated });
    return accepted;
  },

  drain: () => {
    const result = queue.drain();
    const queued = queue.size();

    if (result.dropped > 0) {
      recordFrontendMetric({
        kind: 'realtime',
        name: 'realtime-backpressure-drop-batch',
        value: result.dropped,
        unit: 'count',
      });
    }

    if (result.coalesced > 0) {
      recordFrontendMetric({
        kind: 'realtime',
        name: 'realtime-event-coalesced',
        value: result.coalesced,
        unit: 'count',
      });
    }

    set((state) => ({
      queued,
      dropped: state.dropped + result.dropped,
      coalesced: state.coalesced + result.coalesced,
      processed: state.processed + result.events.length,
      saturated: queued >= queue.maxQueueSize,
    }));

    return result.events;
  },

  resetMetrics: () => set({ dropped: 0, coalesced: 0, processed: 0 }),
}));
