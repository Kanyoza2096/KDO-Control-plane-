import fs from 'node:fs'; import assert from 'node:assert/strict';
const brands=fs.readFileSync('src/pages/Brands/index.tsx','utf8');
assert.ok(brands.includes('Explicitly active'),'active metric is explicit rather than inferred from workspace binding');
assert.match(brands,/workspaceId\s*\?\s*'BOUND'\s*:\s*'UNKNOWN'/,'workspace binding is not described as backend health');
assert.ok(brands.includes('aria-label="Filter brand records"'),'brand search has an accessible name');
assert.ok(brands.includes('No synthetic identities are created'),'empty state preserves backend truth');
console.log('P118 PASS — brand status metrics and search accessibility are truthful');
