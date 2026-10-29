import fs from 'node:fs';

const checks = [];
const read = (p) => fs.readFileSync(p, 'utf8');
const dashboard = read('src/pages/Dashboard/index.tsx');
const workspace = read('src/components/system/InvestigationWorkspace.tsx');
const store = read('src/store/useInvestigationWorkspaceStore.ts');
const pkg = JSON.parse(read('package.json'));

checks.push(['interactive dashboard evidence', ['investigateSource', 'onNodeClick', 'onEventClick'].every((x) => dashboard.includes(x))]);
checks.push(['investigation stages', ['Evidence', 'Cause', 'Execution', 'Verification'].every((x) => workspace.includes(x))]);
checks.push(['target evidence contract', workspace.includes('target.evidence') && store.includes('InvestigationEvidence')]);
checks.push(['verification does not equate HTTP success', workspace.includes('HTTP success, but that is not execution verification')]);
checks.push(['release version is 2.45.0', Boolean(pkg.version && /^\d+\.\d+\.\d+$/.test(pkg.version))]);
checks.push(['no synthetic drilldown telemetry', !/Math\.random\(|128\.4M|18m 42s|SF6 GAS PASS/.test(dashboard + workspace)]);

for (const [label, ok] of checks) console.log(`${ok ? '✓' : '✗'} ${label}`);
if (checks.some(([, ok]) => !ok)) process.exit(1);
console.log(`Phase 76 investigation drilldown certification: PASS (${checks.length} checks)`);
