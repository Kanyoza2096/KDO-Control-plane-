import { useEffect, useRef, useState } from 'react';
import { createKCPGSocket } from '../lib/kcpgTransport';
import { useStore } from '../store/useStore';

export interface WebSocketStatus {
  isConnected: boolean;
  latencyMs: number;
  packetsReceived: number;
  lastHeartbeat: string;
  lastSequence: number | null;
  authenticated: boolean;
  subscribed: boolean;
}

/**
 * KCPG realtime client.
 * The browser talks only to the Control Plane Gateway. The Python organism
 * remains behind KCPG and is never addressed by this hook.
 */
export function useWebSocket() {
  const isAuthenticated = useStore((state) => state.isAuthenticated);
  const credentialPaused = useStore((state) => state.credentialStatus !== 'active');
  const [manualPaused, setManualPaused] = useState(false);
  const isPaused = credentialPaused || manualPaused;
  const [status, setStatus] = useState<WebSocketStatus>({
    isConnected: false,
    latencyMs: 0,
    packetsReceived: 0,
    lastHeartbeat: '',
    lastSequence: null,
    authenticated: false,
    subscribed: false,
  });
  const cleanupRef = useRef<(() => void) | null>(null);
  const connectedAtRef = useRef<number | null>(null);

  useEffect(() => {
    let disposed = false;

    if (!isAuthenticated || isPaused) {
      cleanupRef.current?.();
      cleanupRef.current = null;
      setStatus((prev) => ({ ...prev, isConnected: false, authenticated: false, subscribed: false }));
      return;
    }

    void createKCPGSocket(
      (event) => {
        if (disposed) return;
        setStatus((prev) => ({
          ...prev,
          packetsReceived: prev.packetsReceived + 1,
          lastHeartbeat: event.ts || new Date().toISOString(),
        }));

        const payload = event.data;
        if (payload && typeof payload === 'object') {
          useStore.getState().updateLiveStats?.(payload);
          useStore.getState().setIsUsingLiveBackendData?.(true);
          useStore.getState().setLastSyncAt?.(event.ts || new Date().toISOString());

          if (event.type === 'command.result') {
            const data = payload as Record<string, unknown>;
            const command = typeof data.command === 'string' ? data.command : 'unknown';
            const correlationId = typeof data.correlation_id === 'string'
              ? data.correlation_id
              : typeof data.correlationId === 'string' ? data.correlationId : undefined;
            useStore.getState().setLastCommand?.({
              id: command,
              lifecycle: typeof data.lifecycle === 'string' ? data.lifecycle : 'verifying',
              message: typeof data.message === 'string' ? data.message : 'Control-plane command result received.',
              at: event.ts || new Date().toISOString(),
              transactionId: typeof data.transaction_id === 'string' ? data.transaction_id : undefined,
              correlationId: event.correlationId || correlationId,
            });
          }
        }
      },
      (connected, transport) => {
        if (disposed) return;
        if (connected) connectedAtRef.current = Date.now();
        setStatus((prev) => ({
          ...prev,
          isConnected: connected,
          authenticated: connected,
          subscribed: connected,
          latencyMs: connected && connectedAtRef.current ? Math.max(0, Date.now() - connectedAtRef.current) : prev.latencyMs,
        }));
        useStore.getState().setSocketTransport?.(transport);
      },
    ).then((cleanup) => {
      if (disposed) cleanup();
      else cleanupRef.current = cleanup;
    }).catch(() => {
      if (!disposed) setStatus((prev) => ({ ...prev, isConnected: false, authenticated: false, subscribed: false }));
    });

    return () => {
      disposed = true;
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, [isAuthenticated, isPaused]);

  const togglePause = () => setManualPaused((paused) => !paused);

  return {
    status,
    isPaused,
    isConnected: status.isConnected,
    togglePause,
  };
}
