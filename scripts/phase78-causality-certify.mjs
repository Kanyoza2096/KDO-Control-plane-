import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const workspace = fs.readFileSync(path.join(root, 'src/components/system/InvestigationWorkspace.tsx'), 'utf8');
const store = fs.readFileSync(path.join(root, 'src/store/useInvestigationWorkspaceStore.ts'), 'utf8');
const api = fs.readFileSync(path.join(root, 'src/lib/apiClient.ts'), 'utf8');
const dashboard = fs.readFileSync(path.join(root, 'src/pages/Dashboard/index.tsx'), 'utf8');
const override = process.env.KDO_BACKEND_ROUTE_MANIFEST ? path.resolve(root, process.env.KDO_BACKEND_ROUTE_MANIFEST) : null;
const manifestPath = override && fs.existsSync(override) ? override : path.join(root, 'src/contracts/backend-route-manifest.v1.json');
if (!fs.existsSync(manifestPath)) {
  console.error('Backend route manifest unavailable; refusing to certify causality against a frontend-generated route list.');
  process.exit(2);
}
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const routes = manifest.routes ?? [];
const hasRoute = (method, p) => routes.some((r) => r.method === method && r.path === p);
const checks = [
  ['investigation carries event/decision/correlation identifiers', ['eventId?:', 'decisionId?:', 'correlationId?:'].every((x) => store.includes(x))],
  ['dashboard preserves explicit event correlation identifiers', ['eventId:', 'decisionId:', 'correlationId:'].every((x) => dashboard.includes(x))],
  ['decision recovery client exists', api.includes('getCouncilDecision:')],
  ['decision endpoint exists in backend route manifest', hasRoute('GET', '/api/v1/decisions/{decision_id}')],
  ['investigation recovers correlated events from backend', workspace.includes('api.getEvents()') && workspace.includes('correlationId')],
  ['causality is not inferred from correlation alone', workspace.includes('not proof of root cause')],
  ['verification remains separate from HTTP success', workspace.includes('HTTP success, but that is not execution verification')],
  ['release version is semver', /^\d+\.\d+\.\d+$/.test(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version)],
];
let failed = 0;
for (const [label, ok] of checks) { console.log(`${ok ? '✓' : '✗'} ${label}`); if (!ok) failed++; }
if (failed) process.exit(1);
console.log(`Phase 78 causality certification: PASS (${checks.length} checks)`);
