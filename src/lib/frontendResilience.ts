export type ConnectivityState =
  | 'online'
  | 'degraded'
  | 'offline'
  | 'reconnecting'
  | 'unknown';

export type FreshnessState = 'fresh' | 'stale' | 'unknown';

export interface DataHealth {
  freshness: FreshnessState;
  observedAt: number | null;
  maxAgeMs: number;
}

const DEFAULT_MAX_AGE_MS = 30_000;

export function classifyFreshness(
  observedAt: number | null,
  now = Date.now(),
  maxAgeMs = DEFAULT_MAX_AGE_MS,
): FreshnessState {
  if (!Number.isFinite(observedAt ?? NaN)) return 'unknown';
  if (maxAgeMs <= 0) return 'unknown';
  return Math.max(0, now - (observedAt as number)) <= maxAgeMs ? 'fresh' : 'stale';
}

export function classifyConnectivity(
  online: boolean,
  realtimeConnected: boolean,
  reconnecting: boolean,
): ConnectivityState {
  if (!online) return 'offline';
  if (reconnecting) return 'reconnecting';
  if (realtimeConnected) return 'online';
  return 'degraded';
}

export function makeDataHealth(
  observedAt: number | null,
  maxAgeMs = DEFAULT_MAX_AGE_MS,
): DataHealth {
  return {
    freshness: classifyFreshness(observedAt, Date.now(), maxAgeMs),
    observedAt,
    maxAgeMs,
  };
}

export function installConnectivityObservers(
  onState: (state: ConnectivityState) => void,
  getRealtimeConnected: () => boolean,
) {
  if (typeof window === 'undefined') return () => undefined;

  let reconnecting = false;

  const emit = () => {
    onState(classifyConnectivity(
      navigator.onLine,
      getRealtimeConnected(),
      reconnecting,
    ));
  };

  const onOffline = () => {
    reconnecting = false;
    emit();
  };

  const onOnline = () => {
    reconnecting = true;
    emit();
  };

  window.addEventListener('offline', onOffline);
  window.addEventListener('online', onOnline);
  emit();

  return () => {
    window.removeEventListener('offline', onOffline);
    window.removeEventListener('online', onOnline);
  };
}

export function beginReconnect(
  onState: (state: ConnectivityState) => void,
) {
  onState('reconnecting');
}

export function completeReconnect(
  onState: (state: ConnectivityState) => void,
  connected: boolean,
) {
  onState(connected ? 'online' : 'degraded');
}
