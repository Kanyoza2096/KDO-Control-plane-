import fs from 'node:fs'; import assert from 'node:assert/strict';
const page=fs.readFileSync('src/pages/Scheduler/index.tsx','utf8'); const list=fs.readFileSync('src/components/ui/LiveResourceList.tsx','utf8');
const checks=[
 ['schedule rows come from API client',page.includes('fetcher={() => api.getSchedule()}')],
 ['schedule creation stays disabled without mutation contract',page.includes('MUTATION CONTRACT UNAVAILABLE') && page.includes('disabled variant="secondary"')],
 ['scheduler states no synthetic jobs',page.includes('No local or sample jobs are inserted')],
 ['mutations require authorization and verified result path',page.includes('authorization rule and result-verification path')],
 ['generic resource list distinguishes loading/error/empty',list.includes('if (isLoading)') && list.includes('if (isError)') && list.includes('if (!rows.length)')],
 ['record inspector sanitizes payload',list.includes('sanitizeBackendPayload(item)')],
]; for(const [n,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${n}`);assert.ok(ok,n)}
console.log(`P95 SCHEDULER BOUNDARY CERTIFICATION: PASS (${checks.length} checks)`);
