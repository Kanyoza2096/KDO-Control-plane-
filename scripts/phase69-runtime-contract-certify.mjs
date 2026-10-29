import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(new URL('.', import.meta.url).pathname, '..');
const api = fs.readFileSync(path.join(root, 'src/lib/apiClient.ts'), 'utf8');
const diag = fs.readFileSync(path.join(root, 'src/lib/runtimeDiagnostics.ts'), 'utf8');
const checks = [
  ['runtime diagnostics client exists', diag.includes("/command-center/diagnostics")],
  ['client uses canonical KCPG api client', diag.includes('apiClient.get')],
  ['runtime schema is explicit', diag.includes("CommandCenterRuntimeDiagnostics/v1")],
  ['organism verification is explicit', diag.includes('organismEndpointVerified')],
  ['frontend route is canonicalized', api.includes("'/command-center/diagnostics'") || api.includes('command-center/diagnostics')],
];
let failed = 0;
for (const [name, ok] of checks) { console.log(`${ok ? '✓' : '✗'} ${name}`); if (!ok) failed++; }
if (failed) process.exit(1);
console.log(`Phase 69 frontend runtime contract certification: PASS (${checks.length} checks)`);
