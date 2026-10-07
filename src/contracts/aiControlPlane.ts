/**
 * KDO AI Control Plane resource contract.
 * Projection only. AI resources never become execution or authorization authorities.
 */
export const AI_CONTROL_PLANE_CONTRACT = 'kdo.ai-control-plane/v1' as const;

export type AIResourceKind = 'agent' | 'team' | 'model' | 'tool' | 'policy' | 'budget' | 'run' | 'decision' | 'worker';
export type AITruthState = 'OBSERVED' | 'DEGRADED' | 'UNKNOWN' | 'CONFLICTED' | 'STALE';

export interface AIResourceRef { kind: AIResourceKind; id: string; workspaceId?: string; }

export interface AIResourceRecord extends AIResourceRef {
  name: string;
  state: AITruthState;
  certification?: 'NOT_BOUND' | 'BOUND' | 'CERTIFIED' | 'ACTIVE' | 'REVOKED' | 'UNKNOWN';
  observedAt?: string;
  provenance?: string;
}

export interface AIControlPlaneSnapshot {
  contract: typeof AI_CONTROL_PLANE_CONTRACT;
  truth: AITruthState;
  authority: 'projection-only';
  executionAuthority: 'action-kernel';
  resources: AIResourceRecord[];
  invariants: readonly string[];
}

export const AI_CONTROL_PLANE_INVARIANTS = [
  'AI may propose; deterministic governance and authorization decide.',
  'Agent identity does not grant permissions.',
  'Tool declaration does not grant execution authority.',
  'Model selection does not grant authorization.',
  'AI runs use the canonical KDO Run Model.',
  'Consequential actions use the canonical KCPG → Action Kernel path.',
  'Missing authoritative AI records remain UNKNOWN rather than fabricated.',
  'Workspace scope is contextual and must agree with authoritative session state.',
] as const;

export function emptyAIControlPlaneSnapshot(): AIControlPlaneSnapshot {
  return {
    contract: AI_CONTROL_PLANE_CONTRACT,
    truth: 'UNKNOWN',
    authority: 'projection-only',
    executionAuthority: 'action-kernel',
    resources: [],
    invariants: AI_CONTROL_PLANE_INVARIANTS,
  };
}
