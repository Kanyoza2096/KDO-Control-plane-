/**
 * P67 — Operator Decision Context.
 *
 * A deterministic, evidence-linked package assembled from Truth Assembly and
 * Decision Readiness. It prepares an operator/governance handoff but never
 * becomes authorization, execution intent, or an alternate authority.
 */
export const DECISION_CONTEXT_CONTRACT = 'kdo.decision-context/v1' as const;

export type DecisionContextStatus = 'CONTEXT_INCOMPLETE' | 'CONTEXT_READY' | 'CONTEXT_BLOCKED';
export type DecisionRisk = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'UNKNOWN';

export interface DecisionPrincipalContext {
  principalId?: string;
  sessionId?: string;
  workspaceId?: string;
  roleIds: readonly string[];
  capabilityRefs: readonly string[];
}

export interface DecisionIntentContext {
  intentId: string;
  goal?: string;
  actionType?: string;
  target?: string;
}

export interface DecisionEvidenceContext {
  assemblyId: string;
  evidenceRefs: readonly string[];
  lineageRefs: readonly string[];
  truthState: 'HEALTHY' | 'DEGRADED' | 'UNKNOWN' | 'CONFLICTED' | 'STALE' | 'UNPROVEN';
  sourceObservedAt?: string;
  freshnessSeconds?: number;
}

export interface DecisionContext {
  contextId: string;
  decisionId: string;
  status: DecisionContextStatus;
  principal: DecisionPrincipalContext;
  intent: DecisionIntentContext;
  evidence: DecisionEvidenceContext;
  readiness: 'NOT_READY' | 'READY_TO_OBSERVE' | 'READY_TO_INVESTIGATE' | 'READY_TO_GOVERN';
  risk: DecisionRisk;
  budgetRef?: string;
  approvalRefs: readonly string[];
  blockers: readonly string[];
  requirements: readonly string[];
  assembledAt: string;
  sourceObservedAt?: string;
  authoritative: false;
  authorizationDecision: 'NOT_EVALUATED_BY_COMMAND_CENTER';
  executionAuthority: 'NONE';
}

export const DECISION_CONTEXT_INVARIANTS = [
  'Decision Context is a projection/handoff package, never an authorization decision.',
  'Principal and session context are carried explicitly; caller-supplied authority is not trusted by implication.',
  'Truth evidence, lineage and source observation time remain attached to the decision context.',
  'A context package cannot create or mutate ActionIntent, Transaction, Provider state or backend authorization.',
  'READY_TO_GOVERN describes operator readiness only; it never means authorized or executable.',
  'Unknown, unproven, stale or conflicted evidence remains visible and blocks a fully ready context.',
  'Budget and approval references describe governance requirements; they do not approve spending or execution.',
  'AssembledAt is evaluation metadata and never replaces source observation time.',
] as const;

export function assembleDecisionContext(input: {
  contextId: string;
  decisionId: string;
  principal: DecisionPrincipalContext;
  intent: DecisionIntentContext;
  evidence: DecisionEvidenceContext;
  readiness: DecisionContext['readiness'];
  risk?: DecisionRisk;
  budgetRef?: string;
  approvalRefs?: readonly string[];
  blockers?: readonly string[];
  requirements?: readonly string[];
  assembledAt: string;
}): DecisionContext {
  const blockers = [...(input.blockers ?? [])];
  if (!input.principal.workspaceId) blockers.push('MISSING_WORKSPACE');
  if (!input.principal.principalId) blockers.push('MISSING_PRINCIPAL');
  if (!input.principal.sessionId) blockers.push('MISSING_SESSION');
  if (!input.evidence.evidenceRefs.length) blockers.push('MISSING_EVIDENCE');
  if (['UNKNOWN', 'UNPROVEN', 'STALE', 'CONFLICTED'].includes(input.evidence.truthState)) {
    blockers.push(`TRUTH_${input.evidence.truthState}`);
  }

  const status: DecisionContextStatus = blockers.length > 0
    ? 'CONTEXT_BLOCKED'
    : input.readiness === 'READY_TO_GOVERN'
      ? 'CONTEXT_READY'
      : 'CONTEXT_INCOMPLETE';

  return {
    contextId: input.contextId,
    decisionId: input.decisionId,
    status,
    principal: input.principal,
    intent: input.intent,
    evidence: input.evidence,
    readiness: input.readiness,
    risk: input.risk ?? 'UNKNOWN',
    budgetRef: input.budgetRef,
    approvalRefs: [...(input.approvalRefs ?? [])],
    blockers,
    requirements: [...(input.requirements ?? [])],
    assembledAt: input.assembledAt,
    sourceObservedAt: input.evidence.sourceObservedAt,
    authoritative: false,
    authorizationDecision: 'NOT_EVALUATED_BY_COMMAND_CENTER',
    executionAuthority: 'NONE',
  };
}
