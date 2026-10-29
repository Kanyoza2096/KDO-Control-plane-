import { ReactNode } from 'react';
import { Badge } from './Badge';

// ── Live Pulse Dot ──────────────────────────────────────────────────
export function LivePulseDot({ color = 'emerald' }: { color?: 'emerald' | 'amber' | 'cyan' }) {
  const bgClass = {
    emerald: 'bg-emerald-400',
    amber: 'bg-amber-400',
    cyan: 'bg-cyan-400',
  }[color];
  
  const ringClass = {
    emerald: 'bg-emerald-400',
    amber: 'bg-amber-400',
    cyan: 'bg-cyan-400',
  }[color];

  return (
    <span className="relative inline-flex h-1.5 w-1.5">
      <span className={`scheduler-live-ring absolute inline-flex h-full w-full rounded-full opacity-75 ${ringClass}`} />
      <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${bgClass}`} />
    </span>
  );
}

// ── Metric Tile ─────────────────────────────────────────────────────
export function MetricTile({
  icon,
  label,
  value,
  warn = false,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  warn?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border p-2 ${
        warn
          ? 'border-amber-500/30 bg-amber-500/[0.05]'
          : 'border-slate-800/60 bg-slate-950/40'
      }`}
    >
      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
        {icon}
        <span>{label}</span>
      </div>
      <div
        className={`mt-0.5 font-mono text-sm font-medium ${
          warn ? 'text-amber-300' : 'text-slate-200'
        }`}
      >
        {value}
      </div>
    </div>
  );
}

// ── Operational Card ────────────────────────────────────────────────
export function OperationalCard({
  title,
  subtitle,
  statusBadge,
  statusDot,
  metrics,
  children,
  footer,
  isHealthy = true,
}: {
  title: string;
  subtitle?: string;
  statusBadge?: ReactNode;
  statusDot?: ReactNode;
  metrics: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  isHealthy?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
        isHealthy
          ? 'border-slate-800 bg-slate-950/40'
          : 'border-amber-500/30 bg-amber-500/[0.03]'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-sm font-semibold text-slate-100 break-words">{title}</h3>
            {statusDot}
          </div>
          {subtitle && (
            <div className="mt-0.5 font-mono text-[10px] text-slate-500 break-all">
              {subtitle}
            </div>
          )}
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">{statusBadge}</div>
      </div>

      {/* Metrics Grid */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{metrics}</div>

      {/* Body (Timeline, Description, etc.) */}
      {children && <div className="mt-3">{children}</div>}

      {/* Footer */}
      {footer && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-800/60 pt-3 text-[10px] text-slate-500">
          {footer}
        </div>
      )}
    </div>
  );
}
