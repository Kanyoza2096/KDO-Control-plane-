import { Radio } from 'lucide-react';
import { cn } from '../../lib/utils';
import { classifyApiFailure } from '../../lib/apiFailure';

/** Honest empty / loading / error state for pure-projector pages. */
export function AwaitingTelemetry({
  label = 'Awaiting backend telemetry',
  detail,
  error,
  className,
}: {
  label?: string;
  detail?: string;
  error?: unknown;
  className?: string;
}) {
  const failure = error == null || error === '' ? null : classifyApiFailure(error);
  const contextFailure = failure ? !failure.connectivity : false;
  const failureMessage = failure?.message ?? '';
  const showDetail = Boolean(detail) && detail !== failureMessage;

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-800/80 bg-slate-950/40 px-6 py-10 text-center',
        className
      )}
    >
      <Radio className={cn('w-5 h-5', failure ? (contextFailure ? 'text-amber-400' : 'text-rose-400') : 'text-slate-500 animate-pulse')} />
      <p className="font-mono text-xs text-slate-400 tracking-wide uppercase">{failure ? failure.headline : label}</p>
      {failure && (
        <p
          className="font-mono text-[9px] uppercase tracking-[.16em] text-slate-500"
          data-failure-category={failure.category}
          data-failure-connectivity={String(failure.connectivity)}
        >
          {failure.categoryLabel}{failure.connectivity ? ' · connectivity' : ' · not a backend outage'}
        </p>
      )}
      {failureMessage && (
        <p className="font-mono text-[11px] text-slate-600 max-w-md">{failureMessage}</p>
      )}
      {showDetail && (
        <p className="font-mono text-[11px] text-slate-600 max-w-md">{detail}</p>
      )}
    </div>
  );
}

/** Normalize list payloads from varied backend shapes. */
export function asList(data: unknown, keys: string[] = ['items', 'data', 'results', 'records']): any[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    for (const k of keys) {
      if (Array.isArray(obj[k])) return obj[k] as any[];
    }
  }
  return [];
}
