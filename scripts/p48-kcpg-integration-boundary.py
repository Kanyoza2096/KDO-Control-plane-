#!/usr/bin/env python3
"""Static certification gate for the browser -> KCPG integration boundary."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'src'
API = (SRC / 'lib' / 'apiClient.ts').read_text()
STORE = (SRC / 'store' / 'useStore.ts').read_text()
ENDPOINT = (SRC / 'lib' / 'kcpgEndpoint.ts').read_text()
TRANSPORT = (SRC / 'lib' / 'kcpgTransport.ts').read_text()

checks = {}
checks['api_client_gateway_only'] = 'const defaultBase = KCPG_BASE;' in API and 'getBackendRestBase' not in API
checks['store_gateway_only'] = 'const defaultBase = getKCPGRestBase();' in STORE and 'getBackendRestBase' not in STORE
checks['backend_origin_not_allowed'] = 'target.origin === backendOrigin.origin' not in ENDPOINT
checks['browser_credentials_cookie'] = "credentials: 'include'" in API and "credentials: 'include'" in STORE
checks['correlation_id_present'] = 'X-Correlation-ID' in API
checks['workspace_context_propagated'] = 'X-Workspace-ID' in API
checks['idempotency_boundary_present'] = 'Idempotency-Key' in API
checks['auth_boundary_present'] = '/auth/control-login' in API and '/auth/session' in API
checks['socket_cookie_transport'] = 'withCredentials: true' in TRANSPORT
checks['socket_workspace_filter'] = 'normalized.workspaceId !== workspaceId' in TRANSPORT

# No browser-side configured private backend host may be treated as an allowed origin.
checks['python_backend_browser_route_removed'] = 'VITE_PYTHON_REST_BASE' not in ENDPOINT and 'getBackendRestBase' not in ENDPOINT

failed = [k for k,v in checks.items() if not v]
for k,v in checks.items():
    print(f"{k}: {'PASS' if v else 'FAIL'}")
print(f"summary: {len(checks)-len(failed)}/{len(checks)} PASS")
if failed:
    raise SystemExit(1)
