import { io, type Socket } from 'socket.io-client';
import { useStore } from '../store/useStore';
import { normalizeKCPGEvent } from './kcpgDomain';
import { getKCPGOrigin } from './kcpgEndpoint';

export const KCPG_NAMESPACES = Object.freeze({ dashboard: '/dashboard', system: '/system', council: '/council' });

export type KCPGEvent = { type: string; ts?: string; workspaceId?: string; correlationId?: string; transactionId?: string; data?: unknown; raw: unknown };

const DEFAULT_EVENT_TYPES = [
  'system.health.changed','autonomy.state.changed','director.decision.created','council.deliberation.started',
  'council.vote.cast','council.consensus.reached','meta.improvement.proposed','organism.status.changed',
  'organism.blockage.detected','workflow.started','workflow.completed','workflow.failed','llm.run.completed',
  'incident.created','incident.resolved','publish.completed','command.result',
];

export async function createKCPGSocket(
  onEvent: (event: KCPGEvent) => void,
  onStatus: (connected: boolean, transport: string, workspaceSubscribed?: boolean) => void,
): Promise<() => void> {
  const sockets: Socket[] = [];
  const subscriptionResults = new Map<Socket, boolean>();
  let stopped = false;
  const workspaceId = useStore.getState().workspaceId;
  const origin = getKCPGOrigin();

  const handle = (payload: unknown, eventName?: string) => {
    if (stopped || !payload || typeof payload !== 'object') return;
    const record = payload as Record<string, unknown>;
    const type = typeof record.type === 'string' ? record.type : (eventName || '');
    if (!type || type === 'connected' || type === 'error') return;
    const normalized = normalizeKCPGEvent(type, payload);
    if (!normalized) return;
    if (normalized.workspaceId && workspaceId && normalized.workspaceId !== workspaceId) return;
    onEvent(normalized);
  };

  const reportSubscription = () => {
    const connectedSockets = sockets.filter((socket) => socket.connected);
    const allNamespacesSubscribed = Boolean(workspaceId) &&
      sockets.length === Object.keys(KCPG_NAMESPACES).length &&
      sockets.every((socket) => socket.connected && subscriptionResults.get(socket) === true);
    const transport = connectedSockets[0]?.io.engine?.transport?.name || 'disconnected';
    onStatus(connectedSockets.length > 0, transport, allNamespacesSubscribed);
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
      if (workspaceId) {
        // The gateway acknowledges only after checking this workspace against
        // the authenticated principal's allowed workspace set.
        socket.emit('join', workspaceId, (ack: unknown) => {
          const response = ack && typeof ack === 'object' ? ack as Record<string, unknown> : {};
          subscriptionResults.set(socket, response.ok === true && response.room === workspaceId);
          reportSubscription();
        });
      }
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
