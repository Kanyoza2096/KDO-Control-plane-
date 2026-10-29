#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(new URL('..', import.meta.url).pathname);
const generated = fs.readFileSync(path.join(root, 'src/lib/generatedControlCommands.ts'), 'utf8');
const commands = [...generated.matchAll(/"id":"([^"]+)"[^\n]*?"requiredRole":"([^"]+)"[^\n]*?"workspaceRequired":(true|false)/g)]
  .map(m => ({id:m[1], role:m[2], workspaceRequired:m[3] === 'true'}));
const dup = commands.filter((c,i,a) => a.findIndex(x=>x.id===c.id)!==i).map(c=>c.id);
const badRoles = commands.filter(c => !['viewer','operator','admin','owner'].includes(c.role));
const checks = [
  ['Generated command registry is non-empty', commands.length > 0],
  ['Generated command ids are unique', dup.length === 0],
  ['Generated command roles are canonical', badRoles.length === 0],
];
for (const [label, ok] of checks) console.log(`${ok ? '✓' : '✗'} ${label}`);
if (dup.length) console.log(`  duplicates: ${dup.join(', ')}`);
if (badRoles.length) console.log(`  invalid roles: ${badRoles.map(c=>`${c.id}:${c.role}`).join(', ')}`);
process.exitCode = checks.some(([,ok])=>!ok) ? 1 : 0;
