/**
 * Claim provenance contract for Command Center surfaces.
 * Projection-only: provenance describes why a UI claim is allowed; it does not create authority.
 */
export const CLAIM_PROVENANCE_CONTRACT = 'kdo.claim-provenance/v1' as const;

export type ClaimState = 'DESCRIPTIVE' | 'OBSERVED' | 'VERIFIED' | 'CERTIFIED' | 'UNKNOWN' | 'UNPROVEN' | 'CONFLICTED' | 'STALE';
export type EvidenceAuthority = 'AUTHORITATIVE_BACKEND' | 'EXTERNAL_PROVIDER' | 'FRONTEND_DERIVED' | 'OPERATOR_ASSERTION' | 'MISSING';
export type ProvenanceKind = 'DIRECT' | 'DERIVED' | 'CORRELATED' | 'CERTIFIED';

export interface ClaimProvenance {
  claimId: string;
  surfaceId: string;
  claim: string;
  state: ClaimState;
  authority: EvidenceAuthority;
  kind: ProvenanceKind;
  observedAt?: string;
  evidenceRefs: readonly string[];
  sourceRefs: readonly string[];
  confidence?: number;
  supersedes?: string;
  conflictRefs?: readonly string[];
}

export const CLAIM_PROVENANCE_INVARIANTS = [
  'Every consequential claim has an explicit provenance record or remains UNKNOWN/UNPROVEN.',
  'Frontend-derived state may describe UI state but cannot prove backend execution, authorization, persistence or provider effects.',
  'Correlation does not upgrade a claim to causation.',
  'A VERIFIED claim requires authoritative evidence and an evidence reference.',
  'A CERTIFIED claim requires an applicable certification scope plus verified evidence.',
  'STALE and CONFLICTED evidence cannot silently produce VERIFIED or CERTIFIED claims.',
  'Missing evidence is represented explicitly; empty arrays are not interpreted as successful evidence.',
  'Supersession preserves historical provenance rather than overwriting it.',
  'Provenance is observational metadata and never grants execution or authorization authority.',
] as const;

export function claimStateFromEvidence(input: {
  hasAuthoritativeEvidence: boolean;
  hasEvidenceRef: boolean;
  certified: boolean;
  stale: boolean;
  conflicted: boolean;
}): ClaimState {
  if (input.conflicted) return 'CONFLICTED';
  if (input.stale) return 'STALE';
  if (!input.hasEvidenceRef || !input.hasAuthoritativeEvidence) return 'UNPROVEN';
  return input.certified ? 'CERTIFIED' : 'VERIFIED';
}
