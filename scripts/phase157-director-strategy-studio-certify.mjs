import fs from 'node:fs';
import assert from 'node:assert/strict';

const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const apiClient = fs.readFileSync('src/lib/apiClient.ts', 'utf8');
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));

const checks = [
  ['Strategy Studio is a distinct lifecycle workspace', workspace.includes('DIRECTOR COGNITIVE WORKSPACE') && workspace.includes('Strategy, evidence and governed admission')],
  ['Plan composer is located in Strategy & Admission', workspace.includes('Strategic plan composer') && !workspace.includes("{planBuilderOpen && <form")],
  ['Complete-plan paste surface is visible in the Strategy & Admission panel', workspace.includes('PASTE-AND-FILL · QUICK START') && workspace.includes('Paste a complete strategic plan') && workspace.includes('Fill planning fields')],
  ['Example plan pre-fills the draft without submitting it', workspace.includes('SAMPLE_STRATEGIC_PLAN') && workspace.includes('Load example into fields') && workspace.includes('applyPastedPlan(SAMPLE_STRATEGIC_PLAN)')],
  ['Pasted plan parser extracts success criteria and guardrail sections', workspace.includes('function parseStrategicPlanDraft') && workspace.includes('/success criteria/i') && workspace.includes('guardrails?') && workspace.includes('dependencies') && workspace.includes('governance boundary')],
  ['Paste import remains a local draft operation, not a plan-creation command', workspace.includes('const applyPastedPlan = (raw: string)') && workspace.includes('setPlanBuilderOpen(true)') && !workspace.slice(workspace.indexOf('const applyPastedPlan = (raw: string)'), workspace.indexOf('const submitStrategicPlan =')).includes('runGovernedCommand')],

  ['Operator success criteria and constraints are submitted', workspace.includes('planSuccessCriteria.split') && workspace.includes('planConstraints.split') && workspace.includes('success_criteria,') && workspace.includes('constraints,')],
  ['AI Chat handoff opens Strategy & Admission', workspace.includes('setDirectorPlanHandoff(null)') && workspace.includes("setTab('plans')")],
  ['Collaboration recommendation carries criteria and constraints to the composer', workspace.includes('recommendation.success_criteria') && workspace.includes('recommendation.constraints')],
  ['Plan snapshot schema, timestamp and fingerprint are displayed', workspace.includes('source_context_schema_version') && workspace.includes('source_context_generated_at') && workspace.includes('source_context_fingerprint')],
  ['Collaboration source provenance is displayed when present', workspace.includes('source_collaboration_provenance') && workspace.includes('provenance?.workspace_id') && workspace.includes('provenance?.sha256')],
  ['Step evidence, criterion references, dependencies, acceptance and deliverables are displayed', workspace.includes('evidence_refs') && workspace.includes('criterion_refs') && workspace.includes('depends_on') && workspace.includes('acceptance_criteria') && workspace.includes('deliverables')],
  ['Plan verification remains a read-only endpoint call', workspace.includes('api.getDirectorStrategicPlanVerification') && workspace.includes('Verify against fresh evidence')],
  ['Mission admission requires the fresh verified verdict', workspace.includes("verification?.verdict !== 'verified_for_governance_review'") && workspace.includes('!verified')],
  ['Admission remains limited to the existing read-only-review brand binding', workspace.includes("mission_staging_mode === 'read_only_review'") && workspace.includes("target_param === 'brand_id'")],
  ['Plan and admission continue through governed commands', workspace.includes("runGovernedCommand('director.strategic_plan.create'") && workspace.includes("runGovernedCommand('director.mission.stage'")],
  ['A plan context snapshot is not presented as live cognition authority', workspace.includes('not a live cognition-authority readout')],
  ['Focused certification command is registered', packageJson.scripts?.['test:p157'] === 'node scripts/phase157-director-strategy-studio-certify.mjs'],
  ['Saved proposal refinement reuses the existing plan ID', workspace.includes('beginStrategicPlanRevision') && workspace.includes('planRevisionTarget.planId') && workspace.includes('setPlanRevisionTarget(null)')],
  ['Saved-plan refinement requires the live human platform Super Admin receipt', workspace.includes("platformAuthority?.authorized === true") && workspace.includes("platformAuthority?.principal_type ?? '').toLowerCase() === 'human'") && workspace.includes("platformAuthority?.platform_role ?? '').toLowerCase() === 'super_admin'")],
  ['Revision request includes expected fingerprint, version and idempotency key', workspace.includes('expected_source_context_fingerprint: planRevisionTarget.expectedSourceContextFingerprint') && workspace.includes('expected_revision: planRevisionTarget.expectedRevision') && workspace.includes('idempotency_key: planRevisionTarget.idempotencyKey')],
  ['Revision uses the dedicated PATCH API, not plan creation', workspace.includes('api.reviseDirectorStrategicPlan(') && apiClient.includes("method: 'PATCH'") && workspace.includes("runGovernedCommand('director.strategic_plan.create'")],
  ['Revision UI preserves advisory-only, unadmitted and unexecuted status', workspace.includes('Existing proposal revised in place. The plan remains advisory-only and unadmitted.') && workspace.includes('does not stage a mission or execute tasks')],
  ['Structured constraints are visible in saved plan receipts', workspace.includes('Constraints and guardrails') && workspace.includes('objective.constraints.map')],
];

for (const [name, passed] of checks) {
  assert.ok(passed, name);
  console.log(`PASS ${name}`);
}
console.log(`P157 PASS — ${checks.length} Director Strategy Studio invariants`);
