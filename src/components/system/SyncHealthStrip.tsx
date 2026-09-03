import { useStore } from '../../store/useStore';
import { CONTROL_PLANE_VERSION } from '../../lib/contracts';
import { Activity, AlertTriangle, CheckCircle2, CloudOff, HelpCircle, PauseCircle } from 'lucide-react';
import { formatUptime } from '../../utils/formatters';
import { deriveTelemetryLink, formatAge, telemetryLabel } from '../../lib/observability';
import { getTelemetryMode } from '../../lib/featureFlags';
import type { TelemetryLinkState } from '../../types';

/** Always-visible operator strip: sync health, versions, last success. Never lies. */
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
    forceDemo: getTelemetryMode() === 'demo',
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
      case 'demo':
        return <PauseCircle className="w-3 h-3 text-violet-400" />;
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
          : link === 'demo'
            ? 'text-violet-400'
            : 'text-slate-400';

  return (
    <div className="border-b border-slate-800/80 bg-[#070a12] px-3 py-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] font-mono text-slate-400">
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
      {link === 'demo' && (
        <span className="inline-flex items-center gap-1 text-violet-400/90">
          <Activity className="w-3 h-3" />
          DEMO MODE — not live organism state
        </span>
      )}
    </div>
  );
}
