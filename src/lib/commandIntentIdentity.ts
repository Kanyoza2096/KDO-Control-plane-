export type CommandIntentStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface CommandIntentIdentity {
  intentId: string;
  storageKey: string;
  fingerprint: string;
}

export interface CommandIntentIdentityOptions {
  storage?: CommandIntentStorage | null;
  idFactory?: () => string;
}

const STORAGE_PREFIX = 'kdo.command-intent.v1:';
const memoryFallback = new Map<string, string>();

function getDefaultStorage(): CommandIntentStorage | null {
  try {
    return typeof window !== 'undefined' && window.sessionStorage
      ? window.sessionStorage
      : null;
  } catch {
    return null;
  }
}

function stableSerialize(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(',')}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).filter((key) => record[key] !== undefined).sort()
    .map((key) => `${JSON.stringify(key)}:${stableSerialize(record[key])}`).join(',')}}`;
}

async function sha256(value: string): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error('Secure command-intent fingerprinting is unavailable');
  const bytes = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Reuses the same idempotency identity for the same operator, workspace,
 * command and payload. Only the fingerprint and random intent ID are stored;
 * the objective text and other command payload values are never persisted.
 */
export async function getOrCreateCommandIntentIdentity(
  commandId: string,
  workspaceId: string,
  actorId: string,
  params: Record<string, unknown>,
  options: CommandIntentIdentityOptions = {},
): Promise<CommandIntentIdentity> {
  const canonical = stableSerialize({ commandId, workspaceId, actorId, params });
  const fingerprint = await sha256(canonical);
  const storageKey = `${STORAGE_PREFIX}${fingerprint}`;
  const storage = options.storage === undefined ? getDefaultStorage() : options.storage;

  let existing: string | null = null;
  try {
    existing = storage?.getItem(storageKey) ?? memoryFallback.get(storageKey) ?? null;
  } catch {
    existing = memoryFallback.get(storageKey) ?? null;
  }
  if (existing && /^intent-[a-zA-Z0-9-]{8,100}$/.test(existing)) {
    return { intentId: existing, storageKey, fingerprint };
  }

  const createId = options.idFactory ?? (() => {
    if (!globalThis.crypto?.randomUUID) throw new Error('Secure command-intent IDs are unavailable');
    return globalThis.crypto.randomUUID();
  });
  const intentId = `intent-${createId()}`;
  memoryFallback.set(storageKey, intentId);
  try {
    storage?.setItem(storageKey, intentId);
  } catch {
    // The in-memory fallback preserves duplicate protection for this page load.
  }
  return { intentId, storageKey, fingerprint };
}

export function clearCommandIntentIdentity(identity: CommandIntentIdentity | null | undefined, storage: CommandIntentStorage | null = getDefaultStorage()): void {
  if (!identity?.storageKey) return;
  memoryFallback.delete(identity.storageKey);
  try {
    storage?.removeItem(identity.storageKey);
  } catch {
    // A storage cleanup failure must not alter the authoritative command result.
  }
}
