from pathlib import Path
import json
import re

root = Path(__file__).resolve().parents[1]
checks = {}

store = (root/'src/store/useStore.ts').read_text()
settings = (root/'src/pages/Settings/index.tsx').read_text()
security = (root/'src/pages/Settings/SecurityConnectionPanel.tsx').read_text()
api = (root/'src/lib/apiClient.ts').read_text()
endpoint = (root/'src/lib/kcpgEndpoint.ts').read_text()
readiness = (root/'src/lib/liveIntegrationReadiness.ts').read_text()

checks['endpoint_mutator_removed'] = 'setConnectionParams:' not in store and 'setConnectionParams' not in settings and 'setConnectionParams' not in security
checks['endpoint_local_storage_removed'] = "localStorage.setItem(\'ws_endpoint\'" not in settings + security and "localStorage.setItem(\'rest_endpoint\'" not in settings + security
checks['settings_endpoint_read_only'] = settings.count('readOnly') >= 2 and security.count('readOnly') >= 2
checks['gateway_endpoint_policy_present'] = 'isAllowedKCPGUrl' in endpoint and 'Never permit the browser to bypass KCPG' in endpoint
checks['credentials_cookie_transport'] = "credentials: 'include'" in api
checks['live_readiness_contract'] = 'READY_FOR_LIVE_CERTIFICATION' in readiness and 'browser time' in readiness
checks['live_readiness_fail_closed'] = "blocking.length ? 'BLOCKED'" in readiness
checks['required_boundaries_documented'] = all(x in (root/'docs/KDO-P49-Live-Integration-Readiness.md').read_text() for x in ['KCPG boundary','Action Kernel execution','provider execution/receipt','reconciliation'])
checks['no_browser_private_backend_token'] = not bool(re.search(r'VITE_(?:MASTER_API_TOKEN|PYTHON_SERVICE_TOKEN|REMOTE_BACKEND_CREDENTIAL)', api + endpoint + store))
checks['workspace_still_authoritative'] = 'api.switchWorkspace' in settings and 'api.switchWorkspace' in security

report = {'phase':'P49','name':'Live Integration Readiness','checks':checks,'pages_scanned':len(list((root/'src/pages').rglob('*.tsx')))}
(root/'docs/KDO-P49-Live-Integration-Readiness.json').write_text(json.dumps(report, indent=2))
for k,v in checks.items(): print(f"{k}: {'PASS' if v else 'FAIL'}")
failed=[k for k,v in checks.items() if not v]
if failed: raise SystemExit(1)
print(f"P49 live integration readiness audit: {sum(checks.values())}/{len(checks)} PASS")
print(f"pages_scanned: {report['pages_scanned']}")
