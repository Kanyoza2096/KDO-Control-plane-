import { io, type Socket } from 'socket.io-client';
import { useStore } from '../store/useStore';
import { normalizeKCPGEvent } from './kcpgDomain';
import { getKCPGOrigin } from './kcpgEndpoint';

export const KCPG_NAMESPACES = Object.freeze({ dashboard: '/dashboard', system: '/system', council: '/council' });

export type KCPGEvent = { id?: string; type: string; ts?: string; workspaceId?: string; correlationId?: string; transactionId?: string; data?: unknown; raw: unknown };

const DEFAULT_EVENT_TYPES = [
  'system.health.changed','autonomy.state.changed','director.decision.created','council.deliberation.started',
  'council.vote.cast','council.consensus.reached','meta.improvement.proposed','organism.status.changed',
  'organism.blockage.detected','workflow.started','workflow.completed','workflow.failed','llm.run.completed',
  'incident.created','incident.resolved','publish.completed','command.result',
];

// The gateway can deliver the same event on more than one namespace. Dedupe by
// envelope id when present, otherwise by the identity the gateway always stamps.
// The window is short so a genuine repeat later is not swallowed.
const DEDUPE_TTL_MS = 5_000;
const DEDUPE_MAX = 512;

export async function createKCPGSocket(
  onEvent: (event: KCPGEvent) => void,
  onStatus: (connected: boolean, transport: string, workspaceSubscribed?: boolean) => void,
): Promise<() => void> {
  const sockets: Socket[] = [];
  const subscriptionResults = new Map<Socket, boolean>();
  const recentEvents = new Map<string, number>();
  let stopped = false;
  const origin = getKCPGOrigin();

  const dedupeKey = (event: KCPGEvent): string => event.id
    ? `id:${event.id}`
    : `sig:${event.type}|${event.ts || ''}|${event.workspaceId || ''}|${event.correlationId || ''}|${event.transactionId || ''}`;

  const isDuplicate = (key: string): boolean => {
    const now = Date.now();
    for (const [seenKey, at] of recentEvents) {
      if (now - at > DEDUPE_TTL_MS) recentEvents.delete(seenKey);
    }
    const duplicate = recentEvents.has(key);
    recentEvents.set(key, now);
    if (recentEvents.size > DEDUPE_MAX) {
      const oldest = recentEvents.keys().next().value;
      if (oldest !== undefined) recentEvents.delete(oldest);
    }
    return duplicate;
  };

  const handle = (payload: unknown, eventName?: string) => {
    if (stopped || !payload || typeof payload !== 'object') return;
    const record = payload as Record<string, unknown>;
    const type = typeof record.type === 'string' ? record.type : (eventName || '');
    if (!type || type === 'connected' || type === 'error') return;
    const normalized = normalizeKCPGEvent(type, payload);
    if (!normalized) return;
    // Read the workspace at delivery time. A value captured when the socket was
    // created goes stale after a workspace switch and silently drops the new
    // workspace's events.
    const workspaceId = useStore.getState().workspaceId;
    if (workspaceId && normalized.workspaceId && normalized.workspaceId !== workspaceId) return;
    if (isDuplicate(dedupeKey(normalized as KCPGEvent))) return;
    onEvent(normalized);
  };

  const reportSubscription = () => {
    const workspaceId = useStore.getState().workspaceId;
    const connectedSockets = sockets.filter((socket) => socket.connected);
    const allNamespacesSubscribed = Boolean(workspaceId) &&
      sockets.length === Object.keys(KCPG_NAMESPACES).length &&
      sockets.every((socket) => socket.connected && subscriptionResults.get(socket) === true);
    const transport = connectedSockets[0]?.io.engine?.transport?.name || 'disconnected';
    onStatus(connectedSockets.length > 0, transport, allNamespacesSubscribed);
  };

  const joinWorkspace = (socket: Socket) => {
    const workspaceId = useStore.getState().workspaceId;
    if (!workspaceId) return;
    // The gateway acknowledges only after checking this workspace against the
    // authenticated principal's allowed workspace set.
    socket.emit('join', workspaceId, (ack: unknown) => {
      const response = ack && typeof ack === 'object' ? ack as Record<string, unknown> : {};
      subscriptionResults.set(socket, response.ok === true && response.room === workspaceId);
      reportSubscription();
    });
  };

  for (const namespace of Object.values(KCPG_NAMESPACES)) {
    const socket = io(`${origin}${namespace}`, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      withCredentials: true,
      autoConnect: true,
    });
    sockets.push(socket);
    socket.on('connect', () => {
      subscriptionResults.set(socket, false);
      onStatus(true, socket.io.engine?.transport?.name || 'websocket', false);
      joinWorkspace(socket);
    });
    socket.on('disconnect', () => {
      subscriptionResults.delete(socket);
      reportSubscription();
    });
    socket.on('connect_error', () => {
      subscriptionResults.delete(socket);
      reportSubscription();
    });
    for (const eventType of DEFAULT_EVENT_TYPES) socket.on(eventType, (payload) => handle(payload, eventType));
  }

  return () => {
    stopped = true;
    sockets.forEach((socket) => socket.disconnect());
    useStore.getState().setWsConnected?.(false);
    useStore.getState().setSocketConnected?.(false);
  };
}
