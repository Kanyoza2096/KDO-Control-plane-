import assert from 'node:assert/strict';
import { isUncertainCommandDispatch } from '../src/lib/kcpgDomainContracts.ts';

const cases = [
  ['gateway 202 response', { ok: false, status: 202, uncertain: true }, true],
  ['durable uncertain transaction', { ok: false, status: 200, transaction: { phase: 'uncertain' } }, true],
  ['wrapped uncertain transaction', { ok: false, data: { transaction: { status: 'uncertain' } } }, true],
  ['authoritative failed transaction', { ok: false, status: 200, transaction: { phase: 'failed' } }, false],
  ['ordinary backend rejection', { ok: false, status: 422, error: { message: 'invalid input' } }, false],
  ['successful dispatch', { ok: true, status: 200, transaction: { phase: 'completed' } }, false],
];

for (const [name, input, expected] of cases) {
  const actual = isUncertainCommandDispatch(input);
  assert.equal(actual, expected, name);
  console.log(`${actual ? 'PASS' : 'PASS'} ${name}`);
}

console.log(`DISPATCH UNCERTAINTY CERTIFICATION: PASS (${cases.length} cases)`);
