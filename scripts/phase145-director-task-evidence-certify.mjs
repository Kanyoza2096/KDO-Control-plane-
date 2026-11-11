import fs from 'node:fs';
import assert from 'node:assert/strict';

const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const api = fs.readFileSync('src/lib/apiClient.ts', 'utf8');
const checks = [
  ['Director feed registry includes task lifecycle evidence', workspace.includes('tasks: FeedState') && workspace.includes('tasks: EMPTY_FEED')],
  ['workspace queries the existing Director task endpoint', workspace.includes("['tasks', api.getDirectorTasks]") && api.includes('getDirectorTasks: async () =>')],
  ['task feed supports recognised collection envelopes', workspace.includes("rows(feeds.tasks.value, ['tasks', 'items', 'results'])")],
  ['task activity uses executed/completed timestamps before creation timestamps', workspace.includes('value?.executed_at ?? value?.completed_at ?? value?.timestamp')],
  ['task lifecycle records are included in the operational timeline', workspace.includes("kind: 'Director task'") && workspace.includes('taskRows, signalRows')],
  ['task event detail includes status and verification evidence', workspace.includes('item?.status ?? \'Status not supplied\'') && workspace.includes('item?.verification?.outcome')],
  ['the panel identifies task evidence without claiming cycle history', workspace.includes('Tasks · signals · decisions · alerts · governed commands') && workspace.includes('not scheduler-cycle records')],
  ['empty state remains explicit about the absence of cycle history', workspace.includes('not represented as Director cycle history')],
];
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P145 DIRECTOR TASK EVIDENCE TIMELINE CERTIFICATION: PASS (${checks.length} checks)`);
