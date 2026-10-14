import React from 'react';
import { cn } from '../../lib/utils';

export interface SplitPanelProps {
  left: React.ReactNode;
  right: React.ReactNode;
  leftRatio?: '1/3' | '1/2' | '2/3' | '1/4' | '3/4';
  className?: string;
}

export function SplitPanel({
  left,
  right,
  leftRatio = '2/3',
  className,
}: SplitPanelProps) {
  const leftClasses = {
    '1/3': 'lg:w-1/3',
    '1/2': 'lg:w-1/2',
    '2/3': 'lg:w-2/3',
    '1/4': 'lg:w-1/4',
    '3/4': 'lg:w-3/4',
  }[leftRatio];

  const rightClasses = {
    '1/3': 'lg:w-2/3',
    '1/2': 'lg:w-1/2',
    '2/3': 'lg:w-1/3',
    '1/4': 'lg:w-3/4',
    '3/4': 'lg:w-1/4',
  }[leftRatio];

  return (
    <div className={cn('flex flex-col lg:flex-row gap-6 w-full', className)}>
      <div className={cn('w-full', leftClasses)}>{left}</div>
      <div className={cn('w-full', rightClasses)}>{right}</div>
    </div>
  );
}
