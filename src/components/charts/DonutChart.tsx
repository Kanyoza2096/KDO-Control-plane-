import {
  PieChart as RechartsPie,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { cn } from '../../lib/utils';

export interface DonutChartProps {
  data: Array<{ name: string; value: number; color: string }>;
  height?: number;
  innerRadius?: number;
  outerRadius?: number;
  centerText?: string;
  centerSubtext?: string;
  className?: string;
}

export function DonutChart({
  data,
  height = 200,
  innerRadius = 55,
  outerRadius = 75,
  centerText,
  centerSubtext,
  className,
}: DonutChartProps) {
  return (
    <div className={cn('w-full relative flex items-center justify-center', className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsPie>
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const item = payload[0];
                return (
                  <div className="glass px-3 py-1.5 rounded-xl text-xs font-mono shadow-xl border border-slate-700/80">
                    <span className="font-semibold text-slate-200">
                      {item.name}: {item.value}%
                    </span>
                  </div>
                );
              }
              return null;
            }}
          />
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={innerRadius}
            outerRadius={outerRadius}
            paddingAngle={4}
            dataKey="value"
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
        </RechartsPie>
      </ResponsiveContainer>

      {(centerText || centerSubtext) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
          {centerText && (
            <span className="text-xl font-bold font-mono text-white tracking-tight">
              {centerText}
            </span>
          )}
          {centerSubtext && (
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
              {centerSubtext}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
