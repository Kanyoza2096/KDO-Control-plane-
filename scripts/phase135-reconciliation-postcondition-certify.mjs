import fs from 'node:fs';
import assert from 'node:assert/strict';

const read = (path) => fs.readFileSync(path, 'utf8');
const page = read('src/pages/ReconciliationDesk/index.tsx');
assert.ok(page.includes('function collectionObserved'), 'outbox payload shape must be explicitly recognized');
assert.ok(page.includes('setRows([]);setSelected(null)'), 'workspace reload must clear stale rows and detail before fetching');
assert.ok(page.includes('Previous workspace rows were cleared'), 'failed workspace refresh must not leave stale records actionable');
assert.ok(page.includes('runGovernedCommand(\'outbox.item.reconcile\''), 'reconciliation must use the governed command path');
assert.ok(page.includes('const previousStatus=itemStatus(row)'), 'reconciliation must compare pre-command state');
assert.ok(page.includes('const payload=await api.getOutbox(workspaceId,100)'), 'reconciliation must re-read the authoritative outbox');
assert.ok(page.includes('nextStatus!==previousStatus&&!isUncertain(nextStatus)'), 'reconciliation success must depend on an observed postcondition');
assert.ok(page.includes('does not yet confirm a completed transition'), 'accepted but unverified reconciliation must be reported honestly');
assert.ok(page.includes('catch(e){setRows([]);setSelected(null);setError(e instanceof Error?e.message'), 'failed reconciliation refresh must clear stale rows and detail');
assert.ok(page.includes('if(!workspaceId||!id)return'), 'outbox detail inspection must require workspace scope');
assert.ok(page.includes('elite-reconciliation-page') && page.includes('elite-page-heading'), 'Reconciliation Desk must use the shared elite page frame');
const styles = read('src/styles/elite-operations-workspaces.css');
assert.ok(styles.includes('.elite-reconciliation-page') && styles.includes('prefers-reduced-motion: reduce') && styles.includes('focus-visible'), 'reconciliation styling must preserve responsive accessibility');
console.log('P135 PASS — reconciliation actions clear stale scope and verify backend postconditions');
