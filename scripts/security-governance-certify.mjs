import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd();
const read=(p)=>fs.readFileSync(path.join(root,p),'utf8');
const checks=[
 ['canonical resource exists',fs.existsSync(path.join(root,'src/pages/SecurityGovernance/index.tsx'))],
 ['resource shell is used',read('src/pages/SecurityGovernance/index.tsx').includes('ResourceShell')],
 ['backend governance source is used',read('src/pages/SecurityGovernance/index.tsx').includes('getGovernanceOperationsSources')],
 ['backend identity source is used',read('src/pages/SecurityGovernance/index.tsx').includes('getUsers')],
 ['workspace source is used',read('src/pages/SecurityGovernance/index.tsx').includes('getWorkspaces')],
 ['tenant source is used',read('src/pages/SecurityGovernance/index.tsx').includes('getTenants')],
 ['credential source is used',read('src/pages/SecurityGovernance/index.tsx').includes('getKeys')],
 ['security evidence source is used',read('src/pages/SecurityGovernance/index.tsx').includes('getAlerts')],
 ['unknown is preserved',read('src/pages/SecurityGovernance/index.tsx').includes("'UNKNOWN'")],
 ['browser authority boundary is explicit',read('src/pages/SecurityGovernance/index.tsx').includes('does not grant authority')],
 ['legacy security surface retained',read('src/pages/registry.tsx').includes("id: 'security', label: 'Security', legacy: true")],
 ['legacy tenant surface retained',read('src/pages/registry.tsx').includes("id: 'tenants', label: 'Tenants', legacy: true")],
 ['legacy workspace surface retained',read('src/pages/registry.tsx').includes("id: 'workspaces', label: 'Workspaces', legacy: true")],
 ['canonical resource is primary',read('src/pages/registry.tsx').includes("id: 'security-governance'")],
 ['no capability alias hijack',!read('src/pages/registry.tsx').includes("capabilities: 'security-governance'")],
];
let pass=0; for(const [n,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${n}`); if(ok)pass++;}
console.log(`P6 security/governance gate: ${pass}/${checks.length} passed`); if(pass!==checks.length)process.exit(1);
