import { RefreshCw, ShieldAlert } from 'lucide-react';
import { useRecoveryStore } from '../../store/useRecoveryStore';
import { canRetryOutcome } from '../../lib/recoveryState';

export function RecoveryStatePanel({
  onRetry,
}: {
  onRetry?: (operationId: string) => void;
}) {
  const operations = useRecoveryStore((state) => state.pendingOperations);
  const recoverable = operations.filter((operation) => canRetryOutcome(operation.outcome));

  if (operations.length === 0) return null;

  return (
    <section
      aria-labelledby="recovery-state-title"
      className="rounded-xl border border-white/10 bg-[#080c14] p-3"
    >
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 text-amber-300" aria-hidden="true" />
        <h2
          id="recovery-state-title"
          className="font-mono text-[9px] font-bold tracking-[0.14em] text-slate-300"
        >
          RECOVERY QUEUE
        </h2>
        <span className="ml-auto font-mono text-[8px] text-slate-600">
          {operations.length} OPERATION{operations.length === 1 ? '' : 'S'}
        </span>
      </div>

      <div className="mt-3 space-y-1.5">
        {operations.map((operation) => (
          <div
            key={operation.id}
            className="flex min-h-10 items-center gap-3 rounded-lg border border-white/5 bg-black/20 px-3"
          >
            <span className="min-w-0 flex-1 truncate font-mono text-[9px] text-slate-500">
              {operation.operationType}
            </span>
            <span className="font-mono text-[8px] uppercase text-slate-700">
              {operation.outcome}
            </span>
            {recoverable.includes(operation) && onRetry && (
              <button
                type="button"
                onClick={() => onRetry(operation.id)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-white/10 px-2.5 font-mono text-[8px] font-bold text-slate-400 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                RETRY
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
