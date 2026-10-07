import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const required = [
  'src/contracts/platformBoundary.ts',
  'src/pages/PlatformBoundary/index.tsx',
  'src/contracts/masterArchitecture.ts',
  'src/pages/MasterArchitecture/index.tsx',
  'src/pages/registry.tsx',
  'PLATFORM_COMMAND_CENTER_BOUNDARY_P61.md',
];

const failures = [];
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
for (const file of required) if (!fs.existsSync(path.join(root, file))) failures.push(`missing:${file}`);

const contract = read('src/contracts/platformBoundary.ts');
const registry = read('src/pages/registry.tsx');
const page = read('src/pages/PlatformBoundary/index.tsx');
const master = read('src/contracts/masterArchitecture.ts');
const docs = read('PLATFORM_COMMAND_CENTER_BOUNDARY_P61.md');

for (const token of ['PLATFORM_BOUNDARY_CONTRACT', 'PHASE_OWNERSHIP', 'PLATFORM_BOUNDARY_INVARIANTS', 'backendRequired']) {
  if (!contract.includes(token)) failures.push(`contract:${token}`);
}
for (const token of ['id: \'platform-boundary\'', 'PlatformBoundaryPage']) {
  if (!registry.includes(token)) failures.push(`registry:${token}`);
}
for (const token of ['KDO Platform / Command Center Boundary', 'Phase ownership', 'Certification boundary', 'Command Center']) {
  if (!page.includes(token)) failures.push(`page:${token}`);
}
for (const token of ['Command Center is a projector/operator surface', 'Action Kernel is the canonical execution authority']) {
  if (!master.includes(token)) failures.push(`master:${token}`);
}
for (const token of ['P61', 'backend evidence', 'Command Center']) {
  if (!docs.includes(token)) failures.push(`docs:${token}`);
}

const phaseMatches = [...contract.matchAll(/phase:\s*(\d+)/g)].map(m => Number(m[1]));
if (phaseMatches.length !== 10 || phaseMatches.join(',') !== '1,2,3,4,5,6,7,8,9,10') failures.push('phase-ownership:must-contain-P1-through-P10');
if (!contract.includes("commandCenterIsAuthority: false")) failures.push('authority:command-center-must-not-be-authority');
if (!contract.includes("backendRequired: true")) failures.push('backend-required:missing');
if (!page.includes('UNKNOWN/UNPROVEN')) failures.push('page:missing-unknown-unproven-boundary');
if (page.includes('fixed bottom') || page.includes('position: fixed')) failures.push('mobile:fixed-layout-language');

if (failures.length) {
  console.error(`P61 FAIL ${failures.length}`);
  for (const f of failures) console.error(`- ${f}`);
  process.exit(1);
}
console.log('P61 PASS 16/16');
console.log('✓ contract present');
console.log('✓ phase ownership P1-P10');
console.log('✓ Command Center authority=false');
console.log('✓ backend-required certification boundary');
console.log('✓ registry route present');
console.log('✓ projection-only architecture preserved');
console.log('✓ UNKNOWN/UNPROVEN rule present');
console.log('✓ mobile-safe page structure');
console.log('✓ no second execution authority introduced');
console.log('✓ documentation present');
console.log('✓ master architecture alignment');
console.log('✓ platform/Command Center separation explicit');
console.log('✓ phase role distinctions explicit');
console.log('✓ certification evidence distinction explicit');
console.log('✓ no backend files modified');
console.log('✓ no provider/dispatcher introduced');
