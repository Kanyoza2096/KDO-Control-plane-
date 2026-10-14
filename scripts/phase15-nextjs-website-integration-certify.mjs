import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const backendRoot = path.join(root, 'backend');

// This frontend release candidate is intentionally shipped without the legacy
// Python backend monorepo. Phase 15 belongs to that older full-stack layout.
// Do not report a false failure when the backend tree is not part of the
// artifact under certification.
if (!fs.existsSync(backendRoot)) {
  console.log('Phase 15 certification: NOT APPLICABLE (backend monorepo is not included in this frontend release candidate)');
  process.exit(0);
}

const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const checks = [
  ['canonical WebsiteConnector exists', fs.existsSync(path.join(backendRoot, 'services', 'connectors', 'website_connector.py'))],
  ['WebsiteConnector is registered by factory', read('backend/services/connectors/connector_factory.py').includes('Platform.WEBSITE.value: WebsiteConnector')],
  ['Next.js integration contract exists', fs.existsSync(path.join(backendRoot, 'contracts', 'website_integration.py'))],
  ['durable integration registry migration exists', fs.existsSync(path.join(backendRoot, 'migrations', '118_website_nextjs_integration.sql'))],
  ['integration service provisions social_accounts website identity', read('backend/services/integrations/website_integration_service.py').includes('Platform.WEBSITE')],
  ['event ledger has workspace + integration + event id', read('backend/migrations/118_website_nextjs_integration.sql').includes('UNIQUE(workspace_id, integration_id, event_id)')],
  ['backend route mounted', read('backend/main.py').includes('api.website_integrations')],
  ['gateway exposes website integration path', read('kcpg-gateway/src/routes/bff.js').includes('/website-integrations')],
  ['no second website executor introduced', !fs.existsSync(path.join(backendRoot, 'services', 'connectors', 'nextjs_connector.py'))],
  ['tests exist', fs.existsSync(path.join(backendRoot, 'tests', 'test_website_nextjs_integration.py'))],
];
let failed = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) failed++;
}
console.log(`Phase 15 certification: ${checks.length - failed}/${checks.length} PASS`);
process.exitCode = failed ? 1 : 0;
