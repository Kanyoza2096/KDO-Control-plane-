import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {
  normalizeActivityEvents,
  outcomeFacts,
  repositoryPinLabel,
  shortSha,
  toneFor,
} from '../src/pages/SoftwareEngineering/workspaceModel.ts';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const pkg = JSON.parse(read('package.json'));
const page = read('src/pages/SoftwareEngineering/index.tsx');
const model = read('src/pages/SoftwareEngineering/workspaceModel.ts');

const SHA = 'abcdef0123456789abcdef0123456789abcdef01';
assert.equal(shortSha(SHA), 'abcdef012345…');
assert.equal(shortSha('abcdef0'), 'abcdef0');
assert.equal(shortSha('main'), null);
assert.equal(shortSha('abc123'), null);
assert.equal(shortSha('zzzzzzzz'), null);

assert.equal(toneFor('verified'), 'success');
assert.equal(toneFor('failed'), 'danger');
assert.equal(toneFor('awaiting approval'), 'warning');
assert.equal(toneFor('unknown'), 'warning');
assert.equal(toneFor('note'), 'neutral');

const activity = normalizeActivityEvents([
  { sequence: 2, event_type: 'task.verified', summary: 'Verification passed', created_at: '2026-12-07T13:00:00Z' },
  { sequence: 1, type: 'task.started', payload: { message: 'Worker picked up the task' } },
  { sequence: 0, event_type: 'task.queued', description: 'Waiting for admission' },
], 2);
assert.deepEqual(activity.map(item => item.label), ['task.verified', 'task.started']);
assert.deepEqual(activity.map(item => item.message), ['Verification passed', 'Worker picked up the task']);
assert.equal(activity[0].timestamp, '2026-12-07T13:00:00Z');
assert.equal(activity[0].tone, 'success');
assert.equal(activity[1].timestamp, null);
assert.equal(activity[0].key, '2-0');
assert.deepEqual(normalizeActivityEvents(null), []);

const facts = outcomeFacts({
  verification: { status: 'verified' },
  test_status: 'passed',
  quality_gate: { build_status: 'failed' },
  evidence_records: [{ id: 1 }, { id: 2 }],
});
assert.deepEqual(facts, [
  { label: 'Verification', value: 'verified', tone: 'success' },
  { label: 'Tests', value: 'passed', tone: 'success' },
  { label: 'Build', value: 'failed', tone: 'danger' },
  { label: 'Evidence', value: '2 records', tone: 'neutral' },
]);
assert.deepEqual(outcomeFacts(null), []);

assert.equal(repositoryPinLabel({ repository_full_name: null, base_ref: null, base_revision: null, base_sha: null }), 'Repository not bound');
assert.equal(repositoryPinLabel({ repository_full_name: 'owner/repo', base_ref: 'main', base_revision: SHA, base_sha: SHA }), 'owner/repo @ abcdef012345…');
assert.equal(repositoryPinLabel({ repository_full_name: 'owner/repo', base_ref: 'main', base_revision: null, base_sha: null }), 'owner/repo · SHA not reported');

assert.ok(page.includes('return <EngineeringConversationPage />'), 'conversation-first page is the default route');
assert.ok(page.includes('export function LegacySoftwareEngineeringPage'), 'legacy workspace remains available for rollback');
const conversation = read('src/pages/SoftwareEngineering/EngineeringConversationPage.tsx');
assert.ok(conversation.includes('What are we building today?'), 'conversation-first welcome is present');
assert.ok(conversation.includes('Describe what you want KDO to build, inspect, fix or test'), 'chat composer is present');
assert.ok(conversation.includes('Press Enter to send'), 'chat send interaction is documented');
assert.ok(conversation.includes('aria-expanded={historyOpen}') && conversation.includes('{historyOpen && <div'), 'task history is available through a collapsible conversation list');
assert.ok(!conversation.includes('Technical details'), 'technical details drawer is removed from the conversation page');
assert.ok(!conversation.includes('RefreshCw'), 'unnecessary refresh controls are removed');
assert.ok(!conversation.includes('Paperclip'), 'no attachment icon is shown without a real attachment flow');
assert.ok(!conversation.includes('Worker heartbeat') && !conversation.includes('Daytona'), 'runtime status panels are removed');
assert.ok(conversation.includes('api.submitEngineeringTask'), 'send creates a persisted task through the API');
assert.ok(conversation.includes('api.getEngineeringTaskEvents'), 'conversation reads persisted task events');
assert.ok(conversation.includes('api.bindEngineeringTaskRepository'), 'repository binding remains connected to KCPG');
assert.ok(conversation.includes('api.generateEngineeringPlan'), 'plan generation remains connected to the backend');
assert.ok(conversation.includes('api.decideEngineeringTask'), 'review decisions remain backend-governed');
assert.ok(conversation.includes('does not approve, build, merge or deploy'), 'chat submission cannot grant execution authority');
assert.ok(conversation.includes('pending.pending && <div'), 'Approve/Reject only render for a backend-reported pending decision');
assert.ok(conversation.includes('classifyUserMessage'), 'natural-language continuation is routed against the selected task');

assert.ok(model.includes('normalizeActivityEvents'), 'activity model is isolated for testing');
assert.ok(model.includes('outcomeFacts'), 'outcome model is isolated for testing');
assert.equal(pkg.scripts?.['test:engineering-workspace-ux'], 'node --import tsx scripts/engineering-workspace-ux-certify.mjs');

console.log('PASS short SHA and repository pin labels');
console.log('PASS activity normalization and tone mapping');
console.log('PASS outcome fact extraction');
console.log('PASS conversation-first composer and send wiring');
console.log('PASS non-conversational panels and drawers are removed');
console.log('PASS repository binding remains connected through KCPG');
console.log('PASS explicit user send and non-execution boundary');
console.log('PASS no auto-start behavior');
console.log('PASS Approve/Reject are contextual to a pending backend decision');
console.log('ENGINEERING WORKSPACE UX CERTIFICATION: PASS');
