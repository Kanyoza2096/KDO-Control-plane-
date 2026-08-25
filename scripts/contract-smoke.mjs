/**
 * Contract + hardening smoke tests
 * Run: node scripts/contract-smoke.mjs
 */
import { readFileSync } from 'fs';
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
assert(api.includes('Authorization'), 'API sends bearer auth');

if (failed) {
  console.error(`\n${failed} assertion(s) failed`);
  process.exit(1);
}
console.log('\nAll contract smoke checks passed.');
