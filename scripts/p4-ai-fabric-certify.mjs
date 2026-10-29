import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd());
const registry = fs.readFileSync(path.join(root, 'src/pages/registry.tsx'), 'utf8');
const page = fs.readFileSync(path.join(root, 'src/pages/AIFabric/index.tsx'), 'utf8');
const shell = fs.readFileSync(path.join(root, 'src/components/control-plane/ResourceShell.tsx'), 'utf8');
const checks = [
  ['AI Fabric page exists', fs.existsSync(path.join(root, 'src/pages/AIFabric/index.tsx'))],
  ['AI Fabric registered', registry.includes("id: 'ai-fabric'" )],
  ['Brain legacy', registry.includes("id: 'brain', legacy: true")],
  ['AI Workforce legacy', registry.includes("id: 'workforce', legacy: true")],
  ['AI Engine legacy', registry.includes("id: 'aiengine', legacy: true")],
  ['AI Profiles legacy', registry.includes("id: 'aiprofiles', legacy: true")],
  ['Brain alias converges', registry.includes("braincenter: 'ai-fabric'")],
  ['Workforce alias converges', registry.includes("aiworkforce: 'ai-fabric'")],
  ['AI Center alias converges', registry.includes("aicenter: 'ai-fabric'")],
  ['AI Profiles alias converges', registry.includes("aiprofiles: 'ai-fabric'")],
  ['Action Kernel boundary visible', page.includes('Action Kernel')],
  ['No direct provider execution', page.includes('does not directly call infrastructure providers')],
  ['UNKNOWN truth policy', page.includes('UNKNOWN')],
  ['ResourceShell reused', page.includes("from '../../components/control-plane/ResourceShell'")],
  ['Mobile touch tabs', shell.includes('min-h-11')],
  ['Certification cannot be granted by UI', page.includes('does not grant certification')],
];
let failed = 0;
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failed++; }
console.log(`P4 AI Fabric static gate: ${checks.length - failed}/${checks.length} passed`);
if (failed) process.exit(1);
