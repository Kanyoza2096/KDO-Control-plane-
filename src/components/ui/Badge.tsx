import React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'error' | 'danger' | 'cyan' | 'purple' | 'outline' | 'emerald' | 'amber' | 'rose' | 'secondary';
  size?: 'sm' | 'md' | 'lg';
  liveDot?: boolean;
  className?: string;
}

export function Badge({
  children,
  className,
  variant = 'default',
  size = 'sm',
  liveDot = false,
  ...props
}: BadgeProps) {
  const normalizedVariant =
    variant === 'danger' ? 'error' :
    variant === 'emerald' ? 'success' :
    variant === 'amber' ? 'warning' :
    variant === 'rose' ? 'error' :
    variant === 'secondary' ? 'default' :
    variant;

  const variantClasses = {
    default: 'bg-slate-800/80 text-slate-300 border-slate-700/50',
    success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    warning: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    error: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
    cyan: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
    outline: 'bg-transparent text-slate-300 border-slate-700/70',
  }[normalizedVariant];

  const sizeClasses = {
    sm: 'text-xs px-2.5 py-0.5 font-medium',
    md: 'text-xs px-3 py-1 font-semibold',
    lg: 'text-sm px-3.5 py-1.5 font-semibold',
  }[size];

  const dotClasses = {
    default: 'bg-slate-400',
    success: 'bg-emerald-400',
    warning: 'bg-amber-400',
    error: 'bg-rose-400',
    cyan: 'bg-cyan-400',
    purple: 'bg-purple-400',
    outline: 'bg-slate-400',
  }[normalizedVariant];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border tracking-wide whitespace-nowrap select-none font-mono',
        variantClasses,
        sizeClasses,
        className
      )}
      {...props}
    >
      {liveDot && (
        <span className={cn('w-1.5 h-1.5 rounded-full status-live', dotClasses)} />
      )}
      {children}
    </span>
  );
}
