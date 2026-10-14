import { useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  CloudOff,
  Radio,
  RefreshCw,
  ShieldAlert,
  Wifi,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import {
  classifyFreshness,
  type ConnectivityState,
} from '../../lib/frontendResilience';
import {
  installFrontendResilience,
  useFrontendResilienceStore,
} from '../../store/useFrontendResilienceStore';

const COPY: Record<ConnectivityState, { title: string; detail: string }> = {
  online: {
    title: 'LIVE CONNECTION',
    detail: 'Realtime transport is connected. Authoritative updates may be applied.',
  },
  degraded: {
    title: 'DEGRADED CONNECTION',
    detail: 'Realtime transport is unavailable. The interface will not present stale state as live.',
  },
  offline: {
    title: 'OFFLINE',
    detail: 'Network connectivity is unavailable. Mutating actions should remain closed until authority is restored.',
  },
  reconnecting: {
    title: 'RECONNECTING',
    detail: 'Transport recovery is in progress. Pending state is not treated as verified.',
  },
  unknown: {
    title: 'CONNECTION UNKNOWN',
    detail: 'Connection health has not been established.',
  },
};

export function ResilienceBanner() {
  const connectivity = useFrontendResilienceStore((state) => state.connectivity);
  const realtimeConnected = useFrontendResilienceStore((state) => state.realtimeConnected);
  const lastAuthoritativeAt = useFrontendResilienceStore((state) => state.lastAuthoritativeAt);
  const freshness = useFrontendResilienceStore((state) => state.freshness);
  const attempt = useFrontendResilienceStore((state) => state.reconnectAttempt);
  const setFreshness = useFrontendResilienceStore((state) => state.setFreshness);
  const incrementReconnect = useFrontendResilienceStore((state) => state.incrementReconnect);

  useEffect(() => installFrontendResilience(), []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFreshness(classifyFreshness(lastAuthoritativeAt));
    }, 5_000);
    return () => window.clearInterval(timer);
  }, [lastAuthoritativeAt, setFreshness]);

  const stale = freshness === 'stale';
  const visible = connectivity !== 'online' || stale;

  const Icon = useMemo(() => {
    if (connectivity === 'offline') return CloudOff;
    if (connectivity === 'reconnecting') return RefreshCw;
    if (stale) return ShieldAlert;
    if (connectivity === 'degraded') return AlertTriangle;
    return Wifi;
  }, [connectivity, stale]);

  if (!visible) return null;

  const effectiveTitle = stale && connectivity === 'online'
    ? 'AUTHORITATIVE DATA STALE'
    : COPY[connectivity].title;

  const effectiveDetail = stale && connectivity === 'online'
    ? 'The transport is connected, but no authoritative update has been observed within the freshness budget.'
    : COPY[connectivity].detail;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'border-b px-4 py-2',
        connectivity === 'offline' || stale
          ? 'border-rose-400/20 bg-rose-400/[0.045]'
          : 'border-amber-400/20 bg-amber-400/[0.035]',
      )}
    >
      <div className="mx-auto flex max-w-screen-2xl items-center gap-3">
        <Icon
          className={cn(
            'h-4 w-4 shrink-0',
            connectivity === 'offline' || stale ? 'text-rose-300' : 'text-amber-300',
            connectivity === 'reconnecting' && 'animate-spin',
          )}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[9px] font-bold tracking-[0.14em] text-slate-300">
            {effectiveTitle}
          </div>
          <div className="mt-0.5 text-[10px] leading-4 text-slate-500">{effectiveDetail}</div>
        </div>
        {connectivity === 'reconnecting' && (
          <button
            type="button"
            onClick={incrementReconnect}
            className="flex min-h-8 items-center gap-2 rounded-lg border border-white/10 px-2.5 font-mono text-[8px] font-bold tracking-[0.08em] text-slate-400 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Radio className="h-3 w-3" aria-hidden="true" />
            RETRY {attempt + 1}
          </button>
        )}
        {!realtimeConnected && connectivity === 'degraded' && (
          <span className="hidden font-mono text-[8px] text-slate-700 sm:block">MUTATIONS SHOULD REMAIN CLOSED</span>
        )}
      </div>
    </div>
  );
}
