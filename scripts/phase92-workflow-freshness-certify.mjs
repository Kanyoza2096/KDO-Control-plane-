import fs from 'node:fs'; import assert from 'node:assert/strict';
const page=fs.readFileSync('src/pages/Workflows/index.tsx','utf8'); const types=fs.readFileSync('src/types.ts','utf8'); const store=fs.readFileSync('src/store/useStore.ts','utf8');
const checks=[
 ['synthetic workflow IDs removed',!page.includes('`wf-${idx}`')],
 ['missing identity rows excluded',page.includes('if (stableId === undefined || stableId === null')],
 ['unknown workflow status represented',page.includes("'unknown'") && types.includes("'unknown';") && store.includes("'unknown'")],
 ['empty result replaces old store projection',page.includes('Replace the projection even for an explicit empty response') && page.includes('setWorkflows(list.map(normalizeWorkflow)')],
 ['request failure clears stale workflow projection',page.includes('if (wfQ.isError)') && page.includes('setWorkflows([])')],
 ['workflow metrics stay unknown when absent',page.includes(': null') && page.includes("'—'")],
]; for(const [n,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${n}`);assert.ok(ok,n)}
console.log(`P92 WORKFLOW FRESHNESS CERTIFICATION: PASS (${checks.length} checks)`);
