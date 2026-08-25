import { useStore } from '../store/useStore';

export type OperatorRole = 'viewer' | 'operator' | 'admin';

const RANK: Record<OperatorRole, number> = {
  viewer: 1,
  operator: 2,
  admin: 3,
};

/** Returns whether the current operator may perform a write action. */
export function useOperatorGate(minRole: OperatorRole = 'operator') {
  const role = (useStore((s) => (s as any).operatorRole) as OperatorRole) || 'operator';
  const allowed = RANK[role] >= RANK[minRole];
  return {
    role,
    allowed,
    denyReason: allowed
      ? null
      : `Requires ${minRole} role (current: ${role}). Change role in Settings for local operator mode.`,
  };
}
