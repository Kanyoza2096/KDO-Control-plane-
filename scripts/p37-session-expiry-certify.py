from pathlib import Path
root=Path(__file__).resolve().parents[1]
api=(root/'src/lib/apiClient.ts').read_text()
nav=(root/'src/components/layout/Navbar.tsx').read_text()
app=(root/'src/App.tsx').read_text()
checks={
 '401_clears_projector': "response.status === 401" in api and "setCredentialSession({ status: 'expired', scopes: [] })" in api,
 '403_does_not_auto_logout': "response.status === 403" not in api or "setCredentialSession" not in api.split("response.status === 403",1)[-1][:300],
 'logout_uses_authoritative_revoke': "api.revokeSession()" in nav,
 'inactive_session_clears_context': "setCredentialSession({ status: gateway.status === 'revoked' ? 'revoked' : 'expired', scopes: [] })" in app,
 'no_direct_nav_auth_delete': "apiClient.delete('/auth/session')" not in nav,
}
for k,v in checks.items(): print(f"{k}: {'PASS' if v else 'FAIL'}")
assert all(checks.values())
print('P37 session-expiry certification: PASS')
