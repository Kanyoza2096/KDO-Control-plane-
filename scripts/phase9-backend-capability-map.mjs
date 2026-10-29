import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const apiPath = 'src/lib/apiClient.ts';
const registryPath = 'src/pages/registry.tsx';
const apiSource = fs.readFileSync(apiPath, 'utf8');
const registrySource = fs.readFileSync(registryPath, 'utf8');
const externalBackendSourceAvailable = fs.existsSync('../kcpg-gateway/src/routes/index.js') && fs.existsSync('../python-core/main.py');
const endpointRecords = new Map();
const commandRecords = new Map();

// Deliberately static source inventory: captures explicit endpoint literals and
// governed command identifiers without executing network calls or inferring backend support.
for (const match of apiSource.matchAll(/request(?:<[^>]+>)?\(\s*(['"`])([^'"`]+)\1/g)) {
  const endpoint = match[2];
  if (endpoint.startsWith('/') && !endpoint.includes('${')) {
    const method = 'INFERRED_FROM_CALLSITE';
    endpointRecords.set(`${method} ${endpoint}`, { endpoint, method, evidence: 'literal request() call', backendConfirmed: false });
  }
}
for (const match of apiSource.matchAll(/dispatchGovernedCommand\(\s*(['"])([^'"]+)\1/g)) {
  const commandId = match[2];
  commandRecords.set(commandId, { commandId, evidence: 'literal dispatchGovernedCommand() call', backendConfirmed: false });
}
const pages = [...registrySource.matchAll(/\{\s*id:\s*'([^']+)'\s*,\s*(?:legacy:\s*true\s*,\s*)?label:\s*'([^']+)'\s*,\s*tier:\s*'(critical|secondary|experimental)'\s*,\s*level:\s*'(command|intelligence|organism|operations|governance)'/g)]
  .map((m) => ({ id: m[1], label: m[2], tier: m[3], plane: m[4], workflowMapping: 'UNASSESSED' }));

const report = {
  name: 'KDO Phase 9 — Frontend Backend-Capability Discovery Inventory',
  generatedAt: new Date().toISOString(),
  method: 'Static source scan; no backend requests or production mutations executed.',
  sourceFiles: { apiClient: apiPath, pageRegistry: registryPath },
  externalBackendSourceAvailable,
  customerApplicationSourceAvailable: false,
  status: 'DISCOVERY_ONLY',
  totals: {
    registeredPages: pages.length,
    explicitStaticEndpointReferences: endpointRecords.size,
    explicitGovernedCommandReferences: commandRecords.size,
    backendConfirmedEndpoints: 0,
    backendConfirmedCommands: 0,
    customerWorkflowMappingsConfirmed: 0,
  },
  policy: [
    'A frontend endpoint reference proves only that the UI contains a callsite; it does not prove that the gateway implements it.',
    'Dynamic endpoint templates are not expanded into guessed endpoint lists.',
    'Command IDs require comparison with the authoritative KCPG command registry and backend implementation.',
    'Customer workflow mappings require the customer app source or an authoritative customer feature manifest.',
    'Never run live financial, destructive, or external side-effecting operations as a discovery shortcut.',
  ],
  endpoints: [...endpointRecords.values()].sort((a, b) => a.endpoint.localeCompare(b.endpoint)),
  commands: [...commandRecords.values()].sort((a, b) => a.commandId.localeCompare(b.commandId)),
  pages,
};
fs.mkdirSync('artifacts', { recursive: true });
fs.writeFileSync('artifacts/phase9-backend-capability-discovery.json', `${JSON.stringify(report, null, 2)}\n`);
const md = [
  '# Phase 9 — Backend Capability Mapping & Customer Workflow Coverage', '',
  `Generated: ${report.generatedAt}`, '',
  '> **Status: DISCOVERY ONLY.** This report inventories frontend callsites. It does not certify gateway implementation, successful live operations, or customer parity.', '',
  '## Static discovery totals', '',
  `- Registered Command Center pages: ${report.totals.registeredPages}`,
  `- Explicit static endpoint references: ${report.totals.explicitStaticEndpointReferences}`,
  `- Explicit governed command references: ${report.totals.explicitGovernedCommandReferences}`,
  `- Backend-confirmed endpoints: 0 (this Phase 9 scanner does not certify cross-layer matches; gateway/core source ${externalBackendSourceAvailable ? 'is present and audited separately by Phase 10' : 'is not present'})`,
  `- Backend-confirmed commands: 0 (this Phase 9 scanner does not validate runtime command execution; authoritative registry ${externalBackendSourceAvailable ? 'is present and audited separately by Phase 10' : 'is not present'})`,
  '- Customer workflow mappings confirmed: 0 (customer app source/manifest not present)', '',
  '## What this establishes', '',
  'The Command Center has a central API client and contains statically discoverable endpoint and governed-command callsites. These are candidates for cross-referencing against the authoritative gateway contract.', '',
  '## What this does not establish', '',
  '- Whether an endpoint exists or is enabled in the deployed gateway.',
  '- Whether the current session/role can invoke an operation.',
  '- Whether the page is operationally usable end-to-end.',
  '- Whether customer workflows are all represented in the owner application.',
  '- Whether a live operation is safe, idempotent, or production-ready.', '',
  '## Next evidence needed from the owner', '',
  ...(externalBackendSourceAvailable ? ['1. Review the Phase 10 cross-layer audit and reconcile its route differences.', '2. Run gateway and Python contract tests with dependencies installed and safe staging credentials.'] : ['1. KCPG gateway source or its generated command/route registry and OpenAPI/schema export.', '2. Python core/backend service source or service contract catalogue.']),
  `${externalBackendSourceAvailable ? '3' : '3'}. Customer app source tree or an authoritative route/feature manifest.`,
  `${externalBackendSourceAvailable ? '4' : '4'}. A staging environment with test tenants and non-production credentials for safe integration verification.`, '',
  '## Operational mapping rules', '',
  'For each candidate endpoint/command, record: authoritative implementation location, request/response schema, auth scope, workspace/tenant boundary, read-vs-mutation classification, idempotency/retry semantics, audit/evidence events, failure/recovery behavior, and runtime test evidence.', '',
  'Keep implementation status, backend verification, owner usability, and customer exposure as separate states. A frontend reference must never be promoted to “live” merely because it appears in source.', '',
  '## Certification', '',
  'The discovery gate checks only that source files exist and inventories are emitted. It intentionally does not claim external backend coverage or customer parity.', ''
].join('\n');
fs.writeFileSync('PHASE9_BACKEND_CAPABILITY_MAPPING_2026-10-14.md', `${md}\n`);
assert.ok(fs.existsSync(apiPath), `Missing API client: ${apiPath}`);
assert.ok(fs.existsSync(registryPath), `Missing page registry: ${registryPath}`);
assert.ok(pages.length >= 50, `Unexpectedly small page inventory: ${pages.length}`);
assert.ok(endpointRecords.size > 0, 'No explicit endpoint references discovered');
assert.ok(commandRecords.size > 0, 'No governed command references discovered');
assert.equal(report.totals.backendConfirmedEndpoints, 0);
assert.equal(report.totals.customerWorkflowMappingsConfirmed, 0);
console.log(`PASS Phase 9 discovery: ${pages.length} pages; ${endpointRecords.size} explicit static endpoint references; ${commandRecords.size} governed command references`);
console.log(`PASS Phase 9 remains discovery-only; external backend source ${externalBackendSourceAvailable ? 'is present for Phase 10 cross-layer audit' : 'is not present'}; customer parity remains unassessed`);
console.log('PHASE 9: PASS — source discovery only; no live backend operations executed');
