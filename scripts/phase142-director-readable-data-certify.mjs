import fs from 'node:fs';
import assert from 'node:assert/strict';

const workspace = fs.readFileSync('src/pages/Director/DirectorWorkspace.tsx', 'utf8');
const checks = [
  ['Director no longer serializes backend objects with JSON.stringify', !workspace.includes('JSON.stringify')],
  ['Director no longer uses preformatted raw payload blocks', !workspace.includes('<pre className=') && !workspace.includes('</pre>')],
  ['shared structured renderer is present', workspace.includes('function StructuredData(')],
  ['object keys are converted to readable labels', workspace.includes('function humanizeKey(')],
  ['nested objects render in responsive field cards', workspace.includes('grid-cols-1 gap-2 sm:grid-cols-2')],
  ['arrays render as individual records', workspace.includes('Array.isArray(value)') && workspace.includes('value.map((item, index)')],
  ['booleans use readable yes/no indicators', workspace.includes("{value ? 'Yes' : 'No'}")],
  ['null and empty values are clearly represented', workspace.includes('Not supplied') && workspace.includes('None reported')],
  ['decision proposals use structured presentation', workspace.includes('<StructuredData value={item?.llm_output')],
  ['decision evidence uses structured presentation', workspace.includes('<StructuredData value={item?.evidence')],
  ['plan records use structured presentation', workspace.includes('<StructuredData value={item}/>')],
  ['capability and learning records use structured presentation', workspace.includes('<StructuredData value={unwrap(capabilityHistory.value)}/>') && workspace.includes('<StructuredData value={item}/>')],
  ['diagnostics use structured presentation', workspace.includes('<StructuredData value={unwrap(feeds.diagnostics.value)}/>')],
  ['sensitive debug stack and raw fields are excluded from operator summary cards', workspace.includes("['raw', 'raw_payload', 'debug', 'stack']")],
];
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  assert.ok(passed, name);
}
console.log(`P142 DIRECTOR READABLE DATA CERTIFICATION: PASS (${checks.length} checks)`);
