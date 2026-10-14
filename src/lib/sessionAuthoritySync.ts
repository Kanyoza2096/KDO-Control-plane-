/**
 * Cross-tab session coordination.
 *
 * BroadcastChannel is only a wake-up/invalidation hint. Its payload is never
 * trusted as authorization evidence. Receiving a message always triggers a
 * fresh authoritative GET /auth/session before local security context changes.
 */
const CHANNEL_NAME = 'kdo.authoritative-session';

type SessionSyncReason = 'logout' | 'workspace-switch' | 'session-change' | 'command-complete';

type SessionSyncMessage = {
  type: 'refresh-request';
  reason: SessionSyncReason;
  emittedAt: number;
  senderId: string;
};

const senderId = (() => {
  try {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  } catch {
    // fall through
  }
  return `tab-${Date.now()}-${Math.random().toString(36).slice(2)}`;
})();

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!channel) channel = new BroadcastChannel(CHANNEL_NAME);
  return channel;
}

export function requestAuthoritativeSessionRefresh(reason: SessionSyncReason): void {
  const current = getChannel();
  if (!current) return;
  const message: SessionSyncMessage = {
    type: 'refresh-request',
    reason,
    emittedAt: Date.now(),
    senderId,
  };
  try {
    current.postMessage(message);
  } catch {
    // Cross-tab coordination is an optimization; authority remains server-side.
  }
}

export function subscribeToAuthoritativeSessionRefresh(
  handler: (reason: SessionSyncReason) => void,
): () => void {
  const current = getChannel();
  if (!current) return () => undefined;

  const listener = (event: MessageEvent<SessionSyncMessage>) => {
    const message = event.data;
    if (!message || message.type !== 'refresh-request' || message.senderId === senderId) return;
    if (!['logout', 'workspace-switch', 'session-change', 'command-complete'].includes(message.reason)) return;
    handler(message.reason);
  };

  current.addEventListener('message', listener);
  return () => current.removeEventListener('message', listener);
}

export function closeAuthoritativeSessionSync(): void {
  try {
    channel?.close();
  } catch {
    // no-op
  }
  channel = null;
}
