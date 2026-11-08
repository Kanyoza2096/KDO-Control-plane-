import assert from 'node:assert/strict';
import { hasDashboardEvidence } from '../src/lib/observability.ts';

const cases = [
  ['null is not telemetry evidence', null, false],
  ['an empty object is not telemetry evidence', {}, false],
  ['an empty array is not telemetry evidence', [], false],
  ['unrecognized payload fields are not telemetry evidence', { message: 'connected' }, false],
  ['empty resource containers are not telemetry evidence', { metrics: { resources: {} } }, false],
  ['numeric resource observations are evidence, including zero', { metrics: { resources: { cpu_percent: 0 } } }, true],
  ['a gateway status observation is evidence without implying health', { status: 'unknown' }, true],
  ['event counters are evidence', { counters: { events_emitted: 12 } }, true],
  ['a non-empty integration list is evidence', { integration_status: [{ name: 'gateway' }] }, true],
];

for (const [name, payload, expected] of cases) {
  assert.equal(hasDashboardEvidence(payload), expected, name);
  console.log(`PASS — ${name}`);
}
console.log(`P129 TELEMETRY EVIDENCE CERTIFICATION: PASS (${cases.length} runtime cases)`);
console.log('Scope: helper-level runtime tests; this does not replace live gateway telemetry validation.');
