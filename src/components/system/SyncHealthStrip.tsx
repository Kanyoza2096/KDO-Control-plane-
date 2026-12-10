import { useStore } from '../../store/useStore';
import { CONTROL_PLANE_VERSION } from '../../lib/contracts';
import { Activity, AlertTriangle, CheckCircle2, CloudOff, HelpCircle } from 'lucide-react';
import { formatUptime } from '../../utils/formatters';
import { deriveTelemetryLink, formatAge, telemetryLabel } from '../../lib/observability';
import type { TelemetryLinkState } from '../../types';

/** Detailed sync evidence for the expandable global diagnostics disclosure. Never infers backend health. */
export function SyncHealthStrip() {
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const backendConfig = useStore((s) => s.backendConfig);
  const lastSyncAt = useStore((s) => (s as any).lastSyncAt as string | null);
  const wsConnected = useStore((s) => (s as any).wsConnected as boolean | undefined);

  const backendVersion =
    backendConfig?.version || (backendConfig as any)?.config?.version || null;
  const uptime = backendConfig?.uptime_seconds;

  const link: TelemetryLinkState = deriveTelemetryLink({
    isConnected: Boolean(wsConnected ?? isLive),
    isUsingLiveBackendData: isLive,
    lastSyncAt,
    forceDemo: false,
  });

  const icon = (() => {
    switch (link) {
      case 'live':
        return <CheckCircle2 className="w-3 h-3 text-emerald-400" />;
      case 'degraded':
      case 'stale':
        return <AlertTriangle className="w-3 h-3 text-amber-400" />;
      case 'disconnected':
        return <CloudOff className="w-3 h-3 text-red-400" />;
      default:
        return <HelpCircle className="w-3 h-3 text-slate-500" />;
    }
  })();

  const tone =
    link === 'live'
      ? 'text-emerald-400'
      : link === 'degraded' || link === 'stale'
        ? 'text-amber-400'
        : link === 'disconnected'
          ? 'text-red-400'
          : 'text-slate-400';

  return (
    <div className="kdo-sync-strip">
      <span className="inline-flex items-center gap-1.5">
        {icon}
        <span className={tone}>{telemetryLabel(link)}</span>
      </span>

      <span className="text-slate-600">|</span>
      <span>
        UI <span className="text-slate-300">{CONTROL_PLANE_VERSION}</span>
      </span>
      <span>
        API{' '}
        <span className="text-slate-300">{backendVersion ? String(backendVersion) : '—'}</span>
      </span>
      <span>
        uptime <span className="text-cyan-300/90">{formatUptime(uptime)}</span>
      </span>
      <span>
        last sync{' '}
        <span className="text-slate-300">{formatAge(lastSyncAt)}</span>
      </span>
      {(link === 'disconnected' || link === 'unknown' || link === 'stale') && (
        <span className="inline-flex items-center gap-1 text-amber-400/90">
          <AlertTriangle className="w-3 h-3" />
          pages show empty / unknown until backend answers — never fake health
        </span>
      )}

    </div>
  );
}
