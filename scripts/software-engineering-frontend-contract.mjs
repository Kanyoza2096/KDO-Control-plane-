import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const page = read('../src/pages/SoftwareEngineering/index.tsx');
const conversation = read('../src/pages/SoftwareEngineering/EngineeringConversationPage.tsx');
const registry = read('../src/pages/registry.tsx');
const sidebar = read('../src/components/layout/Sidebar.tsx');
const api = read('../src/lib/apiClient.ts');
const docs = read('../SOFTWARE_ENGINEERING_VERTICAL_FRONTEND_INTEGRATION.md');

assert.match(registry, /id: 'software-engineering'.*import\('\.\/SoftwareEngineering'\)/s, 'engineering page must be registered');
assert.match(sidebar, /'software-engineering': <Code2 \/>/, 'engineering page must have a native navigation icon');

for (const method of [
  'getEngineeringCapabilities',
  'getEngineeringTasks',
  'submitEngineeringTask',
  'getEngineeringTask',
  'getEngineeringTaskEvents',
  'decideEngineeringTask',
  'submitEngineeringPlan',
  'generateEngineeringPlan',
  'bindEngineeringTaskRepository',
]) {
  assert.match(api, new RegExp(`\\b${method}\\s*:`), `API client method ${method} must exist`);
}
for (const method of [
  'getEngineeringTasks',
  'submitEngineeringTask',
  'getEngineeringTask',
  'getEngineeringTaskEvents',
  'decideEngineeringTask',
  'submitEngineeringPlan',
  'generateEngineeringPlan',
  'bindEngineeringTaskRepository',
]) {
  assert.ok(conversation.includes(`api.${method}(`), `conversation must use API client method ${method}`);
}
for (const path of ['/engineering/console/capabilities', '/engineering/console/tasks', '/events?after_sequence=', '/decision', '/plan', '/repository']) {
  assert.ok(api.includes(path), `expected engineering API path fragment: ${path}`);
}

assert.match(conversation, /No engineering conversations yet|Tell KDO what you want engineered/, 'empty conversation state must be explicit');
assert.match(conversation, /task revision|reviewer authorization/, 'revision and authorization checks must be visible');
assert.match(conversation, /does not simulate runtime activity/, 'UI must disclose that it does not simulate runtime activity');
assert.match(conversation, /pending\.pending && <div/, 'approval controls only render for a pending backend decision');
assert.match(conversation, /classifyUserMessage/, 'natural-language routing is explicit');
assert.doesNotMatch(conversation, /Technical details|RefreshCw|Paperclip|Worker heartbeat|Daytona/, 'non-conversational panels are removed');

assert.match(api, /expected_revision:\s*expectedRevision/, 'approval decision must send an expected revision');
assert.match(docs, /gateway implementation/, 'integration boundary must document that gateway forwarding is external');
assert.match(api, /submitEngineeringPlan:.*\/engineering\/console\/tasks.*\/plan/s, 'plan submission must use the KCPG API client');
assert.match(api, /bindEngineeringTaskRepository:.*\/repository/s, 'repository binding must use the KCPG API client');
assert.match(page, /return <EngineeringConversationPage \/>/, 'the default route is conversation-first');

console.log('Software Engineering frontend contract checks passed.');
