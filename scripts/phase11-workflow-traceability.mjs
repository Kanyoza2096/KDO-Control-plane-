import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = process.cwd();
const src = path.join(root, 'src');
const read = (p) => fs.readFileSync(p, 'utf8');
const registryPath = path.join(src, 'pages/registry.tsx');
const apiClientPath = path.join(src, 'lib/apiClient.ts');
const commandRegistryPath = path.join(root, '../kcpg-gateway/contracts/control-plane-command-registry.v1.json');
for (const p of [registryPath, apiClientPath, commandRegistryPath]) assert.ok(fs.existsSync(p), `Missing required source: ${p}`);

const registry = read(registryPath);
const apiSource = read(apiClientPath);
const commandRegistry = JSON.parse(read(commandRegistryPath)).commands ?? [];
const moduleMatches = [...registry.matchAll(/id:\s*'([^']+)'[^\n]*?component:\s*L\(\(\)\s*=>\s*import\('([^']+)'\)/g)];
const duplicateIds = [...new Set(moduleMatches.map(m => m[1]).filter((id, i, all) => all.indexOf(id) !== i))];
const apiExports = new Set([...apiSource.matchAll(/export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)|export\s+const\s+([A-Za-z_$][\w$]*)\s*=/g)].map(m => m[1] || m[2]));
const apiFunctionBodies = new Map();
for (const m of apiSource.matchAll(/export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{([\s\S]*?)\n\}/g)) apiFunctionBodies.set(m[1], m[2]);
for (const m of apiSource.matchAll(/export\s+const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>\s*\{([\s\S]*?)\n\};/g)) apiFunctionBodies.set(m[1], m[2]);

function resolveModule(spec) {
  const base = path.resolve(src, 'pages', spec.replace(/^\.\//, ''));
  for (const candidate of [base, `${base}.tsx`, `${base}.ts`, path.join(base, 'index.tsx'), path.join(base, 'index.ts')]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}
function collectFiles(dir) {
  if (!dir || !fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(full));
    else if (/\.(tsx?|jsx?)$/.test(entry.name)) out.push(full);
  }
  return out;
}
function moduleFiles(entryPath) {
  const resolved = resolveModule(entryPath);
  if (!resolved) return { resolved: null, files: [] };
  const dir = path.dirname(resolved);
  const files = resolved.endsWith('.tsx') || resolved.endsWith('.ts') ? [resolved] : collectFiles(dir);
  // Include companion files in a page directory, but don't traverse all sibling pages.
  if (path.dirname(resolved) !== path.resolve(src, 'pages')) return { resolved, files: [...new Set([...files, ...collectFiles(dir)])] };
  return { resolved, files };
}

const workflows = moduleMatches.map((m) => {
  const id = m[1], spec = m[2];
  const { resolved, files } = moduleFiles(spec);
  const texts = files.map((f) => ({ file: path.relative(root, f).replace(/\\/g, '/'), text: read(f) }));
  const fullText = texts.map(x => x.text).join('\n');
  const apiImports = new Set();
  for (const im of fullText.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"][^'"]*lib\/apiClient['"]/g)) {
    for (const item of im[1].split(',')) {
      const name = item.trim().split(/\s+as\s+/).at(-1).replace(/^type\s+/, '').trim();
      if (name) apiImports.add(name);
    }
  }
  const referencedApiExports = [...apiImports].filter(name => apiExports.has(name));
  const endpointLiterals = [...new Set([...fullText.matchAll(/(?:request(?:<[^>]+>)?|fetch|apiClient\.(?:get|post|put|patch|delete))\s*\(\s*(['"`])([^'"`]+)\1/g)].map(x => x[2]).filter(x => x.startsWith('/')))].sort();
  const commandIds = [...new Set(commandRegistry.map(c => c.id).filter(commandId => new RegExp(`['"\`]${commandId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"\`]`).test(fullText)))];
  const networkEvidence = /\b(fetch|request|apiClient\.|useQuery|useMutation|useSWR|axios\.)/.test(fullText);
  const interactiveEvidence = /\b(onClick|onSubmit|onChange|useMutation|useState)\b/.test(fullText);
  return {
    pageId: id,
    module: spec,
    resolvedModule: resolved ? path.relative(root, resolved).replace(/\\/g, '/') : null,
    moduleExists: Boolean(resolved),
    scannedFiles: texts.map(x => x.file),
    apiClientImportedFunctions: referencedApiExports.sort(),
    explicitEndpointLiterals: endpointLiterals,
    governedCommandIdsReferenced: commandIds,
    networkEvidence,
    interactiveEvidence,
    evidenceStatus: !resolved ? 'MISSING_MODULE' : (networkEvidence || referencedApiExports.length || endpointLiterals.length || commandIds.length ? 'SOURCE_EVIDENCE_FOUND' : 'NO_DIRECT_NETWORK_EVIDENCE_FOUND'),
    caveat: 'Static source evidence only; helper indirection, runtime-generated routes, and server execution require manual or runtime verification.'
  };
});

const report = {
  schema: 'KDOWorkflowTraceability/v1',
  generatedAt: new Date().toISOString(),
  status: 'STATIC_SOURCE_TRACEABILITY',
  liveOperationsExecuted: false,
  customerParityCertified: false,
  productionReadinessCertified: false,
  totals: {
    registryEntriesParsed: workflows.length,
    uniquePageIds: new Set(workflows.map(w => w.pageId)).size,
    duplicatePageIds: duplicateIds.length,
    modulesPresent: workflows.filter(w => w.moduleExists).length,
    modulesMissing: workflows.filter(w => !w.moduleExists).length,
    withNetworkEvidence: workflows.filter(w => w.networkEvidence || w.apiClientImportedFunctions.length || w.explicitEndpointLiterals.length).length,
    withInteractiveEvidence: workflows.filter(w => w.interactiveEvidence).length,
    withGovernedCommandReferences: workflows.filter(w => w.governedCommandIdsReferenced.length).length,
    noDirectNetworkEvidence: workflows.filter(w => w.evidenceStatus === 'NO_DIRECT_NETWORK_EVIDENCE_FOUND').length,
  },
  workflows,
  interpretation: [
    'A page can use hooks or domain services that call the API indirectly; no direct evidence is a review prompt, not proof that the page is disconnected.',
    'A visible interaction does not prove it persists data or completes a backend operation.',
    'High-risk operations must continue through KCPG governed commands and ActionIntent verification.',
    'Customer application parity and live production readiness remain unassessed.'
  ]
};
assert.ok(workflows.length >= 50, `Unexpectedly small page registry: ${workflows.length}`);
assert.equal(duplicateIds.length, 0, `Duplicate page IDs: ${duplicateIds.join(', ')}`);
assert.equal(report.totals.modulesMissing, 0, `Missing page modules: ${workflows.filter(w => !w.moduleExists).map(w => w.pageId).join(', ')}`);

const artifactDir = path.join(root, 'artifacts');
fs.mkdirSync(artifactDir, { recursive: true });
fs.writeFileSync(path.join(artifactDir, 'phase11-workflow-traceability.v1.json'), `${JSON.stringify(report, null, 2)}\n`);
fs.writeFileSync(path.join(src, 'contracts/phase11-workflow-traceability.v1.json'), `${JSON.stringify(report, null, 2)}\n`);
const md = [
  '# Phase 11 — Workflow Source Traceability', '',
  `Generated: ${report.generatedAt}`, '',
  '> Static source analysis only. It does not invoke APIs, execute business operations, or certify end-to-end behavior.', '',
  '## Summary', '',
  `- Page registry modules parsed: ${report.totals.registryEntriesParsed}`,
  `- Page modules present: ${report.totals.modulesPresent}`,
  `- Pages with network/API source evidence: ${report.totals.withNetworkEvidence}`,
  `- Pages with interactive source evidence: ${report.totals.withInteractiveEvidence}`,
  `- Pages referencing a governed command ID: ${report.totals.withGovernedCommandReferences}`,
  `- Pages without direct network evidence: ${report.totals.noDirectNetworkEvidence}`, '',
  '## Review queue', '',
  ...workflows.filter(w => w.evidenceStatus !== 'SOURCE_EVIDENCE_FOUND').map(w => `- **${w.pageId}** — ${w.evidenceStatus}; module: [0m${w.resolvedModule ?? 'MISSING'}`),
  ...(workflows.every(w => w.evidenceStatus === 'SOURCE_EVIDENCE_FOUND') ? ['- No pages in this review category.'] : []), '',
  '## Full page-level trace', '',
  '| Page | Module | API exports referenced | Endpoint literals | Governed commands | Interactive evidence |',
  '|---|---|---:|---:|---:|---|',
  ...workflows.map(w => `| ${w.pageId} | ${w.resolvedModule ?? 'MISSING'} | ${w.apiClientImportedFunctions.length} | ${w.explicitEndpointLiterals.length} | ${w.governedCommandIdsReferenced.length} | ${w.interactiveEvidence ? 'yes' : 'not detected'} |`), '',
  '## Interpretation', '',
  ...report.interpretation.map(x => `- ${x}`), ''
].join('\n').replaceAll('\u001b[0m', '');
fs.writeFileSync(path.join(root, 'PHASE11_WORKFLOW_TRACEABILITY_AUDIT.md'), md);
console.log(`PASS Phase 11 traceability: ${report.totals.registryEntriesParsed} registry modules; ${report.totals.modulesPresent} modules present; ${report.totals.withNetworkEvidence} with network/API evidence; ${report.totals.withInteractiveEvidence} with interaction evidence.`);
console.log(`REVIEW ${report.totals.noDirectNetworkEvidence} pages have no direct network evidence; these are prompts for review, not proven defects.`);
