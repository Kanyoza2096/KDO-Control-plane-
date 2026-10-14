from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
api = (ROOT / 'src/lib/apiClient.ts').read_text()
iso = (ROOT / 'src/lib/workspaceIsolation.ts').read_text()
login = (ROOT / 'src/pages/Auth/LoginPage.tsx').read_text()
files = list((ROOT / 'src/pages').rglob('*.tsx'))

checks = {}
checks['workspace_guard_exists'] = 'authorizeWorkspaceContext' in iso and 'WORKSPACE_MISMATCH' in iso
checks['login_has_no_workspace_authority'] = 'workspaceId' not in login and 'workspace_id' not in login
checks['login_api_has_no_workspace_argument'] = 'login: (email: string, password: string)' in api and 'login: (email: string, password: string, workspaceId' not in api
checks['outbox_requires_matching_session_workspace'] = 'requireWorkspaceContext(useStore.getState(), workspaceId)' in api
checks['approval_requires_matching_session_workspace'] = 'const activeWorkspaceId = requireWorkspaceContext(useStore.getState(), workspaceId);' in api
checks['workspace_switch_reconfirms_session'] = 'workspaceMatches(session, id)' in api
checks['workspace_header_is_projected_not_authority'] = "headers['X-Workspace-ID'] = workspaceId" in api and 'switchWorkspace' in api
checks['no_login_workspace_payload'] = 'body: JSON.stringify({ email, password, workspaceId })' not in api
checks['pages_do_not_write_workspace_authority'] = not any(re.search(r'setWorkspaceId\s*\(', p.read_text(), re.I) for p in files)
checks['page_count'] = len(files) >= 200
for k,v in checks.items(): print(f'{k}: {"PASS" if v else "FAIL"}')
print(f'pages_scanned: {len(files)}')
raise SystemExit(0 if all(checks.values()) else 1)
