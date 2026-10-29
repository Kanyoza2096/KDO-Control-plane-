/**
 * KDO platform/Command Center boundary contract.
 * Projection-only: this does not implement backend authority.
 */
export const PLATFORM_BOUNDARY_CONTRACT = 'kdo.platform-boundary/v1' as const;

export type SurfaceOwner = 'PLATFORM' | 'COMMAND_CENTER' | 'SHARED';
export type CommandCenterRole = 'PROJECT' | 'OPERATE' | 'INVESTIGATE' | 'GOVERN' | 'CERTIFY';

export interface PhaseOwnership {
  phase: number;
  name: string;
  primaryOwner: SurfaceOwner;
  commandCenterRole: CommandCenterRole;
  backendRequired: boolean;
  note: string;
}

export const PHASE_OWNERSHIP: readonly PhaseOwnership[] = [
  { phase: 1, name: 'Core Rebase', primaryOwner: 'PLATFORM', commandCenterRole: 'CERTIFY', backendRequired: true, note: 'Authority, ActionIntent, read models and execution boundaries live in the platform.' },
  { phase: 2, name: 'Action Kernel', primaryOwner: 'PLATFORM', commandCenterRole: 'OPERATE', backendRequired: true, note: 'The Kernel is the canonical execution authority; Command Center only controls through governed interfaces.' },
  { phase: 3, name: 'Connector Fabric', primaryOwner: 'PLATFORM', commandCenterRole: 'OPERATE', backendRequired: true, note: 'Connectors adapt provider protocols and semantics outside the browser.' },
  { phase: 4, name: 'Sector Platform', primaryOwner: 'PLATFORM', commandCenterRole: 'OPERATE', backendRequired: true, note: 'Sector capabilities and provider bindings require authoritative platform services.' },
  { phase: 5, name: 'Intelligence', primaryOwner: 'PLATFORM', commandCenterRole: 'OPERATE', backendRequired: true, note: 'Agents, planning, runs and decisions are platform resources; UI is a projection and operator surface.' },
  { phase: 6, name: 'Safe AI', primaryOwner: 'SHARED', commandCenterRole: 'GOVERN', backendRequired: true, note: 'AI safety is enforced in trusted services; Command Center exposes governance, evidence and controls.' },
  { phase: 7, name: 'Autonomous Workers', primaryOwner: 'PLATFORM', commandCenterRole: 'OPERATE', backendRequired: true, note: 'Worker runtime executes work; Command Center supervises, governs and investigates.' },
  { phase: 8, name: 'Security and Tenancy', primaryOwner: 'PLATFORM', commandCenterRole: 'GOVERN', backendRequired: true, note: 'Identity, authorization, isolation, secrets and data protection require trusted platform enforcement.' },
  { phase: 9, name: 'Reliability and Observability', primaryOwner: 'SHARED', commandCenterRole: 'INVESTIGATE', backendRequired: true, note: 'Telemetry originates across the platform; Command Center projects and investigates operational truth.' },
  { phase: 10, name: 'Production Certification', primaryOwner: 'SHARED', commandCenterRole: 'CERTIFY', backendRequired: true, note: 'Certification covers the whole platform; Command Center is the operator/evidence surface, not the sole certification authority.' },
] as const;

export const PLATFORM_BOUNDARY_INVARIANTS = [
  'Command Center is not the whole KDO platform.',
  'Backend/platform services own authoritative execution, identity, persistence, provider access and enforcement.',
  'Command Center may project authoritative state and submit governed operator intent, but it cannot create a second authority.',
  'A Command Center contract may describe a backend capability without claiming that the capability is implemented by the frontend.',
  'Backend-required phases cannot be certified as fully implemented from frontend artifacts alone.',
  'Every consequential Command Center mutation follows the canonical governed path rather than direct provider access.',
  'Missing backend evidence remains UNKNOWN or UNPROVEN; the Command Center never fabricates platform state.',
  'Phase ownership identifies where implementation authority belongs, not which UI page represents it.',
] as const;

export interface PlatformBoundarySnapshot {
  contract: typeof PLATFORM_BOUNDARY_CONTRACT;
  commandCenterIsAuthority: false;
  phaseOwnership: readonly PhaseOwnership[];
  invariants: readonly string[];
}

export function emptyPlatformBoundarySnapshot(): PlatformBoundarySnapshot {
  return {
    contract: PLATFORM_BOUNDARY_CONTRACT,
    commandCenterIsAuthority: false,
    phaseOwnership: PHASE_OWNERSHIP,
    invariants: PLATFORM_BOUNDARY_INVARIANTS,
  };
}
