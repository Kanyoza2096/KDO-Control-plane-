import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {
  PENDING_REVIEW_STATES,
  TERMINAL_REVIEW_STATES,
  buildConversationThread,
  classifyUserMessage,
  derivePendingDecision,
  humanizeEventType,
  planStepsFromPlanPayload,
  readPlanSteps,
  resolveRepositoryFromMessage,
  resolveRepositoryRequest,
  revisionOf,
  taskIdOf,
  taskStateOf,
} from '../src/pages/SoftwareEngineering/conversationModel.ts';

const root = process.cwd();
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const pkg = JSON.parse(read('package.json'));
const page = read('src/pages/SoftwareEngineering/EngineeringConversationPage.tsx');
const model = read('src/pages/SoftwareEngineering/conversationModel.ts');
const api = read('src/lib/apiClient.ts');
const SHA = 'a'.repeat(40);

// ── Natural-language routing ────────────────────────────────────────────────
assert.equal(classifyUserMessage('build a calculator', { hasActiveTask: false }), 'new-task');
assert.equal(classifyUserMessage('retry generating the plan', { hasActiveTask: true }), 'retry-plan');
assert.equal(classifyUserMessage('continue', { hasActiveTask: true }), 'retry-plan');
assert.equal(classifyUserMessage('Continue with the plan', { hasActiveTask: true }), 'retry-plan');
assert.equal(classifyUserMessage('please try again', { hasActiveTask: true }), 'retry-plan');
assert.equal(classifyUserMessage('regenerate the plan', { hasActiveTask: true }), 'retry-plan');
assert.equal(classifyUserMessage('go ahead', { hasActiveTask: true }), 'retry-plan');
assert.equal(classifyUserMessage('new task: add OAuth login', { hasActiveTask: true }), 'new-task');
assert.equal(classifyUserMessage('start a new request', { hasActiveTask: true }), 'new-task');
assert.equal(classifyUserMessage('another task please', { hasActiveTask: true }), 'new-task');
assert.equal(classifyUserMessage('add regression tests for the history bug', { hasActiveTask: true }), 'follow-up');
assert.equal(classifyUserMessage('build a settings page', { hasActiveTask: true }), 'follow-up');

// ── Repository extraction from conversation ─────────────────────────────────
assert.equal(resolveRepositoryFromMessage('use repository Kanyoza2096/react-native_calculator please'), 'Kanyoza2096/react-native_calculator');
assert.equal(resolveRepositoryFromMessage('repo: owner/repo'), 'owner/repo');
assert.equal(resolveRepositoryFromMessage('Kanyoza2096/react-native_calculator'), 'Kanyoza2096/react-native_calculator');
assert.equal(resolveRepositoryFromMessage('and/or'), null);
assert.equal(resolveRepositoryFromMessage('repository is missing'), null);
assert.equal(resolveRepositoryFromMessage('https://github.com/owner/repo'), null);
assert.equal(resolveRepositoryFromMessage('just chatting'), null);

// The reported objective must resolve to the exact repository it names.
const REPORTED_OBJECTIVE = 'Create a test task to inspect Kanyoza2096/react-native_calculator at its bound revision. Analyse the existing calculator structure and propose a small, sensible unit-testing improvement. Generate and persist the plan for review only. Do not modify files, execute a build, commit, push, merge or deploy.';
const objectiveRepository = resolveRepositoryRequest(REPORTED_OBJECTIVE);
assert.equal(objectiveRepository.error, null);
assert.equal(objectiveRepository.repository, 'Kanyoza2096/react-native_calculator');

// A plain owner/name in a normal sentence needs no "repo" keyword, and the
// underscore in the repository name is preserved exactly.
assert.equal(resolveRepositoryRequest('please use Kanyoza2096/react-native_calculator at its bound revision').repository, 'Kanyoza2096/react-native_calculator');
assert.equal(resolveRepositoryRequest('Inspect owner/my_repo for flaky tests').repository, 'owner/my_repo');
assert.equal(resolveRepositoryRequest('bind it to owner/repo.').repository, 'owner/repo');

// URLs are rejected with the real reason instead of being guessed at.
for (const urlMessage of [
  'https://github.com/Kanyoza2096/react-native_calculator',
  'use https://github.com/Kanyoza2096/react-native_calculator please',
  'git@github.com:Kanyoza2096/react-native_calculator.git',
  'github.com/Kanyoza2096/react-native_calculator',
]) {
  const resolved = resolveRepositoryRequest(urlMessage);
  assert.equal(resolved.repository, null, `URL must not resolve to a repository: ${urlMessage}`);
  assert.equal(resolved.error, 'Use owner/name, not a repository URL.', `URL must report the URL error: ${urlMessage}`);
}

// Ambiguous messages and non-repository tokens are never bound.
assert.equal(resolveRepositoryRequest('compare owner/one with owner/two').repository, null);
assert.match(resolveRepositoryRequest('compare owner/one with owner/two').error, /more than one owner\/name/);
assert.equal(resolveRepositoryRequest('the build failed on 2024/12/12').repository, null);
assert.equal(resolveRepositoryRequest('edit src/pages/SoftwareEngineering/index.tsx').repository, null);
assert.equal(resolveRepositoryRequest('no repository here').error, null);

// ── Plan and pending-decision derivation ────────────────────────────────────
assert.deepEqual(planStepsFromPlanPayload({ steps: ['one', 'two'] }), ['one', 'two']);
assert.deepEqual(planStepsFromPlanPayload({ data: { steps: ['one'] } }), ['one']);
assert.deepEqual(planStepsFromPlanPayload({ plan: { steps: ['a', 'b'] } }), ['a', 'b']);
assert.deepEqual(planStepsFromPlanPayload({ steps: ['', '  ', 1] }), []);
assert.deepEqual(readPlanSteps({ evidence: { plan_review: { steps: ['inspect', 'implement'] } } }), ['inspect', 'implement']);
assert.deepEqual(readPlanSteps({ plan: { steps: ['a'] } }), ['a']);

const pendingReview = derivePendingDecision({ status: 'proposed', revision: 3 }, {
  evidence: { plan_review: { state: 'submitted', steps: ['a'] } },
});
assert.equal(pendingReview.pending, true);
assert.equal(pendingReview.reviewPending, true);
assert.equal(pendingReview.revision, 3);
assert.equal(pendingReview.state, 'submitted');
assert.ok(PENDING_REVIEW_STATES.includes('submitted'));
assert.ok(PENDING_REVIEW_STATES.includes('awaiting_review'));
assert.ok(PENDING_REVIEW_STATES.includes('pending_approval'));
assert.ok(!PENDING_REVIEW_STATES.includes('approval_required'), 'approval_required is not a pending review state');
assert.ok(TERMINAL_REVIEW_STATES.includes('approved'));
assert.ok(TERMINAL_REVIEW_STATES.includes('rejected'));
assert.ok(TERMINAL_REVIEW_STATES.includes('closed'));

const awaitingReview = derivePendingDecision({ status: 'proposed', revision: 4 }, {
  evidence: { plan_review: { state: 'awaiting_review', steps: ['a', 'b'] } },
});
assert.equal(awaitingReview.pending, true);
assert.equal(awaitingReview.reviewPending, true);
assert.equal(awaitingReview.state, 'awaiting_review');

// A submitted review with a valid revision and plan is authoritative.
const submittedWithLocalPlan = derivePendingDecision(
  { status: 'proposed', revision: 2 },
  { evidence: { plan_review: { state: 'submitted' } } },
  ['inspect', 'implement', 'test'],
);
assert.equal(submittedWithLocalPlan.pending, true);
assert.equal(submittedWithLocalPlan.reviewPending, true);

// A review may be pending even when the UI cannot yet render controls.
const reviewWithoutEvidence = derivePendingDecision(
  { status: 'proposed' },
  { evidence: { plan_review: { state: 'submitted' } } },
);
assert.equal(reviewWithoutEvidence.pending, false);
assert.equal(reviewWithoutEvidence.reviewPending, true);
assert.equal(reviewWithoutEvidence.revision, null);

// An explicit task state can be authoritative only when no review state exists,
// and only with a valid revision and reviewable plan.
assert.equal(derivePendingDecision({ status: 'awaiting_approval', revision: 4 }, null).pending, false);
assert.equal(derivePendingDecision({ status: 'awaiting_approval', revision: 4 }, { evidence: { plan_review: { steps: ['a'] } } }).pending, true);
assert.equal(derivePendingDecision({ status: 'pending review', revision: 4 }, { evidence: { plan_review: { steps: ['a'] } } }).pending, true);
assert.equal(derivePendingDecision({ status: 'in-review', revision: 4 }, { evidence: { plan_review: { steps: ['a'] } } }).pending, true);

// approval_required is a policy flag, not proof of a submitted plan.
const policyOnly = derivePendingDecision(
  { status: 'proposed', revision: 2, approval_required: true },
  { evidence: { plan_review: { steps: ['a'] } } },
);
assert.equal(policyOnly.pending, false, 'approval_required=true must not render controls without a pending review');
assert.equal(policyOnly.reviewPending, false);

const policyTaskState = derivePendingDecision(
  { status: 'approval_required', revision: 2, approval_required: true },
  { evidence: { plan_review: { steps: ['a'] } } },
);
assert.equal(policyTaskState.pending, false, 'approval required task state is policy, not a pending review');
assert.equal(policyTaskState.reviewPending, false);

// A reviewable plan and a valid revision are both required.
assert.equal(derivePendingDecision({ status: 'proposed', revision: 2 }, { evidence: { plan_review: { state: 'submitted', steps: [] } } }).pending, false);
assert.equal(derivePendingDecision({ status: 'proposed', revision: 0 }, { evidence: { plan_review: { state: 'submitted', steps: ['a'] } } }).pending, false);
assert.equal(derivePendingDecision({ status: 'proposed', revision: 2 }, null).pending, false);

// Terminal review states always win over task status and policy flags.
for (const reviewState of ['approved', 'rejected', 'closed', 'cancelled', 'canceled', 'expired', 'superseded', 'withdrawn']) {
  const terminal = derivePendingDecision(
    { status: 'awaiting_approval', revision: 3, approval_required: true },
    { evidence: { plan_review: { state: reviewState, steps: ['a'] } } },
  );
  assert.equal(terminal.pending, false, `terminal review state ${reviewState} must never render controls`);
  assert.equal(terminal.reviewPending, false);
  assert.equal(terminal.state, reviewState);
}

// Review state takes precedence over a contradictory task status.
const approvedWithPendingTaskStatus = derivePendingDecision(
  { status: 'awaiting_approval', revision: 3, approval_required: true },
  { evidence: { plan_review: { state: 'approved', steps: ['a'] } } },
);
assert.equal(approvedWithPendingTaskStatus.pending, false);
assert.equal(approvedWithPendingTaskStatus.state, 'approved');

const submittedWithApprovedTaskStatus = derivePendingDecision(
  { status: 'approved', revision: 3 },
  { evidence: { plan_review: { state: 'submitted', steps: ['a'] } } },
);
assert.equal(submittedWithApprovedTaskStatus.pending, true);
assert.equal(submittedWithApprovedTaskStatus.state, 'submitted');

assert.equal(taskIdOf({ task_id: 't1' }), 't1');
assert.equal(taskIdOf({ id: 't2' }), 't2');
assert.equal(taskStateOf({ status: 'AWAITING_APPROVAL' }), 'awaiting approval');
assert.equal(taskStateOf({ status: 'awaiting-approval' }), 'awaiting approval');
assert.equal(taskStateOf({ status: 'awaiting_approval' }, { status: 'approved' }), 'approved', 'detail status is authoritative over a stale task-list status');
assert.equal(revisionOf({ revision: 5 }), 5);
assert.equal(revisionOf({ revision: 1.5 }), null);

// ── Conversational lifecycle sourced from task/evidence ─────────────────────
const task = { task_id: 'task-1', objective: 'Build calculator', status: 'proposed', created_at: '2026-12-12T10:00:00Z' };
const detail = {
  task_id: 'task-1',
  revision: 3,
  repository: { full_name: 'owner/repo', base_ref: 'main', base_sha: SHA },
  evidence: { plan_review: { state: 'submitted', steps: ['Inspect', 'Implement', 'Test'] } },
};
const thread = buildConversationThread({ task, detail, events: [] });
assert.equal(thread.taskId, 'task-1');
assert.equal(thread.objective, 'Build calculator');
assert.deepEqual(thread.planSteps, ['Inspect', 'Implement', 'Test']);
assert.equal(thread.pending.pending, true);
assert.equal(thread.pending.revision, 3);
assert.equal(thread.repositoryLabel, 'owner/repo');
assert.deepEqual(thread.messages.map(message => message.label), [
  'Request received',
  'Repository verified',
  'Plan prepared',
  'Waiting for approval',
]);
assert.ok(thread.messages[1].text.includes('owner/repo'));
assert.ok(thread.messages[1].text.includes('aaaaaaaaaaaa'));

const eventThread = buildConversationThread({
  task,
  detail: { ...detail, evidence: { plan_review: { state: 'proposed', steps: [] } } },
  events: [
    { sequence: 1, event_type: 'build.started', payload: { message: 'Build started in isolated workspace' }, created_at: '2026-12-12T10:01:00Z' },
    { sequence: 2, event_type: 'tests.passed', summary: '12 tests passed' },
  ],
});
assert.ok(eventThread.messages.some(message => message.label === 'Build started' && message.text === 'Build started in isolated workspace'));
assert.ok(eventThread.messages.some(message => message.label === 'Tests completed' && message.text === '12 tests passed'));
assert.ok(eventThread.messages.every(message => message.role === 'kdo'));

const incompleteReviewThread = buildConversationThread({
  task: { task_id: 'task-incomplete', objective: 'Awaiting review', status: 'proposed' },
  detail: { task_id: 'task-incomplete', revision: 2, evidence: { plan_review: { state: 'submitted' } } },
  events: [],
});
assert.equal(incompleteReviewThread.pending.pending, false);
assert.equal(incompleteReviewThread.pending.reviewPending, true);
assert.ok(incompleteReviewThread.messages.some(message => message.label === 'Review evidence incomplete'), 'missing plan/revision is explained truthfully');

const emptyThread = buildConversationThread({ task: {}, detail: null, events: [] });
assert.deepEqual(emptyThread.messages, []);
assert.deepEqual(emptyThread.planSteps, []);
assert.equal(emptyThread.pending.pending, false);
assert.equal(emptyThread.taskId, '');

const unverifiedBindingThread = buildConversationThread({
  task: { task_id: 'task-unverified', objective: 'Inspect calculator', status: 'proposed' },
  detail: { task_id: 'task-unverified', revision: 1, repository: { full_name: 'owner/repo', base_ref: 'main' } },
  events: [{ sequence: 1, event_type: 'repository.pinned', summary: 'Repository pinned' }],
});
assert.ok(unverifiedBindingThread.messages.some(message => message.label === 'Repository binding unverified'), 'a repository without an immutable SHA is never presented as verified');
assert.ok(!unverifiedBindingThread.messages.some(message => message.label === 'Repository verified'), 'event labels cannot prove verification');
assert.equal(unverifiedBindingThread.pending.pending, false);

assert.equal(humanizeEventType('repository.pinned'), 'Repository binding reported');
assert.equal(humanizeEventType('plan.submitted'), 'Waiting for approval');
assert.equal(humanizeEventType('tests.passed'), 'Tests completed');
assert.equal(humanizeEventType('worker.heartbeat'), 'Execution update');
assert.equal(humanizeEventType(''), 'Engineering update');

// ── Conversation page contract ──────────────────────────────────────────────
assert.ok(page.includes('classifyUserMessage'), 'page routes natural-language messages');
assert.ok(page.includes('hasActiveTask: Boolean(currentId)'), 'routing is aware of the selected task');
assert.ok(page.includes("if (intent === 'new-task')"), 'new tasks are explicit');
assert.ok(page.includes('await continueTask(currentId, request, intent)'), 'follow-ups stay on the selected task');
assert.ok(page.includes('const continueTask = async (taskId: string, request: string, intent: UserMessageIntent)'));
assert.ok(page.includes("if (intent === 'retry-plan')"), 'retry/continue requests are handled');
assert.ok(page.includes('preparePlan(taskId)'), 'retry reuses the existing task ID');
assert.ok(page.includes('api.generateEngineeringPlan(taskId)'), 'plan generation is called for the existing task');
assert.ok(page.includes('api.submitEngineeringPlan(taskId, steps)'), 'generated plans are persisted for review');
assert.ok(page.includes('api.bindEngineeringTaskRepository(createdId, built.payload)'), 'new tasks auto-bind the configured repository');
assert.ok(page.includes('DEFAULT_REPOSITORY_FULL_NAME'), 'the configured default repository is used');
assert.ok(page.includes('resolveRepositoryRequest(request)'), 'a repository named in the conversation is resolved with its validation error');
assert.ok(page.includes('verifyRepositoryBinding({'), 'bind responses and refreshed task evidence are verified before planning');
assert.ok(page.includes('repositoryRequest.repository ?? DEFAULT_REPOSITORY_FULL_NAME'), 'the objective repository is used, with the configured default only as a fallback');
assert.ok(page.includes('repositoryFullNameMatches'), 'an already bound task must match the requested repository');
assert.ok(!page.includes('if (boundTaskId && boundTaskId !=='), 'a bind response without a task identity is no longer accepted');
assert.ok(page.includes('api.decideEngineeringTask(currentId, decision, pending.revision)'), 'approval uses the existing revision-bound API');
assert.ok(page.includes('pending.pending && <div'), 'Approve/Reject render only for a backend-reported pending decision');
assert.ok(page.includes('!canReview'), 'role checks are retained');
assert.ok(page.includes('!pending.revision'), 'revision checks are retained');
assert.ok(page.includes('pendingNow.pending || pendingNow.reviewPending'), 'a reported pending review blocks duplicate plan generation');
assert.ok(page.includes('pending.reviewPending && !pending.pending'), 'the UI explains when review evidence is incomplete');
assert.ok(page.includes('Recorded in this browser only'), 'local follow-up messages are labelled as browser-only');
assert.ok(page.includes('not sent to the backend or an agent'), 'the UI does not claim local follow-ups reach an agent');
assert.ok(page.includes('ENGINEERING_TASK_MESSAGES_UNAVAILABLE_MESSAGE'), 'an unavailable follow-up route is explained from the contract');
assert.ok(page.includes('backend PR #706'), 'the composer names the backend rollout dependency');
assert.ok(!page.includes("I've added this to our conversation"), 'the UI does not imply a local follow-up was sent to the backend');

assert.ok(page.includes('Approval and execution are separate governed backend actions'), 'the plan card does not claim execution state');
assert.ok(!page.includes('Nothing has been built, merged or deployed'), 'the plan card does not make an absolute execution claim');

const continueSlice = page.slice(page.indexOf('const continueTask'), page.indexOf('const send = async'));
assert.ok(continueSlice.length > 0);
assert.ok(!continueSlice.includes('submitEngineeringTask'), 'retry/continuation never creates a duplicate task');
assert.ok(continueSlice.includes('generateEngineeringPlan') || continueSlice.includes('preparePlan'), 'retry/continuation targets the existing task planner');
assert.ok(continueSlice.indexOf('verifyRepositoryBinding({') >= 0 && continueSlice.indexOf('verifyRepositoryBinding({') < continueSlice.lastIndexOf('preparePlan(taskId)'), 'follow-up binding is verified before the planner runs');
assert.ok(continueSlice.includes('repositoryFullNameMatches'), 'follow-ups compare the requested repository with the bound one');

const startSlice = page.slice(page.indexOf('const startNewTask'), page.indexOf('const continueTask'));
assert.ok(startSlice.indexOf('resolveRepositoryRequest(request)') < startSlice.indexOf('api.bindEngineeringTaskRepository(createdId'), 'the objective repository is resolved before binding');
assert.ok(startSlice.indexOf('verifyRepositoryBinding({') < startSlice.indexOf('preparePlan(createdId)'), 'new-task binding is verified before the planner runs');
assert.ok(startSlice.indexOf('if (!verification.ok) throw') < startSlice.indexOf('preparePlan(createdId)'), 'a failed binding throws before plan generation');
assert.ok(startSlice.includes('repository_full_name: requestedRepository'), 'the resolved objective repository is the binding input');
assert.ok(startSlice.includes('I stopped before planning'), 'a bind failure states that planning did not run');
assert.ok(startSlice.includes('${message}'), 'the actual binding error is shown to the user');

const decideSlice = page.slice(page.indexOf('const decide = async'), page.indexOf('const selectTask'));
assert.ok(decideSlice.includes('decideEngineeringTask'));
assert.deepEqual([...new Set([...decideSlice.matchAll(/api\.(\w+)/g)].map(match => match[1]))], ['decideEngineeringTask'], 'a decision never starts a build or creates work');

// ── Composer and layout ─────────────────────────────────────────────────────
assert.ok(page.includes('h-[calc(100dvh-5rem)] min-h-0'), 'workspace is constrained to the viewport');
assert.ok(page.includes('overflow-hidden'), 'the whole page does not scroll');
assert.ok(page.includes('min-h-0 flex-1 overflow-y-auto overscroll-contain'), 'only the conversation scrolls');
assert.ok(page.includes('shrink-0 border-t'), 'the composer is fixed outside the scrolling region');
assert.ok(page.includes('Press Enter to send · Shift+Enter for a new line'), 'composer documents Enter and Shift+Enter');
assert.ok(page.includes("event.key === 'Enter' && !event.shiftKey"), 'Enter sends and Shift+Enter inserts a newline');
assert.ok(page.includes('aria-label="Send message"'), 'Send is the primary composer action');
assert.ok(page.includes('aria-label="Conversation history"'), 'task history is available in a subtle sidebar');
assert.ok(page.includes('lg:hidden'), 'history collapses on small screens');

for (const forbidden of [
  'Technical details',
  'Paperclip',
  'RefreshCw',
  'Refresh evidence',
  'Generate plan proposal',
  'Generate AI plan proposal',
  'Submit plan',
  'Submit plan for review',
  'Retry plan generation',
  'Bind verified repository',
  'Worker heartbeat',
  'Daytona',
  'evidence events',
  'Advanced / Governance',
  'kdo-engineering-repository',
  'repository-select',
  'max-h-[35dvh]',
  'setAdvanced',
  'capabilities?.',
  'worker_process_connected',
  'sandbox_execution',
  'evidence_records',
]) {
  assert.ok(!page.includes(forbidden), `conversation page must not include non-conversational UI: ${forbidden}`);
}

assert.ok(api.includes("request('/engineering/console/tasks'"), 'task creation uses the existing authenticated API');
assert.ok(api.includes('/engineering/console/tasks/${encodeURIComponent(taskId)}/repository'), 'repository binding uses the KCPG route');
assert.ok(api.includes('/engineering/console/tasks/${encodeURIComponent(taskId)}/plan/generate'), 'plan generation uses the KCPG route');
assert.ok(api.includes('/engineering/console/tasks/${encodeURIComponent(taskId)}/decision'), 'decisions use the KCPG route');
assert.ok(api.includes('/engineering/console/tasks/${encodeURIComponent(taskId)}/messages'), 'follow-up messages use the documented KCPG route');
assert.ok(api.includes('sendEngineeringTaskMessage'), 'the API client exposes the follow-up message method');
assert.ok(!api.includes('/engineering/console/tasks/${encodeURIComponent(taskId)}/continue'), 'no unsupported engineering continuation route is invented');
assert.equal(pkg.scripts?.['test:engineering-conversation-workspace'], 'node --import tsx scripts/engineering-conversation-workspace-certify.mjs');

console.log('PASS natural-language routing keeps retry/continue on the existing task');
console.log('PASS follow-ups do not create duplicate tasks');
console.log('PASS objective and follow-up repository resolution preserves owner/name and rejects URLs or ambiguity');
console.log('PASS binding verification requires task identity, matching repository and immutable SHA before planning');
console.log('PASS pending decisions require a submitted/awaiting review, valid revision and reviewable plan');
console.log('PASS approval_required policy flags never enable controls by themselves');
console.log('PASS approved/rejected/closed review states never render controls');
console.log('PASS lifecycle messages are sourced from task evidence and events');
console.log('PASS empty state fabricates no activity');
console.log('PASS composer owns Enter/Shift+Enter and only Send is primary');
console.log('PASS Approve/Reject are contextual and revision/role gated');
console.log('PASS non-conversational panels, drawers, badges and refresh controls are absent');
console.log('ENGINEERING CONVERSATION WORKSPACE CERTIFICATION: PASS');
