/** Defense-in-depth Guardian. This is intentionally fail-closed and does not
 * replace KCPG/server-side authorization. */
import type { AutonomyLevel } from './autonomyPolicy';

export interface GuardianSnapshot {
  locked: boolean;
  reason: string | null;
  changedAt: string;
  autonomyLevel: AutonomyLevel;
}

export const INITIAL_GUARDIAN: GuardianSnapshot = {
  locked: false,
  reason: null,
  changedAt: new Date(0).toISOString(),
  autonomyLevel: 'L1',
};

export function lockGuardian(current: GuardianSnapshot, reason: string, now = new Date().toISOString()): GuardianSnapshot {
  return { ...current, locked: true, reason: reason.trim().slice(0, 240) || 'Emergency guardian lock', changedAt: now };
}

export function unlockGuardian(current: GuardianSnapshot, now = new Date().toISOString()): GuardianSnapshot {
  return { ...current, locked: false, reason: null, changedAt: now };
}

export function guardianAllowsMutation(guardian: GuardianSnapshot): boolean {
  return !guardian.locked;
}
