import { useState, useEffect, useCallback, useRef } from 'react';
import { useStore } from '../store/useStore';

export interface WebSocketStatus {
  isConnected: boolean;
  latencyMs: number;
  packetsReceived: number;
  lastHeartbeat: string;
}

/**
 * Pure projector WS client.
 * Never puts secrets in the query string (backend species_auth rejects ?token=).
 * Auth is sent as the first message after open: { type: "auth", token: "..." }.
 */
export function useWebSocket() {
  const wsEndpoint = useStore((state) => state.wsEndpoint);
  const masterToken = useStore((state) => state.masterToken);

  const [status, setStatus] = useState<WebSocketStatus>({
    isConnected: false,
    latencyMs: 0,
    packetsReceived: 0,
    lastHeartbeat: '',
  });
  const [isPaused, setIsPaused] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connect = useCallback(() => {
    if (!wsEndpoint) {
      console.error('[WS] Endpoint not configured');
      return;
    }

    if (wsRef.current) {
      wsRef.current.close();
    }

    // No secrets in the URL — backend explicitly rejects query-string tokens
    const url = wsEndpoint.split('?')[0];
    console.log(`[WS] Connecting to ${url}`);
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[WS] Connected — sending auth frame');
      if (masterToken) {
        ws.send(
          JSON.stringify({
            type: 'auth',
            token: masterToken,
          })
        );
      }

      setStatus((prev) => ({ ...prev, isConnected: true }));

      pingIntervalRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: 'ping',
              timestamp: Date.now(),
            })
          );
        }
      }, 5000);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'pong') {
          const latency = Date.now() - (data.timestamp || Date.now());
          setStatus((prev) => ({
            ...prev,
            latencyMs: latency,
            lastHeartbeat: new Date().toISOString(),
          }));
          return;
        }

        if (data.type === 'event' || data.type === 'telemetry' || data.type === 'stats') {
          setStatus((prev) => ({
            ...prev,
            packetsReceived: prev.packetsReceived + 1,
          }));
          const payload = data.payload ?? data.data ?? data;
          if (payload && typeof payload === 'object') {
            useStore.getState().updateLiveStats(payload);
            useStore.getState().setIsUsingLiveBackendData(true);
          }
        }
      } catch (error) {
        console.error('[WS] Failed to parse message:', error);
      }
    };

    ws.onclose = () => {
      console.log('[WS] Disconnected');
      setStatus((prev) => ({ ...prev, isConnected: false }));

      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = null;
      }

      if (!isPaused) {
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, 3000);
      }
    };

    ws.onerror = () => {
      console.error('[WS] Connection error');
      setStatus((prev) => ({ ...prev, isConnected: false }));
    };
  }, [wsEndpoint, masterToken, isPaused]);

  useEffect(() => {
    if (isPaused) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
      }
      setStatus((prev) => ({ ...prev, isConnected: false }));
      return;
    }

    connect();

    return () => {
      if (wsRef.current) wsRef.current.close();
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
    };
  }, [connect, isPaused]);

  const togglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  return {
    ...status,
    isPaused,
    togglePause,
  };
}
