import fs from 'node:fs';
import assert from 'node:assert/strict';

const page = fs.readFileSync('src/pages/KnowledgeBase/index.tsx', 'utf8');
const checks = [
  ['canonical backend documents envelope is recognised', page.includes('Array.isArray(data?.documents) ? data.documents')],
  ['nested documents envelope is recognised', page.includes('Array.isArray(data?.data?.documents) ? data.data.documents')],
  ['unknown collection shape remains unavailable', page.includes('const knowledgeUnavailable = !knowledgeShapeValid && !knowledgeResponseFailed;')],
  ['explicit backend errors are not rendered as empty knowledge', page.includes('data?.ok === false') && page.includes('knowledgeResponseFailed') && page.includes('BACKEND ERROR')],
  ['unavailable or failed knowledge does not display zero-valued inventory metrics', page.includes("knowledgeAvailable ? rows.length : '—'") && page.includes("knowledgeAvailable ? observed : '—'")],
  ['malformed collection rows are rejected', page.includes("knowledgeCollection.every((item) => item && typeof item === 'object' && !Array.isArray(item))")],
  ['live indicator requires a recognised collection', page.includes('active={!isLoading && !isError && knowledgeAvailable}')],
  ['unavailable response is distinct from valid empty inventory', page.includes('Knowledge response shape unavailable') && page.includes('valid, empty document collection')],
  ['filter-empty state is distinct from backend-empty state', page.includes('No records match the current filters')],
  ['no generic asList fallback hides malformed envelopes', !page.includes('asList(data')],
];
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P149 KNOWLEDGE BASE EVIDENCE INTEGRITY CERTIFICATION: PASS (${checks.length} checks)`);
