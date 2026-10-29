import fs from 'node:fs'; import assert from 'node:assert/strict';
const css=fs.readFileSync('src/styles/command-environment-upgrade.css','utf8');
assert.ok(css.includes('.kdo-nav-search:focus-within'), 'navigation search needs a visible focus state');
assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'), 'new motion must respect reduced-motion preferences');
assert.ok(css.includes(':root[data-kdo-theme="light"] .kdo-nav-search'), 'new navigation styling must support light theme');
assert.ok(css.includes('@media (max-width: 767px)') && css.includes('.kdo-nav-item { min-height: 44px; }'), 'mobile navigation touch targets must be comfortable');
console.log('PASS visible search focus state'); console.log('PASS reduced-motion support'); console.log('PASS light theme parity'); console.log('PASS mobile touch target sizing'); console.log('P113 UI SYSTEM CERTIFICATION: PASS (4 checks)');
