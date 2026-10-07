import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const must = [
  'src/styles/visual-excellence.css',
  'src/components/control-plane/ResourceShell.tsx',
  'src/components/control-plane/ResourceSection.tsx',
];
let passed=0;
for (const rel of must) {
  if (!fs.existsSync(path.join(root,rel))) throw new Error(`missing ${rel}`);
  passed++;
}
const css=fs.readFileSync(path.join(root,'src/styles/visual-excellence.css'),'utf8');
const shell=fs.readFileSync(path.join(root,'src/components/control-plane/ResourceShell.tsx'),'utf8');
const checks=[
 ['shared card token',css.includes('.kdo-vx-card')],
 ['compact label token',css.includes('font:700 9px/1.25')],
 ['compact table token',css.includes('font:500 11px/1.35')],
 ['horizontal table overflow only',css.includes('overflow-x:auto') && !css.includes('overflow-y:auto')],
 ['resource status uses shared token',shell.includes('kdo-vx-status')],
 ['resource tabs remain compact',shell.includes('text-[11px]')],
];
for (const [name,ok] of checks) { if(!ok) throw new Error(`failed: ${name}`); passed++; }
console.log(`P13 Visual Excellence gate: ${passed}/${must.length+checks.length} passed`);
