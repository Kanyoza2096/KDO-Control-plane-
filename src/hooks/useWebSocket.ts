import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createKCPGSocket } from '../lib/kcpgTransport';
import { hasDashboardEvidence } from '../lib/observability';
import { useStore } from '../store/useStore';
import { useFrontendResilienceStore } from '../store/useFrontendResilienceStore';
import { observeCommandResult } from '../lib/commandEventReconciliation';

export interface WebSocketStatus {
  isConnected: boolean;
  latencyMs: number;
  packetsReceived: number;
  lastHeartbeat: string;
  authenticated: boolean;
  subscribed: boolean;
}

export function useWebSocket() {
  const isAuthenticated = useStore((state) => state.isAuthenticated);
  const workspaceId = useStore((state) => state.workspaceId);
  const credentialPaused = useStore((state) => state.credentialStatus !== 'active');
  const [manualPaused, setManualPaused] = useState(false);
  const isPaused = credentialPaused || manualPaused;
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<WebSocketStatus>({
    isConnected: false,
    latencyMs: 0,
    packetsReceived: 0,
    lastHeartbeat: '',
    authenticated: false,
    subscribed: false,
  });
  const cleanupRef = useRef<(() => void) | null>(null);
  const connectedAtRef = useRef<number | null>(null);
  const disconnectedSinceRef = useRef(false);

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
        }));

        const authoritativeEvent = event.type === 'system.health.changed' ||
          event.type === 'organism.status.changed';
        const payload = event.data;
        // A domain event name alone is not telemetry evidence. Empty or
        // unrecognized event payloads must not advance global freshness.
        const hasAuthoritativeEvidence = authoritativeEvent && hasDashboardEvidence(payload);
        if (hasAuthoritativeEvidence) {
          // Freshness is measured from receipt, not the server timestamp: a
          // skewed gateway clock must not make a live feed read stale, or mask a
          // dead one.
          useFrontendResilienceStore.getState().markAuthoritative(Date.now());
        }

        if (event.type === 'command.result') observeCommandResult(event);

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
          // Only recognized evidence from an authoritative health event may
          // update dashboard metrics or the global telemetry freshness clock.
          if (hasAuthoritativeEvidence) {
            useStore.getState().updateLiveStats?.(payload);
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
      (connected, transport, workspaceSubscribed) => {
        if (disposed) return;
        if (connected) {
          connectedAtRef.current = Date.now();
          // Socket.IO resumes the connection but does not replay events missed
          // while it was down. Reconcile against REST once the transport returns.
          if (disconnectedSinceRef.current) {
            disconnectedSinceRef.current = false;
            void queryClient.invalidateQueries();
          }
        } else {
          disconnectedSinceRef.current = true;
        }
        setStatus((prev) => ({
          ...prev,
          isConnected: connected,
          // A successful Socket.IO connection has passed the gateway's socketAuth
          // handshake middleware. Workspace subscription remains a separate ack.
          authenticated: connected && isAuthenticated,
          subscribed: connected ? (workspaceSubscribed ?? prev.subscribed) : false,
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

        // Realtime transport health is independent of REST and Supabase health.
        useFrontendResilienceStore.getState().setRealtimeConnected(connected);
        useFrontendResilienceStore.getState().setConnectivity(
          connected ? 'online' : 'degraded'
        );

        useStore.getState().setDataChannelStatus?.({
          socketIO: connected ? 'connected' : 'disconnected',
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
  }, [isAuthenticated, isPaused, workspaceId, queryClient]);

  const togglePause = () => setManualPaused((paused) => !paused);

  return {
    status,
    isPaused,
    isConnected: status.isConnected,
    togglePause,
  };
}
