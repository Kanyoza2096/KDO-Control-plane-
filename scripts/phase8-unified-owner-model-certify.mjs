import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const registryPath = 'src/pages/registry.tsx';
const modelPath = 'UNIFIED_OWNER_OPERATING_MODEL_PHASE8.md';
const registry = fs.readFileSync(registryPath, 'utf8');
const entries = [];
const pattern = /\{\s*id:\s*'([^']+)'\s*,\s*(?:legacy:\s*true\s*,\s*)?label:\s*'([^']+)'\s*,\s*tier:\s*'(critical|secondary|experimental)'\s*,\s*level:\s*'(command|intelligence|organism|operations|governance)'\s*,\s*component:\s*L\(\(\)\s*=>\s*import\('\.\/([^']+)'\)/g;
for (const m of registry.matchAll(pattern)) {
  const [, id, label, tier, plane, moduleName] = m;
  entries.push({
    id, label, tier, plane, moduleName,
    moduleExists: fs.existsSync(path.join('src/pages', moduleName, 'index.tsx')),
    commandCenterSurface: 'REGISTERED',
    backendBinding: 'UNASSESSED',
    ownerUsability: 'UNASSESSED',
    customerWorkflowMatch: 'UNASSESSED',
    parity: 'UNASSESSED',
    evidenceRequired: ['success', 'validation', 'permission-denial', 'failure', 'retry-idempotency', 'recovery'],
  });
}
const ids = entries.map(x => x.id);
const duplicateIds = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
const missingModules = entries.filter(x => !x.moduleExists);
const report = {
  name: 'KDO Unified Owner Operating Model — Capability Traceability Inventory',
  generatedAt: new Date().toISOString(),
  intent: 'Command Center is the full owner/operator application, including supported customer-domain workflows; it is not a testing-only environment.',
  customerAppSourceAvailable: false,
  externalBackendSourcesIncluded: false,
  overallParity: 'UNASSESSED',
  overallLiveBackendCoverage: 'UNASSESSED',
  registrySource: registryPath,
  counts: {
    registeredCommandCenterPages: entries.length,
    critical: entries.filter(x => x.tier === 'critical').length,
    secondary: entries.filter(x => x.tier === 'secondary').length,
    experimental: entries.filter(x => x.tier === 'experimental').length,
    missingModules: missingModules.length,
    duplicateIds: duplicateIds.length,
  },
  guardrails: [
    'Page registration is not proof of backend binding or operational usability.',
    'Owner access does not bypass server-side authorization or tenant/workspace isolation.',
    'Simulated outcomes must never be represented as live backend outcomes.',
    'Customer parity remains unassessed until customer workflows and backend contracts are available and tested.',
  ],
  pages: entries,
};
fs.mkdirSync('artifacts', { recursive: true });
fs.writeFileSync('artifacts/phase8-unified-owner-capability-inventory.json', JSON.stringify(report, null, 2) + '\n');
assert.ok(fs.existsSync(modelPath), `Missing operating model: ${modelPath}`);
assert.ok(entries.length >= 50, `Unexpectedly small registry: ${entries.length}`);
assert.equal(duplicateIds.length, 0, `Duplicate page IDs: ${duplicateIds.join(', ')}`);
assert.equal(missingModules.length, 0, `Missing page modules: ${missingModules.map(x => x.moduleName).join(', ')}`);
assert.equal(report.overallParity, 'UNASSESSED');
assert.ok(entries.every(x => x.parity === 'UNASSESSED' && x.backendBinding === 'UNASSESSED'));
console.log(`PASS: ${entries.length} registered Command Center pages represented in the capability inventory`);
console.log(`PASS: ${entries.length - missingModules.length}/${entries.length} page modules exist; no duplicate IDs`);
console.log('PASS: backend binding, owner usability, and customer parity are not falsely marked verified');
console.log('PHASE 8: PASS — traceability structure only; live operations and parity not certified');
