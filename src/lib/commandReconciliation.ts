export type ReconciliationState = 'NOT_STARTED' | 'PENDING' | 'VERIFIED' | 'FAILED' | 'UNCERTAIN';

export interface ReconciliationEvidence {
  transactionId?: string;
  correlationId?: string;
  expectedEvent?: string;
  observedEvent?: string;
  backendStatus?: string;
  observedAt?: string;
  detail?: string;
}

export interface ReconciliationResult {
  state: ReconciliationState;
  authoritative: boolean;
  evidence: ReconciliationEvidence;
}

/** Never infer completion from HTTP 2xx alone. */
export function reconcileCommand(input: {
  dispatchAccepted: boolean;
  backendVerified?: boolean;
  backendFailed?: boolean;
  expectedEvent?: string;
  observedEvent?: string;
  transactionId?: string;
  correlationId?: string;
  detail?: string;
}): ReconciliationResult {
  const evidence: ReconciliationEvidence = {
    transactionId: input.transactionId,
    correlationId: input.correlationId,
    expectedEvent: input.expectedEvent,
    observedEvent: input.observedEvent,
    observedAt: new Date().toISOString(),
    detail: input.detail,
  };
  if (input.backendFailed) return { state: 'FAILED', authoritative: true, evidence };
  if (input.backendVerified) return { state: 'VERIFIED', authoritative: true, evidence };
  if (!input.dispatchAccepted) return { state: 'FAILED', authoritative: true, evidence };
  if (input.expectedEvent && input.observedEvent === input.expectedEvent) {
    return { state: 'VERIFIED', authoritative: true, evidence };
  }
  return { state: 'PENDING', authoritative: false, evidence };
}


export interface TransactionPollOptions {
  timeoutMs?: number;
  intervalMs?: number;
  signal?: AbortSignal;
}

/** Polls the authoritative KCPG transaction endpoint; HTTP acceptance is never completion. */
export async function reconcileAuthoritativeTransaction<T extends { phase?: string; verification?: { outcome?: string; evidence?: unknown[] } }>(
  fetchTransaction: () => Promise<T>,
  options: TransactionPollOptions = {},
): Promise<{ state: ReconciliationState; authoritative: boolean; transaction?: T; evidence: ReconciliationEvidence }> {
  const timeoutMs = Math.max(0, options.timeoutMs ?? 12_000);
  const intervalMs = Math.max(100, options.intervalMs ?? 750);
  const deadline = Date.now() + timeoutMs;
  let last: T | undefined;

  while (true) {
    if (options.signal?.aborted) {
      return { state: 'UNCERTAIN', authoritative: false, transaction: last, evidence: { detail: 'Reconciliation aborted before authoritative terminal state.' } };
    }
    try {
      last = await fetchTransaction();
      const phase = String(last?.phase || '').toLowerCase();
      const verificationEvidence = Array.isArray(last?.verification?.evidence) ? last.verification.evidence.filter(Boolean) : [];
      if (last?.verification?.outcome === 'confirmed' && verificationEvidence.length > 0) {
        return { state: 'VERIFIED', authoritative: true, transaction: last, evidence: { backendStatus: phase, detail: 'Authoritative KCPG transaction supplied explicit verification evidence.' } };
      }
      if (phase === 'completed') {
        return { state: 'UNCERTAIN', authoritative: false, transaction: last, evidence: { backendStatus: phase, detail: 'Authoritative KCPG transaction completed, but explicit verification evidence is missing.' } };
      }
      if (phase === 'failed' || phase === 'cancelled') {
        return { state: 'FAILED', authoritative: true, transaction: last, evidence: { backendStatus: phase, detail: 'Authoritative KCPG transaction reached a failed terminal state.' } };
      }
    } catch (error) {
      if (Date.now() >= deadline) {
        return { state: 'UNCERTAIN', authoritative: false, transaction: last, evidence: { backendStatus: last?.phase, detail: error instanceof Error ? error.message : 'Transaction reconciliation request failed.' } };
      }
    }
    if (Date.now() >= deadline) {
      return { state: 'UNCERTAIN', authoritative: false, transaction: last, evidence: { backendStatus: last?.phase, detail: 'Reconciliation deadline elapsed without authoritative terminal state.' } };
    }
    await new Promise<void>((resolve) => setTimeout(resolve, Math.min(intervalMs, Math.max(0, deadline - Date.now()))));
  }
}
