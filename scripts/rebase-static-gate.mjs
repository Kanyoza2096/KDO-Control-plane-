import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const app = readFileSync(join(root, 'src/App.tsx'), 'utf8');
const nav = readFileSync(join(root, 'src/components/layout/MobileBottomNav.tsx'), 'utf8');
const css = readFileSync(join(root, 'src/styles/components.css'), 'utf8');

const checks = [
  ['mobile bottom navigation is not rendered by App', !app.includes('<MobileBottomNav')],
  ['mobile bottom navigation has no fixed positioning', !nav.includes('fixed bottom-0')],
  ['phone topbar is normal flow', css.includes('.kdo-topbar { position: relative !important;')],
  ['phone page shell is normal flow', css.includes('.kdo-page-scroll { overflow-y: visible !important;')],
  ['resource shell exists', statSync(join(root, 'src/components/control-plane/ResourceShell.tsx')).isFile()],
  ['resource registry exists', statSync(join(root, 'src/lib/controlPlaneResources.ts')).isFile()],
];

let failed = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) failed++;
}
if (failed) process.exit(1);
console.log(`P1 static gate: ${checks.length}/${checks.length} passed`);
