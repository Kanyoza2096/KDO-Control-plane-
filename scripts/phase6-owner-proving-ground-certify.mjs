import fs from 'node:fs';
import assert from 'node:assert/strict';

const page = fs.readFileSync('src/pages/CapabilityTestLab/index.tsx', 'utf8');
const contract = fs.readFileSync('src/contracts/testLab.ts', 'utf8');
const checks = [
  ['scenario search is state-bound', /setQuery\(event\.target\.value\)/.test(page) && /matchesQuery/.test(page)],
  ['result status filter is state-bound', /setStatusFilter\(event\.target\.value/.test(page) && /statusFilter === 'ALL'/.test(page)],
  ['filtered scenarios drive the rendered list', /visibleScenarios\.map\(\(scenario\)/.test(page)],
  ['empty filtered state is explained', /No scenarios match these filters/.test(page)],
  ['observed evidence export is interactive', /onClick={exportEvidence}/.test(page) && /text\/csv/.test(page)],
  ['export contains actual observed result fields', /result\.observedAt/.test(page) && /result\.latencyMs/.test(page) && /result\.actual/.test(page)],
  ['export is disabled before observations exist', /disabled={Object\.keys\(results\)\.length === 0}/.test(page)],
  ['empty successful response is inconclusive, not pass', /status: hasObservablePayload \? 'PASS' : 'INCONCLUSIVE'/.test(page)],
  ['probe scenarios remain GET-only and non-mutating', /method: 'GET'/.test(contract) && /mutation: false/.test(contract)],
  ['no mutation authority is added by this phase', !/runGovernedCommand|POST|PUT|DELETE/.test(page)],
  ['phase is wired to package scripts', /test:phase6/.test(fs.readFileSync('package.json', 'utf8'))],
];
for (const [name, pass] of checks) {
  assert.ok(pass, `FAIL ${name}`);
  console.log(`PASS ${name}`);
}
console.log(`PHASE 6 OWNER PROVING GROUND: PASS — ${checks.length}/${checks.length} structural checks`);
