import React from 'react';
import { cn } from '../../lib/utils';

export interface BentoGridProps {
  children: React.ReactNode;
  className?: string;
}

export function BentoGrid({ children, className }: BentoGridProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 md:grid-cols-4 md:auto-rows-[135px] gap-4 w-full',
        className
      )}
    >
      {children}
    </div>
  );
}

export interface BentoItemProps {
  children: React.ReactNode;
  span?:
    | 'hero' // col-span-2 row-span-3
    | 'medium' // col-span-2 row-span-2
    | 'medium-tall' // col-span-2 row-span-4
    | 'stat' // col-span-1 row-span-1
    | 'tall' // col-span-1 row-span-2
    | 'tall-3' // col-span-1 row-span-3
    | 'wide' // col-span-4 row-span-1
    | 'wide-2' // col-span-4 row-span-2
    | 'col-3' // col-span-3 row-span-2
    | 'full'; // col-span-4 row-span-3
  className?: string;
}

export function BentoItem({ children, span = 'stat', className }: BentoItemProps) {
  const spanClasses = {
    hero: 'md:col-span-2 md:row-span-3 min-h-[280px] sm:min-h-[320px] md:min-h-0',
    medium: 'md:col-span-2 md:row-span-2 min-h-[220px] sm:min-h-[240px] md:min-h-0',
    'medium-tall': 'md:col-span-2 md:row-span-4 min-h-[300px] sm:min-h-[360px] md:min-h-0',
    stat: 'md:col-span-1 md:row-span-1 min-h-[125px] md:min-h-0',
    tall: 'md:col-span-1 md:row-span-2 min-h-[220px] sm:min-h-[240px] md:min-h-0',
    'tall-3': 'md:col-span-1 md:row-span-3 min-h-[280px] sm:min-h-[320px] md:min-h-0',
    wide: 'md:col-span-4 md:row-span-1 min-h-[125px] md:min-h-0',
    'wide-2': 'md:col-span-4 md:row-span-2 min-h-[220px] sm:min-h-[240px] md:min-h-0',
    'col-3': 'md:col-span-3 md:row-span-2 min-h-[220px] sm:min-h-[240px] md:min-h-0',
    full: 'md:col-span-4 md:row-span-3 min-h-[280px] sm:min-h-[320px] md:min-h-0',
  }[span];

  return (
    <div className={cn('h-full w-full flex flex-col', spanClasses, className)}>
      {children}
    </div>
  );
}
