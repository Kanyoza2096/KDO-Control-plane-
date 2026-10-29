/**
 * Evidence classification for consequential executions.
 *
 * IMPORTANT: accepted/completed are lifecycle states, not proof that an
 * external side effect occurred. Provider receipt and authoritative
 * verification remain separate evidence classes.
 */
export type ExecutionEvidenceState =
  | 'UNAVAILABLE'
  | 'RECEIPT_OBSERVED'
  | 'VERIFICATION_OBSERVED'
  | 'VERIFIED'
  | 'FAILED'
  | 'UNCERTAIN';

export interface ExecutionEvidenceSummary {
  state: ExecutionEvidenceState;
  providerReceiptPresent: boolean;
  verificationConfirmed: boolean;
  verificationEvidencePresent: boolean;
  detail: string;
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' ? value as Record<string, unknown> : null;
}

function nonEmpty(value: unknown): boolean {
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'string') return value.trim().length > 0;
  return value !== null && value !== undefined;
}

/**
 * Provider receipt must be explicitly returned by the authoritative backend;
 * transaction completion alone never manufactures one.
 */
export function hasProviderReceipt(value: unknown): boolean {
  const root = record(value);
  if (!root) return false;
  const candidates = [
    root.providerReceipt,
    root.provider_receipt,
    root.receipt,
    root.providerReceiptId,
    root.provider_receipt_id,
    root.receiptId,
    root.receipt_id,
  ];
  return candidates.some(nonEmpty);
}

export function hasVerificationEvidence(value: unknown): boolean {
  const root = record(value);
  if (!root) return false;
  const verification = record(root.verification);
  if (!verification) return false;
  return nonEmpty(verification.evidence) || nonEmpty(verification.evidenceFingerprint) || nonEmpty(verification.evidence_fingerprint);
}

export function classifyExecutionEvidence(value: unknown): ExecutionEvidenceSummary {
  const root = record(value);
  if (!root) return { state: 'UNAVAILABLE', providerReceiptPresent: false, verificationConfirmed: false, verificationEvidencePresent: false, detail: 'Authoritative execution evidence is unavailable.' };
  const verification = record(root.verification);
  const verificationOutcome = String(verification?.outcome ?? '').toLowerCase();
  const verificationConfirmed = verificationOutcome === 'confirmed' || root.verified === true;
  const verificationEvidencePresent = hasVerificationEvidence(root);
  const providerReceiptPresent = hasProviderReceipt(root);
  const phase = String(root.phase ?? root.status ?? '').toLowerCase();

  if (phase === 'failed' || phase === 'cancelled') {
    return { state: 'FAILED', providerReceiptPresent, verificationConfirmed, verificationEvidencePresent, detail: `Authoritative execution lifecycle is ${phase}.` };
  }
  if (verificationConfirmed && verificationEvidencePresent && providerReceiptPresent) {
    return { state: 'VERIFIED', providerReceiptPresent, verificationConfirmed, verificationEvidencePresent, detail: 'Provider receipt and authoritative verification evidence are both present.' };
  }
  if (verificationConfirmed && verificationEvidencePresent) {
    return { state: 'VERIFICATION_OBSERVED', providerReceiptPresent, verificationConfirmed, verificationEvidencePresent, detail: 'Verification evidence is present, but a provider receipt is not exposed by the authoritative response.' };
  }
  if (providerReceiptPresent) {
    return { state: 'RECEIPT_OBSERVED', providerReceiptPresent, verificationConfirmed, verificationEvidencePresent, detail: 'Provider receipt is present; authoritative verification is not yet proven.' };
  }
  if (phase === 'completed') {
    return { state: 'UNCERTAIN', providerReceiptPresent, verificationConfirmed, verificationEvidencePresent, detail: 'Execution reached completed lifecycle state, but receipt and verification evidence are not both present.' };
  }
  return { state: 'UNAVAILABLE', providerReceiptPresent, verificationConfirmed, verificationEvidencePresent, detail: 'Receipt and verification evidence are not yet available.' };
}
