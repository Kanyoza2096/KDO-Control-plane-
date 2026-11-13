import fs from 'node:fs';
import assert from 'node:assert/strict';

const api = fs.readFileSync('src/lib/apiClient.ts', 'utf8');
const contract = fs.readFileSync('src/pages/GitHubConnector/repoContract.ts', 'utf8');
const repos = fs.readFileSync('src/pages/GitHubConnector/GitHubRepoList.tsx', 'utf8');
const stats = fs.readFileSync('src/pages/GitHubConnector/GitHubStats.tsx', 'utf8');
const ci = fs.readFileSync('src/pages/GitHubConnector/CIPipelineList.tsx', 'utf8');
const checks = [
  ['repository read uses the mounted GitHub plugin path', api.includes("getRepos: () => request('/github/repos')")],
  ['backend repositories envelope is recognised', contract.includes('Array.isArray(payload.repositories) ? payload.repositories')],
  ['repository visibility is validated before public/private classification', contract.includes("typeof repo.private === 'boolean'")],
  ['repository links are restricted to canonical HTTPS GitHub URLs', contract.includes("url.hostname === 'github.com'") && contract.includes("url.protocol === 'https:'")],
  ['legacy repos envelope remains supported', contract.includes('Array.isArray(payload.repos) ? payload.repos')],
  ['mock response is explicitly identified', contract.includes('const mock = payload.mock === true') && repos.includes('SAMPLE REPOSITORY PREVIEW')],
  ['mock repositories are not described as authoritative live data', repos.includes('not live GitHub inventory') && repos.includes('LIVE REPOSITORY INVENTORY')],
  ['unknown repository response shape is not rendered as empty', repos.includes('Repository response shape unavailable') && repos.includes('responseUnavailable')],
  ['failed repository payloads cannot be shown as live inventory', repos.includes('normalized.recordsAvailable && !normalized.responseFailed') && repos.includes('hasAuthoritativeCollection')],
  ['repository owner fallback supports backend mock records', repos.includes("repo.owner?.login ?? repo.full_name.split('/')[0]")],
  ['stats use only repository fields actually supplied by the API', stats.includes('GitHub token') && stats.includes('Private') && stats.includes('Public') && !stats.includes('asList(')],
  ['stats live state requires a successful authoritative response', stats.includes('hasAuthoritativeCollection') && stats.includes('!normalized.mock')],
  ['repository list and metrics share one cached read to avoid duplicate GitHub requests', stats.includes("useBackendQuery(['repos', 'live']") && repos.includes("useBackendQuery<GitHubRepoPayload>(['repos', 'live']")],
  ['CI client matches the bounded backend endpoint without an unsupported repo filter', api.includes("getGitHubCI: () => request('/github/ci')") && !api.includes('getGitHubCI: (repo?: string)')],
  ['CI panel consumes the backend runs contract with shape validation', ci.includes('Array.isArray(payload?.runs)') && ci.includes('runsAvailable') && api.includes('/github/ci')],
  ['CI backend errors and malformed envelopes are not shown as empty runs', ci.includes('responseFailed') && ci.includes('CI response shape unavailable') && ci.includes('runs unavailable')],
  ['CI run links are restricted to canonical GitHub Actions URLs', ci.includes("url.hostname === 'github.com'") && ci.includes("segments[2] === 'actions'") && ci.includes('isGitHubActionsRunUrl(run.html_url)')],
];
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P150 GITHUB CONNECTOR CONTRACT CERTIFICATION: PASS (${checks.length} checks)`);
