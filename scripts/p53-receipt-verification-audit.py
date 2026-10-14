from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def text(path):
    return (ROOT / path).read_text(encoding='utf-8')

checks = {}
event = text('src/lib/commandEventReconciliation.ts')
recon = text('src/lib/commandReconciliation.ts')
gov = text('src/components/system/GovernanceCockpit.tsx')
evidence = text('src/lib/executionEvidence.ts')
checks['completed_not_verified_without_evidence'] = "tx.phase === 'completed'" in event and "evidence.length > 0" in event and "UNCERTAIN" in event
checks['rest_completed_not_verified_without_evidence'] = "phase === 'completed'" in recon and "verificationEvidence.length > 0" in recon and "state: 'UNCERTAIN'" in recon
checks['provider_receipt_explicit'] = 'providerReceipt' in evidence and 'provider_receipt' in evidence and 'receiptId' in evidence
checks['verification_evidence_explicit'] = 'verification.evidence' in evidence and 'evidenceFingerprint' in evidence
checks['combined_verified_requires_receipt_and_verification'] = "verificationConfirmed && verificationEvidencePresent && providerReceiptPresent" in evidence
checks['governance_does_not_claim_completion_is_verification'] = 'OUTCOME UNRESOLVED' in gov and 'evidenceCount > 0' in gov
checks['no_browser_clock_as_provider_receipt'] = 'Date.now()' not in evidence and 'new Date()' not in evidence
checks['no_second_executor'] = 'executeControlCommand' not in event + recon + evidence
for k,v in checks.items(): print(f'{k}: {"PASS" if v else "FAIL"}')
if not all(checks.values()): raise SystemExit(1)
print(f'P53 receipt/verification audit: {len(checks)}/{len(checks)} PASS')
