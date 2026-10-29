import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
const meta = JSON.parse(fs.readFileSync(path.join(root, 'metadata.json'), 'utf8'));
const connector = fs.readFileSync(path.join(root, 'src/pages/ConnectorFabric/index.tsx'), 'utf8');
const situation = fs.readFileSync(path.join(root, 'src/pages/SystemSituation/index.tsx'), 'utf8');
const release = fs.readFileSync(path.join(root, 'scripts/release-certification.mjs'), 'utf8');
const checks = [
  ['release manifests aligned on the same version', /^\d+\.\d+\.\d+$/.test(pkg.version) && lock.version === pkg.version && lock.packages?.['']?.version === pkg.version && meta.version === pkg.version],
  ['Connector Fabric normalizes health identity', connector.includes(".trim().toLowerCase()") && connector.includes('healthByPlatform.get(key.toLowerCase())')],
  ['inventory health is counted from matched inventory rows', connector.includes('const inventoryHealth = useMemo') && connector.includes("inventoryHealth.filter((r: any) => r.status === 'HEALTHY')")],
  ['degraded observations are not silently counted as unknown', connector.includes('const degradedCount = inventoryHealth.filter') && connector.includes('label="Degraded"') && connector.includes("raw === 'HEALTHY'")],
  ['unmatched health records are visible', connector.includes('label="Unmatched records"')],
  ['health KPI does not imply a positive trend without evidence', !/label="Healthy"[\s\S]*?delta=\{integrations\.length/.test(connector)],
  ['System Situation queries independent real backend sources', situation.includes('api.getCommandCenterReadModel()') && situation.includes('api.getSystemTopology()') && situation.includes('api.getDeepHealth()')],
  ['independent sources use settled outcomes, not one all-or-nothing request', situation.includes('Promise.allSettled')],
  ['topology node and edge counts only use payload arrays', situation.includes('arrayAt(sources.topology.data') && situation.includes('topologyNodes.length') && situation.includes('topologyEdges.length')],
  ['unrecognized topology shape is explicitly disclosed', situation.includes('Node collection not recognized') && situation.includes('will not fabricate a topology count')],
  ['fetch receipt is explicitly not treated as health proof', situation.includes('does not certify service health, topology completeness, or command readiness')],
  ['release certification includes phase 88', release.includes("'test:p88'")],
];
let failed = 0;
for (const [name, passed] of checks) { console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`); if (!passed) failed++; }
console.log(`P88 TRUTH & INTEGRATION CERTIFICATION: ${checks.length - failed}/${checks.length} checks passed`);
if (failed) process.exit(1);
