export type TruthState =
  | 'loading'
  | 'observed'
  | 'pending'
  | 'acknowledged'
  | 'verified'
  | 'stale'
  | 'failed'
  | 'uncertain';

export interface TruthSnapshot {
  state: TruthState;
  observedAt: number | null;
  updatedAt: number;
  source: string;
  correlationId: string | null;
  reason: string | null;
}

export type TruthEvent =
  | { type: 'LOAD_STARTED'; source: string }
  | { type: 'OBSERVED'; source: string; observedAt?: number; correlationId?: string }
  | { type: 'MUTATION_PENDING'; source: string; correlationId?: string }
  | { type: 'ACKNOWLEDGED'; source: string; correlationId?: string }
  | { type: 'VERIFIED'; source: string; observedAt?: number; correlationId?: string }
  | { type: 'STALE'; source: string; reason?: string }
  | { type: 'FAILED'; source: string; reason: string }
  | { type: 'UNCERTAIN'; source: string; reason: string }
  | { type: 'RESET'; source: string };

const transitionTable: Record<TruthState, Partial<Record<TruthEvent['type'], TruthState>>> = {
  loading: {
    LOAD_STARTED: 'loading',
    OBSERVED: 'observed',
    FAILED: 'failed',
    UNCERTAIN: 'uncertain',
  },
  observed: {
    OBSERVED: 'observed',
    MUTATION_PENDING: 'pending',
    STALE: 'stale',
    FAILED: 'failed',
    UNCERTAIN: 'uncertain',
    RESET: 'loading',
  },
  pending: {
    ACKNOWLEDGED: 'acknowledged',
    VERIFIED: 'verified',
    FAILED: 'failed',
    UNCERTAIN: 'uncertain',
  },
  acknowledged: {
    VERIFIED: 'verified',
    OBSERVED: 'observed',
    STALE: 'stale',
    FAILED: 'failed',
    UNCERTAIN: 'uncertain',
  },
  verified: {
    OBSERVED: 'observed',
    MUTATION_PENDING: 'pending',
    STALE: 'stale',
    FAILED: 'failed',
    UNCERTAIN: 'uncertain',
    RESET: 'loading',
  },
  stale: {
    OBSERVED: 'observed',
    VERIFIED: 'verified',
    MUTATION_PENDING: 'pending',
    FAILED: 'failed',
    UNCERTAIN: 'uncertain',
    RESET: 'loading',
  },
  failed: {
    LOAD_STARTED: 'loading',
    OBSERVED: 'observed',
    UNCERTAIN: 'uncertain',
    RESET: 'loading',
  },
  uncertain: {
    OBSERVED: 'observed',
    VERIFIED: 'verified',
    FAILED: 'failed',
    RESET: 'loading',
  },
};

export function canTransition(from: TruthState, event: TruthEvent['type']): boolean {
  return transitionTable[from][event] !== undefined;
}

export function reduceTruth(snapshot: TruthSnapshot, event: TruthEvent): TruthSnapshot {
  const next = transitionTable[snapshot.state][event.type];

  if (!next) {
    return {
      ...snapshot,
      updatedAt: Date.now(),
      reason: `Rejected transition ${snapshot.state} -> ${event.type}`,
    };
  }

  const observedAt =
    'observedAt' in event && typeof event.observedAt === 'number'
      ? event.observedAt
      : snapshot.observedAt;

  const correlationId =
    'correlationId' in event
      ? event.correlationId ?? snapshot.correlationId
      : snapshot.correlationId;

  return {
    state: next,
    observedAt,
    updatedAt: Date.now(),
    source: event.source,
    correlationId: correlationId ?? null,
    reason: 'reason' in event ? event.reason ?? null : null,
  };
}

export function createTruthSnapshot(source = 'unknown'): TruthSnapshot {
  return {
    state: 'loading',
    observedAt: null,
    updatedAt: Date.now(),
    source,
    correlationId: null,
    reason: null,
  };
}

export function isAuthoritative(state: TruthState): boolean {
  return state === 'verified';
}

export function isSafeToMutate(state: TruthState): boolean {
  // Stale evidence must fail closed. A previously observed state is not
  // sufficient authority for a consequential mutation after its freshness
  // window has expired. The caller must refresh/re-observe before mutating.
  return state === 'observed' || state === 'verified';
}

export function isUncertain(state: TruthState): boolean {
  return state === 'loading' || state === 'pending' || state === 'acknowledged'
    || state === 'stale' || state === 'failed' || state === 'uncertain';
}

export type EvidenceFreshness = 'fresh' | 'stale' | 'unknown';

export interface EvidenceEnvelope {
  observedAt: number | null;
  freshness: EvidenceFreshness;
  source: string;
}

/**
 * Backend observation time is authoritative. Browser refresh time is never
 * substituted for observedAt. Missing observation time therefore remains
 * UNKNOWN rather than being treated as fresh.
 */
export function classifyEvidenceFreshness(
  observedAt: unknown,
  now = Date.now(),
  maxAgeMs = 60_000,
): EvidenceFreshness {
  if (typeof observedAt !== 'number' || !Number.isFinite(observedAt) || observedAt <= 0) return 'unknown';
  if (observedAt > now + 5_000) return 'unknown';
  return now - observedAt <= maxAgeMs ? 'fresh' : 'stale';
}

export function selectNewestAuthoritativeObservation<T extends { observedAt: unknown }>(
  candidates: T[],
): T | null {
  const valid = candidates.filter((candidate) => typeof candidate.observedAt === 'number' && Number.isFinite(candidate.observedAt));
  if (!valid.length) return null;
  return valid.reduce((latest, candidate) => Number(candidate.observedAt) > Number(latest.observedAt) ? candidate : latest);
}
