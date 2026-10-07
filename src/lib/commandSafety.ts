export type CommandRisk = 'low' | 'medium' | 'high' | 'critical';
export type CommandPhase = 'idle' | 'review' | 'confirming' | 'submitting' | 'acknowledged' | 'verified' | 'failed' | 'uncertain';

export interface CommandSafetyState {
  commandId: string | null;
  risk: CommandRisk;
  phase: CommandPhase;
  confirmationRequired: boolean;
  confirmationPhrase: string | null;
  submittedAt: number | null;
  correlationId: string | null;
  error: string | null;
}

export function requiresConfirmation(risk: CommandRisk): boolean {
  return risk === 'high' || risk === 'critical';
}

export function createCommandSafetyState(
  commandId: string,
  risk: CommandRisk,
): CommandSafetyState {
  return {
    commandId,
    risk,
    phase: 'review',
    confirmationRequired: requiresConfirmation(risk),
    confirmationPhrase: requiresConfirmation(risk) ? 'CONFIRM' : null,
    submittedAt: null,
    correlationId: null,
    error: null,
  };
}

export function canSubmit(state: CommandSafetyState, typedConfirmation = ''): boolean {
  if (state.phase === 'submitting' || state.phase === 'verified') return false;
  if (state.phase !== 'review' && state.phase !== 'confirming') return false;
  if (!state.confirmationRequired) return true;
  return typedConfirmation.trim().toUpperCase() === state.confirmationPhrase;
}

export function beginSubmit(
  state: CommandSafetyState,
  correlationId: string,
  now = Date.now(),
): CommandSafetyState {
  if (!canSubmit(state, state.confirmationPhrase ?? '')) return state;
  return {
    ...state,
    phase: 'submitting',
    submittedAt: now,
    correlationId,
    error: null,
  };
}

export function acknowledge(
  state: CommandSafetyState,
): CommandSafetyState {
  return state.phase === 'submitting'
    ? { ...state, phase: 'acknowledged' }
    : state;
}

export function verify(
  state: CommandSafetyState,
): CommandSafetyState {
  return state.phase === 'submitting' || state.phase === 'acknowledged'
    ? { ...state, phase: 'verified', error: null }
    : state;
}

export function fail(
  state: CommandSafetyState,
  error: string,
): CommandSafetyState {
  if (!error.trim()) return state;
  return {
    ...state,
    phase: 'failed',
    error: error.slice(0, 240),
  };
}

export function markUncertain(
  state: CommandSafetyState,
  reason: string,
): CommandSafetyState {
  return {
    ...state,
    phase: 'uncertain',
    error: reason.slice(0, 240),
  };
}

export function generateCorrelationId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `corr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
