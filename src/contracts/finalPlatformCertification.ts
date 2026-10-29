/**
 * IPC-20 final platform gate.
 *
 * This is a control-plane projection only. It never certifies production by
 * itself and never grants customer exposure. Production autonomy remains
 * blocked until IPC-19 live evidence is authoritative and complete.
 */
export type FinalGateStatus = 'STRUCTURALLY_READY' | 'PRODUCTION_BLOCKED' | 'NOT_PROVEN';
export type FinalGateEvidenceState = 'UNKNOWN' | 'NOT_PROVEN' | 'OBSERVED';

export interface FinalPlatformGate {
  schema: 'KDO.FinalPlatformCertification/v1';
  status: FinalGateStatus;
  commandCenter: FinalGateEvidenceState;
  backendContracts: FinalGateEvidenceState;
  gatewayContracts: FinalGateEvidenceState;
  governedExecution: FinalGateEvidenceState;
  workforce: FinalGateEvidenceState;
  recovery: FinalGateEvidenceState;
  outcomesLearning: FinalGateEvidenceState;
  productionAutonomy: 'CERTIFIED' | 'NOT_PROVEN';
  customerExposure: 'BLOCKED' | 'NOT_ADMITTED';
  mutationAdmitted: false;
  blockers: string[];
  evidence: string[];
  observedAt: string;
}

export const FINAL_PLATFORM_CONTRACT = {
  schema: 'KDO.FinalPlatformCertificationContract/v1',
  boundary: 'The System Command Center observes, tests, governs and certifies; it never becomes a second executor.',
  exposureRule: 'Customer exposure requires certified production autonomy plus an authoritative backend exposure lifecycle decision.',
  currentProductionAutonomy: 'NOT_PROVEN' as const,
  currentCustomerExposure: 'NOT_ADMITTED' as const,
  requiredEvidence: [
    'IPC-01 through IPC-18 structural convergence',
    'IPC-19 live PostgreSQL concurrency evidence',
    'IPC-19 crash/recovery/provider evidence',
    'authoritative capability certification lifecycle',
    'authoritative workspace exposure lifecycle',
  ],
} as const;

/**
 * Builds a conservative fallback when no authoritative certification payload
 * has been supplied. This is not a certification result and must not be used
 * as evidence that any plane has converged.
 */
export function buildFinalPlatformGate(): FinalPlatformGate {
  return {
    schema: 'KDO.FinalPlatformCertification/v1',
    status: 'NOT_PROVEN',
    commandCenter: 'UNKNOWN',
    backendContracts: 'UNKNOWN',
    gatewayContracts: 'UNKNOWN',
    governedExecution: 'UNKNOWN',
    workforce: 'UNKNOWN',
    recovery: 'UNKNOWN',
    outcomesLearning: 'UNKNOWN',
    productionAutonomy: 'NOT_PROVEN',
    customerExposure: 'NOT_ADMITTED',
    mutationAdmitted: false,
    blockers: [
      'No authoritative final-certification payload has been loaded into this fallback projection.',
      'IPC-19 live PostgreSQL concurrency, multi-instance/crash boundaries and provider-uncertainty evidence are not proven here.',
      'Customer exposure requires an authoritative backend lifecycle decision; this control-plane surface cannot grant exposure.',
    ],
    evidence: [],
    observedAt: 'NOT_OBSERVED',
  };
}
