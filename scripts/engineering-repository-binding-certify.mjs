import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {
  DEFAULT_BASE_REF,
  DEFAULT_REPOSITORY_FULL_NAME,
  buildRepositoryBindingPayload,
  extractPinnedBaseSha,
  extractRepositoryBinding,
  isPinnedSha,
  repositoryFullNameMatches,
  validateBaseRef,
  validateRepositoryFullName,
  verifyRepositoryBinding,
} from '../src/pages/SoftwareEngineering/repositoryBinding.ts';
import {
  ENGINEERING_REPOSITORY_BINDING_BLOCKED_MESSAGE,
  ENGINEERING_REPOSITORY_BINDING_CONTRACT,
  ENGINEERING_REPOSITORY_BINDING_DEPENDENCY,
  ENGINEERING_REPOSITORY_BINDING_GATEWAY_PATH_TEMPLATE,
  ENGINEERING_REPOSITORY_BINDING_GATEWAY_READY,
  ENGINEERING_REPOSITORY_BINDING_ROUTE_TEMPLATE,
} from '../src/lib/engineeringGatewayContract.ts';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const pkg = JSON.parse(read('package.json'));
const api = read('src/lib/apiClient.ts');
const page = read('src/pages/SoftwareEngineering/index.tsx');
const helper = read('src/pages/SoftwareEngineering/repositoryBinding.ts');

const SHA1 = 'a'.repeat(40);
const SHA256 = 'b'.repeat(64);

assert.equal(DEFAULT_REPOSITORY_FULL_NAME, 'Kanyoza2096/react-native_calculator');
assert.equal(DEFAULT_BASE_REF, 'main');

for (const value of ['Kanyoza2096/react-native_calculator', 'owner/repo', 'a/b.c_d-e', '  owner/repo  ']) {
  assert.equal(validateRepositoryFullName(value), null, `expected valid repository: ${value}`);
}
for (const value of ['', '   ', 'owner', 'owner/repo/extra', '/repo', 'owner/', 'https://github.com/owner/repo', 'owner/re po', 'owner/repo name', '../repo', 'owner/..', 'own_er/repo', '-owner/repo', 'owner-/repo']) {
  assert.ok(validateRepositoryFullName(value), `expected invalid repository: ${value}`);
}

for (const value of ['', 'main', 'feature/repository-binding', 'v1.0.0', SHA1, SHA256]) {
  assert.equal(validateBaseRef(value), null, `expected valid base ref: ${value}`);
}
for (const value of ['bad ref', 'main..next', 'main@{1}', '/main', 'main/', 'a//b', 'main.', 'main.lock', '-main', 'main~1', 'main^', 'main:', 'main?', 'main*', 'main[', 'main\\x']) {
  assert.ok(validateBaseRef(value), `expected invalid base ref: ${value}`);
}

const built = buildRepositoryBindingPayload({ repository_full_name: '  Kanyoza2096/react-native_calculator  ', base_ref: '  main  ', expected_revision: 3 });
assert.deepEqual(built, {
  ok: true,
  payload: { repository_full_name: 'Kanyoza2096/react-native_calculator', base_ref: 'main', expected_revision: 3 },
});
const noBaseRef = buildRepositoryBindingPayload({ repository_full_name: 'owner/repo', base_ref: '   ', expected_revision: '2' });
assert.deepEqual(noBaseRef, { ok: true, payload: { repository_full_name: 'owner/repo', expected_revision: 2 } });
assert.equal('base_ref' in (noBaseRef.ok ? noBaseRef.payload : {}), false);
for (const expected_revision of [0, -1, 1.5, null, undefined, 'abc']) {
  const result = buildRepositoryBindingPayload({ repository_full_name: 'owner/repo', expected_revision });
  assert.equal(result.ok, false, `expected revision rejection: ${String(expected_revision)}`);
}
assert.equal(buildRepositoryBindingPayload({ repository_full_name: 'invalid', expected_revision: 1 }).ok, false);
assert.equal(buildRepositoryBindingPayload({ repository_full_name: 'owner/repo', base_ref: 'bad ref', expected_revision: 1 }).ok, false);

assert.equal(isPinnedSha(SHA1), true);
assert.equal(isPinnedSha(SHA256), true);
assert.equal(isPinnedSha('abc'), false);
assert.equal(isPinnedSha('z'.repeat(40)), false);
assert.equal(extractPinnedBaseSha({ base_sha: SHA1 }), SHA1);
assert.equal(extractPinnedBaseSha({ data: { task: { repository: { base_sha: SHA1 } } } }), SHA1);
assert.equal(extractPinnedBaseSha({ task: { repository_binding: { pinned_sha: SHA256 } } }), SHA256);
assert.equal(extractPinnedBaseSha({ pinned_revision: SHA1 }), SHA1);
assert.equal(extractPinnedBaseSha({ base_revision: SHA1 }), SHA1);
assert.equal(extractPinnedBaseSha({ repository: { sha: SHA1 } }), SHA1);
assert.equal(extractPinnedBaseSha({ evidence: { sha: SHA1 } }), null);
assert.equal(extractPinnedBaseSha({ base_sha: 'not-a-sha' }), null);

assert.deepEqual(extractRepositoryBinding({ repository_ref: null, base_revision: null }), {
  repository_full_name: null,
  base_ref: null,
  base_revision: null,
  base_sha: null,
});
assert.deepEqual(extractRepositoryBinding({ repository_full_name: 'owner/repo', base_ref: 'main', base_revision: 'revision-1', base_sha: SHA1 }), {
  repository_full_name: 'owner/repo',
  base_ref: 'main',
  base_revision: 'revision-1',
  base_sha: SHA1,
});
assert.deepEqual(extractRepositoryBinding({ task: { repository: { full_name: 'owner/repo', base_ref: 'main', base_sha: SHA1 } } }), {
  repository_full_name: 'owner/repo',
  base_ref: 'main',
  base_revision: SHA1,
  base_sha: SHA1,
});
assert.deepEqual(extractRepositoryBinding({ repository: { full_name: 'owner/repo', ref: 'main', revision: SHA1 } }), {
  repository_full_name: 'owner/repo',
  base_ref: 'main',
  base_revision: SHA1,
  base_sha: SHA1,
});
assert.equal(extractRepositoryBinding({ repository_ref: 'https://github.com/owner/repo' }).repository_full_name, 'https://github.com/owner/repo');

// ── Binding response + persisted evidence verification ──────────────────────
const TASK_ID = 'task-abc';
const REPO = 'Kanyoza2096/react-native_calculator';
const bindingResponse = {
  task_id: TASK_ID,
  repository: { full_name: REPO, base_ref: 'main', base_sha: SHA1 },
};
const persistedDetail = {
  task_id: TASK_ID,
  revision: 2,
  repository: { full_name: REPO, base_ref: 'main', base_sha: SHA1 },
};

assert.equal(repositoryFullNameMatches(REPO, 'kanyoza2096/REACT-NATIVE_CALCULATOR'), true);
assert.equal(repositoryFullNameMatches(REPO, 'Kanyoza2096/react-native-calculator'), false);
assert.equal(repositoryFullNameMatches(null, REPO), false);

const verified = verifyRepositoryBinding({ taskId: TASK_ID, requestedFullName: REPO, response: bindingResponse, detail: persistedDetail });
assert.equal(verified.ok, true);
assert.equal(verified.error, null);
assert.equal(verified.binding.repository_full_name, REPO);
assert.equal(verified.binding.base_sha, SHA1);
assert.equal(verifyRepositoryBinding({ taskId: TASK_ID, requestedFullName: REPO, response: bindingResponse }).ok, true, 'a bind response alone can be verified');
assert.equal(verifyRepositoryBinding({ taskId: TASK_ID, requestedFullName: REPO, detail: persistedDetail }).ok, true, 'persisted evidence alone can be verified');

// The underscore in the repository name must survive unchanged.
assert.equal(verifyRepositoryBinding({ taskId: TASK_ID, requestedFullName: REPO, response: bindingResponse, detail: persistedDetail }).binding.repository_full_name, REPO);

// GitHub is case-insensitive, so a differently-cased echo still matches.
assert.equal(verifyRepositoryBinding({
  taskId: TASK_ID,
  requestedFullName: 'kanyoza2096/React-Native_Calculator',
  response: bindingResponse,
  detail: persistedDetail,
}).ok, true);

const missingResponseTaskId = verifyRepositoryBinding({
  taskId: TASK_ID,
  requestedFullName: REPO,
  response: { repository: { full_name: REPO, base_sha: SHA1 } },
  detail: persistedDetail,
});
assert.equal(missingResponseTaskId.ok, false);
assert.equal(missingResponseTaskId.stage, 'response');
assert.match(missingResponseTaskId.error, /did not confirm the task identity/);

const mismatchedResponseTask = verifyRepositoryBinding({
  taskId: TASK_ID,
  requestedFullName: REPO,
  response: { ...bindingResponse, task_id: 'task-other' },
  detail: persistedDetail,
});
assert.equal(mismatchedResponseTask.ok, false);
assert.equal(mismatchedResponseTask.stage, 'response');
assert.match(mismatchedResponseTask.error, /task-other/);

const mismatchedRepository = verifyRepositoryBinding({
  taskId: TASK_ID,
  requestedFullName: REPO,
  response: { task_id: TASK_ID, repository: { full_name: 'someone/else', base_sha: SHA1 } },
  detail: persistedDetail,
});
assert.equal(mismatchedRepository.ok, false);
assert.equal(mismatchedRepository.stage, 'response');
assert.match(mismatchedRepository.error, /someone\/else/);
assert.match(mismatchedRepository.error, /Kanyoza2096\/react-native_calculator/);

const missingResponseSha = verifyRepositoryBinding({
  taskId: TASK_ID,
  requestedFullName: REPO,
  response: { task_id: TASK_ID, repository: { full_name: REPO, base_ref: 'main' } },
  detail: persistedDetail,
});
assert.equal(missingResponseSha.ok, false);
assert.equal(missingResponseSha.stage, 'response');
assert.match(missingResponseSha.error, /immutable commit SHA/);
assert.match(missingResponseSha.error, /no plan was generated/i);

const unpersistedBinding = verifyRepositoryBinding({
  taskId: TASK_ID,
  requestedFullName: REPO,
  response: bindingResponse,
  detail: { task_id: TASK_ID, revision: 2, repository: null },
});
assert.equal(unpersistedBinding.ok, false);
assert.equal(unpersistedBinding.stage, 'persisted');
assert.match(unpersistedBinding.error, /does not report a bound repository/);

const unpersistedSha = verifyRepositoryBinding({
  taskId: TASK_ID,
  requestedFullName: REPO,
  response: bindingResponse,
  detail: { task_id: TASK_ID, revision: 2, repository: { full_name: REPO, base_ref: 'main' } },
});
assert.equal(unpersistedSha.ok, false);
assert.equal(unpersistedSha.stage, 'persisted');
assert.match(unpersistedSha.error, /immutable commit SHA/);

const persistedMismatch = verifyRepositoryBinding({
  taskId: TASK_ID,
  requestedFullName: REPO,
  response: bindingResponse,
  detail: { task_id: TASK_ID, revision: 2, repository: { full_name: 'someone/else', base_sha: SHA1 } },
});
assert.equal(persistedMismatch.ok, false);
assert.equal(persistedMismatch.stage, 'persisted');

const persistedOtherTask = verifyRepositoryBinding({
  taskId: TASK_ID,
  requestedFullName: REPO,
  response: bindingResponse,
  detail: { ...persistedDetail, task_id: 'task-other' },
});
assert.equal(persistedOtherTask.ok, false);
assert.equal(persistedOtherTask.stage, 'persisted');
assert.match(persistedOtherTask.error, /task-other/);

const contract = read('src/lib/engineeringGatewayContract.ts');
assert.equal(ENGINEERING_REPOSITORY_BINDING_GATEWAY_READY, true, 'deployed KCPG repository binding route is enabled');
assert.equal(ENGINEERING_REPOSITORY_BINDING_ROUTE_TEMPLATE, '/engineering/console/tasks/{task_id}/repository');
assert.equal(ENGINEERING_REPOSITORY_BINDING_GATEWAY_PATH_TEMPLATE, '/api/v1/engineering/console/tasks/{task_id}/repository');
assert.equal(ENGINEERING_REPOSITORY_BINDING_CONTRACT.method, 'POST');
assert.deepEqual([...ENGINEERING_REPOSITORY_BINDING_CONTRACT.requiredHeaders], ['Cookie session', 'X-Workspace-ID', 'X-Correlation-ID']);
assert.deepEqual([...ENGINEERING_REPOSITORY_BINDING_CONTRACT.bodyFields], ['repository_full_name', 'base_ref?', 'expected_revision']);
assert.ok(ENGINEERING_REPOSITORY_BINDING_DEPENDENCY.includes('KCPG-Gateway exposes'));
assert.ok(contract.includes('gateway-only; no direct backend origin; no browser-side bypass'));
assert.ok(api.includes('bindEngineeringTaskRepository'), 'API client exposes the repository binding method');
assert.ok(api.includes('/engineering/console/tasks/${encodeURIComponent(taskId)}/repository'), 'API client uses the KCPG repository binding route');
assert.ok(page.includes('id="kdo-engineering-repository-select"'), 'inspector renders a connected-repository selector');
assert.ok(page.includes('id="kdo-engineering-repository"'), 'inspector renders an explicit repository full-name input');
assert.ok(page.includes('id="kdo-engineering-base-ref"'), 'inspector renders an editable base-ref input');
assert.ok(page.includes('Pinned immutable base SHA'), 'inspector labels the pinned immutable base SHA');
assert.ok(page.includes('repositoryBinding.base_sha'), 'inspector renders the reported pinned SHA');
assert.ok(page.includes('api.getRepos()'), 'inspector uses the existing repository-list API');
assert.ok(page.includes('normalizeGitHubRepoResponse'), 'inspector rejects unverified repository inventory');
assert.ok(page.includes('recordsAvailable'), 'inspector only offers live repository records');
assert.ok(page.includes('Not supplied by the binding response'), 'inspector does not invent a missing pinned SHA');
assert.ok(page.includes('ENGINEERING_REPOSITORY_BINDING_DEPENDENCY'), 'inspector retains the gateway contract dependency text');
assert.ok(page.includes('ENGINEERING_REPOSITORY_BINDING_BLOCKED_MESSAGE'), 'binding action fails closed if gateway readiness is disabled');
assert.ok(page.includes('if (!repositoryBindingReady)'), 'binding action checks gateway readiness before doing anything');
assert.ok(page.includes('disabled={!repositoryBindingReady || !canBind || !repositoryFullName.trim() || !Number.isInteger(taskRevision) || taskRevision < 1 || bindBusy}'), 'binding action requires operator role, task revision and idle state');
assert.ok(page.includes('api.bindEngineeringTaskRepository(id, built.payload)'), 'binding action invokes the authenticated gateway client');
assert.ok(page.includes('buildRepositoryBindingPayload'), 'binding action validates repository and revision payload');

const bindFunctionStart = page.indexOf('const bindRepository = async () => {');
const bindFunctionEnd = page.indexOf('const focusProjectSelection = () => {', bindFunctionStart);
assert.ok(bindFunctionStart >= 0 && bindFunctionEnd > bindFunctionStart, 'binding handler is present');
const bindFunction = page.slice(bindFunctionStart, bindFunctionEnd);
assert.ok(bindFunction.includes('ENGINEERING_REPOSITORY_BINDING_BLOCKED_MESSAGE'), 'binding handler remains fail-closed if gateway readiness is withdrawn');
assert.ok(bindFunction.includes('api.bindEngineeringTaskRepository'), 'binding handler calls only the authenticated gateway route');
assert.ok(bindFunction.includes('buildRepositoryBindingPayload'), 'binding handler constructs a validated revision-bound payload');
assert.ok(!/generateEngineeringPlan|submitEngineeringPlan|decideEngineeringTask|dispatchGovernedCommand/.test(bindFunction), 'binding handler does not generate/submit/approve plans or dispatch commands');
assert.ok(!/\b(admit|build|merge|deploy)\b/i.test(bindFunction), 'binding handler does not admit jobs, execute builds, merge, or deploy');

const startStart = page.indexOf('const startEngineering = async () => {');
const startEnd = page.indexOf('const generatePlan = async () => {', startStart);
assert.ok(startStart >= 0 && startEnd > startStart, 'start handler is present');
const startFunction = page.slice(startStart, startEnd);
assert.ok(!startFunction.includes('bindEngineeringTaskRepository'), 'Start Engineering does not call an unexposed binding route');
assert.ok(!startFunction.includes('buildRepositoryBindingPayload'), 'Start Engineering does not prepare a binding payload before the gateway exists');
assert.ok(startFunction.includes('api.submitEngineeringTask'), 'Start Engineering still uses the existing task-creation API');

assert.ok(helper.includes('expected_revision: revision'), 'payload builder includes expected_revision');
assert.ok(helper.includes("...(baseRef ? { base_ref: baseRef } : {})"), 'payload builder omits an empty base_ref');
assert.equal(pkg.scripts?.['test:engineering-repository-binding'], 'node --import tsx scripts/engineering-repository-binding-certify.mjs');

console.log('PASS repository full-name validation');
console.log('PASS base-ref validation');
console.log('PASS revision-bound payload construction');
console.log('PASS pinned SHA extraction and rejection of unverified hashes');
console.log('PASS bind response task identity, repository and immutable SHA verification');
console.log('PASS refreshed task evidence must persist the same binding before planning');
console.log('PASS deployed Control Plane gateway route contract');
console.log('PASS authenticated gateway-only repository binding call');
console.log('PASS inspector selector, explicit input, base-ref, and pinned SHA wiring');
console.log('PASS paused binding handler authority boundary');
console.log('ENGINEERING REPOSITORY BINDING CERTIFICATION: PASS');
