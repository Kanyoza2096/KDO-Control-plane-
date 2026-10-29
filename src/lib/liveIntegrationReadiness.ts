export type LiveIntegrationEvidenceState =
  | 'VERIFIED'
  | 'UNAVAILABLE'
  | 'STALE'
  | 'CONFLICTED'
  | 'UNPROVEN';

export interface LiveIntegrationEvidence {
  boundary: 'KCPG' | 'SESSION' | 'AUTHORIZATION' | 'WORKSPACE' | 'ACTION_KERNEL' | 'PROVIDER' | 'VERIFICATION' | 'RECONCILIATION';
  state: LiveIntegrationEvidenceState;
  observedAt: string | null;
  evidenceFingerprint: string | null;
  source: string;
  detail?: string;
}

export interface LiveIntegrationReadiness {
  mode: 'READY_FOR_LIVE_CERTIFICATION' | 'BLOCKED' | 'UNKNOWN';
  evidence: LiveIntegrationEvidence[];
}

/**
 * Frontend-side readiness only. This function never infers live production health
 * from connectivity, HTTP success, or browser time. Missing backend evidence remains
 * UNKNOWN/UNPROVEN and must be supplied by the authoritative platform.
 */
export function assessLiveIntegrationReadiness(evidence: LiveIntegrationEvidence[]): LiveIntegrationReadiness {
  if (!evidence.length) return { mode: 'UNKNOWN', evidence: [] };
  const blocking = evidence.filter((item) => item.state !== 'VERIFIED');
  return {
    mode: blocking.length ? 'BLOCKED' : 'READY_FOR_LIVE_CERTIFICATION',
    evidence: [...evidence],
  };
}
