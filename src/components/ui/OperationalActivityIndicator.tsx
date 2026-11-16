import { cn } from '../../lib/utils';

interface OperationalActivityIndicatorProps {
  /** True only while a backend-backed operation is actively executing. */
  active: boolean;
  /** True only when the page has a usable, successful backend observation. */
  available: boolean;
  label: string;
  activeLabel?: string;
  idleLabel?: string;
  className?: string;
}

/** Shared cyan activity language; animation is never used as a substitute for backend evidence. */
export function OperationalActivityIndicator({
  active,
  available,
  label,
  activeLabel = 'ACTIVE',
  idleLabel = 'AVAILABLE',
  className,
}: OperationalActivityIndicatorProps) {
  const text = !available ? 'UNAVAILABLE' : active ? activeLabel : idleLabel;
  return (
    <span
      role="status"
      aria-label={`${label}: ${text.toLowerCase()}`}
      title={`${label}: ${text.toLowerCase()}`}
      className={cn('inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wide', available ? 'text-cyan-300' : 'text-slate-500', className)}
    >
      <span className="relative flex h-2 w-2">
        {available && active && <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-cyan-400 opacity-70 motion-reduce:animate-none" />}
        <span aria-hidden="true" className={cn('relative h-2 w-2 rounded-full', available ? 'bg-cyan-400' : 'bg-slate-600')} />
      </span>
      {text}
    </span>
  );
}
