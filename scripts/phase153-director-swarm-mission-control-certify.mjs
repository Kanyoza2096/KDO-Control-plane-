import fs from 'node:fs';
import assert from 'node:assert/strict';

const api = fs.readFileSync('src/lib/apiClient.ts', 'utf8');
const panel = fs.readFileSync('src/pages/Director/NativeMissionRuntimePanel.tsx', 'utf8');
const swarm = fs.readFileSync('src/pages/Director/DynamicSwarmPanel.tsx', 'utf8');

const checks = [
  ['swarm assessment uses the dedicated Director proxy', api.includes('/orchestration/swarm/assess') && api.includes('directorUrl(')],
  ['assessment sends task IDs and backend idempotency/correlation fields', api.includes('task_ids: string[]; idempotency_prefix: string; correlation_id: string')],
  ['specialist execution uses the dedicated Director proxy', api.includes('/orchestration/agents/') && api.includes('/execute') ],
  ['execution sends required objective, inputs, prefix, correlation and timeout', api.includes('objective: string; inputs: Record<string, unknown>; idempotency_prefix: string; correlation_id: string; timeout_seconds: number')],
  ['mission timeline exposes persisted agents to the swarm panel', panel.includes('agents?: Record<string, any>') && panel.includes('agents={timeline?.agents ?? {}}')],
  ['swarm assessment is an explicit operator interaction', swarm.includes('Assess & assemble swarm') && swarm.includes('disabled={!canOperate')],
  ['spawned agents are derived from authoritative assessment response', swarm.includes('assessment?.spawned_agents') && swarm.includes('assessment?.agents?.[id]')],
  ['newly spawned specialists are not auto-executed', swarm.includes("agent.status === 'spawned'") && swarm.includes('Run advisory specialist')],
  ['external action authority is explicitly denied in the UI', swarm.includes('does not admit a mission or authorize external actions')],
  ['agent execution uses the task objective and bounded timeout', swarm.includes('timeout_seconds: 75') && swarm.includes('taskLabel.slice(0, 4000)')],
];
for (const [name, passed] of checks) {
  assert.equal(passed, true, name);
  process.stdout.write(`PASS ${name}\\n`);
}
process.stdout.write(`\\n${checks.length} Director swarm UI contract checks passed.\\n`);
