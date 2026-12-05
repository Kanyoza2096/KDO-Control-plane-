import fs from 'node:fs';
import assert from 'node:assert/strict';

const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const shared = fs.readFileSync('src/pages/Director/DirectorStructuredData.tsx', 'utf8');
const checks = [
  ['Director no longer serializes backend objects with JSON.stringify', !workspace.includes('JSON.stringify')],
  ['Director no longer uses preformatted raw payload blocks', !workspace.includes('<pre className=') && !workspace.includes('</pre>')],
  ['shared structured renderer is present', shared.includes('export function DirectorStructuredData(')],
  ['object keys are converted to readable labels', shared.includes('function humanizeKey(')],
  ['nested objects render in responsive field cards', shared.includes('grid-cols-1 gap-2') && shared.includes('sm:grid-cols-2')],
  ['arrays render as individual records', shared.includes('Array.isArray(value)') && shared.includes('value.map((item, index)')],
  ['booleans use readable yes/no indicators', shared.includes("{value ? 'Yes' : 'No'}")],
  ['null and empty values are clearly represented', shared.includes('Not supplied') && shared.includes('None reported')],
  ['decision proposals use structured presentation', workspace.includes('<DirectorStructuredData value={item?.llm_output')],
  ['decision evidence uses structured presentation', workspace.includes('<DirectorStructuredData value={item?.evidence')],
  ['plan records use structured presentation', workspace.includes('<DirectorStructuredData value={item}/>')],
  ['capability and learning records use structured presentation', workspace.includes('<DirectorStructuredData value={unwrap(capabilityHistory.value)}/>') && workspace.includes('<DirectorStructuredData value={item}/>')],
  ['diagnostics use structured presentation', workspace.includes('<DirectorStructuredData value={unwrap(feeds.diagnostics.value)}/>')],
  ['sensitive debug stack and raw fields are excluded from operator summary cards', shared.includes("['raw', 'raw_payload', 'debug', 'stack']")],
];
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P142 DIRECTOR READABLE DATA CERTIFICATION: PASS (${checks.length} checks)`);
