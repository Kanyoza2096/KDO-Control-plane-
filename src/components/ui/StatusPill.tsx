import { cn } from '../../lib/utils';
import { statusTone } from '../../lib/missionContext';

export function StatusPill({
  status,
  className,
  size = 'sm',
}: {
  status: string | null | undefined;
  className?: string;
  size?: 'xs' | 'sm';
}) {
  if (!status) return null;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full border font-mono font-bold uppercase',
        size === 'xs' ? 'px-1.5 py-0.5 text-[8px] tracking-[0.08em]' : 'px-2 py-0.5 text-[8px] tracking-[0.1em]',
        statusTone(status),
        className,
      )}
      title={`Status: ${status}`}
    >
      {status}
    </span>
  );
}
