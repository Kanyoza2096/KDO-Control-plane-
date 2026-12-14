import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/apiClient';
import { classifyCanonicalReadFailure, contractFailure, parseOperationalAttentionEventFeed } from '../lib/operationalAttentionContract';
import {
  applyAttentionEventFeed,
  INITIAL_EVENT_REPLAY_STATE,
  resetAttentionEventReplay,
  type AttentionEventReplayState,
} from '../lib/operationalAttentionEvents';

const DEFAULT_INTERVAL_MS = 15_000;
const MAX_CONSECUTIVE_FAILURES = 2;

export interface AttentionEventReplayOptions {
  enabled: boolean;
  onSnapshotReset: () => void;
  intervalMs?: number;
}

export interface AttentionEventReplayHandle {
  replay: AttentionEventReplayState;
  reset: () => void;
}

/**
 * Bounded cursor polling for the canonical attention events endpoint.
 *
 * - polls no faster than `intervalMs` (floor 10s) and pauses on hidden tabs;
 * - stops permanently on permission/auth/gateway-exposure failures;
 * - pauses after repeated transport failures to avoid a request storm;
 * - resets the cursor and asks the surface to refetch the snapshot on an
 *   invalid cursor, replay gap or stale cursor.
 */
export function useAttentionEventReplay({ enabled, onSnapshotReset, intervalMs = DEFAULT_INTERVAL_MS }: AttentionEventReplayOptions): AttentionEventReplayHandle {
  const [replay, setReplay] = useState<AttentionEventReplayState>(INITIAL_EVENT_REPLAY_STATE);
  const replayRef = useRef(replay);
  replayRef.current = replay;
  const resetSnapshotRef = useRef(onSnapshotReset);
  resetSnapshotRef.current = onSnapshotReset;
  const stoppedRef = useRef(false);
  const pausedRef = useRef(false);
  const failuresRef = useRef(0);
  const inFlightRef = useRef(false);

  const poll = useCallback(async () => {
    if (!enabled || stoppedRef.current || pausedRef.current || inFlightRef.current) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    inFlightRef.current = true;
    try {
      const raw = await api.getOperationalAttentionEvents({ cursor: replayRef.current.cursor, limit: 100 });
      const parsed = parseOperationalAttentionEventFeed(raw);
      if (parsed.ok === false) {
        const failure = contractFailure(parsed.reason);
        failuresRef.current += 1;
        pausedRef.current = failuresRef.current >= MAX_CONSECUTIVE_FAILURES;
        setReplay({ ...replayRef.current, state: failure.state, detail: `${failure.detail}${pausedRef.current ? ' Cursor polling paused.' : ''}`, resetRequired: false });
        return;
      }
      const next = applyAttentionEventFeed(replayRef.current, parsed.value);
      failuresRef.current = 0;
      pausedRef.current = false;
      setReplay(next);
      if (next.resetRequired) resetSnapshotRef.current();
    } catch (error) {
      const failure = classifyCanonicalReadFailure(error);
      if (['permission', 'gateway_not_exposed', 'auth'].includes(failure.kind)) {
        stoppedRef.current = true;
        setReplay({ ...replayRef.current, state: 'UNAVAILABLE', detail: failure.detail, resetRequired: false });
        return;
      }
      if (failure.kind === 'cursor') {
        setReplay(resetAttentionEventReplay('The event cursor was rejected; the cursor was reset and the authoritative snapshot refetched.'));
        resetSnapshotRef.current();
        return;
      }
      failuresRef.current += 1;
      pausedRef.current = failuresRef.current >= MAX_CONSECUTIVE_FAILURES;
      setReplay({
        ...replayRef.current,
        state: pausedRef.current ? 'ERROR' : 'DEGRADED',
        detail: `${failure.detail}${pausedRef.current ? ' Cursor polling paused after repeated failures.' : ''}`,
        resetRequired: false,
      });
    } finally {
      inFlightRef.current = false;
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      stoppedRef.current = false;
      pausedRef.current = false;
      failuresRef.current = 0;
      setReplay(INITIAL_EVENT_REPLAY_STATE);
      return;
    }
    stoppedRef.current = false;
    pausedRef.current = false;
    failuresRef.current = 0;
    void poll();
    const timer = window.setInterval(() => { void poll(); }, Math.max(10_000, intervalMs));
    return () => window.clearInterval(timer);
  }, [enabled, intervalMs, poll]);

  const reset = useCallback(() => {
    stoppedRef.current = false;
    pausedRef.current = false;
    failuresRef.current = 0;
    setReplay(resetAttentionEventReplay('Cursor reset by the operator; replay restarts from the authoritative head.'));
    void poll();
  }, [poll]);

  return { replay, reset };
}
