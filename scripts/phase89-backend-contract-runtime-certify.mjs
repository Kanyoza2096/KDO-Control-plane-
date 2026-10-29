import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const pkg = JSON.parse(read('package.json'));
const lock = JSON.parse(read('package-lock.json'));
const meta = JSON.parse(read('metadata.json'));
const api = read('src/lib/apiClient.ts');
const situation = read('src/pages/SystemSituation/index.tsx');
const release = read('scripts/release-certification.mjs');
const checks = [
  ['package, lockfile and metadata versions are aligned', /^\d+\.\d+\.\d+$/.test(pkg.version) && lock.version === pkg.version && lock.packages?.['']?.version === pkg.version && meta.version === pkg.version],
  ['canonical read-model client maps to /command-center/read-model', /getCommandCenterReadModel:\s*\(\)\s*=>\s*request\('\/command-center\/read-model'\)/.test(api)],
  ['deep-health client maps to /health/deep', /getDeepHealth:\s*\(\)\s*=>\s*request\('\/health\/deep'\)/.test(api)],
  ['topology client maps to /topology', /getSystemTopology:\s*\(\)\s*=>\s*request\('\/topology'\)/.test(api)],
  ['requests preserve correlation and control-plane identity headers', /'X-Correlation-ID':\s*cid/.test(api) && /'X-Control-Plane':\s*'kdo'/.test(api)],
  ['workspace context is propagated on non-switch requests', /X-Workspace-ID/.test(api) && /!isWorkspaceSwitch/.test(api)],
  ['non-2xx responses are surfaced as ApiError, not data success', /if \(!response\.ok\)[\s\S]*?throw new ApiError/.test(api)],
  ['204 response is explicitly handled without inventing a payload', /response\.status === 204[\s\S]*?return undefined as T/.test(api)],
  ['JSON response is recorded before being returned to callers', /const payload = await response\.json\(\)[\s\S]*?recordBackendPayload[\s\S]*?return payload/.test(api)],
  ['situation queries read-model, topology and health independently', /Promise\.allSettled\(\[api\.getCommandCenterReadModel\(\), api\.getSystemTopology\(\), api\.getDeepHealth\(\)\]\)/.test(situation)],
  ['source receipt is not represented as proof of backend health', situation.includes('it does not certify service health, topology completeness, or command readiness')],
  ['unrecognized topology shape remains explicitly unknown', situation.includes('Node collection not recognized') && situation.includes('will not fabricate a topology count')],
  ['Phase 89 is wired into release certification', pkg.scripts?.['test:p89'] === 'node scripts/phase89-backend-contract-runtime-certify.mjs' && release.includes("'test:p89'")],
];
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P89 BACKEND CONTRACT / RUNTIME CERTIFICATION: PASS (${checks.length} static checks)`);

// Optional, read-only live probes. The project archive does not contain the KCPG
// gateway backend, so route registration cannot be asserted from frontend files alone.
// Configure KDO_LIVE_KCPG_BASE only in a trusted environment to probe the deployed gateway.
const base = (process.env.KDO_LIVE_KCPG_BASE || '').replace(/\/+$/, '');
if (!base) {
  console.log('LIVE KCPG ROUTE PROBE: SKIPPED (KDO_LIVE_KCPG_BASE is not configured).');
  console.log('BACKEND ROUTE REGISTRATION: NOT VERIFIED (gateway backend source is not present in this project tree).');
  console.log('No live-backend availability, schema compatibility, or production-build claim is made.');
} else {
  const parsed = new URL(base);
  assert.ok(['http:', 'https:'].includes(parsed.protocol), 'KDO_LIVE_KCPG_BASE must use HTTP(S)');
  const headers = {
    Accept: 'application/json',
    'X-Control-Plane': 'kdo',
    'X-Correlation-ID': `p89-readonly-${Date.now()}`,
  };
  if (process.env.KDO_LIVE_KCPG_COOKIE) headers.Cookie = process.env.KDO_LIVE_KCPG_COOKIE;
  if (process.env.KDO_LIVE_KCPG_WORKSPACE) headers['X-Workspace-ID'] = process.env.KDO_LIVE_KCPG_WORKSPACE;
  const endpoints = ['/command-center/read-model', '/topology', '/health/deep'];
  const results = await Promise.all(endpoints.map(async (endpoint) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`${base}${endpoint}`, { method: 'GET', headers, signal: controller.signal, redirect: 'error' });
      const contentType = response.headers.get('content-type') || '';
      const bodyText = await response.text();
      let body = null;
      if (contentType.includes('application/json')) {
        try { body = JSON.parse(bodyText); } catch { body = '__invalid_json__'; }
      }
      return { endpoint, status: response.status, contentType, bodyKind: body === '__invalid_json__' ? 'invalid-json' : Array.isArray(body) ? 'array' : body && typeof body === 'object' ? 'object' : body === null ? 'non-json-or-empty' : typeof body };
    } catch (error) {
      return { endpoint, error: error instanceof Error ? error.name + ': ' + error.message : String(error) };
    } finally { clearTimeout(timer); }
  }));
  console.log('LIVE READ-ONLY KCPG PROBE:', JSON.stringify({ origin: parsed.origin, results }, null, 2));
  const failures = results.filter((r) => r.error || ![200, 401, 403, 404, 405, 429, 500, 502, 503, 504].includes(r.status));
  if (failures.length) process.exitCode = 1;
  if (results.some((r) => r.status === 200 && (!r.contentType.includes('application/json') || r.bodyKind !== 'object' && r.bodyKind !== 'array'))) {
    console.error('A route returned HTTP 200 without a recognized JSON object/array.');
    process.exitCode = 1;
  }
  if (results.some((r) => r.status === 404 || r.status === 405)) {
    console.error('At least one expected route is not available at the configured base path. Check gateway route prefix and registration.');
    process.exitCode = 1;
  }
  if (!process.exitCode) console.log('LIVE PROBE: transport/status and JSON-shape checks passed; business schema semantics remain unverified.');
}
