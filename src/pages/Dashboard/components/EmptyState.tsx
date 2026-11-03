import type { ReactNode } from 'react';
import { cn } from '../../../lib/utils';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center py-8 px-4 gap-2',
        className,
      )}
    >
      <div className="text-xs text-slate-300">{title}</div>
      {description && (
        <div className="text-[11px] text-slate-500 max-w-xs leading-relaxed">
          {description}
        </div>
      )}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
