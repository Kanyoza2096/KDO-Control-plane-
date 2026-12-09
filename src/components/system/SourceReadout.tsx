import { Badge } from '../ui/Badge';
import {
  formatObservedAt,
  sourceStateLabel,
  sourceStateTone,
  type SourceState,
} from '../../lib/sourceState';

interface SourceReadoutProps {
  label: string;
  path: string;
  state: SourceState;
  observedAt?: number | string | null;
  detail?: string;
}

export function SourceReadout({ label, path, state, observedAt, detail }: SourceReadoutProps) {
  return (
    <div
      role="status"
      className="flex min-w-0 flex-col gap-2 rounded-xl border border-white/[.07] bg-slate-950/45 p-3 font-mono text-[11px] sm:flex-row sm:items-start sm:justify-between"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={sourceStateTone(state)} size="sm">
            {sourceStateLabel(state)}
          </Badge>
          <span className="text-slate-300">{label}</span>
          <code className="break-all text-[10px] text-cyan-300/80">{path}</code>
        </div>
        {detail && <p className="mt-1.5 text-[10px] leading-4 text-slate-500">{detail}</p>}
      </div>
      <div className="shrink-0 text-left sm:text-right">
        <div className="text-[9px] uppercase tracking-[.14em] text-slate-600">Last successful read</div>
        <div className="mt-1 text-[10px] text-slate-400">
          {observedAt == null ? 'READ TIME UNKNOWN' : formatObservedAt(observedAt)}
        </div>
      </div>
    </div>
  );
}
