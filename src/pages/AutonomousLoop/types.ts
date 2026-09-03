export type OODAPhase = 'OBSERVE' | 'ORIENT' | 'DECIDE' | 'ACT';

export interface CircuitBreaker {
  id: string;
  name: string;
  status: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
  tripCount: number;
  lastTripReason: string;
  threshold: string;
}

export interface LearnedPattern {
  id: string;
  pattern: string;
  confidence: number;
  weightDelta: string;
  lastVerified: string;
}
