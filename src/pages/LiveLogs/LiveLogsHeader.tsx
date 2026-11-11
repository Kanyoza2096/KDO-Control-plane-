import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Terminal, RefreshCw } from 'lucide-react';

interface LiveLogsHeaderProps {
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function LiveLogsHeader({ isRefreshing, onRefresh }: LiveLogsHeaderProps) {
  return (
    <div className="elite-page-heading flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Terminal className="w-5 h-5 text-cyan-400" />
          BACKEND LOGS & TRACES
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Log records auto-refresh every 8 seconds; traces refresh every 15 seconds. This view uses REST polling, not push streaming.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="cyan">AUTO-REFRESH · 8s</Badge>
        <Button
          size="sm"
          variant="secondary"
          onClick={onRefresh}
          disabled={isRefreshing}
          icon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          {isRefreshing ? 'Refreshing…' : 'Refresh now'}
        </Button>
      </div>
    </div>
  );
}
