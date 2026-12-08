import fs from 'node:fs';
import assert from 'node:assert/strict';

const missionContext = fs.readFileSync('src/lib/missionContext.ts', 'utf8');
const directorView = fs.readFileSync('src/components/mission/DirectorMissionContextView.tsx', 'utf8');
const dashboard = fs.readFileSync('src/pages/Dashboard/index.tsx', 'utf8');
const directorWorkspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const audit = fs.readFileSync('docs/elite-remediation-audit.md', 'utf8');
const pkg = fs.readFileSync('package.json', 'utf8');

const checks = [];
const check = (name, fn) => {
  try {
    fn();
    checks.push([name, true]);
  } catch (error) {
    checks.push([name, false, error instanceof Error ? error.message : String(error)]);
  }
};

check('mission context defines a typed conversation contract that is explicitly unavailable', () => {
  assert.ok(missionContext.includes('export interface MissionConversationContract'));
  assert.ok(missionContext.includes("state: 'UNAVAILABLE'"));
  assert.ok(missionContext.includes('requiredContract: string[]'));
});

check('the exact missing Director transcript contract is documented', () => {
  assert.ok(missionContext.includes('GET /director/conversations/{conversation_id}/messages'));
  assert.ok(missionContext.includes('Workspace-scoped authorization with read-only semantics'));
  assert.ok(missionContext.includes('message_id, mission_id, role, content, created_at, provenance'));
});

check('mission context projects timeline, graph and conversation from one contract', () => {
  assert.ok(missionContext.includes('export interface MissionContext'));
  assert.ok(missionContext.includes('timelineSources: MissionSourceEvidence[]'));
  assert.ok(missionContext.includes('events: MissionTimelineEvent[]'));
  assert.ok(missionContext.includes('graph: MissionGraphProjection'));
  assert.ok(missionContext.includes('conversation: MissionConversationContract'));
});

check('Director view renders the shared timeline summary, not a second timeline', () => {
  assert.ok(directorView.includes('context.events.slice(0, 3)'));
  assert.ok(directorView.includes('context.timelineSources.map'));
  assert.ok(directorView.includes('Same buildMissionContext projection as Mission Timeline'));
  assert.ok(directorView.includes('No timeline events in this projection. Source states remain authoritative.'));
  assert.ok(directorView.includes('sharedTimelineTime(event.at)'));
  assert.ok(directorView.includes('UTC'));
  assert.ok(directorView.includes('title={event.at'));
});

check('Director view renders the shared organism/mission graph', () => {
  assert.ok(directorView.includes('context.graph.nodes'));
  assert.ok(directorView.includes('context.graph.edges'));
  assert.ok(directorView.includes('context.graph.unresolvedEdges'));
  assert.ok(directorView.includes('Organism / mission graph'));
});

check('Director view exposes the transcript contract and does not fabricate messages', () => {
  assert.ok(directorView.includes('context.conversation.requiredContract.map'));
  assert.ok(directorView.includes('shared projection · no fabricated transcript'));
  assert.ok(!directorView.includes('conversation.messages'));
  assert.ok(!directorView.includes('messages.map'));
  assert.ok(!directorView.includes('transcript.map'));
});

check('Director view is link-optional so the Director page does not self-link', () => {
  assert.ok(directorView.includes('onOpenDirector?: () => void'));
  assert.ok(directorView.includes('{onOpenDirector && ('));
});

check('Dashboard passes one mission context to timeline and Director projection', () => {
  assert.equal((dashboard.match(/buildMissionContext\(/g) ?? []).length, 1);
  assert.ok(dashboard.includes('<MissionTimeline context={missionContext}'));
  assert.ok(dashboard.includes('<DirectorMissionContextView context={missionContext}'));
});

check('Director page consumes the same mission context builder', () => {
  assert.ok(directorWorkspace.includes("import { buildMissionContext } from '../../lib/missionContext'"));
  assert.ok(directorWorkspace.includes("import { DirectorMissionContextView } from '../../components/mission/DirectorMissionContextView'"));
  assert.equal((directorWorkspace.match(/buildMissionContext\(/g) ?? []).length, 1);
});

check('Director page feeds the shared context from situation, tasks, missions and graph', () => {
  assert.ok(directorWorkspace.includes("['situation', () => api.getCommandCenterSituation()]"));
  assert.ok(directorWorkspace.includes("['missions', () => api.getDirectorMissions(100, 0)]"));
  assert.ok(directorWorkspace.includes('situation: feeds.situation.value'));
  assert.ok(directorWorkspace.includes('directorTasks: feeds.tasks.value'));
  assert.ok(directorWorkspace.includes('missions: feeds.missions.value'));
  assert.ok(directorWorkspace.includes('missionGraph: feeds.missionGraph.value'));
});

check('Director page exposes a dedicated Mission context tab', () => {
  assert.ok(directorWorkspace.includes("{ id: 'context', label: 'Mission context'"));
  assert.ok(directorWorkspace.includes("tab === 'context'"));
  assert.ok(directorWorkspace.includes('<DirectorMissionContextView context={missionContext} />'));
});

check('Director page keeps the shared context discoverable from the overview', () => {
  assert.ok(directorWorkspace.includes("onClick={() => setTab('context')}>Mission context"));
});

check('audit records the Director-page shared context increment', () => {
  assert.ok(audit.includes('Director page consumes the shared mission context'));
});

check('phase166 is registered as a package script', () => {
  assert.ok(pkg.includes('test:p166'));
});

for (const [name, passed, error] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}${passed ? '' : ` — ${error}`}`);
}
const failed = checks.filter(([, passed]) => !passed);
if (failed.length) {
  console.error(`P166 DIRECTOR MISSION CONTEXT CERTIFICATION: FAIL (${failed.length}/${checks.length})`);
  process.exit(1);
}
console.log(`P166 DIRECTOR MISSION CONTEXT CERTIFICATION: PASS (${checks.length} checks)`);
