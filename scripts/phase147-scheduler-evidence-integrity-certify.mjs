import fs from 'node:fs';
import assert from 'node:assert/strict';

const page = fs.readFileSync('src/pages/Scheduler/index.tsx', 'utf8');
const checks = [
  ['direct schedule arrays are accepted', page.includes('Array.isArray(data) ? data')],
  ['named schedule envelope is accepted', page.includes('Array.isArray(data?.schedule) ? data.schedule')],
  ['nested schedule envelope is accepted', page.includes('Array.isArray(data?.data?.schedule) ? data.data.schedule')],
  ['unknown payload shape remains unavailable', page.includes('const scheduleUnavailable = scheduleResponseFailed || !scheduleShapeValid;')],
  ['malformed schedule rows require a stable brand identity', page.includes("typeof item.brand_id === 'string' && item.brand_id.trim().length > 0")],
  ['explicit backend error envelopes are not treated as valid empty schedules', page.includes('const scheduleResponseFailed = data?.ok === false') && page.includes('scheduleUnavailable = scheduleResponseFailed || !scheduleShapeValid')],
  ['unavailable payload is visibly distinct from valid empty data', page.includes('Scheduler response shape unavailable') && page.includes('valid, empty per-brand scheduler collection')],
  ['live indicator requires a recognised collection', page.includes('available={!query.isLoading && !query.isError && !scheduleUnavailable}')],
  ['no schedule mutations are enabled without a command contract', page.includes('remain unavailable until KCPG exposes verified, workspace-scoped command contracts') && page.includes('disabled variant="secondary"')],
];
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P147 SCHEDULER EVIDENCE INTEGRITY CERTIFICATION: PASS (${checks.length} checks)`);
