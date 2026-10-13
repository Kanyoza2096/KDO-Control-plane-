import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const override = process.env.KDO_BACKEND_ROUTE_MANIFEST ? path.resolve(root, process.env.KDO_BACKEND_ROUTE_MANIFEST) : null;
const snapshot = path.join(root, 'src/contracts/backend-route-manifest.v1.json');
const manifestPath = override && fs.existsSync(override) ? override : snapshot;
if (!fs.existsSync(manifestPath)) {
  console.error('Backend route manifest unavailable. Set KDO_BACKEND_ROUTE_MANIFEST or add src/contracts/backend-route-manifest.v1.json; refusing to compare frontend routes to a frontend-generated manifest.');
  process.exit(2);
}
const backend = JSON.parse(fs.readFileSync(manifestPath, 'utf8')).routes ?? [];
const frontendManifest = JSON.parse(fs.readFileSync(path.join(root, 'src/contracts/route-manifest.v1.json'), 'utf8'));
const frontend = frontendManifest.routes ?? [];
const nativePrefixes = frontendManifest.gatewayNativePrefixes ?? ['/auth', '/commands', '/control-plane', '/command-center', '/director', '/jobs', '/proxy'];
const normalized = (p) => p.replace(/^\\/api\\/v1/, '');
const shape = (p) => p.replace(/\\{[^}]+\\}/g, '{}');
const backendExact = new Set(backend.map((r) => r.method + ' ' + normalized(r.path)));
const backendShape = new Set(backend.map((r) => r.method + ' ' + shape(normalized(r.path))));
const failures = [], warnings = [];
for (const route of frontend) {
  if (nativePrefixes.some((prefix) => route.path === prefix || route.path.startsWith(prefix + '/'))) continue;
  if (backendExact.has(route.method + ' ' + route.path) || backendExact.has('GET ' + route.path)) continue;
  if (backendShape.has(route.method + ' ' + shape(route.path))) { warnings.push({ type: 'parameter-name-difference', method: route.method, path: route.path }); continue; }
  failures.push({ type: 'frontend-route-with-no-backend', method: route.method, path: route.path });
}
const report = { schema: 'KDORouteDriftReport/v1', backendManifest: path.relative(root, manifestPath), backendCount: backend.length, frontendCount: frontend.length, failures, warnings };
fs.writeFileSync(path.join(root, 'PHASE67_ROUTE_DRIFT_REPORT.json'), JSON.stringify(report, null, 2) + '\\n');
console.log('backend=' + backend.length + ' frontend=' + frontend.length + ' failures=' + failures.length + ' warnings=' + warnings.length);
if (failures.length) { console.error(JSON.stringify(failures, null, 2)); process.exit(2); }
