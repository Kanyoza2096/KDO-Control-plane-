import fs from 'node:fs';
import assert from 'node:assert/strict';

const shared = fs.readFileSync('src/pages/Director/DirectorStructuredData.tsx', 'utf8');
const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const coverage = fs.readFileSync('src/pages/Director/DirectorContractCoverage.tsx', 'utf8');
const checks = [
  ['shared renderer uses semantic definition lists for field/value pairs', shared.includes('<dl') && shared.includes('<dt') && shared.includes('<dd')],
  ['nested objects recurse through the same readable renderer', shared.includes('<DirectorStructuredData value={value} depth={depth + 1}/>')],
  ['object arrays are individually expandable records', shared.includes('<details') && shared.includes('recordTitle(item, index)')],
  ['record headings prefer meaningful backend identifiers', shared.includes('value.title ?? value.name ?? value.label ?? value.capability')],
  ['primitive arrays render as compact labelled chips', shared.includes('primitiveItems') && shared.includes('flex flex-wrap gap-1.5')],
  ['field labels are humanized', shared.includes('function humanizeKey(') && shared.includes('humanizeKey(key)')],
  ['boolean values remain explicit Yes/No indicators', shared.includes("{value ? 'Yes' : 'No'}")],
  ['empty and absent values remain explicit', shared.includes('Not supplied') && shared.includes('None reported')],
  ['long strings wrap rather than overflow', shared.includes('whitespace-pre-wrap break-words')],
  ['record summaries are keyboard focus visible', shared.includes('focus-visible:outline')],
  ['main Director and contract coverage both use the shared renderer', workspace.includes("import { DirectorStructuredData } from './DirectorStructuredData'") && coverage.includes("import { DirectorStructuredData } from './DirectorStructuredData'")],
  ['Director surfaces do not fall back to raw JSON dumps', !workspace.includes('JSON.stringify') && !workspace.includes('<pre') && !coverage.includes('JSON.stringify') && !coverage.includes('<pre')],
  ['raw/debug/stack internals are excluded from operator summaries', shared.includes("['raw', 'raw_payload', 'debug', 'stack']")],
];
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P144 DIRECTOR READABLE EVIDENCE PRESENTATION CERTIFICATION: PASS (${checks.length} checks)`);
