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
  validateBaseRef,
  validateRepositoryFullName,
} from '../src/pages/SoftwareEngineering/repositoryBinding.ts';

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

const bindMethodStart = api.indexOf('bindEngineeringTaskRepository:');
const bindMethodEnd = api.indexOf('\n', bindMethodStart);
const bindMethod = api.slice(bindMethodStart, bindMethodEnd);
assert.ok(bindMethodStart >= 0, 'API client exposes bindEngineeringTaskRepository');
assert.ok(bindMethod.includes('/engineering/console/tasks/${encodeURIComponent(taskId)}/repository'), 'binding method uses the governed task repository endpoint');
assert.ok(bindMethod.includes("method: 'POST'"), 'binding method uses POST');
assert.ok(bindMethod.includes('JSON.stringify(payload)'), 'binding method sends the validated payload as JSON');

assert.ok(page.includes('api.bindEngineeringTaskRepository(id, built.payload)'), 'inspector calls the binding API with the validated payload');
assert.ok(page.includes('buildRepositoryBindingPayload({ repository_full_name: repositoryFullName, base_ref: baseRef, expected_revision: taskRevision })'), 'inspector uses current task revision for optimistic concurrency');
assert.ok(page.includes('id="kdo-engineering-repository-select"'), 'inspector renders a connected-repository selector');
assert.ok(page.includes('id="kdo-engineering-repository"'), 'inspector renders an explicit repository full-name input');
assert.ok(page.includes('id="kdo-engineering-base-ref"'), 'inspector renders an editable base-ref input');
assert.ok(page.includes('Pinned immutable base SHA'), 'inspector labels the pinned immutable base SHA');
assert.ok(page.includes('repositoryBinding.base_sha'), 'inspector renders the reported pinned SHA');
assert.ok(page.includes('api.getRepos()'), 'inspector uses the existing repository-list API');
assert.ok(page.includes('normalizeGitHubRepoResponse'), 'inspector rejects unverified repository inventory');
assert.ok(page.includes('recordsAvailable'), 'inspector only offers live repository records');
assert.ok(page.includes('Not supplied by the binding response'), 'inspector does not invent a missing pinned SHA');

const bindFunctionStart = page.indexOf('const bindRepository = async () => {');
const bindFunctionEnd = page.indexOf('return <div className="mx-auto', bindFunctionStart);
assert.ok(bindFunctionStart >= 0 && bindFunctionEnd > bindFunctionStart, 'binding handler is present');
const bindFunction = page.slice(bindFunctionStart, bindFunctionEnd);
assert.ok(!/generateEngineeringPlan|submitEngineeringPlan|decideEngineeringTask|dispatchGovernedCommand/.test(bindFunction), 'binding handler does not generate/submit/approve plans or dispatch commands');
assert.ok(!/\b(admit|build|merge|deploy)\b/i.test(bindFunction), 'binding handler does not admit jobs, execute builds, merge, or deploy');

assert.ok(helper.includes('expected_revision: revision'), 'payload builder includes expected_revision');
assert.ok(helper.includes("...(baseRef ? { base_ref: baseRef } : {})"), 'payload builder omits an empty base_ref');
assert.equal(pkg.scripts?.['test:engineering-repository-binding'], 'node --import tsx scripts/engineering-repository-binding-certify.mjs');

console.log('PASS repository full-name validation');
console.log('PASS base-ref validation');
console.log('PASS revision-bound payload construction');
console.log('PASS pinned SHA extraction and rejection of unverified hashes');
console.log('PASS binding API endpoint and POST usage');
console.log('PASS inspector selector, explicit input, base-ref, and pinned SHA wiring');
console.log('PASS binding handler authority boundary');
console.log('ENGINEERING REPOSITORY BINDING CERTIFICATION: PASS');
