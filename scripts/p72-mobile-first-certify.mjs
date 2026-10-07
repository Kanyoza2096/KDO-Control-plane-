import fs from 'node:fs'; import path from 'node:path';
const root=path.resolve(new URL('..',import.meta.url).pathname);
const css=fs.readFileSync(path.join(root,'src/styles/mobile-convergence.css'),'utf8');
const required=['height: auto !important','overflow: visible !important','position: relative !important','.kdo-nav-item > span:nth-child(2)'];
for(const token of required) if(!css.includes(token)) throw new Error(`missing mobile invariant: ${token}`);
const shell=fs.readFileSync(path.join(root,'src/App.tsx'),'utf8');
if(!shell.includes('md:overflow-hidden') || !shell.includes('overflow-visible')) throw new Error('shell does not expose desktop/mobile split');
console.log('P72 MOBILE-FIRST ENTERPRISE UX: PASS — 5/5 invariants');
