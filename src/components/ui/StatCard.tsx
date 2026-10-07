import React from 'react';
import { motion } from 'motion/react';
import { Card } from './Card';
import { Badge } from './Badge';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface StatCardProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
  title?: string;
  value: string | number;
  delta?: string | { value: string; isPositive?: boolean };
  deltaType?: 'positive' | 'negative' | 'neutral';
  icon?: React.ReactNode;
  subtext?: string;
  glow?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'purple' | 'none';
  className?: string;
  live?: boolean;
  sparklineData?: number[];
  sparklineColor?: string;
}

export function StatCard({
  label,
  title,
  value,
  delta,
  deltaType = 'positive',
  icon,
  subtext,
  glow = 'none',
  className,
  live = false,
  sparklineData,
  sparklineColor = '#06b6d4',
}: StatCardProps) {
  const displayLabel = label || title || '';
  
  let deltaText = '';
  let computedDeltaType = deltaType;

  if (typeof delta === 'string') {
    deltaText = delta;
  } else if (delta && typeof delta === 'object') {
    deltaText = delta.value;
    if (delta.isPositive !== undefined) {
      computedDeltaType = delta.isPositive ? 'positive' : 'negative';
    }
  }

  // Generate SVG path for sparkline if data provided
  let sparklinePath = '';
  if (sparklineData && sparklineData.length > 1) {
    const min = Math.min(...sparklineData);
    const max = Math.max(...sparklineData) || 1;
    const range = max - min || 1;
    const width = 80;
    const height = 24;
    const points = sparklineData.map((val, idx) => {
      const x = (idx / (sparklineData.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    sparklinePath = `M ${points.join(' L ')}`;
  }

  return (
    <Card glow={glow} className={cn('justify-between group', className)}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider text-slate-400 font-mono font-medium">
              {displayLabel}
            </span>
            {live && (
              <span className="w-2 h-2 rounded-full bg-cyan-400 status-live inline-block" />
            )}
          </div>
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="text-2xl md:text-3xl font-bold tracking-tight text-white font-mono tabular-nums"
          >
            {value}
          </motion.div>
        </div>
        <div className="flex items-center gap-2">
          {sparklineData && sparklinePath && (
            <div className="hidden sm:block opacity-75 group-hover:opacity-100 transition-opacity">
              <svg width="70" height="24" className="overflow-visible">
                <path
                  d={sparklinePath}
                  fill="none"
                  stroke={sparklineColor}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          )}
          {icon && (
            <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 text-cyan-400 group-hover:text-cyan-300 group-hover:scale-105 transition-all">
              {icon}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between text-xs">
        {deltaText ? (
          <Badge
            variant={
              computedDeltaType === 'positive'
                ? 'success'
                : computedDeltaType === 'negative'
                ? 'error'
                : 'outline'
            }
            size="sm"
            className="gap-1 font-mono"
          >
            {computedDeltaType === 'positive' && <TrendingUp className="w-3 h-3" />}
            {computedDeltaType === 'negative' && <TrendingDown className="w-3 h-3" />}
            {computedDeltaType === 'neutral' && <Minus className="w-3 h-3" />}
            {deltaText}
          </Badge>
        ) : (
          <span />
        )}
        {subtext && (
          <span className="text-slate-400 font-mono text-[11px] truncate max-w-[150px]">
            {subtext}
          </span>
        )}
      </div>
    </Card>
  );
}
