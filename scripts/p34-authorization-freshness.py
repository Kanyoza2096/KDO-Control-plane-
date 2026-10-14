from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CP = ROOT / "src/lib/controlPlaneCommands.ts"
STORE = ROOT / "src/store/useStore.ts"
API = ROOT / "src/lib/apiClient.ts"

cp = CP.read_text()
store = STORE.read_text()
api = API.read_text()
checks = {
    "fresh_session_revalidation": "session = await api.getSession()" in cp,
    "inactive_session_blocks": "authoritative session is not active" in cp,
    "session_hydrates_projector": "setCredentialSession(session)" in cp,
    "workspace_revalidated": "authoritative session workspace could not be established" in cp,
    "security_context_not_persisted": "partialize: () => ({})" in store,
    "legacy_security_storage_removed": "control-center-storage" in store and "clearLegacyAuthStorage" in store,
    "cookie_credentials": "credentials: 'include'" in api,
    "idempotency_key": "Idempotency-Key" in api,
}
for k,v in checks.items():
    print(f"{k}: {'PASS' if v else 'FAIL'}")
if not all(checks.values()):
    raise SystemExit(1)
print(f"P34 authorization freshness: {sum(checks.values())}/{len(checks)} PASS")
