import assert from 'node:assert/strict';
import { describeActivityType, describeActor, describeFieldLabel, describeFieldValue } from '../src/lib/activityLanguage.ts';

assert.equal(
  describeActivityType('director.scheduled_content_mission.requested'),
  'Director received a scheduled publishing mission',
);
assert.equal(describeActivityType('mission.admitted'), 'Mission admitted by the Director');
assert.equal(describeActivityType('engine.disagreement.detected'), 'Agents reported conflicting findings');
assert.equal(describeActivityType('queue_recovered'), 'A queued job was recovered');
assert.equal(describeActivityType(''), 'Activity recorded');
assert.equal(describeActor('director_worker'), 'Director Worker');
assert.equal(describeActor('123e4567-e89b-12d3-a456-426614174000'), 'KDO system');
assert.equal(describeFieldLabel('workspace_id'), 'Workspace reference');
assert.equal(describeFieldLabel('event_type'), 'What happened');
assert.equal(describeFieldValue('status', 'in_progress'), 'In progress');
assert.equal(describeFieldValue('priority', 'normal'), 'Normal');
assert.equal(describeFieldValue('status', 'insufficient_evidence'), 'Not enough evidence');
assert.equal(describeFieldValue('event_type', 'job.created'), 'A new automation job was created');
assert.match(describeFieldValue('task_id', '123e4567-e89b-12d3-a456-426614174000'), /technical reference/);

console.log('PASS human-readable activity language certification');
