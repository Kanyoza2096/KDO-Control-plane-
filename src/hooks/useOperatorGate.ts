import { useStore } from '../store/useStore';

export type OperatorRole = 'viewer' | 'operator' | 'admin' | 'owner' | 'species';

import { roleRank } from '../lib/controlPlaneCommands';

/** Returns whether the current operator may perform a write action. */
export function useOperatorGate(minRole: OperatorRole = 'operator') {
  const role = (useStore((s) => (s as any).operatorRole) as OperatorRole) || 'viewer';
  const allowed = roleRank(role) >= roleRank(minRole);
  return {
    role,
    allowed,
    denyReason: allowed
      ? null
      : `Requires ${minRole} role (current: ${role}). Role is determined by the authoritative gateway session.`,
  };
}
