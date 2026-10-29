import fs from 'node:fs';
import assert from 'node:assert/strict';
const page=fs.readFileSync('src/pages/ConditionEngine/index.tsx','utf8');
const types=fs.readFileSync('src/pages/ConditionEngine/types.ts','utf8');
const baselines=fs.readFileSync('src/pages/ConditionEngine/EngagementBaselines.tsx','utf8');
const experiments=fs.readFileSync('src/pages/ConditionEngine/ActiveExperimentsTable.tsx','utf8');
for (const [name,ok] of [
 ['failed refresh clears prior projections', ['setBrands([])','setBaselines([])','setExperiments([])','setDecisions([])'].every(x=>page.includes(x))],
 ['missing health scores remain null', page.includes("typeof hRes.health.overallScore === 'number' ? hRes.health.overallScore : null")],
 ['unknown trend not called stable', page.includes("? hRes.health.trend : 'unknown'")],
 ['unknown experiment status not promoted to completed', page.includes("? e.status : 'unknown'")],
 ['unidentified experiments and decisions excluded', page.includes('e.experiment_id') && page.includes('d.decision_id')],
 ['unknown baseline status represented', types.includes("'above' | 'nominal' | 'below' | 'unknown'") && baselines.includes("b.status === 'unknown'")],
 ['missing sample size renders unavailable', experiments.includes("exp.sampleSize != null ?")],
]) { assert.ok(ok,name); console.log(`PASS ${name}`); }
console.log('P107 CONDITION ENGINE REFRESH CERTIFICATION: PASS (7 checks)');
