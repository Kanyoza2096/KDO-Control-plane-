import { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  Gauge,
  Radio,
  RefreshCw,
  ShieldAlert,
  Timer,
  Trash2,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { clearFrontendMetrics } from '../../lib/frontendObservability';
import { useFrontendObservabilityStore } from '../../store/useFrontendObservabilityStore';

function percentile(values: number[], p: number) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return sorted[index];
}

function Metric({ label, value, suffix = '' }: { label: string; value: string; suffix?: string }) {
  return (
    <div className="rounded-xl border border-white/5 bg-black/20 p-3">
      <span className="block font-mono text-[8px] uppercase tracking-[0.12em] text-slate-600">{label}</span>
      <strong className="mt-1 block font-mono text-sm text-slate-200">
        {value}<span className="ml-1 text-[9px] text-slate-600">{suffix}</span>
      </strong>
    </div>
  );
}

export function FrontendObservabilityPanel() {
  const metrics = useFrontendObservabilityStore((state) => state.metrics);
  const refresh = useFrontendObservabilityStore((state) => state.refresh);

  const summary = useMemo(() => {
    const navigations = metrics.filter((m) => m.kind === 'navigation').map((m) => m.value);
    const commands = metrics.filter((m) => m.kind === 'command').map((m) => m.value);
    const errors = metrics.filter((m) => m.kind === 'error').length;
    const realtime = metrics.filter((m) => m.kind === 'realtime').length;
    return {
      p50Navigation: percentile(navigations, 0.5),
      p95Navigation: percentile(navigations, 0.95),
      p95Command: percentile(commands, 0.95),
      errors,
      realtime,
    };
  }, [metrics]);

  return (
    <section className="rounded-2xl border border-white/10 bg-[#080c14]">
      <header className="flex flex-col gap-3 border-b border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 font-mono text-[9px] font-bold tracking-[0.18em] text-cyan-300">
            <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
            FRONTEND OBSERVABILITY
          </div>
          <h2 className="mt-1 text-base font-semibold text-white">Runtime health fabric</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Bounded client-side performance and failure signals. No credentials or payload bodies are collected.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={refresh}
            className="flex min-h-9 items-center gap-2 rounded-lg border border-white/10 px-3 font-mono text-[9px] text-slate-400 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" /> REFRESH
          </button>
          <button
            type="button"
            onClick={clearFrontendMetrics}
            className="flex min-h-9 items-center gap-2 rounded-lg border border-white/10 px-3 font-mono text-[9px] text-slate-500 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" /> CLEAR
          </button>
        </div>
      </header>

      <div className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <Metric label="Navigation P50" value={summary.p50Navigation == null ? 'UNKNOWN' : Math.round(summary.p50Navigation).toString()} suffix={summary.p50Navigation == null ? '' : 'ms'} />
        <Metric label="Navigation P95" value={summary.p95Navigation == null ? 'UNKNOWN' : Math.round(summary.p95Navigation).toString()} suffix={summary.p95Navigation == null ? '' : 'ms'} />
        <Metric label="Command P95" value={summary.p95Command == null ? 'UNKNOWN' : Math.round(summary.p95Command).toString()} suffix={summary.p95Command == null ? '' : 'ms'} />
        <Metric label="Runtime errors" value={String(summary.errors)} />
        <Metric label="Realtime signals" value={String(summary.realtime)} />
      </div>

      <div className="border-t border-white/10">
        {metrics.length === 0 ? (
          <div className="p-8 text-center">
            <Activity className="mx-auto h-6 w-6 text-slate-700" aria-hidden="true" />
            <p className="mt-2 font-mono text-[9px] tracking-[0.12em] text-slate-600">NO CLIENT METRICS RECORDED</p>
          </div>
        ) : (
          <ul className="max-h-80 overflow-auto divide-y divide-white/5" aria-label="Frontend runtime metrics">
            {[...metrics].reverse().slice(0, 100).map((metric) => (
              <li key={metric.id} className="flex items-center gap-3 px-4 py-3">
                <SignalIcon kind={metric.kind} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[9px] font-bold tracking-[0.1em] text-slate-300">{metric.name}</span>
                    <span className="font-mono text-[8px] text-slate-600">{metric.kind.toUpperCase()}</span>
                  </div>
                  {metric.detail && (
                    <p className="mt-1 truncate font-mono text-[8px] text-slate-600">{metric.detail}</p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-mono text-[9px] text-slate-300">
                    {metric.unit === 'ms' ? Math.round(metric.value) : metric.value} {metric.unit}
                  </div>
                  <div className="font-mono text-[8px] text-slate-700">{new Date(metric.at).toLocaleTimeString()}</div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function SignalIcon({ kind }: { kind: string }) {
  const common = 'h-4 w-4';
  if (kind === 'error') return <ShieldAlert className={cn(common, 'text-rose-300')} aria-hidden="true" />;
  if (kind === 'realtime') return <Radio className={cn(common, 'text-cyan-300')} aria-hidden="true" />;
  if (kind === 'navigation') return <Timer className={cn(common, 'text-amber-300')} aria-hidden="true" />;
  return <Activity className={cn(common, 'text-slate-500')} aria-hidden="true" />;
}
