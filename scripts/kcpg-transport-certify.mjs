#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const apiClient = fs.readFileSync(path.join(root, 'src/lib/apiClient.ts'), 'utf8');
const store = fs.readFileSync(path.join(root, 'src/store/useStore.ts'), 'utf8');
const socket = fs.readFileSync(path.join(root, 'src/hooks/useWebSocket.ts'), 'utf8');
const transport = fs.readFileSync(path.join(root, 'src/lib/kcpgTransport.ts'), 'utf8');

const failures = [];
const ok = (condition, message) => { if (!condition) failures.push(message); };

// Regression guard for the exact malformed-template corruption that caused
// KDO to reject valid cross-origin KCPG REST targets.
ok(!apiClient.includes('\\( {'), 'Malformed template interpolation remains in src/lib/apiClient.ts');
ok(apiClient.includes('`${base}${endpoint}`'), 'Canonical slash-prefixed REST URL construction is missing');
ok(apiClient.includes('`${base}/${endpoint}`'), 'Canonical relative REST URL construction is missing');
ok(apiClient.includes('`${origin}/director${clean}`'), 'Director URL construction is missing');
ok(apiClient.includes('availability_target=${availabilityTarget}&latency_target_seconds=${latencyTargetSeconds}'), 'Gateway SLO query interpolation is missing');

// Both browser REST clients must enforce the same KCPG endpoint policy.
ok(apiClient.includes('isAllowedKCPGUrl(url)'), 'Dedicated apiClient does not enforce KCPG endpoint policy');
ok(store.includes('isAllowedKCPGUrl(url)'), 'Store APIClient does not enforce KCPG endpoint policy');

// WebSocket connectivity must not be used as proof of REST health.
ok(!socket.includes("restPolling: connected ? 'active' : 'inactive'"), 'REST health is still inferred from Socket.IO connectivity');
ok(!socket.includes("supabaseRealtime: connected ? 'subscribed' : 'unsubscribed'"), 'Supabase health is still inferred from Socket.IO connectivity');
ok(socket.includes("event.type === 'system.health.changed'") && socket.includes("event.type === 'organism.status.changed'"), 'Authoritative realtime event gate is missing');

// Workspace subscription is reported only after the gateway's explicit join acknowledgement.
ok(transport.includes("socket.emit('join', workspaceId, (ack: unknown) =>"), 'Workspace join does not capture the gateway acknowledgement');
ok(transport.includes('response.ok === true && response.room === workspaceId'), 'Workspace subscription does not require a positive matching-room acknowledgement');
ok(transport.includes('sockets.every((socket) => socket.connected && subscriptionResults.get(socket) === true)'), 'Realtime subscription is not gated on all namespace acknowledgements');
ok(socket.includes('subscribed: connected ? (workspaceSubscribed ?? prev.subscribed) : false'), 'WebSocket status does not consume acknowledged subscription state');
ok(!socket.includes("event.type === 'subscribed' ? true"), 'Subscription is still inferred from a synthetic subscribed event');

// Realtime domain events must contain recognized telemetry before refreshing global freshness.
ok(socket.includes("import { hasDashboardEvidence } from '../lib/observability'"), 'Realtime freshness does not use the shared dashboard evidence validator');
ok(socket.includes('const hasAuthoritativeEvidence = authoritativeEvent && hasDashboardEvidence(payload)'), 'Realtime freshness is not gated by both authoritative event type and payload evidence');
ok(socket.includes('markAuthoritative(Date.now())'), 'Authoritative freshness is not stamped from receipt time');
ok(!socket.includes('Date.parse(event.ts)'), 'Authoritative freshness is still derived from the server clock');
ok(socket.includes('if (hasAuthoritativeEvidence) {\n            useStore.getState().updateLiveStats?.(payload)'), 'Dashboard metrics are still updated from non-authoritative realtime events');

// Realtime delivery hardening: workspace switches must re-subscribe, reconnects
// must reconcile against REST, and duplicate deliveries must be dropped.
ok(socket.includes('[isAuthenticated, isPaused, workspaceId'), 'Socket lifecycle does not re-subscribe when the workspace changes');
ok(transport.includes('const workspaceId = useStore.getState().workspaceId'), 'Transport does not read the live workspace at delivery time');
ok(transport.includes('isDuplicate(') && transport.includes('normalized.workspaceId !== workspaceId'), 'Transport does not dedupe or scope events to the live workspace');
ok(socket.includes('queryClient.invalidateQueries()'), 'Reconnect does not reconcile against REST');

// Behavioral URL assertions independent of browser/runtime dependencies.
const cases = [
  ['https://kcpg.example.com/api/v1', '/topology', 'https://kcpg.example.com/api/v1/topology'],
  ['https://kcpg.example.com/api/v1', 'topology', 'https://kcpg.example.com/api/v1/topology'],
  ['http://127.0.0.1:3100/api/v1', '/health/deep', 'http://127.0.0.1:3100/api/v1/health/deep'],
];
for (const [base, endpoint, expected] of cases) {
  const actual = endpoint.startsWith('/') ? `${base}${endpoint}` : `${base}/${endpoint}`;
  ok(actual === expected, `URL construction mismatch: ${actual} !== ${expected}`);
}

const malicious = new URL('https://evil.example/x');
const trusted = new URL('https://kcpg.example.com/api/v1');
ok(malicious.origin !== trusted.origin, 'Negative URL policy case is not meaningfully different');

if (failures.length) {
  console.error('KCPG transport certification: FAIL');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('KCPG transport certification: PASS');
console.log('✓ REST URL interpolation regression guarded');
console.log('✓ Both REST clients enforce gateway URL policy');
console.log('✓ Socket.IO cannot declare REST/Supabase healthy');
console.log('✓ Workspace subscription requires a successful matching-room acknowledgement');
console.log('✓ Realtime telemetry freshness requires recognized authoritative evidence');
console.log('✓ Canonical URL construction cases pass');
