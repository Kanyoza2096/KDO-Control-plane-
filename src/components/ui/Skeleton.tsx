import React from 'react';
import { cn } from '../../lib/utils';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'rect' | 'circle' | 'text';
  className?: string;
}

export function Skeleton({
  className,
  variant = 'rect',
  ...props
}: SkeletonProps) {
  const variantClass = {
    rect: 'rounded-xl',
    circle: 'rounded-full',
    text: 'rounded-md h-4',
  }[variant];

  return (
    <div
      className={cn('skeleton-pulse bg-slate-800/40', variantClass, className)}
      {...props}
    />
  );
}
