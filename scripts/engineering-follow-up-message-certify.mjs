import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {
  FOLLOW_UP_MESSAGE_MAX_LENGTH,
  buildFollowUpMessagePayload,
  classifyFollowUpFailure,
  describeFollowUpDelivery,
  nextFollowUpIdempotencyKey,
  parseFollowUpDelivery,
} from '../src/pages/SoftwareEngineering/followUpDelivery.ts';
import {
  ENGINEERING_TASK_MESSAGE_CONTRACT,
  ENGINEERING_TASK_MESSAGES_DELIVERY_STATES,
  ENGINEERING_TASK_MESSAGES_DEPENDENCY,
  ENGINEERING_TASK_MESSAGES_GATEWAY_PATH_TEMPLATE,
  ENGINEERING_TASK_MESSAGES_ROUTE_TEMPLATE,
  ENGINEERING_TASK_MESSAGES_UNAVAILABLE_MESSAGE,
} from '../src/lib/engineeringFollowUpContract.ts';

const root = process.cwd();
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const pkg = JSON.parse(read('package.json'));
const api = read('src/lib/apiClient.ts');
const page = read('src/pages/SoftwareEngineering/EngineeringConversationPage.tsx');
const model = read('src/pages/SoftwareEngineering/followUpDelivery.ts');

// ── Request payload ─────────────────────────────────────────────────────────
assert.deepEqual(buildFollowUpMessagePayload({ message: '  inspect the calculator tests  ', idempotencyKey: '  key-1  ' }), {
  ok: true,
  payload: { message: 'inspect the calculator tests', idempotency_key: 'key-1' },
});
assert.equal(buildFollowUpMessagePayload({ message: '   ', idempotencyKey: 'key-1' }).ok, false);
assert.equal(buildFollowUpMessagePayload({ message: 'x', idempotencyKey: '   ' }).ok, false);
assert.equal(buildFollowUpMessagePayload({ message: 'x'.repeat(FOLLOW_UP_MESSAGE_MAX_LENGTH + 1), idempotencyKey: 'key-1' }).ok, false);
assert.equal(buildFollowUpMessagePayload({ message: 'x'.repeat(FOLLOW_UP_MESSAGE_MAX_LENGTH), idempotencyKey: 'key-1' }).ok, true);

// ── Stable idempotency key per send/retry ───────────────────────────────────
let created = 0;
const createKey = () => `generated-${++created}`;
const pending = { taskId: 'task-1', message: 'hello', key: 'stable-key' };
assert.equal(nextFollowUpIdempotencyKey({ taskId: 'task-1', message: 'hello', pending, createKey }), 'stable-key', 'a retry reuses the pending key');
assert.equal(nextFollowUpIdempotencyKey({ taskId: 'task-1', message: '  hello  ', pending, createKey }), 'stable-key', 'whitespace does not create a new key');
assert.equal(nextFollowUpIdempotencyKey({ taskId: 'task-1', message: 'different', pending, createKey }), 'generated-1', 'a different message gets a new key');
assert.equal(nextFollowUpIdempotencyKey({ taskId: 'task-2', message: 'hello', pending, createKey }), 'generated-2', 'a different task gets a new key');
assert.equal(nextFollowUpIdempotencyKey({ taskId: 'task-1', message: 'hello', pending: null, createKey }), 'generated-3', 'a fresh send gets a new key');

// ── Delivery parsing ────────────────────────────────────────────────────────
const deliveryBody = {
  message_id: 'msg-1',
  correlation_id: 'corr-1',
  sequence_no: 7,
  replayed: false,
  agent_dispatched: false,
  consumer_integration: null,
  approval_triggered: false,
  execution_started: false,
};

const recorded = parseFollowUpDelivery({ ...deliveryBody, delivery: { status: 'recorded_pending_consumer', retryable: false } });
assert.deepEqual(recorded, {
  messageId: 'msg-1',
  correlationId: 'corr-1',
  sequenceNo: 7,
  replayed: false,
  status: 'recorded_pending_consumer',
  retryable: false,
  agentDispatched: false,
  consumerIntegration: null,
  approvalTriggered: false,
  executionStarted: false,
});

const queued = parseFollowUpDelivery({ data: { ...deliveryBody, delivery: { status: 'queued', retryable: true } } });
assert.equal(queued.status, 'queued');
assert.equal(queued.retryable, true);

const dispatched = parseFollowUpDelivery({
  ...deliveryBody,
  agent_dispatched: true,
  consumer_integration: 'engineering-worker',
  delivery: { status: 'dispatched' },
});
assert.equal(dispatched.status, 'dispatched');
assert.equal(dispatched.agentDispatched, true);
assert.equal(dispatched.consumerIntegration, 'engineering-worker');

const dispatchFailed = parseFollowUpDelivery({ ...deliveryBody, delivery: { status: 'dispatch_failed', retryable: true } });
assert.equal(dispatchFailed.status, 'dispatch_failed');
assert.equal(dispatchFailed.retryable, true);

const replayed = parseFollowUpDelivery({ ...deliveryBody, replayed: true, delivery: { status: 'queued' } });
assert.equal(replayed.replayed, true);

assert.equal(parseFollowUpDelivery({ ...deliveryBody, delivery: { status: 'something-new' } }).status, 'unknown');
assert.equal(parseFollowUpDelivery({}).status, 'unknown');
assert.equal(parseFollowUpDelivery({ ...deliveryBody, delivery_status: 'dispatched' }).status, 'dispatched');
assert.equal(parseFollowUpDelivery({ ...deliveryBody, status: 'QUEUED' }).status, 'queued');
assert.equal(parseFollowUpDelivery({ ...deliveryBody, approval_triggered: undefined, execution_started: undefined }).approvalTriggered, null);

// ── Truthful operator-facing delivery text ──────────────────────────────────
const recordedMessage = describeFollowUpDelivery(recorded);
assert.equal(recordedMessage.label, 'Follow-up saved — no agent consumer');
assert.equal(recordedMessage.tone, 'warning');
assert.ok(recordedMessage.text.includes('recorded_pending_consumer'));
assert.ok(recordedMessage.text.includes('has not been delivered to an agent'));
assert.ok(recordedMessage.text.includes('approval_triggered=false'));

const queuedMessage = describeFollowUpDelivery(queued);
assert.equal(queuedMessage.label, 'Follow-up queued');
assert.ok(queuedMessage.text.includes('has not been dispatched yet'));

const dispatchedMessage = describeFollowUpDelivery(dispatched);
assert.equal(dispatchedMessage.label, 'Follow-up dispatched');
assert.equal(dispatchedMessage.tone, 'success');
assert.ok(dispatchedMessage.text.includes('agent_dispatched=true'));
assert.ok(dispatchedMessage.text.includes('engineering-worker'));
assert.ok(dispatchedMessage.text.includes('corr-1'), 'the correlation id is surfaced as evidence');

const failedMessage = describeFollowUpDelivery(dispatchFailed);
assert.equal(failedMessage.label, 'Follow-up saved — dispatch failed');
assert.equal(failedMessage.tone, 'danger');
assert.ok(failedMessage.text.includes('retry with the same idempotency key'));
assert.ok(!describeFollowUpDelivery({ ...dispatchFailed, retryable: false }).text.includes('retry with the same idempotency key'));

const replayedMessage = describeFollowUpDelivery(replayed);
assert.ok(replayedMessage.text.includes('replay'));
assert.ok(replayedMessage.text.includes('no duplicate was created'));

const unexpectedSideEffect = describeFollowUpDelivery({ ...recorded, approvalTriggered: true });
assert.ok(unexpectedSideEffect.text.includes('verify the task evidence'));
const unconfirmedSideEffect = describeFollowUpDelivery({ ...recorded, approvalTriggered: null, executionStarted: null });
assert.ok(unconfirmedSideEffect.text.includes('remains unconfirmed'));

const unknownMessage = describeFollowUpDelivery(parseFollowUpDelivery({}));
assert.equal(unknownMessage.label, 'Follow-up accepted — delivery unconfirmed');
assert.ok(unknownMessage.text.includes('not delivered to an agent'));

// ── Failure classification ──────────────────────────────────────────────────
assert.equal(classifyFollowUpFailure(null), 'retryable');
for (const status of [429, 500, 502, 503]) assert.equal(classifyFollowUpFailure(status), 'retryable', `status ${status} is retryable`);
for (const status of [401, 403, 409, 422]) assert.equal(classifyFollowUpFailure(status), 'rejected', `status ${status} is definitive`);
assert.equal(classifyFollowUpFailure(405), 'route_unavailable');
assert.equal(classifyFollowUpFailure(501), 'route_unavailable');
assert.equal(classifyFollowUpFailure(404), 'rejected', 'a 404 without proof the task exists is not assumed to be the route');
assert.equal(classifyFollowUpFailure(404, { taskExists: true }), 'route_unavailable');
assert.equal(classifyFollowUpFailure(404, { taskExists: false }), 'rejected');

// ── Contract ────────────────────────────────────────────────────────────────
assert.equal(ENGINEERING_TASK_MESSAGES_ROUTE_TEMPLATE, '/engineering/console/tasks/{task_id}/messages');
assert.equal(ENGINEERING_TASK_MESSAGES_GATEWAY_PATH_TEMPLATE, '/api/v1/engineering/console/tasks/{task_id}/messages');
assert.equal(ENGINEERING_TASK_MESSAGE_CONTRACT.method, 'POST');
assert.equal(ENGINEERING_TASK_MESSAGE_CONTRACT.successStatus, 202);
assert.deepEqual([...ENGINEERING_TASK_MESSAGE_CONTRACT.bodyFields], ['message', 'idempotency_key?']);
assert.deepEqual([...ENGINEERING_TASK_MESSAGE_CONTRACT.expectedErrors], [401, 403, 404, 409, 422, 429, 502, 503]);
assert.deepEqual([...ENGINEERING_TASK_MESSAGES_DELIVERY_STATES], ['recorded_pending_consumer', 'queued', 'dispatched', 'dispatch_failed']);
assert.ok(ENGINEERING_TASK_MESSAGES_DEPENDENCY.includes('PR #706'));
assert.ok(ENGINEERING_TASK_MESSAGES_DEPENDENCY.includes('not merged or deployed'));
assert.ok(ENGINEERING_TASK_MESSAGES_UNAVAILABLE_MESSAGE.includes('did not expose the follow-up message route'));
assert.ok(ENGINEERING_TASK_MESSAGES_UNAVAILABLE_MESSAGE.includes('browser only'));
assert.ok(ENGINEERING_TASK_MESSAGES_UNAVAILABLE_MESSAGE.includes('not sent to the backend or an agent'));

// ── Authenticated transport ─────────────────────────────────────────────────
const methodStart = api.indexOf('sendEngineeringTaskMessage');
assert.ok(methodStart >= 0, 'API client exposes the follow-up message method');
const methodSlice = api.slice(methodStart, methodStart + 500);
assert.ok(methodSlice.includes('/engineering/console/tasks/${encodeURIComponent(taskId)}/messages'), 'the method uses the documented KCPG route');
assert.ok(methodSlice.includes("method: 'POST'"));
assert.ok(methodSlice.includes('JSON.stringify(payload)'));
assert.ok(!methodSlice.includes('fetch('), 'the browser never calls the backend directly');
assert.ok(!/supabase|github\.com/i.test(methodSlice), 'the method does not bypass KCPG');

// ── Composer behaviour ──────────────────────────────────────────────────────
assert.ok(page.includes('api.sendEngineeringTaskMessage(taskId, built.payload)'), 'the composer submits through the typed API client');
assert.ok(page.includes('buildFollowUpMessagePayload'), 'the composer validates the payload');
assert.ok(page.includes('nextFollowUpIdempotencyKey'), 'the composer reuses the idempotency key on retry');
assert.ok(page.includes('parseFollowUpDelivery'), 'delivery state comes from the backend response');
assert.ok(page.includes('describeFollowUpDelivery'), 'delivery state is described truthfully');
assert.ok(page.includes('classifyFollowUpFailure'), 'failures are classified');
assert.ok(page.includes('ENGINEERING_TASK_MESSAGES_UNAVAILABLE_MESSAGE'), 'an undeployed route is stated honestly');
assert.ok(page.includes('Submitted to the task record'), 'a submitted message is labelled as recorded by the backend');
assert.ok(page.includes('Send not confirmed'), 'an uncertain send is not labelled as delivered');
assert.ok(page.includes('Retry send'), 'a retryable failure offers an explicit retry');
assert.ok(page.includes('sendInFlight.current'), 'duplicate submissions are blocked synchronously');
assert.ok(page.includes('idempotencyKey: entry.idempotencyKey'), 'a retry reuses the stored key');
assert.ok(page.includes('followUpEntries.map'), 'follow-up entries are rendered in the conversation');
assert.ok(page.includes('followUps[currentId]'), 'entries are scoped to the selected task');
assert.ok(page.includes('parseFollowUpDelivery(raw)'), 'rendered delivery state is the parsed backend response');
assert.ok(page.includes('did not expose the follow-up message route') || page.includes('ENGINEERING_TASK_MESSAGES_UNAVAILABLE_MESSAGE'), 'the unavailable route note is wired');

// No plan, approval, build, task creation or repository mutation from a send.
const sendSlice = page.slice(page.indexOf('const sendFollowUp'), page.indexOf('const retryFollowUp'));
assert.ok(sendSlice.length > 0);
for (const forbidden of [
  'generateEngineeringPlan',
  'submitEngineeringPlan',
  'decideEngineeringTask',
  'submitEngineeringTask',
  'bindEngineeringTaskRepository',
  'buildRepositoryBindingPayload',
  'preparePlan',
  'approve',
  'merge',
  'deploy',
]) {
  assert.ok(!sendSlice.includes(forbidden), `follow-up send must not include ${forbidden}`);
}
assert.ok(sendSlice.includes('api.sendEngineeringTaskMessage'), 'follow-up send uses only the message route');
assert.ok(sendSlice.includes('api.getEngineeringTask'), 'the 404 probe is a read-only task check');
assert.ok(!sendSlice.includes('setInterval'), 'follow-ups are never resent automatically');

// A normal follow-up never falls into plan generation.
const continueSlice = page.slice(page.indexOf('const continueTask'), page.indexOf('const send = async'));
assert.ok(continueSlice.includes('await sendFollowUp(taskId, request)'), 'a verified follow-up is sent as a message');
assert.ok(!continueSlice.includes('await sendFollowUp(taskId, request);\n        await preparePlan'), 'a sent follow-up does not also re-plan');

// Conversation-only scroll and composer UX are preserved.
assert.ok(page.includes('h-[calc(100dvh-5rem)] min-h-0'), 'the workspace stays constrained to the viewport');
assert.ok(page.includes('min-h-0 flex-1 overflow-y-auto overscroll-contain'), 'only the conversation scrolls');
assert.ok(page.includes('shrink-0 border-t'), 'the composer stays fixed');
assert.ok(page.includes('Press Enter to send · Shift+Enter for a new line'), 'composer behaviour is unchanged');
assert.ok(page.includes('aria-label="Send message"'), 'Send remains the primary composer action');
assert.ok(page.includes('pending.pending && <div'), 'governance controls are unchanged');

assert.equal(pkg.scripts?.['test:engineering-follow-up-messages'], 'node --import tsx scripts/engineering-follow-up-message-certify.mjs');
assert.ok(model.includes('recorded_pending_consumer'));
assert.ok(model.includes('dispatch_failed'));

console.log('PASS follow-up payload validation and trimming');
console.log('PASS stable idempotency key per send and retry');
console.log('PASS delivery parsing for recorded_pending_consumer, queued, dispatched and dispatch_failed');
console.log('PASS recorded-but-not-consumed, queued, dispatched and failed states are described differently');
console.log('PASS retryable versus definitive failures are classified');
console.log('PASS 404 route probe distinguishes a missing route from a missing task');
console.log('PASS typed authenticated KCPG transport for follow-up messages');
console.log('PASS follow-up sends never plan, approve, build, create tasks or rebind repositories');
console.log('PASS conversation-only scroll, composer and governance controls are unchanged');
console.log('PASS backend PR #706 rollout dependency is stated without claiming live delivery');
console.log('ENGINEERING FOLLOW-UP MESSAGE CERTIFICATION: PASS');
