import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(decodeURIComponent(new URL('.', import.meta.url).pathname), '..');
const page = fs.readFileSync(path.join(root, 'src/pages/ConnectorFabric/index.tsx'), 'utf8');
const resources = fs.readFileSync(path.join(root, 'src/lib/controlPlaneResources.ts'), 'utf8');
const shell = fs.readFileSync(path.join(root, 'src/components/control-plane/ResourceShell.tsx'), 'utf8');
const registry = fs.readFileSync(path.join(root, 'src/pages/registry.tsx'), 'utf8');

const checks = [
  ['connector page uses canonical ResourceShell', page.includes("import { ResourceShell") && page.includes('<ResourceShell resource={resource}')],
  ['connector resource kind is canonical', page.includes("kind: 'connector'")],
  ['connector resource is workspace-neutral unless backend reports scope', !page.includes('workspaceId: Math.random')],
  ['connector resource does not create execution authority', page.includes('execution authority remains outside the browser')],
  ['connector resource exposes lifecycle path', page.includes('NOT_BOUND → BOUND → CERTIFIED → ACTIVE')],
  ['missing lifecycle evidence remains UNKNOWN', page.includes('Missing lifecycle evidence remains UNKNOWN')],
  ['resource registry defines connector kind', resources.includes("kind: 'connector'")],
  ['connector views include certification', resources.includes("kind: 'connector'") && resources.includes("'certification'")],
  ['connector navigation remains backend-bound', registry.includes("id: 'connector-fabric'") && registry.includes("contractStatus: 'backend-bound'")],
  ['resource shell has no mobile fixed positioning', !/fixed\s+bottom-0/.test(shell)],
  ['connector detail drawer is the only fixed overlay', (page.match(/fixed inset-0/g) || []).length <= 1],
  ['truth model does not synthesize observedAt', !page.includes('observedAt: new Date()')],
  ['fabric read model remains backend source', page.includes('api.getConnectorFabricReadModel()')],
  ['evidence coverage remains backend source', page.includes('api.getConnectorFabricEvidenceCoverage()')],
  ['connector status preserves UNKNOWN', page.includes("return 'UNKNOWN';")],
];
let failed = 0;
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failed++; }
console.log(`P3 connector-fabric static gate: ${checks.length - failed}/${checks.length} passed`);
process.exitCode = failed ? 1 : 0;
