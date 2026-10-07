/**
 * IPC-20 final platform gate.
 *
 * This is a control-plane projection only. It never certifies production by
 * itself and never grants customer exposure. Production autonomy remains
 * blocked until IPC-19 live evidence is authoritative and complete.
 */
export type FinalGateStatus = 'STRUCTURALLY_READY' | 'PRODUCTION_BLOCKED' | 'NOT_PROVEN';

export interface FinalPlatformGate {
  schema: 'KDO.FinalPlatformCertification/v1';
  status: FinalGateStatus;
  commandCenter: 'INTEGRATED';
  backendContracts: 'CONVERGED';
  gatewayContracts: 'CONVERGED';
  governedExecution: 'CONVERGED';
  workforce: 'CONVERGED';
  recovery: 'CONVERGED';
  outcomesLearning: 'CONVERGED';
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

export function buildFinalPlatformGate(): FinalPlatformGate {
  return {
    schema: 'KDO.FinalPlatformCertification/v1',
    status: 'PRODUCTION_BLOCKED',
    commandCenter: 'INTEGRATED',
    backendContracts: 'CONVERGED',
    gatewayContracts: 'CONVERGED',
    governedExecution: 'CONVERGED',
    workforce: 'CONVERGED',
    recovery: 'CONVERGED',
    outcomesLearning: 'CONVERGED',
    productionAutonomy: 'NOT_PROVEN',
    customerExposure: 'NOT_ADMITTED',
    mutationAdmitted: false,
    blockers: [
      'IPC-19 live PostgreSQL concurrency is not proven in the current certification environment.',
      'IPC-19 live multi-instance/crash/provider evidence is not proven.',
      'Customer exposure requires an authoritative backend lifecycle command; this control-plane surface cannot grant exposure.',
    ],
    evidence: [
      'IPC-01 through IPC-18 converged release chain',
      'IPC-19 production certification gate established with explicit NOT_PROVEN state',
      'Command Center capability/certification/promotion surfaces are present',
    ],
    observedAt: 'NOT_OBSERVED',
  };
}
