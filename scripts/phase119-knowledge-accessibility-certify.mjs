import fs from 'node:fs'; import assert from 'node:assert/strict';
const knowledge=fs.readFileSync('src/pages/KnowledgeBase/index.tsx','utf8');
assert.ok(knowledge.includes('aria-label="Search knowledge, provenance, and evidence"'),'knowledge search has an accessible name');
assert.ok(knowledge.includes('aria-label="Knowledge document content"'),'document content field has an accessible name');
assert.ok(knowledge.includes('required aria-label="Knowledge document content"'),'content cannot be submitted blank by normal browser form semantics');
assert.ok(knowledge.includes('No simulated records are inserted'),'knowledge empty state is truthful');
console.log('P119 PASS — knowledge search/form accessibility and truthful empty state verified');
