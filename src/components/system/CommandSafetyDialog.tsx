import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  X,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import {
  useCommandSafetyStore,
} from '../../store/useCommandSafetyStore';
import type { CommandRisk } from '../../lib/commandSafety';

const riskCopy: Record<CommandRisk, { title: string; detail: string }> = {
  low: {
    title: 'Review action',
    detail: 'Confirm the target and intended operation before continuing.',
  },
  medium: {
    title: 'Review controlled action',
    detail: 'Verify scope and target. The action may affect operational state.',
  },
  high: {
    title: 'High-risk action',
    detail: 'Explicit confirmation is required before submission.',
  },
  critical: {
    title: 'Critical action',
    detail: 'This action has a potentially significant operational impact. Confirm deliberately.',
  },
};

export function CommandSafetyDialog() {
  const active = useCommandSafetyStore((state) => state.active);
  const setConfirming = useCommandSafetyStore((state) => state.setConfirming);
  const submit = useCommandSafetyStore((state) => state.submit);
  const close = useCommandSafetyStore((state) => state.close);
  const [confirmation, setConfirmation] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!active) return;
    setConfirmation('');
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [active?.commandId]);

  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && active.phase !== 'submitting') close();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, close]);

  if (!active) return null;

  const copy = riskCopy[active.risk];
  const submitting = active.phase === 'submitting';
  const terminal = active.phase === 'verified' || active.phase === 'failed' || active.phase === 'uncertain';
  const confirmed =
    !active.confirmationRequired ||
    confirmation.trim().toUpperCase() === active.confirmationPhrase;

  const onSubmit = () => {
    if (!confirmed || submitting || terminal) return;
    submit(confirmation);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) close();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="command-safety-title"
        className="kdo-command-safety-dialog w-full max-w-lg rounded-2xl border border-white/10 bg-[#080c14] shadow-2xl"
      >
        <header className="flex items-start gap-3 border-b border-white/10 p-5">
          <div className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
            active.risk === 'critical' || active.risk === 'high'
              ? 'border-rose-400/20 bg-rose-400/[0.05] text-rose-300'
              : 'border-amber-400/20 bg-amber-400/[0.05] text-amber-300',
          )}>
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="command-safety-title" className="text-base font-semibold text-white">{copy.title}</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">{copy.detail}</p>
          </div>
          {!submitting && (
            <button
              type="button"
              onClick={close}
              aria-label="Close command review"
              className="rounded-lg p-2 text-slate-600 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </header>

        <div className="space-y-4 p-5">
          <div className="rounded-xl border border-white/5 bg-black/20 p-4">
            <div className="font-mono text-[8px] tracking-[0.12em] text-slate-700">COMMAND</div>
            <div className="mt-1 break-all font-mono text-xs text-slate-200">{active.commandId}</div>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full border border-white/10 px-2 py-1 font-mono text-[8px] text-slate-500">
                RISK {active.risk.toUpperCase()}
              </span>
              <span className="rounded-full border border-white/10 px-2 py-1 font-mono text-[8px] text-slate-500">
                PHASE {active.phase.toUpperCase()}
              </span>
            </div>
          </div>

          {active.confirmationRequired && !terminal && (
            <div>
              <label htmlFor="command-confirmation" className="font-mono text-[9px] font-bold tracking-[0.1em] text-slate-400">
                TYPE CONFIRM TO AUTHORIZE INTENT
              </label>
              <input
                ref={inputRef}
                id="command-confirmation"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value.slice(0, 32))}
                disabled={submitting}
                autoComplete="off"
                spellCheck={false}
                className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 font-mono text-sm uppercase tracking-[0.08em] text-white outline-none focus:border-cyan-400/40 focus:ring-2 focus:ring-cyan-400/10 disabled:opacity-50"
                placeholder="CONFIRM"
              />
            </div>
          )}

          {active.phase === 'verified' && (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-4">
              <CheckCircle2 className="h-5 w-5 text-emerald-300" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-emerald-200">AUTHORITATIVE CONFIRMATION</div>
                <div className="mt-1 text-xs text-slate-500">The command has reached the verified state.</div>
              </div>
            </div>
          )}

          {active.phase === 'uncertain' && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-4">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-300" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-amber-200">OUTCOME UNCERTAIN</div>
                <div className="mt-1 text-xs text-slate-500">{active.error ?? 'Verification was not established.'}</div>
              </div>
            </div>
          )}

          {active.error && active.phase === 'failed' && (
            <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.04] p-4 text-xs text-rose-200">
              {active.error}
            </div>
          )}

          {active.correlationId && (
            <div className="font-mono text-[8px] text-slate-700">
              CORRELATION {active.correlationId}
            </div>
          )}
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-white/10 p-4 sm:flex-row sm:justify-end">
          {!submitting && !terminal && (
            <button
              type="button"
              onClick={close}
              className="min-h-10 rounded-xl border border-white/10 px-4 font-mono text-[9px] font-bold tracking-[0.08em] text-slate-400 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              CANCEL
            </button>
          )}
          {!terminal && (
            <button
              type="button"
              disabled={submitting || !confirmed}
              onClick={() => {
                if (active.confirmationRequired) setConfirming();
                onSubmit();
              }}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/[0.06] px-4 font-mono text-[9px] font-bold tracking-[0.08em] text-cyan-200 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              {submitting ? 'SUBMITTING…' : 'AUTHORIZE & SUBMIT'}
            </button>
          )}
          {terminal && (
            <button
              type="button"
              onClick={close}
              className="min-h-10 rounded-xl border border-white/10 px-4 font-mono text-[9px] font-bold tracking-[0.08em] text-slate-300 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              CLOSE
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
