import type { ComponentProps, ReactNode } from 'react';
import { CircleDashed } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Badge } from '../../components/ui/Badge';
import {
  provenanceDescription,
  provenanceLabel,
  type Provenance,
} from './brainProjection';

type BadgeVariant = NonNullable<ComponentProps<typeof Badge>['variant']>;

export function provenanceVariant(state: Provenance): BadgeVariant {
  switch (state) {
    case 'VERIFIED':
      return 'success';
    case 'OBSERVED':
      return 'cyan';
    case 'DERIVED':
      return 'purple';
    case 'PARTIAL':
    case 'STALE':
      return 'warning';
    case 'LOADING':
      return 'cyan';
    case 'ARCHITECTURE':
      return 'purple';
    case 'NOT_EXPOSED':
      return 'secondary';
    case 'UNAVAILABLE':
      return 'error';
    case 'UNKNOWN':
    default:
      return 'secondary';
  }
}

export function ProvenancePill({
  state,
  detail,
  className,
}: {
  state: Provenance;
  detail?: string;
  className?: string;
}) {
  return (
    <Badge
      variant={provenanceVariant(state)}
      size="sm"
      className={cn('shrink-0 text-[9px] tracking-[.1em]', className)}
      title={detail ?? provenanceDescription(state)}
    >
      {provenanceLabel(state)}
    </Badge>
  );
}

export function AIBrainPanel({
  id,
  title,
  subtitle,
  icon,
  badge,
  actions,
  children,
  className,
  bodyClassName,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      className={cn('aib-panel min-w-0 overflow-hidden', className)}
    >
      <header className="aib-panel-head flex flex-col gap-3 border-b border-white/[.07] p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {icon && (
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-cyan-400/20 bg-cyan-400/[.06] text-cyan-300">
                {icon}
              </span>
            )}
            <h2 id={id ? `${id}-title` : undefined} className="text-sm font-semibold tracking-tight text-slate-100">
              {title}
            </h2>
            {badge}
          </div>
          {subtitle && <p className="mt-1 max-w-4xl text-[11px] leading-5 text-slate-400">{subtitle}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </header>
      <div className={cn('min-w-0 p-4 sm:p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

export function SourceRoute({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1 break-all font-mono text-[9px] uppercase tracking-[.06em] text-slate-500', className)}>
      {children}
    </span>
  );
}

export function EvidenceEmpty({
  title,
  detail,
  icon,
}: {
  title: string;
  detail: string;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/10 bg-black/15 px-5 py-8 text-center">
      <span className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[.03] text-slate-500">
        {icon ?? <CircleDashed className="h-4 w-4" />}
      </span>
      <p className="font-mono text-[10px] uppercase tracking-[.12em] text-slate-400">{title}</p>
      <p className="max-w-md text-[11px] leading-5 text-slate-500">{detail}</p>
    </div>
  );
}

export function ProvenanceLegend({ className }: { className?: string }) {
  const entries: Array<{ state: Provenance; text: string }> = [
    { state: 'VERIFIED', text: 'explicit backend field' },
    { state: 'OBSERVED', text: 'rows returned' },
    { state: 'PARTIAL', text: 'incomplete contract' },
    { state: 'ARCHITECTURE', text: 'static, not runtime' },
    { state: 'NOT_EXPOSED', text: 'no backend contract' },
    { state: 'UNAVAILABLE', text: 'source not read' },
  ];
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1.5', className)}>
      {entries.map((entry) => (
        <span key={entry.state} className="inline-flex items-center gap-1.5">
          <ProvenancePill state={entry.state} />
          <span className="font-mono text-[9px] text-slate-500">{entry.text}</span>
        </span>
      ))}
    </div>
  );
}
