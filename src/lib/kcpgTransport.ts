import { io, type Socket } from 'socket.io-client';
import { supabase } from './supabase';
import { useStore } from '../store/useStore';
import { normalizeKCPGEvent } from './kcpgDomain';

export const KCPG_NAMESPACES = Object.freeze({
  dashboard: '/dashboard',
  system: '/system',
  council: '/council',
});

export type KCPGEvent = {
  type: string;
  ts?: string;
  workspaceId?: string;
  correlationId?: string;
  transactionId?: string;
  data?: unknown;
  raw: unknown;
};

function stringField(record: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length <= 256) return value;
  }
  return undefined;
}

const DEFAULT_EVENT_TYPES = [
  'system.health.changed',
  'autonomy.state.changed',
  'director.decision.created',
  'council.deliberation.started',
  'council.vote.cast',
  'council.consensus.reached',
  'meta.improvement.proposed',
  'organism.status.changed',
  'organism.blockage.detected',
  'workflow.started',
  'workflow.completed',
  'workflow.failed',
  'llm.run.completed',
  'incident.created',
  'incident.resolved',
  'publish.completed',
  'command.result',
];

function configuredOrigin(): string {
  const raw = import.meta.env.VITE_KCPG_ORIGIN?.trim();
  if (raw) return raw.replace(/\/$/, '');
  return window.location.origin;
}

async function sessionToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return typeof token === 'string' && token.length > 0 ? token : null;
}

export async function createKCPGSocket(
  onEvent: (event: KCPGEvent) => void,
  onStatus: (connected: boolean, transport: string) => void,
): Promise<() => void> {
  const token = await sessionToken();
  if (!token) throw new Error('Authenticated Supabase session required for KCPG realtime');

  const socket: Socket = io(`${configuredOrigin()}${KCPG_NAMESPACES.dashboard}`, {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    withCredentials: true,
    auth: { token },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 30000,
    timeout: 8000,
  });

  const handlers = new Map<string, (payload: unknown) => void>();
  for (const type of DEFAULT_EVENT_TYPES) {
    const handler = (payload: unknown) => {
      if (!payload || typeof payload !== 'object') return;
      const normalized = normalizeKCPGEvent(type, payload);
      if (!normalized) return;
      const activeWorkspace = useStore.getState().workspaceId;
      if (normalized.workspaceId && activeWorkspace && normalized.workspaceId !== activeWorkspace) return;
      onEvent(normalized);
    };
    handlers.set(type, handler);
    socket.on(type, handler);
  }

  socket.on('connect', () => {
    onStatus(true, socket.io.engine?.transport?.name || 'socket.io');
    useStore.getState().setWsConnected?.(true);
    useStore.getState().setSocketConnected?.(true);
    useStore.getState().setSocketTransport?.(socket.io.engine?.transport?.name || 'socket.io');
  });

  socket.io.on('error', () => onStatus(false, 'socket.io-error'));
  socket.on('connect_error', () => {
    onStatus(false, 'connect-error');
    useStore.getState().setWsConnected?.(false);
    useStore.getState().setSocketConnected?.(false);
  });
  socket.on('disconnect', () => {
    onStatus(false, 'disconnected');
    useStore.getState().setWsConnected?.(false);
    useStore.getState().setSocketConnected?.(false);
  });

  return () => {
    for (const [type, handler] of handlers) socket.off(type, handler);
    socket.removeAllListeners('connect');
    socket.removeAllListeners('connect_error');
    socket.removeAllListeners('disconnect');
    socket.disconnect();
    useStore.getState().setWsConnected?.(false);
    useStore.getState().setSocketConnected?.(false);
  };
}
