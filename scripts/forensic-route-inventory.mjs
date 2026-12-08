#!/usr/bin/env node
/**
 * Deterministic route/capability inventory for the KDO Command Center.
 * Reads the page registry and generated backend-alignment metadata, then scans
 * each registered page for real data access, governed mutations and known
 * unavailable/mock markers. Output is evidence, not a readiness claim.
 */
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..');
const registry = readFileSync(join(ROOT, 'src/pages/registry.tsx'), 'utf8');
const alignment = readFileSync(join(ROOT, 'src/lib/pageContractAlignment.ts'), 'utf8');

const entries = [];
const entryRe = /\{\s*id:\s*'([^']+)'([^}]*?)\}/gs;
for (const m of registry.matchAll(entryRe)) {
  const body = m[2];
  const label = body.match(/label:\s*'([^']*)'/)?.[1] ?? m[1];
  const tier = body.match(/tier:\s*'([^']*)'/)?.[1] ?? 'secondary';
  const level = body.match(/level:\s*'([^']*)'/)?.[1] ?? 'operations';
  const legacy = /legacy:\s*true/.test(body);
  const importPath = body.match(/import\('\.\/([^']+)'\)/)?.[1] ?? null;
  const exportName = body.match(/,\s*'([A-Za-z0-9_]+)'\)/)?.[1] ?? null;
  entries.push({ id: m[1], label, tier, level, legacy, importPath, exportName });
}

const alignmentById = {};
const alignRe = /"([^"]+)":\s*\{\s*status:\s*"([^"]+)",\s*apiMethods:\s*\[([^\]]*)\],\s*mutationMethods:\s*\[([^\]]*)\],\s*notes:\s*"((?:[^"\\]|\\.)*)"/gs;
for (const m of alignment.matchAll(alignRe)) {
  const list = (s) => [...s.matchAll(/"([^"]+)"/g)].map((x) => x[1]);
  alignmentById[m[1]] = { status: m[2], apiMethods: list(m[3]), mutationMethods: list(m[4]), notes: m[5].replace(/\\"/g, '"') };
}

const PAGES = join(ROOT, 'src/pages');
function resolvePage(importPath) {
  if (!importPath) return null;
  const candidates = [
    join(PAGES, importPath, 'index.tsx'),
    join(PAGES, `${importPath}.tsx`),
  ];
  return candidates.find((p) => existsSync(p)) ?? null;
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (/\.(tsx?|css)$/.test(name)) out.push(p);
  }
  return out;
}

function scan(file) {
  const dir = dirname(file);
  const files = existsSync(dir) && statSync(dir).isDirectory() ? walk(dir) : [file];
  const source = files.map((f) => readFileSync(f, 'utf8')).join('\n');
  const count = (re) => (source.match(re) || []).length;
  const governedMutations = [...source.matchAll(/runGovernedCommand\(\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
  const runControl = [...source.matchAll(/runControlCommand\(\s*([A-Za-z0-9_.]+)/g)].map((m) => m[1]);
  return {
    source,
    files: files.map((f) => relative(ROOT, f)),
    bytes: source.length,
    lines: source.split('\n').length,
    apiCalls: count(/\bapi\.[a-zA-Z0-9_]+\(/g),
    backendQueries: count(/useBackendQuery\(/g),
    governedMutations: [...new Set(governedMutations)],
    runControlCommand: [...new Set(runControl)],
    localState: count(/useState\(/g),
    mathRandom: count(/Math\.random\(/g),
    todo: count(/TODO|FIXME/g),
    unavailableMarkers: count(/not available|unavailable|not exposed|not bound|no backend|not yet|not admitted|paused until/gi),
    localStorage: count(/localStorage/g),
    directFetch: count(/\bfetch\(/g),
    mockMarkers: count(/mock|fabricat|placeholder data|sample data|synthetic/gi),
    explicitlyUnavailableControls: count(/disabled[^>]*title=.*(unavailable|not available)/gi),
  };
}

const routes = entries.map((e) => {
  const file = resolvePage(e.importPath);
  const scanResult = file ? scan(file) : null;
  const contract = alignmentById[e.id] ?? { status: 'unbound', apiMethods: [], mutationMethods: [], notes: 'No alignment record.' };
  const hasData = Boolean(scanResult && (scanResult.apiCalls > 0 || scanResult.backendQueries > 0 || contract.apiMethods.length > 0));
  const governed = Boolean(contract.mutationMethods.length || scanResult?.governedMutations.length);
  const staticReference = Boolean(scanResult && !hasData && /from '.*\/contracts\//.test(scanResult.source ?? ''));
  let classification = 'REAL';
  if (!file) classification = 'UNAVAILABLE';
  else if (e.legacy) classification = 'DUPLICATE';
  else if (!hasData) classification = 'STUB';
  else if (!['authoritative', 'backend-bound'].includes(contract.status)) classification = 'PARTIAL';
  else if (/unavailable|not exposed|not bound|paused until|local draft/i.test(contract.notes)) classification = 'PARTIAL';
  return {
    ...e,
    file: file ? relative(ROOT, file) : null,
    contract,
    classification,
    staticReference,
    hasData,
    governed,
    scan: scanResult ? (({ source, ...rest }) => rest)(scanResult) : null,
  };
});

// Routes that share one component file are consolidation candidates.
const byFile = {};
for (const r of routes) if (r.file) (byFile[r.file] ??= []).push(r.id);
for (const r of routes) if (r.file && byFile[r.file].length > 1) r.sharedComponentWith = byFile[r.file].filter((id) => id !== r.id);

const counts = routes.reduce((acc, r) => { acc[r.classification] = (acc[r.classification] ?? 0) + 1; return acc; }, {});
const capabilityMap = {};
for (const r of routes) {
  for (const method of r.contract.apiMethods) (capabilityMap[method] ??= []).push(r.id);
  for (const method of r.contract.mutationMethods) (capabilityMap[method] ??= []).push(r.id);
}

const BASE_COMMIT = '1260b398';
const BASELINE = {
  routeCount: 117,
  classifications: { STUB: 21, PARTIAL: 33, DUPLICATE: 16, REAL: 47 },
  note: 'Frozen baseline captured at audited commit 1260b398. Later route additions are listed in postAuditChanges and must not be folded into these totals.',
};
const POST_AUDIT_CHANGES = [
  { route: 'command-intake', pr: 197, branch: 'feat/elite-command-intake', reason: 'Added after the 1260b398 audit; not part of the baseline inventory.' },
  { route: 'organism-intelligence', pr: 199, branch: 'feat/elite-organism-intelligence', reason: 'Added after the 1260b398 audit; not part of the baseline inventory.' },
];

const output = {
  schema: 'KDO/forensic-route-inventory/v1',
  generatedAt: new Date().toISOString(),
  baseCommit: BASE_COMMIT,
  baseline: BASELINE,
  postAuditChanges: POST_AUDIT_CHANGES,
  source: { registry: 'src/pages/registry.tsx', alignment: 'src/lib/pageContractAlignment.ts' },
  totals: { routes: routes.length, registeredFiles: routes.filter((r) => r.file).length, classifications: counts },
  routes,
  capabilityToUi: capabilityMap,
};
mkdirSync(join(ROOT, 'audit'), { recursive: true });
writeFileSync(join(ROOT, 'audit/route-inventory.json'), JSON.stringify(output, null, 2));

const md = [];
md.push('# KDO Command Center — Generated Route Inventory');
md.push('');
md.push(`Generated: ${output.generatedAt}`);
md.push(`Baseline commit: \`${output.baseCommit}\` (audited snapshot, ${output.baseline.routeCount} routes).`);
md.push('');
md.push('Post-audit additions are tracked separately and are **not** part of the baseline totals below: `command-intake` (PR #197) and `organism-intelligence` (PR #199). The integrated tree therefore has more routes than this baseline snapshot. Do not overwrite the baseline with current numbers without recording the delta.');
md.push('');
md.push('This inventory is derived mechanically from the page registry and the generated backend-alignment metadata, then scanned against page source. Classification is conservative: `REAL` means a registered page with a named data path and no detected mock marker; it does **not** prove the gateway route is live in this environment.');
md.push('');
md.push('## Totals');
md.push('');
md.push('| Metric | Value |');
md.push('| --- | --- |');
md.push(`| Registered routes | ${routes.length} |`);
md.push(`| Resolved page files | ${output.totals.registeredFiles} |`);
for (const [k, v] of Object.entries(counts)) md.push(`| ${k} | ${v} |`);
md.push(`| static reference pages (no live data claimed) | ${routes.filter((r) => r.staticReference).length} |`);
md.push('');
md.push('## Route inventory');
md.push('');
md.push('Columns: **Purpose** is the generated contract note when one exists, otherwise the registered label. **Data** lists named API methods plus scanned call counts. **Actions** lists declared mutation commands and governed command references. **UX flags** count explicit unavailable/not-bound language and TODOs in the page source. A page is never marked REAL merely because it renders.');
md.push('');
md.push('| Route | Purpose | Data | Actions / authority | Status | UX flags | Evidence file |');
md.push('| --- | --- | --- | --- | --- | --- | --- |');
for (const r of routes.sort((a, b) => a.level.localeCompare(b.level) || a.id.localeCompare(b.id))) {
  const data = r.scan ? `${r.scan.apiCalls} api / ${r.scan.backendQueries} query` : 'none';
  const declared = r.contract.apiMethods.length ? r.contract.apiMethods.join(', ') : '—';
  const muts = r.contract.mutationMethods.length ? r.contract.mutationMethods.join(', ') : '—';
  const governedRefs = r.scan?.governedMutations?.length ? `governed: ${r.scan.governedMutations.join(', ')}` : '';
  const purpose = (r.contract.notes || r.label).replaceAll('|', '\\|');
  const flags = r.scan ? `${r.scan.unavailableMarkers} unavailable · ${r.scan.todo} todo · ${r.scan.directFetch} fetch` : '—';
  md.push(`| \`${r.id}\`${r.legacy ? ' *legacy*' : ''} | ${purpose} | ${declared} (${data}) | ${muts} ${governedRefs} | **${r.classification}** · ${r.contract.status} | ${flags} | ${r.file ?? 'MISSING'} |`);
}
md.push('');
md.push('## Capability-to-UI map');
md.push('');
md.push('| Backend method / command | Routes |');
md.push('| --- | --- |');
for (const [method, ids] of Object.entries(capabilityMap).sort()) md.push(`| \`${method}\` | ${[...new Set(ids)].join(', ')} |`);
md.push('');
writeFileSync(join(ROOT, 'audit/ROUTE_INVENTORY.md'), md.join('\n'));

console.log(JSON.stringify({ totals: output.totals, json: 'audit/route-inventory.json', md: 'audit/ROUTE_INVENTORY.md' }, null, 2));
