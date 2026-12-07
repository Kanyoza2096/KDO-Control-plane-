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

assert.ok(page.includes('OBJECTIVE COMPOSER'), 'primary objective composer is present');
assert.ok(page.includes('id="kdo-engineering-objective"'), 'composer exposes the natural-language objective field');
assert.ok(page.includes('Start Engineering'), 'one clear Start Engineering action is present');
assert.ok(page.includes('disabled={submitting || !objective.trim()}'), 'Start Engineering requires an objective');
assert.ok(page.includes('startEngineering'), 'start handler is present');
assert.ok(page.includes('Advanced / Governance'), 'advanced governance toggle is present');
assert.ok(page.includes('Pinned immutable base SHA'), 'immutable base SHA is shown in advanced governance');
assert.ok(page.includes('Raw activity events'), 'raw events are kept in advanced governance');
assert.ok(page.includes('Structured task evidence'), 'structured evidence is kept in advanced governance');
assert.ok(page.includes('Repository binding required'), 'unbound tasks surface the binding prerequisite');
assert.ok(page.includes('Bind selected repository'), 'existing unbound tasks expose the binding action');
assert.ok(page.includes('ENGINEERING_REPOSITORY_BINDING_DEPENDENCY'), 'missing Control Plane gateway dependency is visible');
assert.ok(page.includes('Repository binding is paused'), 'binding UI clearly states that it is paused');
assert.ok(page.includes("setCurrentPage('github')"), 'repository connection routes to the existing GitHub connector page');
assert.ok(page.includes('This view will not invent activity.'), 'empty activity is explicitly truthful');
assert.ok(page.includes('Not exposed by this view; backend policy remains authoritative'), 'admission/execution limits are stated');
assert.ok(page.includes('separate governed action required'), 'merge/deploy remains a separate governed action');
assert.ok(!/agents are running/i.test(page), 'the UI does not pretend agents are running');

const startStart = page.indexOf('const startEngineering = async () => {');
const startEnd = page.indexOf('const generatePlan = async () => {', startStart);
assert.ok(startStart >= 0 && startEnd > startStart, 'startEngineering handler is present');
const startHandler = page.slice(startStart, startEnd);
assert.ok(startHandler.includes('api.submitEngineeringTask'), 'Start Engineering creates a task through the existing API');
assert.ok(startHandler.includes('repositoryBindingReady'), 'Start Engineering reports the binding gateway state');
assert.ok(!startHandler.includes('bindEngineeringTaskRepository'), 'Start Engineering does not call an unexposed binding route');
assert.ok(!startHandler.includes('expected_revision'), 'Start Engineering does not prepare a binding payload before the gateway route exists');
assert.ok(!page.includes('bindEngineeringTaskRepository'), 'the frontend exposes no direct binding call');
assert.ok(!/generateEngineeringPlan|submitEngineeringPlan|decideEngineeringTask|dispatchGovernedCommand/.test(startHandler), 'Start Engineering does not generate/submit/approve plans or dispatch commands');
assert.ok(!/\b(admit|build|merge|deploy)\b/i.test(startHandler), 'Start Engineering does not admit jobs, execute builds, merge, or deploy');

const effects = page.slice(0, startStart);
assert.ok(!/useEffect\([\s\S]*?startEngineering\s*\(/.test(effects), 'the workspace never auto-starts a task on mount or polling');

assert.ok(model.includes('normalizeActivityEvents'), 'activity model is isolated for testing');
assert.ok(model.includes('outcomeFacts'), 'outcome model is isolated for testing');
assert.equal(pkg.scripts?.['test:engineering-workspace-ux'], 'node --import tsx scripts/engineering-workspace-ux-certify.mjs');

console.log('PASS short SHA and repository pin labels');
console.log('PASS activity normalization and tone mapping');
console.log('PASS outcome fact extraction');
console.log('PASS conversational composer and single Start action wiring');
console.log('PASS advanced/governance containment for low-level detail');
console.log('PASS paused binding gateway dependency');
console.log('PASS Start Engineering authority and non-execution boundary');
console.log('PASS no auto-start behavior');
console.log('ENGINEERING WORKSPACE UX CERTIFICATION: PASS');
