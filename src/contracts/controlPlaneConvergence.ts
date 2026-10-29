/**
 * KDO Command Center P70 — Control Plane Convergence.
 *
 * This is a frontend projection contract. It does not authorize, execute,
 * reconcile, or mutate backend state.
 */
export const CONTROL_PLANE_CONVERGENCE_SCHEMA = 'kdo.control-plane-convergence/v1' as const;

export type ControlPlaneSurface =
  | 'mission'
  | 'governance'
  | 'investigation'
  | 'workforce'
  | 'knowledge'
  | 'certification'
  | 'operations';

export type ProjectionTruth = 'LIVE' | 'DEGRADED' | 'UNKNOWN' | 'STALE' | 'CONFLICTED' | 'UNPROVEN';

export interface ControlPlaneContext {
  schema: typeof CONTROL_PLANE_CONVERGENCE_SCHEMA;
  workspaceId?: string;
  principalId?: string;
  sessionId?: string;
  currentSurface: ControlPlaneSurface;
  truth: ProjectionTruth;
  observedAt?: string;
  evidenceRefs: string[];
  decisionContextId?: string;
  governanceOutcomeId?: string;
  activeRunIds: string[];
  authoritative: false;
  executionAuthority: 'NONE';
}

export const CONTROL_PLANE_CHAIN = [
  'Truth Assembly',
  'Decision Readiness',
  'Decision Context',
  'Governance Handoff',
  'Authoritative Backend Governance',
  'Authorization',
  'Action Kernel',
  'Connector Fabric',
  'Provider',
  'Receipt',
  'Verification',
  'Reconciliation',
] as const;

export function createControlPlaneContext(input: Partial<ControlPlaneContext> = {}): ControlPlaneContext {
  return {
    schema: CONTROL_PLANE_CONVERGENCE_SCHEMA,
    currentSurface: input.currentSurface ?? 'mission',
    truth: input.truth ?? 'UNKNOWN',
    evidenceRefs: input.evidenceRefs ?? [],
    activeRunIds: input.activeRunIds ?? [],
    workspaceId: input.workspaceId,
    principalId: input.principalId,
    sessionId: input.sessionId,
    observedAt: input.observedAt,
    decisionContextId: input.decisionContextId,
    governanceOutcomeId: input.governanceOutcomeId,
    authoritative: false,
    executionAuthority: 'NONE',
  };
}
