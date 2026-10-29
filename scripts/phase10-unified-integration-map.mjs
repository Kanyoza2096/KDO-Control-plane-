import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = process.cwd();
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const required = {
  apiClient: path.join(root, 'src/lib/apiClient.ts'),
  pageRegistry: path.join(root, 'src/pages/registry.tsx'),
  frontendRouteManifest: path.join(root, '../kcpg-gateway/contracts/kdo-route-manifest.v1.json'),
  gatewayRouteManifest: path.join(root, '../kcpg-gateway/contracts/kanyoza-route-manifest.v1.json'),
  commandRegistry: path.join(root, '../kcpg-gateway/contracts/control-plane-command-registry.v1.json'),
  pythonRouteManifest: path.join(root, '../python-core/contracts/kanyoza-route-manifest.v1.json'),
  gatewayBff: path.join(root, '../kcpg-gateway/src/routes/bff.js'),
  pythonMain: path.join(root, '../python-core/main.py'),
};
for (const [label, file] of Object.entries(required)) assert.ok(fs.existsSync(file), `Missing ${label}: ${file}`);

const frontendRoutes = readJson(required.frontendRouteManifest).routes ?? [];
const gatewayRoutes = readJson(required.gatewayRouteManifest).routes ?? [];
const pythonRoutes = readJson(required.pythonRouteManifest).routes ?? [];
const commandRegistry = readJson(required.commandRegistry).commands ?? [];
const apiSource = fs.readFileSync(required.apiClient, 'utf8');
const registrySource = fs.readFileSync(required.pageRegistry, 'utf8');
const bffSource = fs.readFileSync(required.gatewayBff, 'utf8');
const pythonMainSource = fs.readFileSync(required.pythonMain, 'utf8');

const norm = (method, routePath) => `${String(method).toUpperCase()} ${String(routePath).replace(/\\/g, '/').replace(/\/$/, '') || '/'}`;
const trimApiV1 = (p) => p.startsWith('/api/v1/') ? p.slice('/api/v1'.length) : p;
const frontendKey = (r) => norm(r.method, r.path);
const backendKey = (r) => norm(r.method, trimApiV1(r.path));
const pythonKeys = new Set(pythonRoutes.map(backendKey));
const gatewayKeys = new Set(gatewayRoutes.map(backendKey));
const frontendKeys = new Set(frontendRoutes.map(frontendKey));

const routeMappings = frontendRoutes.map((route) => {
  const key = frontendKey(route);
  const pythonMatch = pythonKeys.has(key);
  const gatewayMirrorMatch = gatewayKeys.has(key);
  return {
    method: String(route.method).toUpperCase(),
    frontendPath: route.path,
    source: route.source ?? 'frontend route manifest',
    pythonManifestMatch: pythonMatch,
    gatewayManifestMatch: gatewayMirrorMatch,
    status: pythonMatch ? 'MATCHED_TO_PYTHON_ROUTE_MANIFEST' : 'NO_EXACT_PYTHON_ROUTE_MANIFEST_MATCH',
    note: pythonMatch
      ? 'Static contract match only; not a live execution test.'
      : 'May be an alias, dynamically mounted route, legacy path, or real contract gap; review before changing routes.',
  };
});

const gatewayVsPython = {
  gatewayManifestRoutes: gatewayRoutes.length,
  pythonManifestRoutes: pythonRoutes.length,
  gatewayManifestUniqueRoutes: gatewayKeys.size,
  pythonManifestUniqueRoutes: pythonKeys.size,
  matchedUniqueRoutes: [...gatewayKeys].filter((key) => pythonKeys.has(key)).length,
  gatewayOnly: [...gatewayKeys].filter((key) => !pythonKeys.has(key)).sort(),
  pythonOnly: [...pythonKeys].filter((key) => !gatewayKeys.has(key)).sort(),
};
const commandsByRisk = {};
for (const command of commandRegistry) {
  const risk = String(command.risk ?? 'unspecified').toLowerCase();
  commandsByRisk[risk] = (commandsByRisk[risk] ?? 0) + 1;
}
const pages = [...registrySource.matchAll(/\{\s*id:\s*'([^']+)'\s*,\s*(?:legacy:\s*true\s*,\s*)?label:\s*'([^']+)'\s*,\s*tier:\s*'(critical|secondary|experimental)'\s*,\s*level:\s*'(command|intelligence|organism|operations|governance)'/g)]
  .map((m) => ({ id: m[1], label: m[2], tier: m[3], plane: m[4] }));
const duplicatePageIds = [...new Set(pages.map((p) => p.id).filter((id, i, all) => all.indexOf(id) !== i))];
const duplicateCommandIds = [...new Set(commandRegistry.map((c) => c.id).filter((id, i, all) => all.indexOf(id) !== i))];
const endpointCalls = [...apiSource.matchAll(/request(?:<[^>]+>)?\(\s*(['"`])([^'"`]+)\1/g)]
  .map((m) => m[2]).filter((p) => p.startsWith('/') && !p.includes('${'));
const report = {
  schema: 'KDOUnifiedIntegrationMap/v1',
  generatedAt: new Date().toISOString(),
  status: 'STATIC_CROSS_LAYER_AUDIT',
  executionPerformed: false,
  sourceEvidence: {
    frontend: 'ui/src/lib/apiClient.ts + ui/src/pages/registry.tsx + KCPG contracts/kdo-route-manifest.v1.json',
    gateway: 'kcpg-gateway/contracts/kanyoza-route-manifest.v1.json + control-plane-command-registry.v1.json + src/routes/bff.js',
    pythonCore: 'python-core/contracts/kanyoza-route-manifest.v1.json + main.py',
  },
  totals: {
    registeredPagesParsed: pages.length,
    uniquePageIds: new Set(pages.map((p) => p.id)).size,
    duplicatePageIds: duplicatePageIds.length,
    frontendRouteManifestEntries: frontendRoutes.length,
    frontendRoutesMatchedToPythonManifest: routeMappings.filter((r) => r.pythonManifestMatch).length,
    frontendRoutesWithoutExactPythonManifestMatch: routeMappings.filter((r) => !r.pythonManifestMatch).length,
    explicitApiClientEndpointLiterals: new Set(endpointCalls).size,
    gatewayManifestRouteEntries: gatewayRoutes.length,
    pythonManifestRouteEntries: pythonRoutes.length,
    commandRegistryEntries: commandRegistry.length,
    duplicateCommandIds: duplicateCommandIds.length,
  },
  routeManifestAlignment: gatewayVsPython,
  commandsByRisk,
  commands: commandRegistry.map((c) => ({
    id: c.id,
    description: c.description ?? '',
    risk: c.risk ?? 'unspecified',
    minRole: c.minRole ?? 'unspecified',
    scopes: c.scopes ?? [],
    workspaceRequired: c.workspaceRequired ?? null,
    verificationMode: c.verificationMode ?? 'unspecified',
    actionType: c.actionType ?? null,
    pythonPath: c.pythonPath ?? null,
    method: c.method ?? null,
  })),
  frontendRoutes: routeMappings,
  pageInventory: pages,
  safeguards: {
    gatewayHasWorkspaceValidation: /function validateWorkspace\(/.test(bffSource),
    gatewayHasMutationPolicy: /function mutationAllowed\(/.test(bffSource),
    pythonMainHasRouterMounts: /include_router\(/.test(pythonMainSource),
    liveOperationsExecuted: false,
    customerParityCertified: false,
    productionReadinessCertified: false,
  },
  interpretation: [
    'Manifest matching proves static route-name alignment only, not live deployment reachability or successful request/response behavior.',
    'KCPG remains the browser-facing authority boundary; do not call the Python core directly from the browser.',
    'The 2 gateway-only and 7 Python-only manifest route differences require owner review; this report does not silently rewrite or delete routes.',
    'Customer application parity remains unassessed because its source or authoritative feature manifest has not been supplied.',
    'High-risk operations must continue through their governed command/action-intent path with server-side authorization, idempotency, and verification.',
  ],
};
assert.ok(pages.length >= 50, `Unexpectedly small page inventory: ${pages.length}`);
assert.ok(frontendRoutes.length > 0, 'Frontend route manifest is empty');
assert.ok(gatewayRoutes.length > 0 && pythonRoutes.length > 0, 'Backend route manifests are empty');
assert.ok(commandRegistry.length > 0, 'Authoritative command registry is empty');
assert.equal(duplicatePageIds.length, 0, `Duplicate page IDs: ${duplicatePageIds.join(', ')}`);
assert.equal(duplicateCommandIds.length, 0, `Duplicate command IDs: ${duplicateCommandIds.join(', ')}`);
assert.equal(report.safeguards.gatewayHasWorkspaceValidation, true, 'Gateway workspace validation evidence missing');
assert.equal(report.safeguards.gatewayHasMutationPolicy, true, 'Gateway mutation policy evidence missing');

const artifactsDir = path.join(root, 'artifacts');
fs.mkdirSync(artifactsDir, { recursive: true });
fs.writeFileSync(path.join(artifactsDir, 'phase10-unified-integration-map.v1.json'), `${JSON.stringify(report, null, 2)}\n`);
fs.writeFileSync(path.join(root, 'src/contracts/phase10-unified-integration-map.v1.json'), `${JSON.stringify(report, null, 2)}\n`);
const md = [
  '# Phase 10 — Unified Cross-Layer Integration Audit', '',
  `Generated: ${report.generatedAt}`, '',
  '> **Status: STATIC CROSS-LAYER AUDIT.** This report compares checked-in route and command manifests. It does not perform live HTTP calls, run business mutations, certify customer parity, or certify production readiness.', '',
  '## Source inventory', '',
  `- Command Center pages parsed: ${report.totals.registeredPagesParsed}`,
  `- Frontend route manifest entries: ${report.totals.frontendRouteManifestEntries}`,
  `- Frontend routes with exact Python manifest match: ${report.totals.frontendRoutesMatchedToPythonManifest}`,
  `- Frontend routes without exact Python manifest match: ${report.totals.frontendRoutesWithoutExactPythonManifestMatch}`,
  `- Unique explicit API endpoint literals: ${report.totals.explicitApiClientEndpointLiterals}`,
  `- Gateway route manifest entries: ${report.totals.gatewayManifestRouteEntries}`,
  `- Python route manifest entries: ${report.totals.pythonManifestRouteEntries}`,
  `- Governed command registry entries: ${report.totals.commandRegistryEntries}`,
  `- Command risk distribution: ${Object.entries(commandsByRisk).map(([k, v]) => `${k}=${v}`).join(', ')}`, '',
  '## Gateway ↔ Python route manifest alignment', '',
  `- Unique gateway routes: ${gatewayVsPython.gatewayManifestUniqueRoutes}`,
  `- Unique Python routes: ${gatewayVsPython.pythonManifestUniqueRoutes}`,
  `- Exact matched routes after normalizing the /api/v1 prefix: ${gatewayVsPython.matchedUniqueRoutes}`,
  `- Gateway-only routes: ${gatewayVsPython.gatewayOnly.length}`,
  `- Python-only routes: ${gatewayVsPython.pythonOnly.length}`, '',
  '### Gateway-only routes', '',
  ...(gatewayVsPython.gatewayOnly.length ? gatewayVsPython.gatewayOnly.map((r) => `- \`${r}\``) : ['- None']), '',
  '### Python-only routes', '',
  ...(gatewayVsPython.pythonOnly.length ? gatewayVsPython.pythonOnly.map((r) => `- \`${r}\``) : ['- None']), '',
  '## Frontend routes without an exact Python manifest match', '',
  ...routeMappings.filter((r) => !r.pythonManifestMatch).map((r) => `- \`${r.method} ${r.frontendPath}\` — review for alias, dynamic mounting, legacy route, or genuine contract gap.`),
  ...(routeMappings.every((r) => r.pythonManifestMatch) ? ['- None'] : []), '',
  '## Safety and authority checks', '',
  `- Gateway workspace validation source evidence: ${report.safeguards.gatewayHasWorkspaceValidation ? 'PRESENT' : 'MISSING'}`,
  `- Gateway mutation policy source evidence: ${report.safeguards.gatewayHasMutationPolicy ? 'PRESENT' : 'MISSING'}`,
  `- Python router mount source evidence: ${report.safeguards.pythonMainHasRouterMounts ? 'PRESENT' : 'MISSING'}`,
  '- Live operations executed: NO',
  '- Customer parity certified: NO',
  '- Production readiness certified: NO', '',
  '## Next implementation priorities', '',
  '1. Review route differences in this report and decide which routes are intentional, aliases, legacy paths, or contract defects.',
  '2. Run gateway and Python contract tests with dependencies installed, then add safe staging smoke tests using a non-production workspace.',
  '3. Trace each high-value Command Center page to its frontend callsite, gateway policy, Python handler, and verification behavior.',
  '4. Keep customer-facing exposure as a separate lifecycle decision; owner access does not automatically mean customer access.',
  '5. Add the customer application route/feature manifest later to complete true workflow parity comparison.', '',
].join('\n');
fs.writeFileSync(path.join(root, 'PHASE10_UNIFIED_INTEGRATION_AUDIT.md'), `${md}\n`);
console.log(`PASS Phase 10 static integration audit: ${pages.length} pages; ${frontendRoutes.length} frontend route manifest entries; ${routeMappings.filter((r) => r.pythonManifestMatch).length} exact frontend↔Python matches; ${commandRegistry.length} governed commands.`);
console.log(`PASS gateway↔Python manifests: ${gatewayVsPython.matchedUniqueRoutes} exact matches; ${gatewayVsPython.gatewayOnly.length} gateway-only; ${gatewayVsPython.pythonOnly.length} Python-only.`);
console.log('PASS workspace validation, mutation policy, duplicate page IDs, and duplicate command IDs checked. No live operations executed.');
