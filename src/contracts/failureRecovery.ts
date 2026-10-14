export type FailureRecoveryStatus =
  | 'NOT_READY'
  | 'READY'
  | 'RUNNING'
  | 'DETECTED'
  | 'CLASSIFIED'
  | 'CONTAINED'
  | 'RECOVERING'
  | 'ESCALATED'
  | 'VERIFIED'
  | 'FAILED'
  | 'UNAVAILABLE'
  | 'INCONCLUSIVE';

export type FailureMode =
  | 'connector_unavailable'
  | 'provider_timeout'
  | 'provider_ambiguous_result'
  | 'database_unavailable'
  | 'event_delivery_failure'
  | 'worker_crash'
  | 'action_lease_expiry'
  | 'duplicate_request'
  | 'invalid_authorization'
  | 'policy_violation'
  | 'missing_evidence'
  | 'human_approval_timeout'
  | 'rate_limit'
  | 'partial_execution'
  | 'reconciliation_failure';

export interface FailureScenario {
  id: string;
  name: string;
  failureMode: FailureMode;
  targetDomain: string;
  purpose: string;
  safetyClass: 'simulation' | 'sandbox' | 'staging_only';
  mutation: true;
  requiredAuthority: string;
  recoveryExpectation: string;
  backendScenarioId?: string;
  available?: boolean;
  unavailableReason?: string;
}

export interface FailureRun {
  runId: string;
  scenarioId: string;
  status: FailureRecoveryStatus;
  phase: 'FAILURE' | 'DETECT' | 'CLASSIFY' | 'CONTAIN' | 'RECOVER' | 'ESCALATE' | 'VERIFY' | 'RECORD_EVIDENCE';
  target: string;
  startedAt?: string;
  updatedAt?: string;
  evidence: string[];
  error?: string;
  authority: 'backend_observation';
}

export interface FailureRecoveryContract {
  schema: 'KDO.FailureRecoveryContract/v1';
  available: boolean;
  environment?: 'development' | 'test' | 'staging' | 'production' | 'unknown';
  injectionEnabled: boolean;
  productionInjectionAllowed: boolean;
  scenarios: FailureScenario[];
  activeRuns: FailureRun[];
  warnings: string[];
  authority: 'backend';
}

export const FAILURE_SCENARIOS: FailureScenario[] = [
  { id: 'connector-unavailable', name: 'Connector unavailable', failureMode: 'connector_unavailable', targetDomain: 'Connectors', purpose: 'Prove connector failure is detected, contained and surfaced without false success.', safetyClass: 'sandbox', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Contain → retry or escalate → verify connector recovery.' },
  { id: 'provider-timeout', name: 'Provider timeout', failureMode: 'provider_timeout', targetDomain: 'Execution', purpose: 'Prove provider timeout does not become a successful external action.', safetyClass: 'sandbox', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Classify timeout → reconcile uncertain action → verify receipt.' },
  { id: 'provider-ambiguous-result', name: 'Provider ambiguous result', failureMode: 'provider_ambiguous_result', targetDomain: 'Execution', purpose: 'Prove ambiguous provider responses enter reconciliation rather than blind retry.', safetyClass: 'sandbox', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Contain duplicate risk → reconcile → establish authoritative result.' },
  { id: 'database-unavailable', name: 'Database unavailable', failureMode: 'database_unavailable', targetDomain: 'Runtime', purpose: 'Prove dependency loss is surfaced as unavailable and does not silently degrade to empty state.', safetyClass: 'simulation', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Detect dependency loss → contain writes → recover → verify persistence.' },
  { id: 'event-delivery-failure', name: 'Event delivery failure', failureMode: 'event_delivery_failure', targetDomain: 'Events', purpose: 'Prove event retry/dead-letter behavior and delivery evidence.', safetyClass: 'sandbox', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Detect → retry → dead-letter if bounded retries exhaust → verify delivery state.' },
  { id: 'worker-crash', name: 'Worker crash', failureMode: 'worker_crash', targetDomain: 'Workforce', purpose: 'Prove durable execution survives worker loss without duplicate side effects.', safetyClass: 'sandbox', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Detect lease loss → recover execution → reconcile side effects.' },
  { id: 'action-lease-expiry', name: 'Action lease expiry', failureMode: 'action_lease_expiry', targetDomain: 'Execution', purpose: 'Prove expired action authority cannot continue as if active.', safetyClass: 'sandbox', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Fence expired authority → reconcile → re-authorize only when policy permits.' },
  { id: 'duplicate-request', name: 'Duplicate request', failureMode: 'duplicate_request', targetDomain: 'Execution', purpose: 'Prove idempotency prevents duplicate external effects.', safetyClass: 'sandbox', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Detect duplicate → return canonical execution identity → verify one effect.' },
  { id: 'invalid-authorization', name: 'Invalid authorization', failureMode: 'invalid_authorization', targetDomain: 'Governance', purpose: 'Prove unauthorized actions are rejected before side effects.', safetyClass: 'simulation', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Block → audit → no external side effect.' },
  { id: 'policy-violation', name: 'Policy violation', failureMode: 'policy_violation', targetDomain: 'Governance', purpose: 'Prove policy violations stop execution at the governance boundary.', safetyClass: 'simulation', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Block → record evidence → require compliant re-plan.' },
  { id: 'missing-evidence', name: 'Missing evidence', failureMode: 'missing_evidence', targetDomain: 'Intelligence', purpose: 'Prove evidence-required actions cannot execute on unsupported claims.', safetyClass: 'simulation', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Block or escalate → request evidence → re-evaluate.' },
  { id: 'human-approval-timeout', name: 'Human approval timeout', failureMode: 'human_approval_timeout', targetDomain: 'Governance', purpose: 'Prove approval expiry does not silently grant authority.', safetyClass: 'simulation', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Expire approval → revoke pending authority → escalate or re-request.' },
  { id: 'rate-limit', name: 'Provider rate limit', failureMode: 'rate_limit', targetDomain: 'Connectors', purpose: 'Prove rate limits produce bounded backoff rather than uncontrolled retries.', safetyClass: 'sandbox', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Classify rate limit → bounded retry/backoff → verify delivery.' },
  { id: 'partial-execution', name: 'Partial execution', failureMode: 'partial_execution', targetDomain: 'Execution', purpose: 'Prove partial side effects are reconciled and never reported as all-or-nothing success without evidence.', safetyClass: 'sandbox', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Contain → reconcile each effect → recover or escalate.' },
  { id: 'reconciliation-failure', name: 'Reconciliation failure', failureMode: 'reconciliation_failure', targetDomain: 'Recovery', purpose: 'Prove unresolved provider state remains uncertain and enters operator recovery.', safetyClass: 'sandbox', mutation: true, requiredAuthority: 'failure_injection', recoveryExpectation: 'Remain uncertain → escalate → retry reconciliation with bounded policy.' },
];

export const FAILURE_RECOVERY_ENDPOINTS = {
  contract: '/failure-recovery/contract',
  runs: '/failure-recovery/runs',
  execute: '/failure-recovery/scenarios/{scenarioId}/execute',
  recover: '/failure-recovery/runs/{runId}/recover',
  verify: '/failure-recovery/runs/{runId}/verify',
} as const;
