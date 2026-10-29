from pathlib import Path
root=Path(__file__).resolve().parent
app=(root/'src/App.tsx').read_text()
api=(root/'src/lib/apiClient.ts').read_text()
checks={
 'periodic_authoritative_session_refresh': 'setInterval(() => void refreshAuthoritativeSession(), 60_000)' in app,
 'visibility_refresh': 'document.addEventListener(\'visibilitychange\', onVisibility)' in app,
 'focus_refresh': 'window.addEventListener(\'focus\', onFocus)' in app,
 'role_scope_workspace_rehydrated': 'scopes: active ? (session.scopes || [])' in app and 'workspaceId: active ? session.workspaceId : undefined' in app,
 'inactive_session_clears_context': "status: active ? 'active' : (session.status === 'revoked' ? 'revoked' : 'expired')" in app,
 'central_401_cleanup': 'useStore.getState().setCredentialSession({ status: \'expired\', scopes: [] })' in api,
 'no_local_privilege_upgrade': "role: active ? session.role : 'viewer'" in app,
}
for k,v in checks.items(): print(f'{k}: {"PASS" if v else "FAIL"}')
raise SystemExit(0 if all(checks.values()) else 1)
