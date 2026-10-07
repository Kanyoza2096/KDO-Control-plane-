import { AlertTriangle, CheckCircle2, CloudOff, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useRecoveryStore } from '../../store/useRecoveryStore';

export function ConnectionTruthBanner() {
  const connectivity = useRecoveryStore((state) => state.connectivity);
  const freshness = useRecoveryStore((state) => state.freshness);
  const lastSync = useRecoveryStore((state) => state.lastSuccessfulSyncAt);

  const config = {
    online: {
      icon: CheckCircle2,
      label: freshness === 'live' ? 'LIVE DATA' : 'CONNECTED — VERIFY FRESHNESS',
      detail:
        freshness === 'live'
          ? 'The frontend has a recent successful synchronization.'
          : 'Connectivity exists, but the displayed dataset is not certified live.',
    },
    degraded: {
      icon: AlertTriangle,
      label: 'DEGRADED CONNECTION',
      detail: 'Updates may be delayed. Treat rapidly changing state as provisional.',
    },
    reconnecting: {
      icon: RefreshCw,
      label: 'RECONNECTING',
      detail: 'The frontend is recovering connectivity. Current data must not be assumed current.',
    },
    offline: {
      icon: CloudOff,
      label: 'OFFLINE — DATA MAY BE STALE',
      detail: 'Network connectivity is unavailable. Do not treat cached state as verified current truth.',
    },
  }[connectivity];

  const Icon = config.icon;

  return (
    <aside
      role="status"
      aria-live={connectivity === 'online' ? 'polite' : 'assertive'}
      className={cn(
        'flex items-start gap-3 border-b px-4 py-2.5',
        connectivity === 'online' && freshness === 'live'
          ? 'border-emerald-400/15 bg-emerald-400/[0.025]'
          : 'border-amber-400/20 bg-amber-400/[0.035]',
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
      <div className="min-w-0">
        <div className="font-mono text-[8px] font-bold tracking-[0.14em] text-slate-300">
          {config.label}
        </div>
        <p className="mt-0.5 text-[10px] leading-4 text-slate-600">{config.detail}</p>
      </div>
      {lastSync && (
        <time
          dateTime={new Date(lastSync).toISOString()}
          className="ml-auto hidden shrink-0 font-mono text-[8px] text-slate-700 sm:block"
        >
          LAST SYNC {new Date(lastSync).toLocaleTimeString()}
        </time>
      )}
    </aside>
  );
}
