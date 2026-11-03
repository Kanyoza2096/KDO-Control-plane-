import { useId, useMemo } from 'react';

interface SparklineProps {
  data: ReadonlyArray<number | null>;
  width?: number;
  height?: number;
  stroke?: string;
  threshold?: number;
  ariaLabel: string;
}

export function Sparkline({
  data,
  width = 96,
  height = 24,
  stroke = 'currentColor',
  threshold,
  ariaLabel,
}: SparklineProps) {
  const gradientId = useId();
  const pad = 2;

  const { path, areaPath, min, max } = useMemo(() => {
    const numeric = data.filter((v): v is number => typeof v === 'number');
    if (numeric.length === 0) {
      return { path: '', areaPath: '', min: 0, max: 0 };
    }
    const lo = Math.min(...numeric);
    const hi = Math.max(...numeric);
    const range = hi - lo || 1;
    const stepX = (width - pad * 2) / Math.max(data.length - 1, 1);
    const y = (v: number) => height - pad - ((v - lo) / range) * (height - pad * 2);

    let d = '';
    let started = false;
    data.forEach((v, i) => {
      if (typeof v !== 'number') {
        started = false;
        return;
      }
      const x = pad + i * stepX;
      d += `${started ? 'L' : 'M'}${x.toFixed(2)},${y(v).toFixed(2)} `;
      started = true;
    });

    const trimmed = d.trim();
    const firstX = pad;
    const lastX = pad + (data.length - 1) * stepX;
    const area = trimmed
      ? `${trimmed} L${lastX.toFixed(2)},${(height - pad).toFixed(2)} L${firstX.toFixed(2)},${(height - pad).toFixed(2)} Z`
      : '';

    return { path: trimmed, areaPath: area, min: lo, max: hi };
  }, [data, width, height]);

  if (!path) {
    return (
      <span
        className="font-mono text-[10px] text-slate-500"
        aria-label={`${ariaLabel}: no data`}
      >
        no data
      </span>
    );
  }

  const thresholdY =
    typeof threshold === 'number'
      ? height - pad - ((threshold - min) / (max - min || 1)) * (height - pad * 2)
      : null;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={ariaLabel}
      className="overflow-visible"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity={0.25} />
          <stop offset="100%" stopColor={stroke} stopOpacity={0} />
        </linearGradient>
      </defs>
      {thresholdY !== null && (
        <line
          x1={0}
          x2={width}
          y1={thresholdY}
          y2={thresholdY}
          stroke={stroke}
          strokeOpacity={0.35}
          strokeDasharray="2 2"
          strokeWidth={1}
        />
      )}
      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path
        d={path}
        fill="none"
        stroke={stroke}
        strokeWidth={1.25}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
