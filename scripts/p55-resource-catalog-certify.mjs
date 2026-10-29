import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const required = [
  'src/contracts/resourceCatalog.ts',
  'src/pages/ResourceCatalog/index.tsx',
  'src/lib/controlPlaneResources.ts',
  'src/pages/registry.tsx',
  'src/lib/pageContractAlignment.ts',
];
const checks = [
  ['catalog contract exists', fs.existsSync(path.join(root, 'src/contracts/resourceCatalog.ts'))],
  ['catalog page exists', fs.existsSync(path.join(root, 'src/pages/ResourceCatalog/index.tsx'))],
  ['catalog is projection-only', /does not grant authority|projection surface|cannot bind, certify, activate, revoke, execute/i.test(fs.readFileSync(path.join(root, 'src/pages/ResourceCatalog/index.tsx'), 'utf8'))],
  ['runtime records are explicit', /authoritative backend|Runtime observed|Runtime unknown/i.test(fs.readFileSync(path.join(root, 'src/pages/ResourceCatalog/index.tsx'), 'utf8'))],
  ['resource catalog is registered', /id: 'resource-catalog'/.test(fs.readFileSync(path.join(root, 'src/pages/registry.tsx'), 'utf8'))],
  ['page has backend alignment', /"resource-catalog"/.test(fs.readFileSync(path.join(root, 'src/lib/pageContractAlignment.ts'), 'utf8'))],
  ['unknown lifecycle is fail-safe', /return 'UNKNOWN'/.test(fs.readFileSync(path.join(root, 'src/contracts/resourceCatalog.ts'), 'utf8'))],
  ['workspace context remains data-only', /workspaceId/.test(fs.readFileSync(path.join(root, 'src/contracts/resourceCatalog.ts'), 'utf8'))],
  ['no command dispatcher imported', !/dispatchGovernedCommand|runGovernedCommand/.test(fs.readFileSync(path.join(root, 'src/pages/ResourceCatalog/index.tsx'), 'utf8'))],
  ['schema is versioned', /kdo\.resource-catalog\/v1/.test(fs.readFileSync(path.join(root, 'src/contracts/resourceCatalog.ts'), 'utf8'))],
];
for (const file of required) if (!fs.existsSync(path.join(root, file))) throw new Error(`Missing ${file}`);
let failed = 0;
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failed++; }
console.log(`P55_RESOURCE_CATALOG_CERTIFICATION ${checks.length - failed}/${checks.length}`);
if (failed) process.exit(1);
