import { Button } from '../../components/ui/Button';
import { Activity } from 'lucide-react';

interface ApiAnalyticsHeaderProps {
  timeRange: string;
  setTimeRange: (range: string) => void;
}

export function ApiAnalyticsHeader({ timeRange, setTimeRange }: ApiAnalyticsHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Activity className="w-5 h-5 text-cyan-400" />
          API GATEWAY & INGRESS TELEMETRY
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Real-time HTTP/gRPC traffic percentiles, p50/p95/p99 latency distributions, and error heatmaps
        </p>
      </div>

      <div className="flex items-center gap-2">
        {['1h', '6h', '24h', '7d'].map((range) => (
          <Button
            key={range}
            size="sm"
            variant={timeRange === range ? 'cyber' : 'secondary'}
            onClick={() => setTimeRange(range)}
          >
            {range}
          </Button>
        ))}
      </div>
    </div>
  );
}
