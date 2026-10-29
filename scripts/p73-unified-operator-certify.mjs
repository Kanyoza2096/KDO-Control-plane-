import fs from 'node:fs'; import path from 'node:path';
const root=path.resolve(new URL('..',import.meta.url).pathname);
for(const rel of ['src/contracts/unifiedOperatorContext.ts','src/components/system/OperatorContextBar.tsx','P73_UNIFIED_OPERATOR_EXPERIENCE.md']) if(!fs.existsSync(path.join(root,rel))) throw new Error(`missing ${rel}`);
const bar=fs.readFileSync(path.join(root,'src/components/system/OperatorContextBar.tsx'),'utf8');
if(!bar.includes('createControlPlaneContext')) throw new Error('operator context is not connected to P70');
console.log('P73 UNIFIED OPERATOR EXPERIENCE: PASS — shared context connected');
