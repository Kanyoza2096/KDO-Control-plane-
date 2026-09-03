import { create } from 'zustand';
import {
  createCommandSafetyState,
  generateCorrelationId,
  type CommandRisk,
  type CommandSafetyState,
  acknowledge,
  verify,
  fail,
  markUncertain,
} from '../lib/commandSafety';
import { recordFrontendMetric } from '../lib/frontendObservability';

interface CommandSafetyStore {
  active: CommandSafetyState | null;
  openReview: (commandId: string, risk: CommandRisk) => void;
  setConfirming: () => void;
  submit: (confirmation: string) => string | null;
  acknowledged: () => void;
  verified: () => void;
  failed: (reason: string) => void;
  uncertain: (reason: string) => void;
  close: () => void;
}

export const useCommandSafetyStore = create<CommandSafetyStore>((set, get) => ({
  active: null,

  openReview: (commandId, risk) => {
    if (!commandId.trim()) return;
    set({ active: createCommandSafetyState(commandId, risk) });
  },

  setConfirming: () => set((state) => (
    state.active?.confirmationRequired
      ? { active: { ...state.active, phase: 'confirming' } }
      : state
  )),

  submit: (confirmation) => {
    const current = get().active;
    if (!current) return null;

    const correlationId = generateCorrelationId();

    if (current.phase === 'submitting' || current.phase === 'verified') {
      return null;
    }

    if (
      current.confirmationRequired &&
      confirmation.trim().toUpperCase() !== current.confirmationPhrase
    ) {
      recordFrontendMetric({
        kind: 'error',
        name: 'command-confirmation-rejected',
        value: 1,
        unit: 'count',
      });
      return null;
    }

    set({
      active: {
        ...current,
        phase: 'submitting',
        submittedAt: Date.now(),
        correlationId,
        error: null,
      },
    });

    recordFrontendMetric({
      kind: 'command',
      name: 'command-submit-intent',
      value: 1,
      unit: 'count',
      correlationId,
    });

    return correlationId;
  },

  acknowledged: () => set((state) => (
    state.active ? { active: acknowledge(state.active) } : state
  )),

  verified: () => set((state) => (
    state.active ? { active: verify(state.active) } : state
  )),

  failed: (reason) => set((state) => (
    state.active ? { active: fail(state.active, reason) } : state
  )),

  uncertain: (reason) => set((state) => (
    state.active ? { active: markUncertain(state.active, reason) } : state
  )),

  close: () => set({ active: null }),
}));
