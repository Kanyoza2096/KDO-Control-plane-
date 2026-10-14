/**
 * Progressive autonomy policy. The browser is a safety/UI layer only; KCPG
 * must enforce the same policy server-side before any state mutation.
 */
export type AutonomyLevel = 'L0' | 'L1' | 'L2' | 'L3' | 'L4';

export const AUTONOMY_LEVELS: Record<AutonomyLevel, { label: string; description: string }> = {
  L0: { label: 'MANUAL', description: 'Human investigates, approves, and actuates.' },
  L1: { label: 'ASSISTED', description: 'Automation monitors and investigates; human actuates.' },
  L2: { label: 'PARTIAL', description: 'Automation may stage/execute bounded actions after human approval.' },
  L3: { label: 'HIGH', description: 'Bounded, pre-authorized actions may execute without per-action approval.' },
  L4: { label: 'FULL', description: 'Bounded autonomous multi-step resolution with continuous verification.' },
};

export interface AutonomyContext {
  level: AutonomyLevel;
  guardianLocked: boolean;
  commandRisk: 'safe' | 'caution' | 'dangerous';
  humanApproval: boolean;
  actionBounded: boolean;
  dryRunSupported: boolean;
  verificationSupported: boolean;
}

export interface AutonomyDecision {
  allowed: boolean;
  requiresHumanApproval: boolean;
  reason: string;
}

export function evaluateAutonomy(ctx: AutonomyContext): AutonomyDecision {
  if (ctx.guardianLocked && ctx.commandRisk !== 'safe') {
    return { allowed: false, requiresHumanApproval: true, reason: 'GUARDIAN_LOCKED — mutation is blocked' };
  }
  if (ctx.commandRisk === 'safe') return { allowed: true, requiresHumanApproval: false, reason: 'READ_ONLY_ACTION' };
  if (!ctx.actionBounded) return { allowed: false, requiresHumanApproval: true, reason: 'UNBOUNDED_ACTION — autonomous actuation denied' };
  if (!ctx.dryRunSupported) return { allowed: false, requiresHumanApproval: true, reason: 'DRY_RUN_REQUIRED — action is not autonomous-safe' };
  if (!ctx.verificationSupported) return { allowed: false, requiresHumanApproval: true, reason: 'VERIFICATION_REQUIRED — autonomous actuation denied' };

  if (ctx.level === 'L0' || ctx.level === 'L1') {
    return { allowed: ctx.humanApproval, requiresHumanApproval: true, reason: ctx.humanApproval ? 'HUMAN_APPROVAL_PRESENT' : 'HUMAN_APPROVAL_REQUIRED' };
  }
  if (ctx.level === 'L2') {
    return { allowed: ctx.humanApproval, requiresHumanApproval: true, reason: ctx.humanApproval ? 'L2_APPROVED' : 'L2_REQUIRES_HUMAN_APPROVAL' };
  }
  return { allowed: true, requiresHumanApproval: false, reason: `${ctx.level}_BOUNDED_AUTONOMY` };
}
