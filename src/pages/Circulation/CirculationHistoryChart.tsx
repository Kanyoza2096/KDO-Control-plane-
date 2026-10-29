import { Card } from '../../components/ui/Card';
import { CirculationMetric } from './types';
import { Activity } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

interface CirculationHistoryChartProps {
  data: CirculationMetric[];
}

export function CirculationHistoryChart({ data }: CirculationHistoryChartProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400" />
          Circulation & Flow Score History (24 Hours)
        </h2>
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" /> Flow Score (%)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400" /> Event Throughput (k/s)
          </span>
        </div>
      </div>

      <div className="h-56 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="flowGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="eventGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
            <YAxis stroke="#64748b" domain={[0, 100]} tick={{ fontSize: 10 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#090d16',
                borderColor: 'rgba(255,255,255,0.1)',
                borderRadius: '0.75rem',
                fontSize: '11px',
                fontFamily: 'monospace',
              }}
            />
            <Area
              type="monotone"
              dataKey="flowScore"
              name="Flow Score (%)"
              stroke="#10b981"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#flowGradient)"
            />
            <Area
              type="monotone"
              dataKey="eventRate"
              name="Events (k/s)"
              stroke="#06b6d4"
              strokeWidth={1.5}
              fillOpacity={1}
              fill="url(#eventGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
