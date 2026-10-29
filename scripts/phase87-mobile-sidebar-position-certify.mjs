import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const sidebar = fs.readFileSync(path.join(root, 'src/components/layout/Sidebar.tsx'), 'utf8');
const styles = fs.readFileSync(path.join(root, 'src/index.css'), 'utf8');
const navbar = fs.readFileSync(path.join(root, 'src/components/layout/Navbar.tsx'), 'utf8');
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const checks = [
  ['release version is valid and aligned with metadata', /^\d+\.\d+\.\d+$/.test(packageJson.version) && packageJson.version === JSON.parse(fs.readFileSync(path.join(root, 'metadata.json'), 'utf8')).version],
  ['mobile drawer has stable navigation id', sidebar.includes('id="kdo-primary-navigation"')],
  ['drawer visibility is explicitly bound to open state', sidebar.includes("data-mobile-open={mobileNavOpen ? 'true' : 'false'}") && styles.includes('.kdo-sidebar[data-mobile-open="false"] { display: none !important; }') && styles.includes('.kdo-sidebar[data-mobile-open="true"] { display: block !important; }')],
  ['open state renders a dismissible backdrop', sidebar.includes('className="kdo-mobile-nav-backdrop"') && sidebar.includes('onClick={() => setMobileNavOpen(false)}')],
  ['menu toggle exposes accessible expanded and controlled state', navbar.includes('aria-controls="kdo-primary-navigation"') && navbar.includes('aria-expanded={mobileNavOpen}')],
  ['drawer is anchored to viewport top/left/bottom', /\.kdo-sidebar\s*\{[\s\S]*?position:\s*fixed\s*!important;[\s\S]*?inset:\s*0 auto 0 0\s*!important;/.test(styles)],
  ['drawer has bounded phone width and viewport height', /width:\s*min\(88vw, 340px\)\s*!important/.test(styles) && /height:\s*100dvh\s*!important/.test(styles)],
  ['navigation content scrolls inside drawer', /\.kdo-nav-scroll\s*\{[\s\S]*?overflow-y:\s*auto\s*!important;/.test(styles)],
  ['backdrop layers behind drawer', /\.kdo-mobile-nav-backdrop\s*\{[\s\S]*?z-index:\s*1090\s*!important;/.test(styles) && /\.kdo-sidebar\s*\{[\s\S]*?z-index:\s*1100\s*!important;/.test(styles)],
  ['desktop hides mobile backdrop', /@media \(min-width:\s*768px\)\s*\{\s*\.kdo-mobile-nav-backdrop\s*\{\s*display:\s*none\s*!important;/.test(styles)],
  ['legacy flow rule explicitly superseded by P87', styles.includes('intentionally supersedes the legacy P72 document-flow rule')],
];
let failed = 0;
for (const [label, pass] of checks) {
  console.log(`${pass ? 'PASS' : 'FAIL'} ${label}`);
  if (!pass) failed++;
}
console.log(`P87 MOBILE SIDEBAR CERTIFICATION: ${checks.length - failed}/${checks.length} checks passed`);
if (failed) process.exit(1);
