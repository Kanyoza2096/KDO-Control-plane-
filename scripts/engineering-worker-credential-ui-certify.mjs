import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const apiClient = readFileSync(new URL('../src/lib/apiClient.ts', import.meta.url), 'utf8');
const apiManager = readFileSync(new URL('../src/pages/APIManager/index.tsx', import.meta.url), 'utf8');

assert.match(apiClient, /issueEngineeringWorkerCredential:\s*\(payload:\s*\{\s*tenant_id:\s*string;\s*expires_in_days:\s*number\s*\}\)\s*=>\s*request\('\/keys\/engineering-worker'/);
assert.match(apiManager, /api\.issueEngineeringWorkerCredential\(\{\s*tenant_id:\s*workspaceId,\s*expires_in_days:\s*90\s*\}\)/);
assert.match(apiManager, /credential\.credential_purpose === 'engineering_worker'/);
assert.match(apiManager, /credential\.workspace_id === workspaceId/);
assert.match(apiManager, /credential\.tenant_id === workspaceId/);
assert.match(apiManager, /permissions\[0\] === 'write'/);
assert.match(apiManager, /allowedActions\[0\] === 'execute_build'/);
assert.match(apiManager, /setWorkerToken\(credential\.token\)/);
assert.match(apiManager, /KDO_ENGINEERING_WORKER_API_TOKEN/);
assert.match(apiManager, /KDO_ENGINEERING_WORKER_ACTOR_ID/);
assert.match(apiManager, /value === 'engineering_worker'/);
assert.match(apiManager, /'Engineering Worker'/);
assert.match(apiManager, /runGovernedCommand\('api_key\.generate'/); // ordinary workspace-token flow remains intact

console.log('Engineering Worker credential UI contract: PASS');
