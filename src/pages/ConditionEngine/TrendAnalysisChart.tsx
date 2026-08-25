import { Card } from '../../components/ui/Card';
import { Activity } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

export function TrendAnalysisChart() {
  const data = [
    { day: 'Mon', engagement: 68, sentiment: 82, reach: 54 },
    { day: 'Tue', engagement: 74, sentiment: 85, reach: 62 },
    { day: 'Wed', engagement: 82, sentiment: 88, reach: 71 },
    { day: 'Thu', engagement: 79, sentiment: 86, reach: 68 },
    { day: 'Fri', engagement: 89, sentiment: 91, reach: 84 },
    { day: 'Sat', engagement: 94, sentiment: 93, reach: 90 },
    { day: 'Sun', engagement: 91, sentiment: 92, reach: 88 },
  ];

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400" />
          7-Day Multi-Metric Brand Trend Analysis
        </h2>
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400" /> Engagement
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" /> Sentiment
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-purple-400" /> Reach
          </span>
        </div>
      </div>

      <div className="h-56 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="day" stroke="#64748b" tick={{ fontSize: 10 }} />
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
            <Line type="monotone" dataKey="engagement" name="Engagement" stroke="#06b6d4" strokeWidth={2} />
            <Line type="monotone" dataKey="sentiment" name="Sentiment" stroke="#10b981" strokeWidth={2} />
            <Line type="monotone" dataKey="reach" name="Reach" stroke="#a855f7" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
