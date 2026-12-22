import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '../../lib/utils';

/* ═══════════════════════════════════════════════════════════════════════════
   KDO Command Primitives
   Truth-preserving, GPU-composited telemetry and tactile surface primitives.
   - Null / unknown values render as explicit dashes or unknown arcs.
   - Pointer specular effects update CSS vars directly without React re-renders.
   ═══════════════════════════════════════════════════════════════════════════ */

export function AnimatedReadout({
  value,
  decimals = 0,
  suffix = '',
  prefix = '',
  fallback = '—',
  className,
}: {
  value: number | null | undefined;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  fallback?: string;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const isValid = typeof value === 'number' && Number.isFinite(value);
  const [display, setDisplay] = useState<number>(() => (isValid ? value : 0));
  const currentRef = useRef<number>(isValid ? value : 0);

  useEffect(() => {
    if (!isValid) return;
    if (prefersReducedMotion) {
      currentRef.current = value;
      setDisplay(value);
      return;
    }

    const start = currentRef.current;
    const target = value;
    if (Math.abs(target - start) < 0.001) {
      currentRef.current = target;
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const duration = 360;
    const startedAt = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      const next = start + (target - start) * eased;
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isValid, value, prefersReducedMotion]);

  if (!isValid) {
    return <span className={cn('font-mono tabular-nums', className)}>{fallback}</span>;
  }

  const formatted = decimals > 0
    ? display.toFixed(decimals)
    : Math.round(display).toLocaleString();

  return (
    <span className={cn('font-mono tabular-nums', className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export function TelemetryGaugeRing({
  value,
  size = 44,
  strokeWidth = 3.5,
  tone = 'cyan',
  label,
  className,
}: {
  value: number | null | undefined;
  size?: number;
  strokeWidth?: number;
  tone?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'neutral';
  label?: string;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const isValid = typeof value === 'number' && Number.isFinite(value);
  const clamped = isValid ? Math.max(0, Math.min(100, value)) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor = {
    cyan: '#22d3ee',
    emerald: '#34d399',
    amber: '#fbbf24',
    rose: '#fb7185',
    neutral: '#64748b',
  }[tone];

  return (
    <div
      className={cn('kdo-gauge-ring', className)}
      style={{ width: size, height: size }}
      aria-label={label ? `${label}: ${isValid ? `${Math.round(clamped)}%` : 'unknown'}` : undefined}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth={strokeWidth}
          strokeDasharray={isValid ? undefined : '3 3'}
        />
        {isValid && (
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={prefersReducedMotion ? false : { strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 20 }}
          />
        )}
      </svg>
      <span className="kdo-gauge-ring__value">
        {isValid ? `${Math.round(clamped)}` : '—'}
      </span>
    </div>
  );
}

export function PrecisionSparkline({
  values,
  unit = '%',
  color = '#22d3ee',
  label = 'Observed metric history',
  className,
}: {
  values: number[];
  unit?: string;
  color?: string;
  label?: string;
  className?: string;
}) {
  const gradientId = useId();
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const stats = useMemo(() => {
    if (values.length < 2) return null;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const points = values.map((v, i) => {
      const x = (i / (values.length - 1)) * 100;
      const y = 92 - ((v - min) / range) * 78;
      return { x, y, v };
    });
    const linePath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
    const areaPath = `${linePath} L 100 100 L 0 100 Z`;
    const avg = values.reduce((sum, n) => sum + n, 0) / values.length;
    return { min, max, avg, points, linePath, areaPath };
  }, [values]);

  if (!stats) {
    return (
      <div className={cn('mc-spark-empty', className)}>
        COLLECTING OBSERVED SAMPLES
      </div>
    );
  }

  const activePoint = hoverIndex !== null && stats.points[hoverIndex]
    ? stats.points[hoverIndex]
    : stats.points[stats.points.length - 1];

  const handleMove = (clientX: number, rect: DOMRect) => {
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const idx = Math.round(ratio * (values.length - 1));
    setHoverIndex(idx);
  };

  return (
    <div
      className={cn('kdo-sparkline-wrap', className)}
      onMouseMove={(e) => handleMove(e.clientX, e.currentTarget.getBoundingClientRect())}
      onMouseLeave={() => setHoverIndex(null)}
    >
      <div className="kdo-sparkline-meta">
        <span>MIN {stats.min.toFixed(1)}{unit}</span>
        <span>AVG {stats.avg.toFixed(1)}{unit}</span>
        <span>MAX {stats.max.toFixed(1)}{unit}</span>
        {hoverIndex !== null && (
          <strong style={{ color }}>
            #{hoverIndex + 1}: {activePoint.v.toFixed(1)}{unit}
          </strong>
        )}
      </div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mc-spark kdo-sparkline-svg" aria-label={label}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <path d={stats.areaPath} fill={`url(#${gradientId})`} />
        <path
          d={stats.linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        {hoverIndex !== null && (
          <line
            x1={activePoint.x}
            y1={0}
            x2={activePoint.x}
            y2={100}
            stroke="rgba(226, 232, 240, 0.28)"
            strokeWidth="1"
            strokeDasharray="2 2"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      <span
        className="kdo-sparkline-beacon"
        style={{
          left: `${activePoint.x}%`,
          top: `${activePoint.y}%`,
          backgroundColor: color,
        }}
        aria-hidden="true"
      />
    </div>
  );
}

export function TactileSurface({
  children,
  className,
  as = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section';
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    el.style.setProperty('--mx', `${x.toFixed(1)}%`);
    el.style.setProperty('--my', `${y.toFixed(1)}%`);
  };

  const Tag = as;
  return (
    <Tag
      ref={ref}
      onPointerMove={onPointerMove}
      className={cn('kdo-tactile-surface', className)}
    >
      {children}
    </Tag>
  );
}

export function TelemetryWaveform({ live, className }: { live: boolean; className?: string }) {
  return (
    <span className={cn('kdo-waveform', live && 'is-live', className)} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

export function MissionClock({ className }: { className?: string }) {
  const prefersReducedMotion = useReducedMotion();
  const [now, setNow] = useState(() => new Date());
  const [fps, setFps] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return;
    let frames = 0;
    let last = performance.now();
    let rafId = 0;

    const sample = (ts: number) => {
      frames += 1;
      const elapsed = ts - last;
      if (elapsed >= 1500) {
        const currentFps = Math.round((frames * 1000) / elapsed);
        setFps(Math.min(240, Math.max(1, currentFps)));
        frames = 0;
        last = ts;
      }
      rafId = window.requestAnimationFrame(sample);
    };

    rafId = window.requestAnimationFrame(sample);
    return () => window.cancelAnimationFrame(rafId);
  }, [prefersReducedMotion]);

  const utcTime = now.toISOString().slice(11, 19);

  return (
    <div
      className={cn('kdo-mission-clock', className)}
      title={`UTC mission clock · client frame cadence ${fps !== null ? `${fps} fps` : 'nominal'}`}
    >
      <span className="kdo-mission-clock__label">UTC</span>
      <time dateTime={now.toISOString()} className="kdo-mission-clock__time">
        {utcTime}
      </time>
      {fps !== null && (
        <span className="kdo-mission-clock__fps" aria-label={`Client render cadence ${fps} frames per second`}>
          {fps}FPS
        </span>
      )}
    </div>
  );
}
