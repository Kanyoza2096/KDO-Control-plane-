import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd());
const css = fs.readFileSync(path.join(root, 'src/styles/mobile-convergence.css'), 'utf8');
const typography = fs.readFileSync(path.join(root, 'src/styles/typography.css'), 'utf8');
const app = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');

const checks = [
  ['final mobile overflow-visible rule', /\.kdo-page-scroll\s*\{[\s\S]*?overflow:\s*visible\s*!important/.test(css)],
  ['mobile page host cannot trap scroll', /\.kdo-page-host\s*\{[\s\S]*?overflow:\s*visible\s*!important/.test(css)],
  ['mobile topbar normal flow', /\.kdo-topbar\s*\{\s*position:\s*relative\s*!important/.test(css)],
  ['compact navigation typography', /\.kdo-nav-item > span:nth-child\(2\)[\s\S]*?font-size:\s*10\.5px/.test(css)],
  ['no mobile bottom nav component render', !app.includes('<MobileBottomNav')],
  ['compact global mobile controls', /\.kdo-app-shell button, \.kdo-app-shell a \{ font-size: 12px; \}/.test(typography)],
];

for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
const passed = checks.filter(([, ok]) => ok).length;
console.log(`P12 visual density gate: ${passed}/${checks.length}`);
if (passed !== checks.length) process.exit(1);
