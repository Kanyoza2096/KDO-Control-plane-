/**
 * Bounded cursor replay for the canonical attention event feed.
 *
 * The backend exposes replay over the unified event bus; it does not push
 * WebSocket frames for this surface. A gap or a stale cursor is never papered
 * over: the caller must refetch the authoritative snapshot and resume from the
 * cursor the backend re-anchored. Duplicate event ids are suppressed.
 */
import type { AttentionSourceState } from './operationalAttention';
import type { AttentionEventFeedWire, AttentionEventWire } from './operationalAttentionContract';

export interface AttentionEventReplayState {
  cursor: string | null;
  lastSequence: number | null;
  events: AttentionEventWire[];
  state: AttentionSourceState;
  detail: string;
  /** True when the caller must refetch the authoritative snapshot. */
  resetRequired: boolean;
  transport: string | null;
  headSequence: number | null;
  duplicatesSuppressed: number;
}

export const INITIAL_EVENT_REPLAY_STATE: AttentionEventReplayState = {
  cursor: null,
  lastSequence: null,
  events: [],
  state: 'UNKNOWN',
  detail: 'Cursor replay has not started.',
  resetRequired: false,
  transport: null,
  headSequence: null,
  duplicatesSuppressed: 0,
};

const MAX_RETAINED_EVENTS = 100;

function mergeEvents(
  previous: AttentionEventWire[],
  incoming: AttentionEventWire[],
): { events: AttentionEventWire[]; duplicates: number } {
  const byId = new Map<string, AttentionEventWire>();
  for (const event of previous) byId.set(event.eventId, event);
  let duplicates = 0;
  for (const event of incoming) {
    const existing = byId.get(event.eventId);
    if (existing) {
      duplicates += 1;
      if (existing.sequence >= event.sequence) continue;
    }
    byId.set(event.eventId, event);
  }
  const events = [...byId.values()]
    .sort((a, b) => a.sequence - b.sequence)
    .slice(-MAX_RETAINED_EVENTS);
  return { events, duplicates };
}

/** Apply one authoritative replay response. Pure; no I/O and no authority. */
export function applyAttentionEventFeed(
  previous: AttentionEventReplayState,
  feed: AttentionEventFeedWire,
): AttentionEventReplayState {
  const transport = feed.source.transport;

  if (!feed.source.available || feed.state === 'UNKNOWN') {
    return {
      ...previous,
      state: 'UNAVAILABLE',
      detail: `Event transport ${transport} is unavailable${feed.source.error ? `: ${feed.source.error}` : ''}. Cursor polling only; no websocket push is claimed.`,
      resetRequired: false,
      transport,
      headSequence: feed.cursor.headSequence ?? previous.headSequence,
    };
  }

  const merged = mergeEvents(previous.events, feed.events);
  const lastSequence = merged.events.length
    ? Math.max(...merged.events.map((event) => event.sequence))
    : previous.lastSequence;

  if (feed.replay.gap || feed.replay.staleCursor) {
    const detail = feed.replay.gap
      ? `Event replay gap from sequence ${feed.replay.missedFrom ?? 'unknown'}; the authoritative snapshot must be refetched and replay resumed at ${feed.replay.resumeFrom ?? 'the new head'}.`
      : 'The event cursor was ahead of the backend head; the cursor was re-anchored and the authoritative snapshot must be refetched.';
    return {
      cursor: feed.cursor.next ?? null,
      lastSequence,
      events: merged.events,
      state: 'DEGRADED',
      detail,
      resetRequired: true,
      transport,
      headSequence: feed.cursor.headSequence ?? previous.headSequence,
      duplicatesSuppressed: previous.duplicatesSuppressed + merged.duplicates + feed.replay.duplicatesRemoved,
    };
  }

  return {
    cursor: feed.cursor.next ?? previous.cursor,
    lastSequence,
    events: merged.events,
    state: 'OBSERVED',
    detail: `${feed.events.length} event(s) replayed over ${transport}. Cursor polling only; no websocket push is claimed.`,
    resetRequired: false,
    transport,
    headSequence: feed.cursor.headSequence ?? previous.headSequence,
    duplicatesSuppressed: previous.duplicatesSuppressed + merged.duplicates + feed.replay.duplicatesRemoved,
  };
}

/** Reset after a rejected cursor or an explicit operator refresh. */
export function resetAttentionEventReplay(detail = 'Cursor reset; the next replay starts from the authoritative head.'): AttentionEventReplayState {
  return { ...INITIAL_EVENT_REPLAY_STATE, state: 'DEGRADED', detail };
}
