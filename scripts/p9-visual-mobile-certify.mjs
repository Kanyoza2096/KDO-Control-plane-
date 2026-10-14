import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const app = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
const css = fs.readFileSync(path.join(root, 'src/styles/components.css'), 'utf8');
const sidebar = fs.readFileSync(path.join(root, 'src/components/layout/Sidebar.tsx'), 'utf8');
const checks = [];
const check = (name, ok) => checks.push([name, Boolean(ok)]);

check('mobile bottom navigation is not rendered by App', !app.includes('<MobileBottomNav'));
check('mobile topbar is normal flow on phone', /@media \(max-width: 767px\)[\s\S]*?\.kdo-topbar\s*\{\s*position:\s*relative/.test(css));
check('mobile page host remains document flow', /\.kdo-page-scroll\s*\{\s*overflow-y:\s*visible/.test(css));
check('mobile sidebar navigation labels are >=11px', /\.kdo-nav-item > span:nth-child\(2\)\s*\{[^}]*font-size:\s*11px/.test(css));
check('mobile nav controls meet readable touch target', /\.kdo-nav-item\s*\{[^}]*min-height:\s*44px/.test(css));
check('bottom-nav legacy CSS is removed', !css.includes('.kdo-mobile-bottom-nav {'));
check('mobile drawer remains an explicit overlay, not page scroll container', /md:hidden/.test(sidebar) && /h-\[100dvh\]/.test(sidebar));
check('reduced-motion hardening exists', css.includes('@media (prefers-reduced-motion: reduce)'));

for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
const passed = checks.filter(([, ok]) => ok).length;
console.log(`P9 Visual/Mobile gate: ${passed}/${checks.length}`);
if (passed !== checks.length) process.exit(1);
