import fs from 'node:fs';
import assert from 'node:assert/strict';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const api = read('src/lib/apiClient.ts');
const commands = read('src/lib/controlPlaneCommands.ts');
const txRecon = read('src/lib/commandReconciliation.ts');
const eventRecon = read('src/lib/commandEventReconciliation.ts');
const transport = read('src/lib/kcpgTransport.ts');
const pkg = JSON.parse(read('package.json'));
const checks = [
  ['session probe uses canonical KCPG auth session endpoint', /getSession:\s*\(\)\s*=>\s*request\('\/auth\/session'\)/.test(api)],
  ['live command registry is read from canonical commands endpoint', /getControlCommands:\s*\(\)\s*=>\s*request\('\/commands'\)/.test(api)],
  ['command dispatch uses governed endpoint and idempotency key', /request\(`\/commands\/\$\{encodeURIComponent\(commandId\)\}`/.test(api) && /'Idempotency-Key':\s*idempotencyKey/.test(api)],
  ['authoritative session is revalidated before dispatch', /api\.getSession\(\)/.test(commands) && /session\?\.status !== 'active'/.test(commands)],
  ['live registry must advertise command before dispatch', /api\.getControlCommands\(\)/.test(commands) && /KCPG has not registered this command/.test(commands)],
  ['workspace, role and scopes are checked against session/command contract', /command workspace does not match/.test(commands) && /roleRank\(role\) < roleRank\(def\.requiredRole\)/.test(commands) && /required control scope is not present/.test(commands)],
  ['REST 2xx acceptance alone never means command completed', /Never infer completion from HTTP 2xx alone/.test(txRecon)],
  ['transaction completion without explicit evidence remains uncertain', /completed, but explicit verification evidence is missing/.test(txRecon)],
  ['verified transaction requires explicit confirmed outcome and evidence', /verification\?\.outcome === 'confirmed'/.test(txRecon) && /verificationEvidence\.length > 0/.test(txRecon)],
  ['realtime result matching preserves command and workspace identity', /item\.commandId !== commandId/.test(eventRecon) && /tx\?\.workspaceId !== item\.workspaceId/.test(eventRecon)],
  ['realtime event transport filters cross-workspace events', /normalized\.workspaceId !== workspaceId/.test(transport)],
  ['phase 84 is wired into package and release certification', pkg.scripts?.['test:p84'] === 'node scripts/phase84-live-command-reconciliation-certify.mjs' && read('scripts/release-certification.mjs').includes("'test:p84'")],
];
for (const [name, passed] of checks) {
  assert.ok(passed, `FAIL: ${name}`);
  console.log(`✓ ${name}`);
}
console.log(`P84 LIVE COMMAND / RECONCILIATION CONTRACT CERTIFICATION: PASS (${checks.length} static checks)`);

// Optional read-only live probe. It never sends a command or mutates backend state.
// Supply the REST base (for example https://gateway.example/api/v1) and optionally
// a browser-session Cookie header through environment variables in a trusted shell.
const base = (process.env.KDO_LIVE_KCPG_BASE || '').replace(/\/+$/, '');
if (!base) {
  console.log('LIVE BACKEND PROBE: SKIPPED (KDO_LIVE_KCPG_BASE is not configured).');
  console.log('No live-backend or command-execution claim is made.');
} else {
  const cookie = process.env.KDO_LIVE_KCPG_COOKIE;
  const headers = { Accept: 'application/json', 'X-Control-Plane': 'kdo', 'X-Correlation-ID': `p84-readonly-${Date.now()}` };
  if (cookie) headers.Cookie = cookie;
  const probe = async (path) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`${base}${path}`, { method: 'GET', headers, signal: controller.signal, redirect: 'error' });
      const bodyText = await response.text();
      let body;
      try { body = JSON.parse(bodyText); } catch { body = undefined; }
      return { path, status: response.status, contentType: response.headers.get('content-type') || '', json: body, bodyText };
    } finally { clearTimeout(timer); }
  };
  const session = await probe('/auth/session');
  const registry = await probe('/commands');
  const report = {
    mode: 'read-only',
    baseOrigin: new URL(base).origin,
    session: { status: session.status, contentType: session.contentType, responseShape: session.json && typeof session.json === 'object' ? Object.keys(session.json).slice(0, 20) : 'non-json' },
    commandRegistry: { status: registry.status, contentType: registry.contentType, count: Array.isArray(registry.json) ? registry.json.length : Array.isArray(registry.json?.commands) ? registry.json.commands.length : Array.isArray(registry.json?.data) ? registry.json.data.length : null },
  };
  console.log('LIVE READ-ONLY PROBE:', JSON.stringify(report, null, 2));
  assert.ok([200, 401, 403].includes(session.status), `Unexpected /auth/session status: ${session.status}`);
  assert.ok([200, 401, 403].includes(registry.status), `Unexpected /commands status: ${registry.status}`);
  if (session.status === 200) assert.ok(session.json && typeof session.json === 'object', '/auth/session returned 200 without JSON object');
  if (registry.status === 200) {
    const list = Array.isArray(registry.json) ? registry.json : registry.json?.commands ?? registry.json?.data;
    assert.ok(Array.isArray(list), '/commands returned 200 but no recognized command list');
    for (const item of list) assert.ok(item && typeof item.id === 'string' && item.id.length > 0, '/commands contains an item without string id');
  }
  console.log('LIVE BACKEND PROBE: PASS (read-only HTTP and response-shape checks only).');
  if (session.status !== 200 || registry.status !== 200) console.log('AUTHENTICATED LIVE CONTRACT: NOT FULLY VERIFIED; inspect statuses above.');
}
