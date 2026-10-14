import { create } from 'zustand';

export interface ConfirmRequest {
  title: string;
  body: string;
  confirmLabel?: string;
  danger?: boolean;
  /** Required role to proceed */
  minRole?: 'viewer' | 'operator' | 'admin' | 'owner' | 'species';
  resolve: (ok: boolean) => void;
}

interface ConfirmState {
  request: ConfirmRequest | null;
  ask: (opts: Omit<ConfirmRequest, 'resolve'>) => Promise<boolean>;
  close: () => void;
}

/**
 * Global confirm bus — any write action can await ask({...}).
 */
export const useConfirmStore = create<ConfirmState>((set, get) => ({
  request: null,
  ask: (opts) =>
    new Promise<boolean>((resolve) => {
      set({
        request: {
          ...opts,
          resolve: (ok) => {
            set({ request: null });
            resolve(ok);
          },
        },
      });
    }),
  close: () => {
    const req = get().request;
    if (req) req.resolve(false);
    set({ request: null });
  },
}));

export async function confirmAction(
  opts: Omit<ConfirmRequest, 'resolve'>
): Promise<boolean> {
  return useConfirmStore.getState().ask(opts);
}
