import { MetricWithDelta, type MetricDelta } from './MetricWithDelta';
import type { StateTone } from '../../../lib/state-colors';

export interface SignalMetric {
  key: string;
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

interface AuthoritativeSignalsProps {
  live: boolean;
  metrics: ReadonlyArray<SignalMetric>;
}

export function AuthoritativeSignals({ live, metrics }: AuthoritativeSignalsProps) {
  return (
    <div className="cc-panel">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[10px] font-medium tracking-[0.14em] text-slate-500 uppercase">
            Signals
          </div>
          <div className="mt-0.5 text-sm text-slate-200 font-medium">Live telemetry</div>
        </div>
        <span className="text-[10px] font-mono text-slate-500">
          source · {live ? 'backend' : 'none'}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-4">
        {metrics.map((m) => (
          <MetricWithDelta
            key={m.key}
            label={m.label}
            value={m.value}
            unit={m.unit}
            formatter={m.formatter}
            delta={m.delta}
            series={m.series}
            threshold={m.threshold}
            tone={m.tone ?? (m.value === null ? 'unknown' : 'healthy')}
            footnote={m.footnote}
          />
        ))}
      </div>
    </div>
  );
}
