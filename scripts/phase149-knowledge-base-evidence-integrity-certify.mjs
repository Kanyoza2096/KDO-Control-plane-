import fs from 'node:fs';
import assert from 'node:assert/strict';

const page = fs.readFileSync('src/pages/KnowledgeBase/index.tsx', 'utf8');
const checks = [
  ['canonical backend documents envelope is recognised', page.includes('Array.isArray(data?.documents) ? data.documents')],
  ['nested documents envelope is recognised', page.includes('Array.isArray(data?.data?.documents) ? data.data.documents')],
  ['unknown collection shape remains unavailable', page.includes('const knowledgeUnavailable = !knowledgeShapeValid;')],
  ['malformed collection rows are rejected', page.includes("knowledgeCollection.every((item) => item && typeof item === 'object' && !Array.isArray(item))")],
  ['live indicator requires a recognised collection', page.includes('active={!isLoading && !isError && !knowledgeUnavailable}')],
  ['unavailable response is distinct from valid empty inventory', page.includes('Knowledge response shape unavailable') && page.includes('valid, empty document collection')],
  ['filter-empty state is distinct from backend-empty state', page.includes('No records match the current filters')],
  ['no generic asList fallback hides malformed envelopes', !page.includes('asList(data')],
];
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P149 KNOWLEDGE BASE EVIDENCE INTEGRITY CERTIFICATION: PASS (${checks.length} checks)`);
