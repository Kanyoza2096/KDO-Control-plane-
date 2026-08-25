import { useStore } from '../../store/useStore';
import { CONTROL_PLANE_VERSION } from '../../lib/contracts';
import { Activity, AlertTriangle, CheckCircle2, CloudOff } from 'lucide-react';
import { formatUptime } from '../../utils/formatters';

/** Always-visible operator strip: sync health, versions, last success. */
export function SyncHealthStrip() {
  const isLive = useStore((s) => s.isUsingLiveBackendData);
  const backendConfig = useStore((s) => s.backendConfig);
  const lastSyncAt = useStore((s) => (s as any).lastSyncAt as string | null);

  const backendVersion =
    backendConfig?.version || (backendConfig as any)?.config?.version || null;
  const uptime = backendConfig?.uptime_seconds;

  return (
    <div className="border-b border-slate-800/80 bg-[#070a12] px-3 py-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] font-mono text-slate-400">
      <span className="inline-flex items-center gap-1.5">
        {isLive ? (
          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
        ) : (
          <CloudOff className="w-3 h-3 text-amber-400" />
        )}
        <span className={isLive ? 'text-emerald-400' : 'text-amber-400'}>
          {isLive ? 'TELEMETRY LINK UP' : 'TELEMETRY DEGRADED'}
        </span>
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
        <span className="text-slate-300">
          {lastSyncAt ? new Date(lastSyncAt).toLocaleTimeString() : '—'}
        </span>
      </span>
      {!isLive && (
        <span className="inline-flex items-center gap-1 text-amber-400/90">
          <AlertTriangle className="w-3 h-3" />
          pages show empty until backend answers
        </span>
      )}
    </div>
  );
}
