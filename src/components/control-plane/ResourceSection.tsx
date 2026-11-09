import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface ResourceSectionProps {
  title: string;
  eyebrow?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function ResourceSection({ title, eyebrow, description, actions, children, className }: ResourceSectionProps) {
  return (
    <section className={cn('kdo-resource-section min-w-0', className)}>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow && <div className="mb-1 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-cyan-400/70">{eyebrow}</div>}
          <h2 className="text-[13px] font-semibold text-slate-200 sm:text-sm">{title}</h2>
          {description && <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}
