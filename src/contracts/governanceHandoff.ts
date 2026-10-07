/**
 * P68 — Governance Handoff.
 *
 * A typed boundary object for transferring an assembled operator decision
 * context to the authoritative governance subsystem. Command Center may
 * prepare and track the handoff; it cannot decide authorization or execute it.
 */
export const GOVERNANCE_HANDOFF_CONTRACT = 'kdo.governance-handoff/v1' as const;

export type HandoffState =
  | 'NOT_SUBMITTED'
  | 'READY_FOR_SUBMISSION'
  | 'SUBMITTED'
  | 'ACKNOWLEDGED'
  | 'REJECTED_BY_BOUNDARY'
  | 'AUTHORIZATION_PENDING'
  | 'RESOLVED';

export type GovernanceResolution =
  | 'NOT_RESOLVED_BY_COMMAND_CENTER'
  | 'ALLOW'
  | 'DENY'
  | 'REQUIRE_APPROVAL'
  | 'REQUIRE_MORE_EVIDENCE'
  | 'HOLD';

export interface GovernanceHandoffRequest {
  handoffId: string;
  contextId: string;
  decisionId: string;
  workspaceId: string;
  principalId: string;
  sessionId: string;
  submittedAt: string;
  sourceObservedAt?: string;
  evidenceRefs: readonly string[];
  lineageRefs: readonly string[];
  requirements: readonly string[];
  risk: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'UNKNOWN';
  approvalRefs: readonly string[];
}

export interface GovernanceHandoffReceipt {
  handoffId: string;
  receivedAt: string;
  correlationId?: string;
  authoritativeSystem?: string;
  receiptRef?: string;
}

export interface GovernanceHandoff {
  request: GovernanceHandoffRequest;
  state: HandoffState;
  receipt?: GovernanceHandoffReceipt;
  resolution: GovernanceResolution;
  resolvedAt?: string;
  authoritativeDecisionRef?: string;
  commandCenterAuthority: 'NONE';
  authorizationAuthority: 'BACKEND_GOVERNANCE';
  executionAuthority: 'ACTION_KERNEL_OR_PLATFORM';
}

export const GOVERNANCE_HANDOFF_INVARIANTS = [
  'A handoff transports context; it does not transport authority.',
  'Command Center cannot manufacture an authorization result or executable ActionIntent.',
  'Every submitted handoff retains principal, session, workspace, evidence and lineage references.',
  'A receipt proves handoff receipt only; it is not an authorization decision and not execution completion.',
  'ALLOW, DENY, REQUIRE_APPROVAL, REQUIRE_MORE_EVIDENCE and HOLD are authoritative outcomes only when returned by the backend governance authority.',
  'Command Center may display an authoritative resolution but cannot self-assert one.',
  'A handoff cannot mutate budget, approval, transaction, provider or Action Kernel state from the projection layer.',
  'Correlation identifiers support traceability and never grant permission.',
] as const;

export function prepareGovernanceHandoff(input: {
  handoffId: string;
  contextId: string;
  decisionId: string;
  workspaceId?: string;
  principalId?: string;
  sessionId?: string;
  submittedAt: string;
  sourceObservedAt?: string;
  evidenceRefs: readonly string[];
  lineageRefs: readonly string[];
  requirements?: readonly string[];
  risk?: GovernanceHandoffRequest['risk'];
  approvalRefs?: readonly string[];
}): GovernanceHandoff {
  const missing: string[] = [];
  if (!input.workspaceId) missing.push('MISSING_WORKSPACE');
  if (!input.principalId) missing.push('MISSING_PRINCIPAL');
  if (!input.sessionId) missing.push('MISSING_SESSION');
  if (!input.evidenceRefs.length) missing.push('MISSING_EVIDENCE');

  const ready = missing.length === 0;
  return {
    request: {
      handoffId: input.handoffId,
      contextId: input.contextId,
      decisionId: input.decisionId,
      workspaceId: input.workspaceId ?? '',
      principalId: input.principalId ?? '',
      sessionId: input.sessionId ?? '',
      submittedAt: input.submittedAt,
      sourceObservedAt: input.sourceObservedAt,
      evidenceRefs: [...input.evidenceRefs],
      lineageRefs: [...input.lineageRefs],
      requirements: [...(input.requirements ?? []), ...missing],
      risk: input.risk ?? 'UNKNOWN',
      approvalRefs: [...(input.approvalRefs ?? [])],
    },
    state: ready ? 'READY_FOR_SUBMISSION' : 'NOT_SUBMITTED',
    resolution: 'NOT_RESOLVED_BY_COMMAND_CENTER',
    commandCenterAuthority: 'NONE',
    authorizationAuthority: 'BACKEND_GOVERNANCE',
    executionAuthority: 'ACTION_KERNEL_OR_PLATFORM',
  };
}
