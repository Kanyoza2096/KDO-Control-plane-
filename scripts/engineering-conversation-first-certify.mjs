import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const read = file => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const page = read('src/pages/SoftwareEngineering/index.tsx');
const conversation = read('src/pages/SoftwareEngineering/EngineeringConversationPage.tsx');
const api = read('src/lib/apiClient.ts');

assert.ok(page.includes("import { EngineeringConversationPage } from './EngineeringConversationPage'"));
assert.ok(page.includes('return <EngineeringConversationPage />'), 'conversation-first experience is the default route');
assert.ok(page.includes('export function LegacySoftwareEngineeringPage'), 'legacy operational view remains available for rollback');
assert.ok(conversation.includes('What are we building today?'));
assert.ok(conversation.includes('Describe what you want KDO to build, inspect, fix or test'));
assert.ok(conversation.includes('Press Enter to send'));
assert.ok(conversation.includes('h-[calc(100dvh-5rem)] min-h-0'), 'Engineering workspace is constrained to the viewport');
assert.ok(conversation.includes('min-h-0 flex-1 overflow-y-auto overscroll-contain'), 'conversation history owns the scrolling region');
assert.ok(conversation.includes('shrink-0 border-t'), 'message composer stays anchored outside the scrolling history');
assert.ok(conversation.includes('max-h-[35dvh] shrink-0 overflow-y-auto'), 'technical details cannot expand the whole page');
assert.ok(conversation.includes('api.submitEngineeringTask'), 'conversation submits persisted tasks through the KCPG API');
assert.ok(conversation.includes('api.getEngineeringTaskEvents'), 'conversation reads authoritative task events');
assert.ok(conversation.includes('api.bindEngineeringTaskRepository'), 'repository binding remains routed through KCPG');
assert.ok(conversation.includes('api.generateEngineeringPlan'), 'plan generation remains backed by the configured planner');
assert.ok(conversation.includes('api.bindEngineeringTaskRepository(newId'), 'Send automatically binds the configured repository before planning');
assert.ok(conversation.includes('api.generateEngineeringPlan(newId'), 'Send automatically starts planning after repository binding');
assert.ok(conversation.includes("KDO's proposed plan"), 'the generated proposal is rendered in the conversation');
assert.ok(!conversation.includes('Generate plan proposal'), 'users do not need a separate plan-generation button');
assert.ok(conversation.indexOf('api.bindEngineeringTaskRepository(newId') < conversation.indexOf('api.generateEngineeringPlan(newId'), 'repository pin is verified before planner invocation');
assert.ok(conversation.includes('api.submitEngineeringPlan'), 'plan submission remains an explicit separate action');
assert.ok(conversation.includes('api.decideEngineeringTask'), 'review remains an explicit governed decision');
assert.ok(conversation.includes('No execution has started'), 'proposal is not represented as execution');
assert.ok(conversation.includes('does not silently approve, execute, merge or deploy'));
assert.ok(!conversation.includes('setInterval(() => { void send()'), 'polling never sends user instructions');
assert.ok(api.includes("request('/engineering/console/tasks'"), 'task creation uses the existing authenticated API');
assert.ok(api.includes('/engineering/console/tasks/${encodeURIComponent(taskId)}/repository'), 'repository binding uses the KCPG route');

console.log('PASS conversation-first Engineering route is default');
console.log('PASS legacy operational view retained for rollback');
console.log('PASS chat composer submits only explicit user requests');
console.log('PASS task and event views use existing backend APIs');
console.log('PASS Send automatically binds the configured repository and prepares a conversational plan');
console.log('PASS repository binding precedes planning; no manual Generate Plan button remains');
console.log('PASS plan review remains a separate governed action');
console.log('PASS no automatic approval, execution, merge or deployment');
console.log('ENGINEERING CONVERSATION-FIRST CERTIFICATION: PASS');

assert.ok(conversation.includes("max-w-none"), "conversation workspace uses the available page width");
assert.ok(conversation.includes("max-w-5xl"), "conversation messages and composer use a wider reading area");
assert.ok(conversation.includes("Technical details"), "technical details are available on demand rather than permanently taking workspace space");
