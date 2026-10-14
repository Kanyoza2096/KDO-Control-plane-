import { cn } from '../../lib/utils';

export function KeyboardHint({
  keys,
  label,
  className,
}: {
  keys: string[];
  label?: string;
  className?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-1', className)} aria-label={label}>
      {keys.map((key) => (
        <kbd
          key={key}
          className="rounded-md border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[8px] font-bold text-slate-500"
        >
          {key}
        </kbd>
      ))}
    </span>
  );
}
