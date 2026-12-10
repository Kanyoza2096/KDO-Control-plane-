import fs from 'node:fs';
import assert from 'node:assert/strict';

const read = (path) => fs.readFileSync(path, 'utf8');
const audit = read('src/pages/AuditLogs/index.tsx');
assert.ok(audit.includes('elite-audit-logs-page') && audit.includes('elite-page-heading'), 'Audit Logs must use the shared elite page frame');
assert.ok(audit.includes('refetchIntervalInBackground: false'), 'audit polling must pause when the page is in the background');
assert.ok(audit.includes('response did not expose a recognized audit collection'), 'audit refresh must distinguish unknown payload shape from an empty list');
assert.ok(audit.includes('auditCollectionObserved') || audit.includes('collectionObserved'), 'audit collection observability must remain explicit');
assert.ok(!audit.includes('deriveTelemetryLink'), 'audit freshness must not be derived from global telemetry state');
assert.ok(audit.includes('dataUpdatedAt') && audit.includes('query.isFetching') && audit.includes('STALE ·'), 'audit badge must expose query freshness, refreshing and stale states');
assert.ok(audit.includes('UNAVAILABLE') && audit.includes('Audit refresh failed'), 'audit failures must remain explicit without hiding retained rows');
assert.ok(audit.includes('hidden overflow-hidden xl:block') && audit.includes('xl:hidden'), 'audit must switch from the desktop table to mobile event cards');
assert.ok(audit.includes("timestampLabel: 'INVALID TIMESTAMP'") && audit.includes('timestampValid'), 'invalid audit timestamps must be marked rather than rendered as Invalid Date');
assert.ok(audit.includes('aria-expanded') && audit.includes('CopyControl') && audit.includes('Copy ${label}'), 'audit details and copy controls must be keyboard accessible');
assert.ok(audit.includes("r.outcome || 'UNKNOWN'") && audit.includes("r.target || 'UNKNOWN'"), 'missing audit fields must render UNKNOWN rather than plausible values');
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
