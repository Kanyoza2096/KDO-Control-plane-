#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { assessDirectorIntent } from '../src/lib/directorIntent.ts';

const source = readFileSync('src/pages/Director/DirectorNaturalLanguageConsole.tsx', 'utf8');
const incomplete = assessDirectorIntent('Improve the authentication system', '', '');
assert.equal(incomplete.ready, false, 'intent without acceptance criteria must remain incomplete');
assert.ok(incomplete.missing.some((item) => item.includes('acceptance criterion')));
assert.ok(incomplete.missing.some((item) => item.includes('scope')));
const complete = assessDirectorIntent(
  'Investigate authentication failures in repository Kanyoza2096/AI-Automation-Platform and prepare a safe remediation plan.',
  'Identify reproducible failure conditions\nDocument evidence-backed root cause\nPropose a rollback-safe remediation',
  'Do not change production\nDo not deploy',
);
assert.equal(complete.ready, true, 'objective with scope and operator-authored acceptance criteria is ready for proposal handoff');
assert.equal(complete.draft.schemaVersion, 'kdo.director.intent.v1');
assert.equal(complete.draft.interpretation.modelValidated, false);
assert.equal(complete.draft.interpretation.capabilityValidated, false);
assert.equal(complete.draft.interpretation.missionGraphCompiled, false);
assert.ok(complete.draft.riskFlags.includes('production-impact'));
assert.ok(complete.draft.riskFlags.includes('deployment'));
assert.ok(source.includes('assessDirectorIntent'));
assert.ok(source.includes('disabled={!intentAssessment.ready}'));
assert.ok(source.includes('successCriteria: intentAssessment.draft.acceptanceCriteria'));
assert.ok(readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8').includes('setPlanSuccessCriteria((directorPlanHandoff.successCriteria ?? []).join'));
assert.ok(readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8').includes('setPlanConstraints((directorPlanHandoff.constraints ?? []).join'));
assert.ok(source.includes('runGovernedCommand') && source.includes('Prepare strategic proposal'));
assert.ok(!source.includes("runGovernedCommand('director.mission.stage'"));
assert.ok(!source.includes("runGovernedCommand('director.task.approve'"));

const storeSource = readFileSync('src/store/useStore.ts', 'utf8');
const workspaceSource = readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
assert.ok(source.includes('intentContext: {'), 'natural-language handoff must carry the full intent envelope');
assert.ok(source.includes('objective: instruction'), 'handoff objective must match the exact submitted plan description');
assert.ok(storeSource.includes('intentContext?: DirectorIntentDraft'), 'store handoff must preserve the typed intent envelope');
assert.ok(workspaceSource.includes('setPlanIntentContext(directorPlanHandoff.intentContext ?? null)'), 'Strategy Studio must consume the intent envelope');
assert.ok(workspaceSource.includes('...(intent_context ? { intent_context } : {})'), 'governed strategic-plan command must send intent_context to KCPG');
assert.ok(workspaceSource.includes('acceptanceCriteria: success_criteria'), 'edited acceptance criteria must remain synchronized with intent_context');
assert.ok(workspaceSource.includes('constraints,\n          }'), 'edited constraints must remain synchronized with intent_context');

console.log('P169 PASS — structured intent validation, clarification and governance boundaries');
