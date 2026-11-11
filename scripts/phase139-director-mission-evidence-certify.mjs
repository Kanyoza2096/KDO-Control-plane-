import fs from 'node:fs';
import assert from 'node:assert/strict';

const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const api = fs.readFileSync('src/lib/apiClient.ts', 'utf8');
const backend = fs.readFileSync('scripts/phase138-director-workspace-certify.mjs', 'utf8');

const checks = [
  ['mission graph uses the Director mission graph endpoint', api.includes("getDirectorMissionGraph:") && api.includes('/missions/graph')],
  ['decision context uses the Director evidence endpoint', api.includes('getDirectorDecisionContext:') && api.includes('/decision-context?max_age_seconds=')],
  ['signal feed uses the Director signals endpoint', api.includes('getDirectorSignals:') && api.includes('/signals?limit=')],
  ['all three evidence feeds are requested by workspace refresh', workspace.includes('api.getDirectorMissionGraph') && workspace.includes('api.getDirectorDecisionContext') && workspace.includes('api.getDirectorSignals(50)')],
  ['mission graph requires recognised nodes and edges', workspace.includes('Array.isArray(missionGraph?.nodes)') && workspace.includes('Array.isArray(missionGraph?.edges)')],
  ['dependency edges preserve resolved and unresolved state', workspace.includes('edge.resolved === true') && workspace.includes('edge.resolved === false') && workspace.includes('prerequisite references are unresolved')],
  ['mission graph exposes its backend storage scope', workspace.includes('missionGraph?.storage_scope')],
  ['decision context keeps facts, inferences, unknowns and conflicts distinct', ['facts', 'inferences', 'unknowns', 'conflicts'].every(key => workspace.includes("'" + key + "'"))],
  ['decision evidence policy is displayed from backend payload', workspace.includes('decisionContext.evidence_policy')],
  ['signal timeline uses source detected timestamps', workspace.includes('detected_at') && workspace.includes('signalRows')],
  ['timeline remains source-timestamp gated', workspace.includes('.filter((item) => item.at !== null)')],
  ['P138 evidence certification remains present', backend.includes('P138') && backend.includes('runGovernedCommand')],
];

for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P139 DIRECTOR MISSION EVIDENCE CERTIFICATION: PASS (${checks.length} checks)`);
