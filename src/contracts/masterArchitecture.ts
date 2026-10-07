/**
 * KDO canonical master architecture contract.
 * Projection-only in Command Center. This contract describes authority,
 * context, intelligence, execution, evidence and learning boundaries; it
 * does not create a second executor or authorization authority.
 */
export const MASTER_ARCHITECTURE_CONTRACT = 'kdo.master-architecture/v1' as const;

export type TruthState = 'OBSERVED' | 'DEGRADED' | 'UNKNOWN' | 'CONFLICTED' | 'STALE' | 'UNPROVEN';
export type AttributionStatus = 'VERIFIED' | 'PARTIAL' | 'UNCERTAIN' | 'CONFLICTED' | 'UNKNOWN';
export type ConnectorClass = 'SYNC' | 'ASYNC_JOB' | 'CALLBACK_EVENT' | 'TRANSACTIONAL' | 'BATCH' | 'STREAMING' | 'HUMAN_MEDIATED';
export type WorkflowNodeKind = 'TASK' | 'DECISION' | 'TOOL_CALL' | 'DIRECT_ACTION' | 'SUB_WORKFLOW';
export type LearningTarget = 'POLICY' | 'SKILL' | 'KNOWLEDGE' | 'TOOL' | 'PLANNER';

export interface PrincipalRef {
  id: string;
  kind: 'operator' | 'customer' | 'service' | 'machine' | 'worker' | 'unknown';
}

export interface SessionContextRef {
  sessionId: string;
  principalId: string;
  tenantId?: string;
  workspaceId?: string;
  scopes: readonly string[];
  budgetId?: string;
  integrity: 'VALID' | 'EXPIRED' | 'REVOKED' | 'UNKNOWN';
}

export interface IntentRecord {
  intentId: string;
  principalId: string;
  workspaceId?: string;
  goal?: string;
  actionType?: string;
  createdAt?: string;
  truth: TruthState;
}

export interface RunRecord {
  runId: string;
  intentId?: string;
  workspaceId?: string;
  principalId?: string;
  agentId?: string;
  planId?: string;
  budgetId?: string;
  state: 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'DEGRADED' | 'CANCELLED' | 'UNKNOWN';
  startedAt?: string;
  finishedAt?: string;
  decisionIds: readonly string[];
  transactionIds: readonly string[];
  truth: TruthState;
}

export interface WorkflowContainer {
  workflowId: string;
  runId: string;
  parentRunId?: string;
  nestingDepth: number;
  maxNestingDepth: number;
  nodeKinds: readonly WorkflowNodeKind[];
}

export interface AttributedEffect {
  effectId: string;
  runId?: string;
  transactionId?: string;
  workspaceId?: string;
  principalId?: string;
  actionType: string;
  target: string;
  effectType: string;
  verifiedAt?: string;
  verificationSource?: 'event' | 'reconciliation' | 'provider_receipt';
  confidence?: number;
  attributionStatus: AttributionStatus;
  receiptRefs: readonly string[];
  verificationRefs: readonly string[];
  evidenceRefs: readonly string[];
}

export interface KernelConnectorBoundary {
  kernelOwns: readonly ['logical_retry', 'backoff', 'circuit_breaker', 'idempotency_identity', 'transaction_state'];
  connectorOwns: readonly ['provider_rate_limit', 'payload_transform', 'provider_auth', 'provider_idempotency_mapping', 'receipt_parsing', 'provider_error_normalization', 'connector_reconciliation_semantics'];
  logicalRetrySingleOwner: 'ACTION_KERNEL';
  idempotencySource: 'ACTION_INTENT';
}

export interface SecurityControlBoundary {
  principalResolution: string;
  sessionIntegrity: string;
  inputValidation: string;
  authorization: string;
  dataClassification: string;
  secretManagement: string;
  credentialIsolation: string;
  auditIntegrity: string;
  workspaceIsolation: string;
}

export interface LearningReviewGate {
  target: LearningTarget;
  owner: string;
  gate: string;
  deploymentRule: string;
}

export interface MasterArchitectureSnapshot {
  contract: typeof MASTER_ARCHITECTURE_CONTRACT;
  authority: 'projection-only';
  executionAuthority: 'action-kernel';
  intentPosition: 'before-intelligence';
  runIsFirstClass: true;
  workflowIsContainer: true;
  boundedWorkflowNesting: true;
  attributedEffectIsFirstClass: true;
  principalResolutionFailure: 'TERMINATE_401_AND_AUDIT';
  connectorTaxonomyExtensible: true;
  telemetry: 'CONTINUOUS_FROM_EVERY_PLANE';
  session: SessionContextRef | null;
  intent: IntentRecord | null;
  runs: readonly RunRecord[];
  effects: readonly AttributedEffect[];
  connectorBoundary: KernelConnectorBoundary;
  security: SecurityControlBoundary;
  learningGates: readonly LearningReviewGate[];
}

export const MASTER_ARCHITECTURE_INVARIANTS = [
  'Command Center is a projector/operator surface, not an execution authority.',
  'Every intent has exactly one resolved actor before planning.',
  'Session context is shared across planes and cannot be caller-selected authority.',
  'Intent is formed before intelligence planning; knowledge supplies context, not identity.',
  'Run is the durable unit of intelligence execution; Transaction is the durable unit of governed execution.',
  'Workflow is a container of tasks, decisions, tool calls, direct actions and bounded sub-workflows.',
  'No intelligence resource, tool, connector or workflow grants authorization.',
  'Action Kernel is the canonical execution authority.',
  'Logical retry has one owner: Action Kernel; connector transport retry is separately constrained.',
  'Idempotency identity originates from ActionIntent and survives provider mapping.',
  'Receipt is evidence; verification and reconciliation are separate proofs.',
  'Attributed Effect proves a system effect, not causation of a Business Outcome.',
  'Business Outcomes are independently observed and correlated with effects.',
  'Security controls are enforced at the boundary where their relevant facts exist.',
  'Operational Intelligence is emitted continuously by every plane, not only after execution.',
  'Learning proposes governed changes; it cannot silently mutate production behavior.',
  'Missing authoritative data remains UNKNOWN/UNPROVEN rather than fabricated.',
] as const;

export const DEFAULT_LEARNING_GATES: readonly LearningReviewGate[] = [
  { target: 'POLICY', owner: 'Compliance / Governance Owner', gate: 'Review + explicit sign-off', deploymentRule: 'No production policy change without approval.' },
  { target: 'SKILL', owner: 'Capability Owner', gate: 'Tests + capability review', deploymentRule: 'Promote only after contract and regression checks pass.' },
  { target: 'KNOWLEDGE', owner: 'Content Owner', gate: 'Provenance + content review', deploymentRule: 'Preserve version and supersession history.' },
  { target: 'TOOL', owner: 'API / Security Owner', gate: 'Schema review + semantic versioning', deploymentRule: 'Breaking tool schema changes require explicit promotion.' },
  { target: 'PLANNER', owner: 'AI / ML Owner', gate: 'Evaluation + behavior review', deploymentRule: 'Promote only with bounded evaluation evidence.' },
] as const;

export function emptyMasterArchitectureSnapshot(): MasterArchitectureSnapshot {
  return {
    contract: MASTER_ARCHITECTURE_CONTRACT,
    authority: 'projection-only',
    executionAuthority: 'action-kernel',
    intentPosition: 'before-intelligence',
    runIsFirstClass: true,
    workflowIsContainer: true,
    boundedWorkflowNesting: true,
    attributedEffectIsFirstClass: true,
    principalResolutionFailure: 'TERMINATE_401_AND_AUDIT',
    connectorTaxonomyExtensible: true,
    telemetry: 'CONTINUOUS_FROM_EVERY_PLANE',
    session: null,
    intent: null,
    runs: [],
    effects: [],
    connectorBoundary: {
      kernelOwns: ['logical_retry', 'backoff', 'circuit_breaker', 'idempotency_identity', 'transaction_state'],
      connectorOwns: ['provider_rate_limit', 'payload_transform', 'provider_auth', 'provider_idempotency_mapping', 'receipt_parsing', 'provider_error_normalization', 'connector_reconciliation_semantics'],
      logicalRetrySingleOwner: 'ACTION_KERNEL',
      idempotencySource: 'ACTION_INTENT',
    },
    security: {
      principalResolution: 'Authenticate and resolve exactly one actor; unresolved entry terminates.',
      sessionIntegrity: 'Validate session state at every governed boundary.',
      inputValidation: 'Validate structured Intent inputs before planning or consequential use.',
      authorization: 'Evaluate authoritative role/capability/workspace policy before execution.',
      dataClassification: 'Classify sensitive data before Knowledge access or propagation.',
      secretManagement: 'Secrets remain outside the browser and are resolved at trusted execution boundaries.',
      credentialIsolation: 'Provider credentials are connector-side, never Command Center-owned.',
      auditIntegrity: 'Runs, Transactions and Effects preserve tamper-aware evidence links.',
      workspaceIsolation: 'Authoritative workspace/session binding controls access; contextual headers never grant authority.',
    },
    learningGates: DEFAULT_LEARNING_GATES,
  };
}
