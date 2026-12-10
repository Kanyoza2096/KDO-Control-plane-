import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/kdo-visual-standard.css', import.meta.url), 'utf8');
const indexCss = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');

const requirements = [
  ['readable operational labels', /\.mc-page \.mc-label[\s\S]*?font-size:\s*10px/],
  ['readable evidence detail', /\.mc-page \.mc-detail[\s\S]*?font-size:\s*11px/],
  ['distinct evidence surfaces', /\.mc-page \.mc-panel[\s\S]*?border-radius:\s*18px/],
  ['keyboard focus visibility', /\.mc-page \.mc-evidence\[role="button"\]:focus-visible/],
  ['tablet authority layout', /@media\s*\(max-width:\s*1023px\)[\s\S]*?\.mc-page \.mc-authority[\s\S]*?grid-template-columns:\s*repeat\(2/],
  ['mobile single-column evidence', /@media\s*\(max-width:\s*639px\)[\s\S]*?\.mc-page \.mc-source-grid[\s\S]*?grid-template-columns:\s*minmax\(0, 1fr\)/],
  ['reduced-motion support', /prefers-reduced-motion:\s*reduce/],
  ['light-theme support', /data-kdo-theme="light"/],
];

for (const [name, pattern] of requirements) {
  assert.match(css, pattern, `Missing visual standard: ${name}`);
}

assert.match(indexCss, /@import\s+"\.\/styles\/kdo-visual-standard\.css";/, 'Visual standard must be imported into the application stylesheet.');
assert.ok(indexCss.indexOf('kdo-visual-standard.css') > indexCss.indexOf('schedule-composer.css'), 'Visual standard must load after legacy refinement layers.');

console.log(`KDO visual standard certified: ${requirements.length} presentation contracts, import order, responsive layouts, accessibility and theme support.`);
