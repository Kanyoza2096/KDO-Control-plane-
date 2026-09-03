import {
  AreaChart as RechartsArea,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { cn } from '../../lib/utils';

export interface AreaChartProps {
  data: Array<{ name: string; value: number; secondary?: number }>;
  height?: number;
  dataKey?: string;
  secondaryKey?: string;
  color?: string;
  secondaryColor?: string;
  className?: string;
  showGrid?: boolean;
}

export function AreaChart({
  data,
  height = 240,
  dataKey = 'value',
  secondaryKey,
  color = '#38bdf8',
  secondaryColor = '#818cf8',
  className,
  showGrid = true,
}: AreaChartProps) {
  return (
    <div className={cn('w-full', className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsArea
          data={data}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="areaGradientPrimary" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.4} />
              <stop offset="95%" stopColor={color} stopOpacity={0.0} />
            </linearGradient>
            {secondaryKey && (
              <linearGradient id="areaGradientSecondary" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={secondaryColor} stopOpacity={0.3} />
                <stop offset="95%" stopColor={secondaryColor} stopOpacity={0.0} />
              </linearGradient>
            )}
          </defs>
          {showGrid && (
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(148, 163, 184, 0.08)"
              vertical={false}
            />
          )}
          <XAxis
            dataKey="name"
            stroke="#64748b"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            fontFamily="monospace"
          />
          <YAxis
            stroke="#64748b"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            fontFamily="monospace"
          />
          <Tooltip
            content={({ active, payload, label }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="glass px-3 py-2 rounded-xl text-xs font-mono shadow-2xl border border-slate-700/80">
                    <p className="text-slate-400 mb-1">{label}</p>
                    {payload.map((item, idx) => (
                      <p
                        key={idx}
                        className="font-bold flex items-center justify-between gap-3 text-slate-100"
                      >
                        <span style={{ color: item.color }}>{item.name}:</span>
                        <span>{item.value?.toLocaleString()}</span>
                      </p>
                    ))}
                  </div>
                );
              }
              return null;
            }}
          />
          <Area
            type="monotone"
            dataKey={dataKey}
            name="Primary"
            stroke={color}
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#areaGradientPrimary)"
          />
          {secondaryKey && (
            <Area
              type="monotone"
              dataKey={secondaryKey}
              name="Secondary"
              stroke={secondaryColor}
              strokeWidth={1.5}
              strokeDasharray="4 4"
              fillOpacity={1}
              fill="url(#areaGradientSecondary)"
            />
          )}
        </RechartsArea>
      </ResponsiveContainer>
    </div>
  );
}
