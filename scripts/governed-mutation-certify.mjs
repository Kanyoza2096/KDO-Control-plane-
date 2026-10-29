import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(new URL('..',import.meta.url).pathname);
const files=[];
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(['node_modules','dist','.git'].includes(e.name))continue;const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(/\.(ts|tsx)$/.test(e.name))files.push(p)}}
walk(path.join(root,'src/pages')); walk(path.join(root,'src/components'));
const direct=/apiClient\.(post|put|patch|delete)\s*\(|api\.(post|put|patch|delete)\s*\(/;
const allowed=new Set(['src/pages/Auth/LoginPage.tsx','src/components/layout/Navbar.tsx']);
const violations=[];
for(const f of files){const rel=path.relative(root,f).split(path.sep).join('/');if(allowed.has(rel))continue;if(direct.test(fs.readFileSync(f,'utf8')))violations.push(rel)}
const store=fs.readFileSync(path.join(root,'src/store/useStore.ts'),'utf8');
const command=fs.readFileSync(path.join(root,'src/lib/controlPlaneCommands.ts'),'utf8');
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
const checks=[['release version is semver',Boolean(pkg.version && /^\d+\.\d+\.\d+$/.test(pkg.version))],['no direct page mutation transport',violations.length===0],['store has no direct mutation transport',! /apiClient\.(post|put|patch|delete)\s*\(/.test(store)],['governed command runner exists',command.includes('runGovernedCommand')],['live KCPG registration gate exists',command.includes('KCPG has not registered this command; dispatch blocked')]];
let failed=0;for(const [n,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${n}`);if(!ok)failed++}if(violations.length)console.log('Violations:',violations.join(', '));if(failed)process.exit(1);console.log(`Governed mutation certification: PASS (${checks.length} checks)`);
