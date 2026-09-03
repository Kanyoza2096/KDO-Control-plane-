import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  className,
}: SectionHeaderProps) {
  return (
    <header className={cn('flex items-start gap-4', className)}>
      <div className="min-w-0 flex-1">
        {eyebrow && (
          <div className="font-mono text-[8px] font-bold tracking-[0.16em] text-cyan-300">
            {eyebrow}
          </div>
        )}
        <h2 className="mt-1 text-base font-semibold text-white">{title}</h2>
        {description && (
          <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">{description}</p>
        )}
      </div>
      {action}
    </header>
  );
}
