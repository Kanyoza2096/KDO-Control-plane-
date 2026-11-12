import { cn } from '../../lib/utils';

interface LiveStatusDotProps {
  /** Animate only when a recent, successful backend observation supports LIVE. */
  active?: boolean;
  className?: string;
  label?: string;
}

export function LiveStatusDot({ active = true, className, label = 'Live backend connection' }: LiveStatusDotProps) {
  if (!active) return null;
  return (
    <span
      className={cn('inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 status-live', className)}
      role="img"
      aria-label={label}
      title={label}
    />
  );
}
