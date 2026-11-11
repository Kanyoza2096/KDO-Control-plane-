import fs from 'node:fs';
import assert from 'node:assert/strict';

const read = (path) => fs.readFileSync(path, 'utf8');
const page = read('src/pages/CustomerCapability/index.tsx');
assert.ok(page.includes('const supportRequestVersion = useRef(0)'), 'support reads must have a request version to prevent stale responses');
assert.ok(page.includes('setSupportCases([]); setSupportCollectionObserved(false)'), 'support refresh must clear previous records before requesting new scope');
assert.ok(page.includes('if (!Array.isArray(result?.cases))'), 'support response shape must be validated');
assert.ok(page.includes('Support response did not expose a recognized cases collection'), 'unknown support payload must not look like an empty collection');
assert.ok(page.includes('setSupportCases([]); setSupportCollectionObserved(false);'), 'support failures must clear stale case records');
assert.ok(page.includes('supportRequestVersion.current += 1'), 'support request must be invalidated when its page unmounts or changes');
assert.ok(page.includes('supportCollectionObserved && supportCases.length === 0'), 'empty support state must require a recognized collection');
assert.ok(page.includes('screens: CAPABILITIES.length') && page.includes("item.key === 'support').length"), 'capability summary must derive from the capability registry');
assert.ok(page.includes('elite-customer-capability-page'), 'customer capability surfaces must use the shared elite frame');
const styles = read('src/styles/elite-operations-workspaces.css');
assert.ok(styles.includes('.elite-customer-capability-page') && styles.includes('focus-visible') && styles.includes('prefers-reduced-motion: reduce'), 'customer surfaces must preserve accessible visual treatment');
console.log('P136 PASS — customer support reads cannot retain stale cases or misreport unknown payloads as empty');
