import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const page = read('../src/pages/SoftwareEngineering/index.tsx');
const registry = read('../src/pages/registry.tsx');
const sidebar = read('../src/components/layout/Sidebar.tsx');
const api = read('../src/lib/apiClient.ts');
const docs = read('../SOFTWARE_ENGINEERING_VERTICAL_FRONTEND_INTEGRATION.md');

assert.match(registry, /id: 'software-engineering'.*import\('\.\/SoftwareEngineering'\)/s, 'engineering page must be registered');
assert.match(sidebar, /'software-engineering': <Code2 \/>/, 'engineering page must have a native navigation icon');
for (const method of ['getEngineeringCapabilities', 'getEngineeringTasks', 'submitEngineeringTask', 'getEngineeringTask', 'getEngineeringTaskEvents', 'decideEngineeringTask', 'submitEngineeringPlan']) {
  assert.match(api, new RegExp(`\\b${method}\\s*:`), `API client method ${method} must exist`);
  assert.match(page, new RegExp(`api\\.${method}\\s*\\(`), `page must use API client method ${method}`);
}
for (const path of ['/engineering/console/capabilities', '/engineering/console/tasks', '/events?after_sequence=', '/decision', '/plan']) {
  assert.ok(api.includes(path), `expected engineering API path fragment: ${path}`);
}
assert.match(page, /No event records are currently available/, 'empty event state must be explicit');
assert.match(page, /provider configured|Provider configured/i, 'runtime/provider state must be visible');
assert.match(api, /expected_revision:\s*expectedRevision/, 'approval decision must send an expected revision');
assert.match(page, /task revision, policy/, 'approval UI must explain revision-bound policy checks');
assert.match(page, /does not create demo tasks|does not simulate runtime activity|does not simulate/i, 'UI must disclose that it does not simulate runtime activity');
assert.match(docs, /gateway implementation/, 'integration boundary must document that gateway forwarding is external');
console.log('Software Engineering frontend contract checks passed.');

assert.match(api, /submitEngineeringPlan:.*\/engineering\/console\/tasks.*\/plan/s, 'plan submission must use the KCPG API client');
