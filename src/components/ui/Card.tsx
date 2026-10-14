import React from 'react';
import { motion, HTMLMotionProps } from 'motion/react';
import { cn } from '../../lib/utils';

export interface CardProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  className?: string;
  glow?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'purple' | 'none';
  variant?: 'default' | 'elevated' | 'glass' | 'bordered';
  hover?: boolean;
}

export function Card({
  children,
  className,
  glow = 'none',
  variant = 'glass',
  hover = false,
  ...props
}: CardProps) {
  const glowClass = {
    cyan: 'glass-glow border-cyan-500/30',
    emerald: 'glass-glow-emerald border-emerald-500/30',
    amber: 'glass-glow-amber border-amber-500/30',
    rose: 'glass-glow-rose border-rose-500/30',
    purple: 'shadow-[0_0_25px_-5px_rgba(168,85,247,0.25)] border-purple-500/30',
    none: '',
  }[glow];

  const variantClass = {
    glass: 'glass',
    elevated: 'glass-elevated shadow-2xl',
    default: 'bg-[#0d111b] border border-white/5',
    bordered: 'bg-[#0d111b] border border-white/10',
  }[variant];

  const isInteractive = hover || !!props.onClick;

  return (
    <motion.div
      whileHover={isInteractive ? { scale: 1.01, y: -3 } : undefined}
      whileTap={isInteractive ? { scale: 0.99 } : undefined}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      className={cn(
        'rounded-xl p-5 md:p-6 transition-all duration-200 relative overflow-hidden flex flex-col justify-between',
        isInteractive && 'cursor-pointer hover:border-cyan-500/30 hover:shadow-[0_4px_20px_-5px_rgba(6,182,212,0.15)]',
        variantClass,
        glowClass,
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}
