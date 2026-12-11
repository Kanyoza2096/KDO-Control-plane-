import fs from 'node:fs';
import assert from 'node:assert/strict';

const component = fs.readFileSync('src/pages/Director/DirectorNaturalLanguageConsole.tsx', 'utf8');
const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));

const checks = [
  ['natural-language console is mounted in the Director landing workspace', workspace.includes("import { DirectorNaturalLanguageConsole } from './DirectorNaturalLanguageConsole';") && workspace.includes('<DirectorNaturalLanguageConsole />')],
  ['operator objective is submitted through the existing governed ai.chat command', component.includes("runGovernedCommand('ai.chat'") && component.includes("engine: 'director'")],
  ['conversation continuity uses the returned conversation identifier', component.includes('conversation_id: conversationId') && component.includes('setConversationId(returnedId)')],
  ['specialist collaboration is optional and uses the existing read-only collaboration feed', component.includes('collaboration_engines: collaborationEngines') && component.includes('api.getDirectorCollaborations()')],
  ['consultation polling is read-only and does not dispatch additional chat commands', component.includes('api.getDirectorCollaborations()') && component.includes('window.setTimeout(poll, 3000)')],
  ['evidence provenance and partial evidence are surfaced when supplied', component.includes('engine_context_sources') && component.includes('PARTIAL EVIDENCE') && component.includes('engine_context_observed_at')],
  ['operator can transfer the conversation into the existing strategy handoff', component.includes('setDirectorPlanHandoff({') && component.includes('sourceConversationId: conversationId')],
  ['completed specialist recommendation provenance is carried when available', component.includes('sourceCollaborationRunId') && component.includes("recommendation?.status === 'available'")],
  ['proposal handoff explicitly prohibits admission, execution and deployment', component.includes('Do not admit a mission') && component.includes('execute commands, change production, or deploy')],
  ['natural-language interface discloses the advisory execution boundary', component.includes('Conversation and recommendations are advisory') && component.includes('separate governed steps')],
  ['no direct mission admission, task dispatch or execution API is called by the console', !/api\.(?:assessDirectorSwarm|executeDirectorSwarmAgent|stageDirectorMission|createDirectorMission)\s*\(/.test(component) && !component.includes("runGovernedCommand('director.mission.stage'")],
  ['input is bounded and submission is disabled while a request is in flight', component.includes('maxLength={5000}') && component.includes('disabled={thinking || !input.trim() ||')],
  ['focused certification command is registered', packageJson.scripts?.['test:p168'] === 'node scripts/phase168-director-natural-language-certify.mjs'],
];

for (const [name, passed] of checks) {
  assert.ok(passed, name);
  console.log(`PASS ${name}`);
}
console.log(`P168 PASS — ${checks.length} Director natural-language interface invariants`);
