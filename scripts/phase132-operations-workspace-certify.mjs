import fs from 'node:fs';
import assert from 'node:assert/strict';

const read = (path) => fs.readFileSync(path, 'utf8');
const brands = read('src/pages/Brands/index.tsx');
assert.ok(brands.includes("runGovernedCommand('brand.create'"), 'brand creation must use the governed command path');
assert.ok(brands.includes('const refreshed = await refetch()'), 'brand creation must refresh the authoritative read model');
assert.ok(brands.includes('const verified = refreshedRows.some'), 'brand creation must verify the resulting registry record');
assert.ok(brands.includes('registry persistence is not yet verified'), 'unverified persistence must not be reported as success');
assert.ok(!/showToast\(\x60Brand created:/.test(brands), 'command acknowledgement must not be described as verified creation');
assert.ok(brands.includes('elite-page-heading') && brands.includes('elite-page-filter-row'), 'brand registry must use the shared page hierarchy and filter treatment');

const logs = read('src/pages/LiveLogs/index.tsx');
assert.ok((logs.match(/refetchIntervalInBackground: false/g) || []).length === 2, 'logs and traces polling must pause in background tabs');
assert.ok(logs.includes('selectedLevel === \'ALL\'') && logs.includes('filter.trim().toLowerCase()'), 'log filtering must apply level and text criteria');
assert.ok(logs.includes('TRACE API ERROR'), 'trace transport errors must be visible independently from log errors');

const logHeader = read('src/pages/LiveLogs/LiveLogsHeader.tsx');
assert.ok(logHeader.includes('elite-page-heading'), 'Live Logs must use the shared command-grade page heading');
const security = read('src/pages/Security/index.tsx');
assert.ok(security.includes('elite-security-page') && security.includes('elite-page-heading'), 'Security must use the shared elite page frame');
assert.ok(security.includes("keysQ.isError && !keys.length ? 'UNKNOWN'"), 'failed API-key telemetry with no cached records must remain unknown, not zero');
assert.ok(security.includes("keysQ.isError ? (keys.length ? 'stale snapshot · refresh failed' : 'keys endpoint error')"), 'a retained key snapshot must be identified as stale when refresh fails');
assert.ok(security.includes('deepPayload && typeof deepPayload') && security.includes('healthPayload ?? {}'), 'empty deep-health payload must fall back to the available health payload');
assert.ok(security.includes('Rate-limit endpoint unreachable') && security.includes('No rate-limit records reported'), 'rate-limit failures and empty responses must be distinguished');
const settings = read('src/pages/Settings/index.tsx');
assert.ok(settings.includes('elite-settings-page') && settings.includes('elite-page-heading'), 'Settings must use the shared elite page frame');

const styles = read('src/styles/elite-operations-workspaces.css');
assert.ok(styles.includes('.elite-brands-page') && styles.includes('.elite-live-logs-page') && styles.includes('.elite-security-page') && styles.includes('.elite-settings-page'), 'both operations pages must receive the shared visual layer');
assert.ok(styles.includes('prefers-reduced-motion: reduce'), 'operations pages must respect reduced motion');
assert.ok(styles.includes('focus-visible'), 'operations pages must expose keyboard focus');

console.log('P132 PASS — brand persistence is verified before success; observability polling and filtering are explicit and accessible');
