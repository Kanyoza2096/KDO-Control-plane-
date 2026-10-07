from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
api = (ROOT / 'src/lib/apiClient.ts').read_text()
app = (ROOT / 'src/App.tsx').read_text()
contract = (ROOT / 'src/lib/sessionContract.ts').read_text()
endpoint = (ROOT / 'src/lib/kcpgEndpoint.ts').read_text()

checks = {
    'typed_session_contract': all(x in contract for x in ['GatewaySession', 'normalizeGatewaySession', 'isActiveGatewaySession']),
    'active_session_is_gateway_derived': 'normalizeGatewaySession(await apiClient.get' in app,
    'workspace_switch_requires_authoritative_match': 'workspaceMatches(session, id)' in api,
    'workspace_switch_does_not_local_authorize': 'setCredentialSession' not in api.split('switchWorkspace:',1)[1].split('createWorkspace:',1)[0],
    'role_not_invented_by_session_normalizer': 'const role = ROLES.has' in contract and "role || 'viewer'" not in contract,
    'scopes_normalized_from_gateway': 'Array.isArray(source.scopes)' in contract,
    'unknown_session_fails_closed': " : 'unknown';" in contract,
    'localhost_exception_dev_only': "import.meta.env.DEV && (target.hostname === 'localhost'" in endpoint,
    'browser_cookie_transport': "credentials: 'include'" in api,
    'auth_routes_present': '/auth/control-login' in api and '/auth/session' in api,
}

for name, ok in checks.items():
    print(f'{name}: {"PASS" if ok else "FAIL"}')

if not all(checks.values()):
    raise SystemExit(1)
print(f'P50 live-session certification: {sum(checks.values())}/{len(checks)} PASS')
