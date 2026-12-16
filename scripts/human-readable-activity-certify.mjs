import assert from 'node:assert/strict';
import { describeActivityType, describeActor } from '../src/lib/activityLanguage.ts';

assert.equal(
  describeActivityType('director.scheduled_content_mission.requested'),
  'Director received a scheduled publishing mission',
);
assert.equal(describeActivityType('mission.admitted'), 'Mission admitted by the Director');
assert.equal(describeActivityType('engine.disagreement.detected'), 'Agents reported conflicting findings');
assert.equal(describeActivityType('queue_recovered'), 'A Queued Job Was Recovered');
assert.equal(describeActivityType(''), 'Activity recorded');
assert.equal(describeActor('director_worker'), 'Director Worker');
assert.equal(describeActor('123e4567-e89b-12d3-a456-426614174000'), 'KDO system');

console.log('PASS human-readable activity language certification');
