import { useEffect, useRef, useState } from 'react';
import { createKCPGSocket } from '../lib/kcpgTransport';
import { useStore } from '../store/useStore';
import { useFrontendResilienceStore } from '../store/useFrontendResilienceStore';
import { observeCommandResult } from '../lib/commandEventReconciliation';

export interface WebSocketStatus {
  isConnected: boolean;
  latencyMs: number;
  packetsReceived: number;
  lastHeartbeat: string;
  lastSequence: number | null;
  authenticated: boolean;
  subscribed: boolean;
}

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

      useStore.getState().setSocketConnected?.(false);
      useStore.getState().setWsConnected?.(false);
      useFrontendResilienceStore.getState().setRealtimeConnected(false);
      useFrontendResilienceStore.getState().setConnectivity('degraded');

      return;
    }

    void createKCPGSocket(
      (event) => {
        if (disposed) return;
        setStatus((prev) => ({
          ...prev,
          packetsReceived: prev.packetsReceived + 1,
          lastHeartbeat: event.ts || new Date().toISOString(),
          subscribed: event.type === 'subscribed' ? true : prev.subscribed,
        }));

        // A realtime event proves that the realtime channel delivered an event.
        // It does NOT by itself prove that REST, the gateway, or the organism is healthy.
        // Only domain-health events may refresh the global authoritative timestamp.
        const authoritativeEvent = event.type === 'system.health.changed' ||
          event.type === 'organism.status.changed';
        if (authoritativeEvent) {
          useFrontendResilienceStore.getState().markAuthoritative(
            event.ts ? Date.parse(event.ts) : Date.now()
          );
        }

        if (event.type === 'command.result') observeCommandResult(event);

        const payload = event.data;
        if (event.type === 'organism.status.changed' && payload && typeof payload === 'object') {
          const record = payload as Record<string, unknown>;
          const status = String(
            record.status || record.health || record.life_status || ''
          ).toLowerCase();
          useStore.getState().setAuthorityEvidence?.({
            organism: ['healthy', 'ready', 'ok', 'operational', 'alive'].includes(status) ? 'healthy' :
              ['unreachable', 'offline', 'disconnected', 'down', 'stopped'].includes(status) ? 'unreachable' : 'unknown',
          });
        }
        if (payload && typeof payload === 'object') {
          useStore.getState().updateLiveStats?.(payload);
          if (authoritativeEvent) {
            useStore.getState().setIsUsingLiveBackendData?.(true);
            useStore.getState().setLastSyncAt?.(event.ts || new Date().toISOString());
          }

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
          // Socket.IO's connect callback is transport/session establishment; keep
          // authentication semantics separate from mere TCP/WebSocket connectivity.
          authenticated: connected && isAuthenticated,
          subscribed: prev.subscribed,
          latencyMs: connected && connectedAtRef.current ? Math.max(0, Date.now() - connectedAtRef.current) : prev.latencyMs,
        }));
        useStore.getState().setSocketTransport?.(transport);
        useStore.getState().setSocketConnected?.(connected);
        useStore.getState().setWsConnected?.(connected);
        useStore.getState().setAuthorityEvidence?.({
          realtime: connected ? 'connected' : 'disconnected',
          authenticated: useStore.getState().credentialStatus === 'active',
          authorized: Boolean(useStore.getState().workspaceId && useStore.getState().credentialScopes.length),
        });

        // ✅ Sync resilience store
        useFrontendResilienceStore.getState().setRealtimeConnected(connected);
        useFrontendResilienceStore.getState().setConnectivity(
          connected ? 'online' : 'degraded'
        );

        useStore.getState().setDataChannelStatus?.({
          socketIO: connected ? 'connected' : 'disconnected',
          // REST and Supabase are independent channels. Do not infer their health
          // from Socket.IO connectivity.
          restPolling: useStore.getState().dataChannelStatus?.restPolling || 'unknown',
          supabaseRealtime: useStore.getState().dataChannelStatus?.supabaseRealtime || 'unsubscribed',
        });
      },
    ).then((cleanup) => {
      if (disposed) cleanup();
      else cleanupRef.current = cleanup;
    }).catch(() => {
      if (!disposed) {
        setStatus((prev) => ({ ...prev, isConnected: false, authenticated: false, subscribed: false }));
        useStore.getState().setSocketConnected?.(false);
        useStore.getState().setWsConnected?.(false);
        useFrontendResilienceStore.getState().setRealtimeConnected(false);
        useFrontendResilienceStore.getState().setConnectivity('degraded');
      }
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
