/**
 * Canonical operator truth assembly contract.
 *
 * Command Center may assemble authoritative observations into an operator-facing
 * situation, but it never becomes the source of truth and never upgrades weak
 * evidence into stronger evidence.
 */
export const TRUTH_ASSEMBLY_CONTRACT = 'kdo.truth-assembly/v1' as const;

export type AssemblyState = 'HEALTHY' | 'DEGRADED' | 'UNKNOWN' | 'CONFLICTED' | 'STALE' | 'UNPROVEN';
export type TruthSourceKind = 'AUTHORITATIVE_READ' | 'RECEIPT' | 'VERIFICATION' | 'RECONCILIATION' | 'OBSERVATION' | 'PROJECTION';
export type EvidenceStrength = 'AUTHORITATIVE' | 'VERIFIED' | 'OBSERVED' | 'DERIVED' | 'UNPROVEN';

export interface TruthSource {
  sourceId: string;
  kind: TruthSourceKind;
  authority: 'AUTHORITATIVE' | 'NON_AUTHORITATIVE';
  observedAt?: string;
  freshnessMs?: number;
  evidenceRefs: readonly string[];
  state: AssemblyState;
}

export interface TruthAssertion {
  assertionId: string;
  subject: string;
  sourceIds: readonly string[];
  evidenceRefs: readonly string[];
  strength: EvidenceStrength;
  state: AssemblyState;
  observedAt?: string;
  supersedes?: string;
}

export interface TruthAssembly {
  assemblyId: string;
  workspaceId?: string;
  generatedAt: string;
  state: AssemblyState;
  assertions: readonly TruthAssertion[];
  sources: readonly TruthSource[];
  authoritative: false;
  executionAuthority: 'NONE';
}

/** Conservative precedence: conflict/staleness/unknown cannot be hidden by healthy observations. */
export const TRUTH_STATE_PRECEDENCE: readonly AssemblyState[] = [
  'CONFLICTED',
  'STALE',
  'UNKNOWN',
  'UNPROVEN',
  'DEGRADED',
  'HEALTHY',
] as const;

export const TRUTH_ASSEMBLY_INVARIANTS = [
  'Assembly is a projection of authoritative observations, never an authority of its own.',
  'A PROJECTION source cannot establish AUTHORITATIVE or VERIFIED truth.',
  'Missing source evidence remains UNKNOWN or UNPROVEN.',
  'CONFLICTED takes precedence over HEALTHY when competing assertions address the same subject.',
  'STALE evidence cannot silently satisfy a current truth assertion.',
  'Receipt, verification and reconciliation retain their distinct meanings during assembly.',
  'Assembly cannot create authorization, execute actions, or mutate provider state.',
  'Attributed Effect remains distinct from Business Outcome during assembly.',
  'Every VERIFIED assertion must reference evidence and a non-PROJECTION source.',
  'GeneratedAt describes projection time; it does not change source observation time.',
] as const;

export function canAssertVerified(assertion: TruthAssertion, sources: readonly TruthSource[]): boolean {
  if (assertion.strength !== 'VERIFIED') return false;
  if (assertion.evidenceRefs.length === 0) return false;
  return assertion.sourceIds.some((id) => sources.some((source) => source.sourceId === id && source.kind !== 'PROJECTION' && source.state !== 'CONFLICTED' && source.state !== 'UNKNOWN' && source.state !== 'STALE'));
}

export function assembleState(states: readonly AssemblyState[]): AssemblyState {
  if (states.length === 0) return 'UNKNOWN';
  for (const state of TRUTH_STATE_PRECEDENCE) if (states.includes(state)) return state;
  return 'UNKNOWN';
}
