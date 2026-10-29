/**
 * KDO AI Control Plane resource contract.
 * Projection only. AI resources never become execution or authorization authorities.
 */
export const AI_CONTROL_PLANE_CONTRACT = 'kdo.ai-control-plane/v1' as const;

/**
 * The seven kinds the backend projection currently exposes.
 *   agent    → agent_identities
 *   team     → agent_coordination_requests
 *   tool     → agent_capability_permissions
 *   policy   → agent_plans
 *   budget   → agent_budgets
 *   run      → agent_autonomous_runs
 *   decision → agent_evaluations
 *
 * `model` and `worker` are deliberately excluded until authoritative V71
 * tables exist for them. Adding a kind here without a corresponding backend
 * table would cause the UI to render a permanent UNKNOWN row.
 */
export type AIResourceKind =
  | 'agent'
  | 'team'
  | 'tool'
  | 'policy'
  | 'budget'
  | 'run'
  | 'decision';

export type AITruthState = 'OBSERVED' | 'DEGRADED' | 'UNKNOWN' | 'CONFLICTED' | 'STALE';

export interface AIResourceRef {
  kind: AIResourceKind;
  id: string;
  workspaceId?: string;
}

export interface AIResourceRecord extends AIResourceRef {
  name: string;
  state: AITruthState;
  certification?: 'NOT_BOUND' | 'BOUND' | 'CERTIFIED' | 'ACTIVE' | 'REVOKED' | 'UNKNOWN';
  observedAt?: string | null;
  provenance?: string;
  rawState?: string;
}

export interface AIControlPlaneSnapshot {
  contract: typeof AI_CONTROL_PLANE_CONTRACT;
  truth: AITruthState;
  authority: 'projection-only';
  executionAuthority: 'action-kernel';
  resources: AIResourceRecord[];
  /**
   * Per-kind reachability. `OBSERVED` = the table was reachable.
   * `UNKNOWN` = the table could not be read (missing, RLS-blocked, or the
   * workspace scoping query failed). This is distinct from "the table was
   * reachable but empty" — an empty table reports `OBSERVED` with zero rows.
   */
  kindStatus?: Record<AIResourceKind, AITruthState>;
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

export const AI_RESOURCE_KINDS: readonly AIResourceKind[] = [
  'agent',
  'team',
  'tool',
  'policy',
  'budget',
  'run',
  'decision',
] as const;

export function emptyAIControlPlaneSnapshot(): AIControlPlaneSnapshot {
  return {
    contract: AI_CONTROL_PLANE_CONTRACT,
    truth: 'UNKNOWN',
    authority: 'projection-only',
    executionAuthority: 'action-kernel',
    resources: [],
    kindStatus: {
      agent: 'UNKNOWN',
      team: 'UNKNOWN',
      tool: 'UNKNOWN',
      policy: 'UNKNOWN',
      budget: 'UNKNOWN',
      run: 'UNKNOWN',
      decision: 'UNKNOWN',
    },
    invariants: AI_CONTROL_PLANE_INVARIANTS,
  };
}
