from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
login = (ROOT / 'src/pages/Auth/LoginPage.tsx').read_text()
app = (ROOT / 'src/App.tsx').read_text()

checks = {
    'login_uses_gateway_control_login': '/auth/control-login' in login,
    'login_has_no_supabase_signin': 'signInForGateway' not in login,
    'login_has_no_credential_token_exchange': 'credential:' not in login and 'accessToken' not in login,
    'app_session_has_no_token_projection': 'token?: string' not in app,
}

# Security-sensitive browser token persistence/exchange patterns across source.
source = '\n'.join(p.read_text(errors='ignore') for p in (ROOT / 'src').rglob('*.ts*'))
checks['no_gateway_credential_exchange'] = not bool(re.search(r"/auth/session[^\n]*credential\s*:", source, re.I))
checks['no_access_token_storage'] = not bool(re.search(r"localStorage\.(?:setItem|getItem)\(\s*[^)]*(?:access|refresh|gateway).*token", source, re.I))

failed = [k for k,v in checks.items() if not v]
print(f'P36 checks: {len(checks)-len(failed)}/{len(checks)} PASS')
if failed:
    print('FAILED:', ', '.join(failed))
    raise SystemExit(1)
