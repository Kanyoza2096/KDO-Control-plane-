import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(process.cwd());
const registry=fs.readFileSync(path.join(root,'src/pages/registry.tsx'),'utf8');
const resources=fs.readFileSync(path.join(root,'src/lib/controlPlaneResources.ts'),'utf8');
const page=fs.readFileSync(path.join(root,'src/pages/ReliabilityOperations/index.tsx'),'utf8');
const shell=fs.readFileSync(path.join(root,'src/components/control-plane/ResourceShell.tsx'),'utf8');
const checks=[
 ['Reliability page exists',fs.existsSync(path.join(root,'src/pages/ReliabilityOperations/index.tsx'))],
 ['Reliability registered',registry.includes("id: 'reliability-operations'")],
 ['Reliability resource kind exists',resources.includes("| 'reliability'")],
 ['Reliability resource metadata exists',resources.includes("kind: 'reliability'")],
 ['Monitoring converges',registry.includes("monitoring: 'reliability-operations'")],
 ['Incident converges',registry.includes("incident: 'reliability-operations'")],
 ['Reconciliation converges',registry.includes("reconciliationdesk: 'reliability-operations'")],
 ['Failure recovery converges',registry.includes("failurerecoverylab: 'reliability-operations'")],
 ['ResourceShell reused',page.includes("from '../../components/control-plane/ResourceShell'")],
 ['Situation evidence',page.includes('getCommandCenterSituation')],
 ['Deep health evidence',page.includes('getDeepHealth')],
 ['Recovery evidence',page.includes('getFailureRecoveryRuns')],
 ['Workspace reconciliation scope',page.includes('getOutbox(workspaceId')],
 ['Missing truth remains UNKNOWN',page.includes('unavailable truth remains UNKNOWN')],
 ['No execution authority',page.includes('does not become an execution authority')],
 ['No UI certification authority',page.includes('cannot grant certification')],
 ['Mobile-friendly tab sizing',shell.includes('min-h-11')],
 ['Authority boundary declared',resources.includes("commandAuthority: 'kcpg-governed'")],
];
let failed=0; for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`); if(!ok) failed++;}
console.log(`P5 Reliability Operations static gate: ${checks.length-failed}/${checks.length} passed`); if(failed) process.exit(1);
