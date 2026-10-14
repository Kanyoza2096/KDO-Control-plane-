/**
 * P69 — Governance Outcome Projection.
 *
 * Projects the authoritative governance result back into Command Center without
 * converting the result into local authorization or execution authority.
 */
export const GOVERNANCE_OUTCOME_CONTRACT = 'kdo.governance-outcome/v1' as const;

export type GovernanceOutcomeState =
  | 'NOT_RECEIVED'
  | 'RECEIVED'
  | 'ALLOW'
  | 'DENY'
  | 'REQUIRE_APPROVAL'
  | 'REQUIRE_MORE_EVIDENCE'
  | 'HOLD'
  | 'CONFLICTED'
  | 'STALE';

export interface GovernanceOutcomeEvidence {
  outcomeRef: string;
  authoritativeSystem: string;
  decidedAt: string;
  observedAt: string;
  evidenceRefs: readonly string[];
  decisionReasonRefs: readonly string[];
}

export interface GovernanceOutcome {
  outcomeId: string;
  handoffId: string;
  contextId: string;
  decisionId: string;
  workspaceId: string;
  state: GovernanceOutcomeState;
  evidence?: GovernanceOutcomeEvidence;
  freshnessSeconds?: number;
  blockers: readonly string[];
  commandCenterAuthority: 'NONE';
  authorizationAuthority: 'BACKEND_GOVERNANCE';
  executionAuthority: 'ACTION_KERNEL_OR_PLATFORM';
}

export const GOVERNANCE_OUTCOME_INVARIANTS = [
  'A governance outcome is authoritative only when sourced from the backend governance authority.',
  'Command Center may project an outcome but cannot manufacture, alter or replay authorization.',
  'ALLOW is a governance result, not proof that execution occurred or completed.',
  'DENY, REQUIRE_APPROVAL, REQUIRE_MORE_EVIDENCE and HOLD remain distinct states.',
  'Outcome evidence must retain authoritative source, decision time, observation time and evidence references.',
  'Stale or conflicted outcomes cannot be treated as current authorization state.',
  'An outcome never creates an executable ActionIntent or mutates Action Kernel, transaction, provider or budget state.',
  'Command Center authority remains NONE regardless of the projected outcome.',
] as const;

export function projectGovernanceOutcome(input: {
  outcomeId: string;
  handoffId: string;
  contextId: string;
  decisionId: string;
  workspaceId?: string;
  state: GovernanceOutcomeState;
  evidence?: GovernanceOutcomeEvidence;
  freshnessSeconds?: number;
  blockers?: readonly string[];
}): GovernanceOutcome {
  const blockers = [...(input.blockers ?? [])];
  if (!input.workspaceId) blockers.push('MISSING_WORKSPACE');
  if (input.state === 'ALLOW' && !input.evidence) blockers.push('MISSING_AUTHORITY_EVIDENCE');
  if (input.state === 'ALLOW' && input.evidence && input.evidence.evidenceRefs.length === 0) {
    blockers.push('MISSING_OUTCOME_EVIDENCE');
  }
  if (input.state === 'STALE') blockers.push('OUTCOME_STALE');
  if (input.state === 'CONFLICTED') blockers.push('OUTCOME_CONFLICTED');

  return {
    outcomeId: input.outcomeId,
    handoffId: input.handoffId,
    contextId: input.contextId,
    decisionId: input.decisionId,
    workspaceId: input.workspaceId ?? '',
    state: input.state,
    evidence: input.evidence,
    freshnessSeconds: input.freshnessSeconds,
    blockers,
    commandCenterAuthority: 'NONE',
    authorizationAuthority: 'BACKEND_GOVERNANCE',
    executionAuthority: 'ACTION_KERNEL_OR_PLATFORM',
  };
}
