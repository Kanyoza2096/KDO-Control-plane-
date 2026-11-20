import fs from 'node:fs';
import assert from 'node:assert/strict';

const panel = fs.readFileSync('src/pages/Director/NativeMissionRuntimePanel.tsx', 'utf8');
const checks = [
  ['timeline is explicitly the durable collaboration journal', panel.includes('Mission collaboration timeline') && panel.includes('Durable journal events')],
  ['events are rendered as a visual chronological rail', panel.includes('<ol className="relative ml-1 space-y-0 border-l') && panel.includes('rounded-full border border-cyan-300/60')],
  ['event times use source timestamps only', panel.includes('event.occurred_at ?? event.published_at ?? event.created_at ?? event.timestamp') && panel.includes('Timestamp not supplied')],
  ['sequence and actor provenance remain visible', panel.includes('event.sequence_number') && panel.includes('event.actor_id ?? event.actor_type')],
  ['empty journal is not presented as execution success', panel.includes('observed empty journal response, not an inferred execution history')],
  ['collaboration remains advisory', panel.includes('Mission collaboration is advisory. Only separately approved tasks can be executed.')],
  ['operator recovery review is gated to unresolved execution states', panel.includes("['executing', 'failed', 'blocked'].includes(taskStatus)")],
  ['hold and reconciliation requests use governed recovery review decisions', panel.includes("reviewRecovery('hold')") && panel.includes("reviewRecovery('request_reconciliation')") && panel.includes('director.mission.runtime.task.recovery.review')],
  ['attempt inspection calls the exact-attempt reconciliation command', panel.includes('director.mission.runtime.task.reconcile') && panel.includes('Inspect exact attempt')],
  ['recovery UI explicitly states inspection never replays execution', panel.includes('inspection never replays the engine')],
  ['recovery UI exposes no retry or reconsider control', !/<button\\b[^>]*>[\\s\\S]*?\\b(?:retry|reconsider)\\b[\\s\\S]*?<\\/button>/i.test(panel) && !panel.includes("reviewRecovery('reconsider')") && !panel.includes('director.mission.runtime.task.retry')],
];
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P151 DIRECTOR MISSION TIMELINE CERTIFICATION: PASS (${checks.length} checks)`);
