import fs from 'node:fs'; import assert from 'node:assert/strict';
const nav=fs.readFileSync('src/components/layout/Navbar.tsx','utf8');
assert.ok(nav.includes('this indicator does not verify backend health'), 'transport status must not imply backend health');
assert.ok(nav.includes('does not by itself verify backend health or command readiness'), 'connection tooltip must explain boundary');
assert.ok(nav.includes('title={workspaceId ? `Workspace: ${workspaceId}`'), 'truncated workspace identifier must retain full-value access');
console.log('PASS transport/backend health distinction'); console.log('PASS workspace identity discoverability'); console.log('P112 UI STATUS SEMANTICS CERTIFICATION: PASS (3 checks)');
