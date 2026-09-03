import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Activity, ShieldCheck, RefreshCw } from 'lucide-react';
import {
  deriveTelemetryLink,
  formatAge,
  telemetryLabel,
} from '../../lib/observability';
import { getTelemetryMode } from '../../lib/featureFlags';
import { useStore } from '../../store/useStore';

interface CirculationHeaderProps {
  onAutoHeal: () => void;
  isHealing: boolean;
  hasBlockages: boolean;
  /** true when we have received at least one circulation snapshot */
  hasSnapshot: boolean;
  blockageCount?: number;
}

export function CirculationHeader({
  onAutoHeal,
  isHealing,
  hasBlockages,
  hasSnapshot,
  blockageCount = 0,
}: CirculationHeaderProps) {
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const wsConnected = useStore((s) => s.wsConnected);

  const link = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
    forceDemo: getTelemetryMode() === 'demo',
  });

  const statusBadge = (() => {
    if (!hasSnapshot) {
      return { variant: 'default' as const, label: 'NO SNAPSHOT' };
    }
    if (hasBlockages) {
      return {
        variant: 'warning' as const,
        label: `${blockageCount || 1} BLOCKAGE${(blockageCount || 1) > 1 ? 'S' : ''}`,
      };
    }
    return { variant: 'success' as const, label: 'NO BLOCKAGES REPORTED' };
  })();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Activity className="w-5 h-5 text-emerald-400" />
            DFMO / CIRCULATION
          </h1>
          <Badge
            variant={
              link === 'live' ? 'success' : link === 'stale' || link === 'degraded' ? 'warning' : link === 'demo' ? 'purple' : 'default'
            }
            liveDot={link === 'live'}
          >
            {link === 'live' ? `LIVE · ${formatAge(lastSyncAt)}` : telemetryLabel(link)}
          </Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Flow score &amp; blockages from backend — empty ≠ optimal
        </p>
      </div>

      <div className="flex items-center gap-3">
        <Badge variant={statusBadge.variant} size="md">
          {statusBadge.label}
        </Badge>
        <Button
          onClick={onAutoHeal}
          disabled={isHealing || !hasSnapshot}
          variant="primary"
          leftIcon={
            isHealing ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )
          }
        >
          {isHealing ? 'Healing…' : 'Trigger heal'}
        </Button>
      </div>
    </div>
  );
}
