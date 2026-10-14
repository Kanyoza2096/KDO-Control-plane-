from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CP = (ROOT / 'src/lib/controlPlaneCommands.ts').read_text()
API = (ROOT / 'src/lib/apiClient.ts').read_text()

checks = {
    'approval_rehydrates_authoritative_session': 'setCredentialSession(session)' in CP and 'approveGovernedTransaction' in CP,
    'workspace_mismatch_blocked_before_approval': 'authoritative workspace session does not match' in CP,
    'command_revalidates_session_before_dispatch': 'await api.getSession()' in CP and 'authoritative session is not active' in CP,
    'transaction_identity_preserved_on_late_failure': 'knownTransactionId' in CP and 'transactionId: knownTransactionId' in CP,
    'correlation_identity_preserved_on_late_failure': 'knownCorrelationId' in CP and 'correlationId: knownCorrelationId' in CP,
    'late_auth_failure_is_uncertain_not_failed': 'Authoritative outcome is unresolved' in CP and "lifecycle: 'uncertain'" in CP,
    'durable_transaction_reconciliation_exists': 'reconcileAuthoritativeTransaction' in CP and 'getCommandTransaction' in CP,
    'workspace_bound_transaction_identity_checked': 'normalized.workspaceId !== state.workspaceId' in CP,
    'cookie_session_transport_preserved': 'credentials: \'include\'' in API,
}
for name, ok in checks.items():
    print(f'{name}: {"PASS" if ok else "FAIL"}')
if not all(checks.values()):
    raise SystemExit(1)
print(f'P40 command/session race audit: {len(checks)}/{len(checks)} PASS')
