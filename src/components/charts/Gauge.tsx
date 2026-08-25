import { motion } from 'motion/react';
import { cn } from '../../lib/utils';

export interface GaugeProps {
  value: number; // 0 - 100
  max?: number;
  label?: string;
  statusLabel?: string;
  size?: number;
  strokeWidth?: number;
  color?: string;
  className?: string;
}

export function Gauge({
  value,
  max = 100,
  label,
  statusLabel,
  size = 180,
  strokeWidth = 14,
  color = '#38bdf8',
  className,
}: GaugeProps) {
  const percentage = Math.min(Math.max(value / max, 0), 1);
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  // Semicircular arc or 240 degree gauge
  const strokeDashoffset = circumference - percentage * (circumference * 0.75);

  return (
    <div className={cn('flex flex-col items-center justify-center relative', className)}>
      <div className="relative" style={{ width: size, height: size * 0.85 }}>
        <svg
          width={size}
          height={size}
          className="transform -rotate-[135deg] overflow-visible"
        >
          {/* Background circle track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="rgba(148, 163, 184, 0.12)"
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * 0.25}
            strokeLinecap="round"
          />
          {/* Animated active gauge track */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            strokeLinecap="round"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center pt-4 pointer-events-none text-center">
          <span className="text-3xl font-black font-mono tracking-tight text-white">
            {value}
            <span className="text-sm text-slate-400 font-normal">/{max}</span>
          </span>
          {label && (
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-widest mt-0.5">
              {label}
            </span>
          )}
          {statusLabel && (
            <span className="text-xs font-semibold text-sky-400 mt-1">
              {statusLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
