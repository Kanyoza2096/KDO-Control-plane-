import { cn } from '../../../lib/utils';

export type TimeRange = '1h' | '24h' | '7d' | '30d';

interface TimeRangeSelectorProps {
  value: TimeRange;
  onChange: (next: TimeRange) => void;
}

const RANGES: ReadonlyArray<{ value: TimeRange; label: string }> = [
  { value: '1h', label: '1h' },
  { value: '24h', label: '24h' },
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
];

export function TimeRangeSelector({ value, onChange }: TimeRangeSelectorProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Time range"
      className="inline-flex items-center rounded-lg border border-white/[0.07] bg-white/[0.03] p-0.5"
    >
      {RANGES.map((r) => {
        const selected = r.value === value;
        return (
          <button
            key={r.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(r.value)}
            className={cn(
              'px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors',
              selected
                ? 'bg-white/[0.08] text-slate-100'
                : 'text-slate-500 hover:text-slate-300',
            )}
          >
            {r.label}
          </button>
        );
      })}
    </div>
  );
}
