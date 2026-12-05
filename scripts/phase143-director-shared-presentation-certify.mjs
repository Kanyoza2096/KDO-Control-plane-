import fs from 'node:fs';
import assert from 'node:assert/strict';

const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const coverage = fs.readFileSync('src/pages/Director/DirectorContractCoverage.tsx', 'utf8');
const shared = fs.readFileSync('src/pages/Director/DirectorStructuredData.tsx', 'utf8');
const checks = [
  ['workspace uses the shared structured renderer', workspace.includes("import { DirectorStructuredData } from './DirectorStructuredData'") && workspace.includes('<DirectorStructuredData value={metaStatus}/>')],
  ['contract coverage uses the same shared renderer', coverage.includes("import { DirectorStructuredData } from './DirectorStructuredData'") && coverage.includes('<DirectorStructuredData value={value}/>')],
  ['contract coverage no longer serializes JSON', !coverage.includes('JSON.stringify') && !coverage.includes('<pre')],
  ['shared renderer is exported for Director surfaces', shared.includes('export function DirectorStructuredData(')],
  ['shared renderer humanizes backend field names', shared.includes('function humanizeKey(')],
  ['shared renderer presents booleans as Yes and No', shared.includes("{value ? 'Yes' : 'No'}")],
  ['shared renderer formats object values as responsive cards', shared.includes('grid-cols-1 gap-2') && shared.includes('sm:grid-cols-2')],
  ['main workspace no longer serializes JSON', !workspace.includes('JSON.stringify') && !workspace.includes('<pre')],
  ['main workspace no longer uses the former local renderer', !workspace.includes('function StructuredData(') && !workspace.includes('function humanizeKey(')],
];
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P143 DIRECTOR SHARED PRESENTATION CERTIFICATION: PASS (${checks.length} checks)`);
