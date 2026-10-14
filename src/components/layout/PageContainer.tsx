import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface PageContainerProps {
  children: ReactNode;
  className?: string;
}

/**
 * Mobile-first page shell: comfortable phone padding, grows on tablet/desktop.
 */
export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <div
      className={cn(
        'animate-fade-in-up stagger-1',
        'flex-1 min-h-0 w-full max-w-[1600px] mx-auto',
        'px-3 py-3 sm:px-4 sm:py-4 md:p-6',
        'space-y-4 sm:space-y-5 md:space-y-6',
        'pb-[max(1rem,env(safe-area-inset-bottom))]',
        className
      )}
    >
      {children}
    </div>
  );
}
