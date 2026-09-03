import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { LineChart, RefreshCw } from 'lucide-react';
import {
  deriveTelemetryLink,
  formatAge,
  telemetryLabel,
} from '../../lib/observability';
import { getTelemetryMode } from '../../lib/featureFlags';
import { useStore } from '../../store/useStore';

interface Props {
  hasData?: boolean;
  onRefresh?: () => void;
}

export function ConditionHeader({ hasData, onRefresh }: Props) {
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
    forceDemo: getTelemetryMode() === 'demo',
  });

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <LineChart className="w-5 h-5 text-cyan-400" />
            CONDITION ENGINE
          </h1>
          <Badge
            variant={
              link === 'live'
                ? 'success'
                : link === 'stale' || link === 'degraded'
                  ? 'warning'
                  : link === 'demo'
                    ? 'purple'
                    : 'default'
            }
            liveDot={link === 'live'}
          >
            {link === 'live' ? `LIVE · ${formatAge(lastSyncAt)}` : telemetryLabel(link)}
          </Badge>
          <Badge variant={hasData ? 'cyan' : 'default'} size="sm">
            {hasData ? 'DATA' : 'NO DATA'}
          </Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Health, baselines, experiments — from backend only
        </p>
      </div>
      {onRefresh && (
        <Button
          size="sm"
          variant="cyber"
          onClick={onRefresh}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Refresh
        </Button>
      )}
    </div>
  );
}
