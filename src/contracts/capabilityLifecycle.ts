/**
 * KDO capability lifecycle contract.
 *
 * This is a projection contract until the gateway exposes an authoritative
 * persisted capability registry. The Control Plane must never infer
 * CERTIFIED or CUSTOMER_ENABLED from the existence of a command.
 */
export const CAPABILITY_LIFECYCLE_STATES = [
  'designed',
  'implemented',
  'internal_only',
  'testing',
  'operational',
  'degraded',
  'certification_pending',
  'certified',
  'customer_enabled',
  'customer_disabled',
] as const;

export type CapabilityLifecycleState = typeof CAPABILITY_LIFECYCLE_STATES[number];

export interface CapabilityLifecycleProjection {
  capabilityId: string;
  state: CapabilityLifecycleState;
  stateAuthority: 'backend' | 'derived' | 'unknown';
  runtimeObserved: boolean;
  customerExposed: boolean | null;
  certificationEvidence: boolean;
  evidence: string[];
  warnings: string[];
}

/**
 * Derive only what can safely be proven from the current Control Plane
 * contracts. In particular, runtime command presence proves implementation
 * visibility, not operational success, certification, or customer exposure.
 */
export function projectCapabilityLifecycle(
  capabilityId: string,
  runtimeObserved: boolean,
): CapabilityLifecycleProjection {
  if (!runtimeObserved) {
    return {
      capabilityId,
      state: 'implemented',
      stateAuthority: 'unknown',
      runtimeObserved: false,
      customerExposed: null,
      certificationEvidence: false,
      evidence: ['checked_in_command_contract'],
      warnings: ['Runtime registry unavailable; lifecycle state is not authoritative.'],
    };
  }

  return {
    capabilityId,
    state: 'internal_only',
    stateAuthority: 'derived',
    runtimeObserved: true,
    customerExposed: false,
    certificationEvidence: false,
    evidence: ['runtime_command_registry'],
    warnings: [
      'Runtime command presence does not prove operational health.',
      'Certification and customer exposure require an authoritative backend lifecycle record.',
    ],
  };
}
