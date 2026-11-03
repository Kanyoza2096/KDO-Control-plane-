import { AnimatedNumber } from './AnimatedNumber';
import { Sparkline } from './Sparkline';
import { cn } from '../../../lib/utils';
import type { StateTone } from '../../../lib/state-colors';
import { STATE } from '../../../lib/state-colors';

export interface MetricDelta {
  pct: number | null;
  vs: string;
  inverted?: boolean;
}

interface MetricWithDeltaProps {
  label: string;
  value: number | null;
  unit?: string;
  formatter?: (n: number) => string;
  delta?: MetricDelta;
  series?: ReadonlyArray<number | null>;
  threshold?: number;
  tone?: StateTone;
  footnote?: string;
}

function deltaTone(pct: number, inverted: boolean): 'up-good' | 'up-bad' | 'flat' {
  if (Math.abs(pct) < 0.05) return 'flat';
  const up = pct > 0;
  return (up && !inverted) || (!up && inverted) ? 'up-good' : 'up-bad';
}

export function MetricWithDelta({
  label,
  value,
  unit,
  formatter,
  delta,
  series,
  threshold,
  tone = 'unknown',
  footnote,
}: MetricWithDeltaProps) {
  const visual = STATE[tone];
  const isMissing = value === null || value === undefined;

  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      <div className="text-[10px] font-medium tracking-wide text-slate-500 uppercase">
        {label}
      </div>

      <div className="flex items-baseline gap-1.5">
        {isMissing ? (
          <span className="font-mono text-xl text-slate-600">—</span>
        ) : (
          <>
            <AnimatedNumber
              value={value}
              formatter={formatter ?? ((n) => n.toLocaleString())}
              className={cn(
                'font-mono text-xl font-semibold tracking-tight',
                visual.text,
              )}
            />
            {unit && <span className="text-xs text-slate-500 font-mono">{unit}</span>}
          </>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 min-h-[18px]">
        {delta && !isMissing ? (
          <DeltaBadge delta={delta} />
        ) : (
          <span className="text-[10px] text-slate-600 font-mono">
            {footnote ?? (isMissing ? 'awaiting telemetry' : 'no baseline')}
          </span>
        )}

        {series && series.length > 1 && (
          <Sparkline
            data={series}
            width={72}
            height={20}
            stroke={
              visual.text.includes('emerald')
                ? 'rgb(52 211 153)'
                : visual.text.includes('amber')
                  ? 'rgb(251 191 36)'
                  : visual.text.includes('rose')
                    ? 'rgb(251 113 133)'
                    : visual.text.includes('cyan')
                      ? 'rgb(103 232 249)'
                      : 'rgb(148 163 184)'
            }
            threshold={threshold}
            ariaLabel={`${label} trend`}
          />
        )}
      </div>
    </div>
  );
}

function DeltaBadge({ delta }: { delta: MetricDelta }) {
  if (delta.pct === null) {
    return <span className="text-[10px] text-slate-600 font-mono">{delta.vs}</span>;
  }
  const tone = deltaTone(delta.pct, Boolean(delta.inverted));
  const sign = delta.pct > 0 ? '+' : '';
  const color =
    tone === 'up-good'
      ? 'text-emerald-300'
      : tone === 'up-bad'
        ? 'text-rose-300'
        : 'text-slate-400';

  return (
    <span className="flex items-center gap-1 text-[10px] font-mono">
      <span className={color}>
        {tone !== 'flat' && (delta.pct > 0 ? '↑' : '↓')} {sign}
        {delta.pct.toFixed(1)}%
      </span>
      <span className="text-slate-600">{delta.vs}</span>
    </span>
  );
}
