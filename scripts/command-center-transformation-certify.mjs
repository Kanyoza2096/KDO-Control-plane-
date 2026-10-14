import fs from 'node:fs';

const required = [
  ['src/pages/SystemCommandCenter/index.tsx', 'main Command Center source'],
  ['src/styles/command-center-transformation.css', 'responsive transformation styles'],
];
let failures = 0;
const read = (path) => {
  try { return fs.readFileSync(path, 'utf8'); }
  catch { console.error(`FAIL missing ${path}`); failures++; return ''; }
};
const page = read(required[0][0]);
const css = read(required[1][0]);
const index = read('src/index.css');
const packageJson = JSON.parse(read('package.json'));
const checks = [
  [page.includes('kdo-cc-v2') && page.includes('Command Center'), 'main Command Center uses transformed shell'],
  [page.includes('getCommandCenterSituation()') && page.includes('getCommandCenterReadModel()'), 'existing authoritative situation and read-model calls preserved'],
  [page.includes('Needs attention') && page.includes('Pending approvals') && page.includes('Critical incidents'), 'operator priority queue present'],
  [page.includes('From signal to verified outcome') && page.includes('does not claim that an action ran'), 'lifecycle clearly distinguishes evidence from execution'],
  [page.includes('Inspect evidence chain and source provenance') && page.includes('truthCertification'), 'evidence inspection and truth certification retained'],
  [page.includes("attention.failed === null || attention.uncertain === null ? '—'"), 'combined failed/uncertain metric stays unknown if either source is unknown'],
  [css.includes('@media (max-width: 760px)') && css.includes('@media (max-width: 390px)'), 'tablet/mobile/small-phone layouts declared'],
  [css.includes(':focus-visible') && css.includes('prefers-reduced-motion'), 'keyboard focus and reduced-motion affordances declared'],
  [index.includes('./styles/command-center-transformation.css'), 'transformation stylesheet imported'],
  [packageJson.scripts?.['test:command-center-transformation'] === 'node scripts/command-center-transformation-certify.mjs', 'package test command wired'],
];
for (const [ok, label] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`);
  if (!ok) failures++;
}
console.log(`Command Center transformation certification: ${failures ? 'FAIL' : 'PASS'} (${checks.length - failures}/${checks.length})`);
process.exitCode = failures ? 1 : 0;
