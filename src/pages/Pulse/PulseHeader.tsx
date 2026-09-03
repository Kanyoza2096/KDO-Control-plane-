import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Radio, RefreshCw } from 'lucide-react';
import {
  deriveTelemetryLink,
  formatAge,
  telemetryLabel,
} from '../../lib/observability';
import { getTelemetryMode } from '../../lib/featureFlags';
import { useStore } from '../../store/useStore';

interface PulseHeaderProps {
  overallStatus: 'nominal' | 'stagnated' | 'warning' | 'unknown';
  onRefresh?: () => void;
}

export function PulseHeader({ overallStatus, onRefresh }: PulseHeaderProps) {
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
    forceDemo: getTelemetryMode() === 'demo',
  });

  const pulseVariant =
    overallStatus === 'nominal'
      ? 'success'
      : overallStatus === 'unknown'
        ? 'default'
        : 'warning';

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Radio className="w-5 h-5 text-cyan-400" />
            PULSE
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
          <Badge variant={pulseVariant} size="sm">
            PULSE: {overallStatus.toUpperCase()}
          </Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Table activity &amp; stagnation from backend — unknown until observed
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
