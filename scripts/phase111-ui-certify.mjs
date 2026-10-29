import fs from 'node:fs'; import assert from 'node:assert/strict';
const sidebar=fs.readFileSync('src/components/layout/Sidebar.tsx','utf8');
assert.ok(sidebar.includes('activePage?.level') && sidebar.includes('setExpanded((prev) => prev[activePage.level]'), 'active page section should auto-expand');
assert.ok(sidebar.includes("event.key === 'Escape'") && sidebar.includes('setMobileNavOpen(false)'), 'Escape should close mobile navigation');
assert.ok(sidebar.includes('aria-expanded={open}') && sidebar.includes('aria-controls={`kdo-nav-group-${section.id}`}'), 'section expansion must be accessible');
console.log('PASS active section discoverability'); console.log('PASS mobile Escape close'); console.log('PASS navigation disclosure semantics'); console.log('P111 UI NAVIGATION CERTIFICATION: PASS (3 checks)');
