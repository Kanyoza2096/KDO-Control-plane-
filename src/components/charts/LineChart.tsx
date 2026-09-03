import {
  LineChart as RechartsLine,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { cn } from '../../lib/utils';

export interface LineChartProps {
  data: Array<{ name: string; value: number; benchmark?: number }>;
  height?: number;
  dataKey?: string;
  benchmarkKey?: string;
  color?: string;
  className?: string;
}

export function LineChart({
  data,
  height = 200,
  dataKey = 'value',
  benchmarkKey,
  color = '#06b6d4',
  className,
}: LineChartProps) {
  return (
    <div className={cn('w-full', className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsLine
          data={data}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(148, 163, 184, 0.08)"
            vertical={false}
          />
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
          <Line
            type="monotone"
            dataKey={dataKey}
            name="Current"
            stroke={color}
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 5, fill: color }}
          />
          {benchmarkKey && (
            <Line
              type="monotone"
              dataKey={benchmarkKey}
              name="Benchmark"
              stroke="#64748b"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
            />
          )}
        </RechartsLine>
      </ResponsiveContainer>
    </div>
  );
}
