import assert from 'node:assert/strict';
import {
  clearCommandIntentIdentity,
  getOrCreateCommandIntentIdentity,
} from '../src/lib/commandIntentIdentity.ts';

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

const storage = new MemoryStorage();
let sequence = 0;
const options = { storage, idFactory: () => `test-${++sequence}-12345678` };
const objective = {
  title: 'Director cognition evidence-chain validation',
  description: 'A read-only, advisory planning test.',
  success_criteria: ['Persist the trace', 'Retain verified outcome attribution'],
  constraints: ['No dispatch', 'No admission'],
};

const first = await getOrCreateCommandIntentIdentity(
  'director.strategic_plan.create', '__platform__', 'operator-1', objective, options,
);
const reordered = await getOrCreateCommandIntentIdentity(
  'director.strategic_plan.create', '__platform__', 'operator-1',
  {
    constraints: ['No dispatch', 'No admission'],
    success_criteria: ['Persist the trace', 'Retain verified outcome attribution'],
    description: 'A read-only, advisory planning test.',
    title: 'Director cognition evidence-chain validation',
  },
  options,
);
assert.equal(reordered.intentId, first.intentId, 'same canonical intent reuses the same key');
assert.equal(reordered.fingerprint, first.fingerprint, 'object key order does not alter fingerprint');

const changedPayload = await getOrCreateCommandIntentIdentity(
  'director.strategic_plan.create', '__platform__', 'operator-1',
  { ...objective, title: 'A different objective' }, options,
);
assert.notEqual(changedPayload.intentId, first.intentId, 'changed objective receives a new key');

const changedWorkspace = await getOrCreateCommandIntentIdentity(
  'director.strategic_plan.create', 'workspace-2', 'operator-1', objective, options,
);
assert.notEqual(changedWorkspace.intentId, first.intentId, 'different workspace receives a new key');

clearCommandIntentIdentity(first, storage);
const afterVerifiedCompletion = await getOrCreateCommandIntentIdentity(
  'director.strategic_plan.create', '__platform__', 'operator-1', objective, options,
);
assert.notEqual(afterVerifiedCompletion.intentId, first.intentId, 'verified completion cleanup permits a deliberate new intent');

console.log('COMMAND INTENT IDENTITY CERTIFICATION: PASS (5 assertions)');
