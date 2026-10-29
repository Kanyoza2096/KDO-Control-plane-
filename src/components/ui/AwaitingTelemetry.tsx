import { Radio } from 'lucide-react';
import { cn } from '../../lib/utils';

/** Honest empty / loading / error state for pure-projector pages. */
export function AwaitingTelemetry({
  label = 'Awaiting backend telemetry',
  detail,
  error,
  className,
}: {
  label?: string;
  detail?: string;
  error?: string | null;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-800/80 bg-slate-950/40 px-6 py-10 text-center',
        className
      )}
    >
      <Radio className={cn('w-5 h-5', error ? 'text-rose-400' : 'text-slate-500 animate-pulse')} />
      <p className="font-mono text-xs text-slate-400 tracking-wide uppercase">{error ? 'Backend unreachable' : label}</p>
      {(detail || error) && (
        <p className="font-mono text-[11px] text-slate-600 max-w-md">{typeof error === 'string' ? error : error?.message || detail}</p>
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
