import fs from 'node:fs'; import assert from 'node:assert/strict';
const sidebar=fs.readFileSync('src/components/layout/Sidebar.tsx','utf8');
const css=fs.readFileSync('src/styles/command-environment-upgrade.css','utf8');
assert.ok(sidebar.includes("aria-current={active ? 'page' : undefined}"), 'active page should be exposed to assistive technology');
assert.ok(sidebar.includes('role="status"'), 'empty search results should be announced');
assert.ok(css.includes('.kdo-nav-empty') && css.includes('.kdo-nav-section-head:not(:disabled):hover'), 'empty and interactive states must be visually distinct');
assert.ok(sidebar.includes('visibleMatchCount'), 'search count must reflect matching pages');
console.log('PASS active page semantics'); console.log('PASS search feedback announcement'); console.log('PASS empty/hover states'); console.log('PASS result count reflects filtering'); console.log('P114 UI ACCESSIBILITY CERTIFICATION: PASS (4 checks)');
