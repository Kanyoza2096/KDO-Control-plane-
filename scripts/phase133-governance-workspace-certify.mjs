import fs from 'node:fs';
import assert from 'node:assert/strict';

const read = (path) => fs.readFileSync(path, 'utf8');
const audit = read('src/pages/AuditLogs/index.tsx');
assert.ok(audit.includes('elite-audit-logs-page') && audit.includes('elite-page-heading'), 'Audit Logs must use the shared elite page frame');
assert.ok(audit.includes('refetchIntervalInBackground: false'), 'audit polling must pause when the page is in the background');
assert.ok(audit.includes('response did not expose a recognized audit collection'), 'audit refresh must distinguish unknown payload shape from an empty list');
assert.ok(audit.includes('auditCollectionObserved') || audit.includes('collectionObserved'), 'audit collection observability must remain explicit');
const workspaces = read('src/pages/Workspaces/index.tsx');
assert.ok(workspaces.includes('elite-workspaces-page') && workspaces.includes('elite-page-heading'), 'Workspaces must use the shared elite page frame');
assert.ok(workspaces.includes('authoritative session re-bind failed'), 'workspace activation must remain gateway-authoritative');
assert.ok(workspaces.includes('Workspace creation verified'), 'workspace creation must require a read-model postcondition');
const styles = read('src/styles/elite-operations-workspaces.css');
for (const selector of ['.elite-audit-logs-page', '.elite-workspaces-page']) {
  assert.ok(styles.includes(selector), `missing governance visual selector ${selector}`);
}
assert.ok(styles.includes('prefers-reduced-motion: reduce') && styles.includes('focus-visible'), 'governance pages must preserve accessibility styles');

console.log('P133 PASS — audit collection truth, background polling and gateway-bound workspace activation are protected');
