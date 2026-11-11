export type OODAPhase = 'OBSERVE' | 'ORIENT' | 'DECIDE' | 'ACT';

export interface CircuitBreaker {
  id: string;
  name: string;
  status: 'CLOSED' | 'OPEN' | 'HALF_OPEN' | 'UNKNOWN';
  tripCount: number | null;
  lastTripReason: string | null;
  threshold: string | null;
}

export interface LearnedPattern {
  id: string;
  pattern: string;
  confidence: number | null;
  weightDelta: string | null;
  lastVerified: string | null;
}
