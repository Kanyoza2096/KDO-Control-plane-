import type { KCPGEventEnvelope } from './kcpgDomainContracts';
import { normalizeCommandTransaction, isTerminalCommandPhase, type KCPGCommandTransaction } from './kcpgDomainContracts';

export type EventReconciliation = {
  state: 'VERIFIED' | 'FAILED' | 'UNCERTAIN';
  transaction?: KCPGCommandTransaction;
  detail: string;
};

type Pending = {
  commandId: string;
  transactionId?: string;
  correlationId?: string;
  workspaceId?: string;
  resolve: (result: EventReconciliation) => void;
  timer: ReturnType<typeof setTimeout>;
};

const pending = new Set<Pending>();
const recent = new Map<string, { at: number; result: EventReconciliation }>();
const RECENT_TTL_MS = 30_000;

function recordKey(commandId: string, transactionId?: string, correlationId?: string) {
  return `${commandId}|${transactionId || ''}|${correlationId || ''}`;
}

function extractTransaction(event: KCPGEventEnvelope<unknown>): KCPGCommandTransaction | null {
  const data = event.data as Record<string, unknown> | null;
  if (!data || typeof data !== 'object') return null;
  return normalizeCommandTransaction(
    data.transaction || data.command_transaction || data.result || data,
  );
}

function terminalFromTransaction(tx: KCPGCommandTransaction): EventReconciliation | null {
  const evidence = Array.isArray(tx.verification?.evidence) ? tx.verification.evidence.filter(Boolean) : [];
  if (tx.verification?.outcome === 'confirmed' && evidence.length > 0) {
    return { state: 'VERIFIED', transaction: tx, detail: 'Authoritative command.result supplied explicit verification with evidence.' };
  }
  if (tx.phase === 'completed') {
    return { state: 'UNCERTAIN', transaction: tx, detail: 'Authoritative command.result reached completed lifecycle, but explicit verification evidence is missing.' };
  }
  if (tx.phase === 'failed' || tx.phase === 'cancelled') {
    return { state: 'FAILED', transaction: tx, detail: `Authoritative command.result reported ${tx.phase}.` };
  }
  return null;
}

export function observeCommandResult(event: KCPGEventEnvelope<unknown>): void {
  if (event.type !== 'command.result') return;
  const tx = extractTransaction(event);
  const data = event.data as Record<string, unknown> | null;
  const commandId = tx?.commandId || (typeof data?.command === 'string' ? data.command : undefined);
  if (!commandId) return;

  const result = tx ? terminalFromTransaction(tx) : null;
  if (!result) return;

  const transactionId = tx?.transactionId || event.transactionId;
  const correlationId = tx?.correlationId || event.correlationId;
  recent.set(recordKey(commandId, transactionId, correlationId), { at: Date.now(), result });

  for (const item of Array.from(pending)) {
    if (item.commandId !== commandId) continue;
    if (item.workspaceId && tx?.workspaceId !== item.workspaceId) continue;
    if (item.transactionId && transactionId !== item.transactionId) continue;
    if (item.correlationId && correlationId !== item.correlationId) continue;
    if (item.transactionId && !transactionId) continue;
    if (item.correlationId && !correlationId) continue;
    pending.delete(item);
    clearTimeout(item.timer);
    item.resolve(result);
  }
}

export function awaitCommandResult(input: {
  commandId: string;
  transactionId?: string;
  correlationId?: string;
  workspaceId?: string;
  timeoutMs?: number;
}): Promise<EventReconciliation> {
  const timeoutMs = Math.max(0, input.timeoutMs ?? 12_000);
  const now = Date.now();
  for (const [key, value] of recent) {
    if (now - value.at > RECENT_TTL_MS) recent.delete(key);
    else if (key === recordKey(input.commandId, input.transactionId, input.correlationId)) return Promise.resolve(value.result);
  }
  if (timeoutMs === 0) return Promise.resolve({ state: 'UNCERTAIN', detail: 'Realtime reconciliation window elapsed.' });

  return new Promise((resolve) => {
    const item: Pending = {
      ...input,
      resolve,
      timer: setTimeout(() => {
        pending.delete(item);
        resolve({ state: 'UNCERTAIN', detail: 'Realtime command.result window elapsed; REST transaction reconciliation remains the recovery path.' });
      }, timeoutMs),
    };
    pending.add(item);
  });
}

export function resetCommandEventReconciliation(): void {
  for (const item of pending) {
    clearTimeout(item.timer);
    item.resolve({ state: 'UNCERTAIN', detail: 'Realtime reconciliation was reset; REST transaction reconciliation remains the recovery path.' });
  }
  pending.clear();
  recent.clear();
}
