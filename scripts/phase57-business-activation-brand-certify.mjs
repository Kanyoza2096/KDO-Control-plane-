import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const brands = read('src/pages/Brands/index.tsx');
const activation = read('src/pages/BusinessActivation/index.tsx');
const api = read('src/lib/apiClient.ts');
const checks = [
  ['brand list is enabled only with workspace context', brands.includes("{enabled:Boolean(workspaceId)}"), 'brand list can query without workspace context'],
  ['brand query cache is workspace scoped', brands.includes("['brands','live',workspaceId]"), 'brand cache key omits workspace id'],
  ['brand create invalidation is workspace scoped', brands.includes("invalidateQueries({queryKey:['brands','live',workspaceId]})"), 'brand create invalidation is not scoped'],
  ['brand list uses backend registry', brands.includes('api.getBrands()'), 'brand list has no backend read'],
  ['brand creation uses governed command', brands.includes("runGovernedCommand('brand.create'"), 'brand create bypasses governed command'],
  ['activation readiness requires selected workspace', api.includes('Workspace context required for business activation readiness'), 'readiness missing workspace guard'],
  ['activation is gated by authoritative readiness', activation.includes('!readiness?.activation_ready'), 'activation action is not readiness-gated'],
  ['readiness can be manually refreshed', activation.includes('Refresh evidence') && activation.includes('onClick={() => void refresh()}'), 'manual readiness refresh missing'],
  ['unknown blocker state is not reported as clear', activation.includes('Blocker state unknown') && activation.includes('readiness ?'), 'unknown blocker state could be presented as clear'],
  ['activation calls governed command', activation.includes("runGovernedCommand('workspace.activate'"), 'activation bypasses governed command'],
  ['missing backend evidence stays explicit', activation.includes('No readiness state is inferred locally.'), 'local readiness inference guard missing'],
  ['no fixture data in target pages', !/mock[A-Z]?Data|fake[A-Z]?Data|SAMPLE_(BRAND|WORKSPACE)|demoBrands/i.test(brands + activation), 'possible mock data marker in target pages'],
];
let failed = 0;
for (const [name, ok, reason] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} — ${name}${ok ? '' : `: ${reason}`}`);
  if (!ok) failed++;
}
console.log(`Phase 57 certification: ${checks.length - failed}/${checks.length} PASS`);
if (failed) process.exit(1);
