export type ConnectivityState =
  | 'online'
  | 'degraded'
  | 'offline'
  | 'reconnecting';

export type DataFreshness = 'live' | 'recent' | 'stale' | 'unknown';

export type OperationOutcome =
  | 'pending'
  | 'acknowledged'
  | 'verified'
  | 'failed'
  | 'uncertain';

export interface RecoverySnapshot {
  connectivity: ConnectivityState;
  lastSuccessfulSyncAt: number | null;
  lastReceivedSequence: number | null;
  freshness: DataFreshness;
}

export interface PendingOperation {
  id: string;
  createdAt: number;
  operationType: string;
  correlationId: string;
  outcome: OperationOutcome;
}

const MAX_PENDING_OPERATIONS = 100;

export function deriveFreshness(
  lastSuccessfulSyncAt: number | null,
  now = Date.now(),
): DataFreshness {
  if (lastSuccessfulSyncAt === null || !Number.isFinite(lastSuccessfulSyncAt)) {
    return 'unknown';
  }

  const age = Math.max(0, now - lastSuccessfulSyncAt);

  if (age <= 5_000) return 'live';
  if (age <= 30_000) return 'recent';
  return 'stale';
}

export function createPendingOperation(
  operationType: string,
  correlationId: string,
  now = Date.now(),
): PendingOperation | null {
  const type = operationType.trim().slice(0, 100);
  const correlation = correlationId.trim().slice(0, 128);

  if (!type || !correlation) return null;

  return {
    id: `${correlation}:${now}`,
    createdAt: now,
    operationType: type,
    correlationId: correlation,
    outcome: 'pending',
  };
}

export function boundedPendingOperations(
  operations: readonly PendingOperation[],
): PendingOperation[] {
  return operations
    .filter(
      (operation) =>
        Boolean(operation.id) &&
        Boolean(operation.operationType) &&
        Boolean(operation.correlationId),
    )
    .slice(-MAX_PENDING_OPERATIONS);
}

export function isTruthSafeToDisplay(
  connectivity: ConnectivityState,
  freshness: DataFreshness,
): boolean {
  return connectivity === 'online' && freshness === 'live';
}

export function canRetryOutcome(outcome: OperationOutcome): boolean {
  return outcome === 'failed' || outcome === 'uncertain';
}
