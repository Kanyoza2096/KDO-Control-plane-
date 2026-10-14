#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pagesRoot = path.join(root, 'src/pages');
const generated = fs.readFileSync(path.join(root, 'src/lib/generatedControlCommands.ts'), 'utf8');
const commandIds = new Set([...generated.matchAll(/"id":"([^"]+)"/g)].map(m => m[1]));
// Resilience commands intentionally remain local safety definitions until the
// gateway generator publishes them. They are still dispatch-gated by live KCPG
// advertisement in controlPlaneCommands.ts.
for (const id of ['failure.scenario.execute','failure.run.recover','failure.run.verify']) commandIds.add(id);
const pages = [];
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (/\.(tsx|ts)$/.test(entry.name)) files.push(p);
  }
}
walk(pagesRoot);
for (const file of files) {
  const src = fs.readFileSync(file,'utf8');
  const rel = path.relative(root,file);
  const apis = [...src.matchAll(/api\.([A-Za-z0-9_]+)\s*\(/g)].map(m=>m[1]);
  const commands = [...src.matchAll(/(?:runGovernedCommand|runControlCommand)\(\s*['"]([^'"]+)/g)].map(m=>m[1]);
  const rawTransport = /(?:apiClient\.|fetch\(|axios\.)/.test(src);
  if (apis.length || commands.length || rawTransport) pages.push({file:rel, apis:[...new Set(apis)], commands:[...new Set(commands)], rawTransport});
}
const unknown = [];
for (const page of pages) for (const command of page.commands) if (!commandIds.has(command)) unknown.push({file:page.file,command});
const report = {schema:'CCGWPageContractAudit/v1', pageSourceFiles:files.length, networkedPages:pages.length, commandRegistryCount:commandIds.size, unknownCommands:unknown, pages};
fs.writeFileSync(path.join(root,'CCGW_PAGE_CONTRACT_AUDIT.json'),JSON.stringify(report,null,2)+'\n');
console.log(`page source files=${files.length} networked pages=${pages.length} commands=${commandIds.size} unknown commands=${unknown.length}`);
if (unknown.length) { for (const x of unknown) console.log(`FAIL unknown command ${x.command} @ ${x.file}`); process.exit(2); }
console.log('CC/Gateway page command contract audit: PASS');
