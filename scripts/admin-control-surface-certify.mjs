import fs from 'node:fs';
import assert from 'node:assert/strict';

const root = new URL('../src/pages/', import.meta.url);
const read = (path) => fs.readFileSync(new URL(path, root), 'utf8');
const apiManager = read('APIManager/index.tsx');
const features = read('Features/index.tsx');
const tenants = read('Tenants/index.tsx');

assert.match(apiManager, /useBackendQuery\(/, 'API credentials must query the backend ledger');
assert.match(apiManager, /api\.getKeys\(\)/, 'API credentials must use the real key endpoint');
assert.match(apiManager, /runGovernedCommand\('api_key\.generate'/, 'generation must use the governed command path');
assert.match(apiManager, /runGovernedCommand\('api_key\.revoke'/, 'revocation must use the governed command path');
assert.match(apiManager, /invalidateQueries\(\{ queryKey: \['keys', 'live'\] \}\)/, 'mutations must invalidate the backend ledger');
assert.match(apiManager, /minRole: 'owner'/, 'revocation must request owner-level confirmation');
assert.match(apiManager, /Never expose a raw secret/, 'raw secret handling must be explicit');
assert.doesNotMatch(apiManager, /Token hash copied|onClick=\{\(\) => showToast\('Token hash copied\.'/i, 'must not claim a copy action that does not copy');
assert.doesNotMatch(apiManager, /ECDSA Ed25519 Keys/, 'must not invent a cryptographic algorithm claim');
assert.doesNotMatch(apiManager, /setKeys\(/, 'must not optimistically mutate the credential ledger');
assert.match(apiManager, /!workspaceId/, 'generation must be blocked without a bound workspace');

assert.match(features, /api\.getFeatures\(\)/, 'feature inventory must query the backend');
assert.match(features, /useBackendQuery\(/, 'feature inventory must use the standard backend query');
assert.match(features, /Mutation contract not registered/, 'missing mutation contract must be disclosed');
assert.doesNotMatch(features, /setFlags|toggleFlag|<Button[^>]*>\s*(Create Flag|Enable|Disable)\s*<\/Button>/s, 'must not expose simulated local feature mutations');
assert.doesNotMatch(features, /showToast\(/, 'must not toast fake feature mutation success');

assert.match(tenants, /api\.getTenants\(\)/, 'tenant inventory must query the backend');
assert.match(tenants, /useBackendQuery\(/, 'tenant inventory must use the standard backend query');
assert.match(tenants, /Tenant mutation contract not registered/, 'missing tenant mutation contract must be disclosed');
assert.doesNotMatch(tenants, /showToast\(|Provision Tenant|Manage Quotas|setTenants/, 'must not expose fake tenant provisioning/quota controls');

console.log('ADMIN CONTROL SURFACE CERTIFICATION: PASS');
console.log('- Credential lifecycle uses governed generation/revocation commands');
console.log('- Ledger refresh is authoritative; no optimistic removal or fake copy/crypto claims');
console.log('- Feature flags and tenants are backend-observed; missing mutation contracts are explicit');
