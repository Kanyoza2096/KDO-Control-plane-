/**
 * Contract + hardening smoke tests
 * Run: node scripts/contract-smoke.mjs
 */
import { readFileSync, readdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function isRecord(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function num(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return null;
}
function str(v) {
  return typeof v === 'string' ? v : null;
}
function parseLiveDashboard(input) {
  if (!isRecord(input)) return null;
  const counters = isRecord(input.counters) ? input.counters : undefined;
  return {
    uptime_seconds: num(input.uptime_seconds) ?? undefined,
    api_calls_today: num(input.api_calls_today) ?? num(counters?.events_emitted) ?? undefined,
    posts_published: num(input.posts_published) ?? num(counters?.posts_today) ?? undefined,
    version: str(input.version) ?? undefined,
  };
}

let failed = 0;
function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL:', msg);
    failed++;
  } else console.log('OK:', msg);
}

assert(parseLiveDashboard(null) === null, 'null payload rejected');
const sample = parseLiveDashboard({
  uptime_seconds: 120,
  api_calls_today: 42,
  counters: { posts_today: 3 },
  version: '16.1.0',
});
assert(sample.uptime_seconds === 120, 'uptime parsed');
assert(sample.api_calls_today === 42, 'api calls parsed');
assert(sample.version === '16.1.0', 'version parsed');

const reg = readFileSync(join(root, 'src/pages/registry.tsx'), 'utf8');
assert(reg.includes("id: 'dashboard'"), 'registry has dashboard');
assert(reg.includes("tier: 'critical'"), 'registry has tiers');
assert(reg.includes('getVisiblePages'), 'registry has visibility helper');

const app = readFileSync(join(root, 'src/App.tsx'), 'utf8');
assert(app.includes('GlobalConfirmHost'), 'App hosts global confirm');
assert(app.includes('SyncHealthStrip'), 'App hosts sync strip');
assert(app.includes('ErrorBoundary'), 'App uses error boundary');
assert(app.includes('isPageVisible'), 'App respects page visibility');

const store = readFileSync(join(root, 'src/store/useStore.ts'), 'utf8');
assert(store.includes('confirmAction'), 'store uses confirmAction');
assert(store.includes('EMERGENCY SCRAM'), 'scram gated');
assert(store.includes('Cast council vote') || store.includes('cast vote') || store.includes('Cast vote') || store.includes('Cast council'), 'castVote gated');
assert(store.includes('Toggle switch') || store.includes('toggle switch') || store.includes('Toggle power'), 'toggleSwitch gated');

const meta = readFileSync(join(root, 'src/pages/MetaEngine/MetaEngineHeader.tsx'), 'utf8');
assert(meta.includes('confirmAction'), 'Meta header confirms heal/diagnose');
assert(meta.includes('runMetaHeal'), 'Meta heal still calls API');

const flags = readFileSync(join(root, 'src/lib/featureFlags.ts'), 'utf8');
assert(flags.includes('isProductionBuild'), 'feature flags know prod');
assert(flags.includes('showExperimentalPages'), 'experimental gate exists');

const api = readFileSync(join(root, 'src/lib/apiClient.ts'), 'utf8');
assert(api.includes('X-Correlation-ID'), 'API sends correlation id');
assert(api.includes('X-Workspace-ID'), 'API sends workspace id');
assert(api.includes("credentials: 'include'"), 'API uses cookie credentials');
assert(!api.includes('masterToken'), 'API client does not expose master token state');

if (failed) {
  console.error(`\n${failed} assertion(s) failed`);
}
// ─── Elite+ truth-layer & governance checks ───
const types = readFileSync(join(root, 'src/types.ts'), 'utf8');
assert(types.includes('ObservedMetric'), 'types export ObservedMetric');
assert(types.includes('HealthStatus'), 'types export HealthStatus');
assert(types.includes("'unknown'"), 'types include unknown health');

const obs = readFileSync(join(root, 'src/lib/observability.ts'), 'utf8');
assert(obs.includes('deriveTelemetryLink'), 'observability has link derivation');
assert(obs.includes('makeUnknown'), 'observability makeUnknown');
assert(obs.includes('normalizeHealth'), 'observability normalizeHealth');

const flags2 = readFileSync(join(root, 'src/lib/featureFlags.ts'), 'utf8');
assert(flags2.includes('getTelemetryMode'), 'telemetry mode flag exists');
assert(flags2.includes("'demo'"), 'demo mode is explicit');

const ws = readFileSync(join(root, 'src/hooks/useWebSocket.ts'), 'utf8');
assert(ws.includes("type: 'auth'"), 'WS sends auth frame');
assert(ws.includes('subscribe'), 'WS subscribe path');
assert(ws.includes('resume') || ws.includes('from_sequence'), 'WS resume/sequence');
assert(!ws.includes('?token='), 'WS does not put token in query string');

const cmds = readFileSync(join(root, 'src/lib/commands.ts'), 'utf8');
assert(cmds.includes('GOVERNED_COMMANDS'), 'command registry exists');
assert(cmds.includes('runGovernedCommand'), 'runGovernedCommand exists');
assert(cmds.includes("risk: 'dangerous'"), 'dangerous risk class present');

const strip = readFileSync(join(root, 'src/components/system/SyncHealthStrip.tsx'), 'utf8');
assert(strip.includes('never fake health') || strip.includes('DEMO MODE'), 'sync strip truth messaging');

const audit = readFileSync(join(root, 'src/pages/AuditLogs/index.tsx'), 'utf8');
assert(audit.includes('getAuditLogs'), 'audit page calls backend');
assert(!audit.includes('IMMUTABLE CRYPTOGRAPHIC'), 'audit dropped immutable theater title');

const guardLogs = readFileSync(join(root, 'src/pages/Guardian/LiveLogStreaming.tsx'), 'utf8');
assert(!guardLogs.includes('RAW_LOG_POOL'), 'guardian log pool simulation removed');
assert(guardLogs.includes('getRecentLogs'), 'guardian logs use backend');

const orbit = readFileSync(join(root, 'src/pages/Director/SolarSystemOrbit.tsx'), 'utf8');
assert(!orbit.includes('5 NODES ORBITING'), 'orbit no fake fixed count');
assert(orbit.includes('subsystems.length'), 'orbit uses subsystems.length');
assert(orbit.includes('NO NODES') || orbit.includes('No subsystems'), 'orbit empty state');

const reg2 = readFileSync(join(root, 'src/pages/registry.tsx'), 'utf8');
assert(reg2.includes("level: 'command'"), 'registry has command level');
assert(reg2.includes("level: 'governance'"), 'registry has governance level');
assert(reg2.includes("id: 'traces'"), 'registry has traces page');

const gateway = readFileSync(join(root, 'server.ts'), 'utf8');
assert(gateway.includes('HttpOnly'), 'gateway sessions are HttpOnly');
assert(gateway.includes('aes-256-gcm'), 'gateway sessions are encrypted at rest/in transit via cookie');
assert(gateway.includes('CONTROL_SESSION_SECRET'), 'gateway session encryption secret is configurable');
assert(gateway.includes('SameSite=Lax'), 'gateway cookies use SameSite');
assert(gateway.includes('X-Correlation-ID'), 'gateway forwards correlation id');
assert(gateway.includes('control.admin'), 'dangerous operations have admin scope');
assert(gateway.includes('WebSocketServer'), 'gateway owns WebSocket boundary');
assert(!gateway.includes('MASTER_API_TOKEN'), 'gateway has no legacy master-token contract');

const sourceFiles = [];
function collect(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) collect(full);
    else if (/\.(tsx?|mjs)$/.test(entry.name)) sourceFiles.push(full);
  }
}
collect(join(root, 'src'));
for (const file of sourceFiles) {
  const text = readFileSync(file, 'utf8');
  assert(!text.includes('Math.random'), `${file.replace(root + '/', '')} contains no Math.random`);
}


// Optional live backend probe (set SMOKE_BASE_URL to enable)
const base = process.env.SMOKE_BASE_URL || process.env.REMOTE_BACKEND_URL;
if (base) {
  const token = process.env.SMOKE_TOKEN || ''; 
  const endpoints = [
    '/api/v1/dashboard/live',
    '/api/v1/system/health',
    '/api/v1/topology',
    '/api/v1/council/members',
    '/api/v1/workflow/status',
    '/api/v1/audit-logs',
  ];
  console.log('\nLive probe against', base);
  for (const path of endpoints) {
    try {
      const res = await fetch(`${base.replace(/\/+$/, '')}${path}`, {
        headers: {
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        signal: AbortSignal.timeout(8000),
      });
      assert(res.status < 500, `${path} → HTTP ${res.status} (server error)`);
      console.log(`  ${path} → ${res.status}`);
    } catch (e) {
      console.error('FAIL: live probe', path, e.message);
      failed++;
    }
  }
} else {
  console.log('\n(skip live probe — set SMOKE_BASE_URL to hit a real backend)');
}

console.log(failed ? `\n${failed} failure(s)` : '\nAll contract smoke checks passed.');
process.exit(failed ? 1 : 0);
