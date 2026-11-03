import { useEffect, useRef, useState } from 'react';
import { MOTION, EASE_OUT, prefersReducedMotion } from '../../../lib/motion';

interface AnimatedNumberProps {
  value: number;
  formatter?: (n: number) => string;
  durationMs?: number;
  className?: string;
}

export function AnimatedNumber({
  value,
  formatter = (n) => n.toLocaleString(),
  durationMs = MOTION.base,
  className,
}: AnimatedNumberProps) {
  const [prev, setPrev] = useState(value);
  const [phase, setPhase] = useState<'idle' | 'out' | 'in'>('idle');
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (value === prev) return;
    if (prefersReducedMotion()) {
      setPrev(value);
      return;
    }
    setPhase('out');
    const t = window.setTimeout(() => {
      setPrev(value);
      setPhase('in');
      rafRef.current = window.requestAnimationFrame(() => {
        setPhase('idle');
      });
    }, durationMs / 2);
    return () => {
      window.clearTimeout(t);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [value, prev, durationMs]);

  const opacity = phase === 'out' ? 0 : 1;
  const translateY = phase === 'out' ? '-0.3em' : phase === 'in' ? '0.3em' : '0';

  return (
    <span
      className={className}
      style={{
        display: 'inline-block',
        opacity,
        transform: `translateY(${translateY})`,
        transition: `opacity ${durationMs / 2}ms ${EASE_OUT}, transform ${durationMs / 2}ms ${EASE_OUT}`,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {formatter(prev)}
    </span>
  );
}
