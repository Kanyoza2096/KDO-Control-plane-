/**
 * P66 — Truth-to-Decision Readiness.
 *
 * Command Center may determine whether the evidence assembled for an operator
 * decision is sufficiently complete to inform observation, investigation or
 * governance. It must never convert readiness into execution eligibility.
 */
export const TRUTH_DECISION_READINESS_CONTRACT = 'kdo.truth-decision-readiness/v1' as const;

export type DecisionReadiness = 'NOT_READY' | 'READY_TO_OBSERVE' | 'READY_TO_INVESTIGATE' | 'READY_TO_GOVERN';
export type BlockingReason = 'UNKNOWN' | 'UNPROVEN' | 'STALE' | 'CONFLICTED' | 'MISSING_SCOPE' | 'MISSING_EVIDENCE' | 'MISSING_AUTHORITY';

export interface DecisionEvidenceRequirement {
  requirementId: string;
  description: string;
  required: boolean;
  satisfied: boolean;
  evidenceRefs: readonly string[];
}

export interface TruthDecisionReadiness {
  decisionId: string;
  assemblyId: string;
  workspaceId?: string;
  readiness: DecisionReadiness;
  blockingReasons: readonly BlockingReason[];
  requirements: readonly DecisionEvidenceRequirement[];
  evaluatedAt: string;
  sourceObservedAt?: string;
  actionEligibility: 'NOT_GRANTED_BY_COMMAND_CENTER';
  authoritative: false;
  executionAuthority: 'NONE';
}

export const TRUTH_DECISION_READINESS_INVARIANTS = [
  'Readiness is an operator-information assessment, never an authorization decision.',
  'Command Center cannot grant ACTION_ELIGIBLE from assembled truth.',
  'CONFLICTED, STALE, UNKNOWN or UNPROVEN truth cannot produce READY_TO_GOVERN without an explicit resolved evidence requirement.',
  'Missing workspace or scope context blocks governance readiness.',
  'Every governance-ready assessment retains the source observation time and evidence references.',
  'A readiness assessment never mutates ActionIntent, Transaction, Provider or backend authorization state.',
  'Backend authorization remains authoritative for consequential action eligibility.',
  'Generated evaluation time does not replace source observation time.',
] as const;

export function isDecisionReadyForGovernance(input: {
  truthState: 'HEALTHY' | 'DEGRADED' | 'UNKNOWN' | 'CONFLICTED' | 'STALE' | 'UNPROVEN';
  workspacePresent: boolean;
  requiredEvidenceSatisfied: boolean;
}): boolean {
  return input.truthState === 'HEALTHY' && input.workspacePresent && input.requiredEvidenceSatisfied;
}

export function assembleDecisionReadiness(input: {
  decisionId: string;
  assemblyId: string;
  truthState: TruthDecisionReadiness['readiness'] extends never ? never : 'HEALTHY' | 'DEGRADED' | 'UNKNOWN' | 'CONFLICTED' | 'STALE' | 'UNPROVEN';
  workspacePresent: boolean;
  requiredEvidenceSatisfied: boolean;
  evaluatedAt: string;
  sourceObservedAt?: string;
  requirements: readonly DecisionEvidenceRequirement[];
}): TruthDecisionReadiness {
  const blockingReasons: BlockingReason[] = [];
  if (!input.workspacePresent) blockingReasons.push('MISSING_SCOPE');
  if (!input.requiredEvidenceSatisfied) blockingReasons.push('MISSING_EVIDENCE');
  if (input.truthState === 'CONFLICTED') blockingReasons.push('CONFLICTED');
  else if (input.truthState === 'STALE') blockingReasons.push('STALE');
  else if (input.truthState === 'UNKNOWN') blockingReasons.push('UNKNOWN');
  else if (input.truthState === 'UNPROVEN') blockingReasons.push('UNPROVEN');

  let readiness: DecisionReadiness = 'NOT_READY';
  if (input.truthState === 'HEALTHY' && input.requiredEvidenceSatisfied && input.workspacePresent) readiness = 'READY_TO_GOVERN';
  else if (input.truthState === 'HEALTHY' || input.truthState === 'DEGRADED') readiness = 'READY_TO_INVESTIGATE';
  else if (input.truthState === 'UNKNOWN' || input.truthState === 'UNPROVEN') readiness = 'READY_TO_OBSERVE';

  return {
    decisionId: input.decisionId,
    assemblyId: input.assemblyId,
    workspaceId: input.workspacePresent ? 'present-context' : undefined,
    readiness,
    blockingReasons,
    requirements: input.requirements,
    evaluatedAt: input.evaluatedAt,
    sourceObservedAt: input.sourceObservedAt,
    actionEligibility: 'NOT_GRANTED_BY_COMMAND_CENTER',
    authoritative: false,
    executionAuthority: 'NONE',
  };
}
