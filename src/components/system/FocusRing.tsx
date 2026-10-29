import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

export function FocusRing({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-lg focus-within:outline-none focus-within:ring-2 focus-within:ring-cyan-400',
        className,
      )}
    >
      {children}
    </div>
  );
}
