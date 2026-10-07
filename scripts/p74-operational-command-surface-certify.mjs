import fs from 'node:fs'; import path from 'node:path';
const root=path.resolve(new URL('..',import.meta.url).pathname);
for(const rel of ['src/contracts/operationalCommandSurface.ts','src/pages/OperationalCommandSurface/index.tsx','P74_OPERATIONAL_COMMAND_SURFACE.md']) if(!fs.existsSync(path.join(root,rel))) throw new Error(`missing ${rel}`);
const page=fs.readFileSync(path.join(root,'src/pages/OperationalCommandSurface/index.tsx'),'utf8');
for(const token of ['api.getSystemHealth','api.getControlCommands','api.getWorkforceExecutionStatus','api.getSystemConnectors','api.getCommandCenterReadModel','api.getGatewayObservability','Browser authority','NONE']) if(!page.includes(token)) throw new Error(`missing operational source/boundary: ${token}`);
console.log('P74 OPERATIONAL COMMAND SURFACE: PASS — 8/8 invariants');
