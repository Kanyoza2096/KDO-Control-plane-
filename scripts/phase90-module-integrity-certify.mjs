import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const registry = read('src/pages/registry.tsx');
const registryText = read('src/pages/registry.tsx');
const registryEntries = [...registryText.matchAll(/\{\s*id:\s*'([^']+)'\s*,\s*label:\s*'([^']+)'[\s\S]*?import\('\.\/([^']+)'\)/g)];
assert.ok(registryEntries.length >= 90, `expected broad registered page inventory, found ${registryEntries.length}`);
for (const [, id, label, module] of registryEntries) {
  assert.ok(fs.existsSync(path.join(root, `src/pages/${module}/index.tsx`)), `registered page ${id} (${label}) has no index source: ${module}`);
}
console.log(`PASS all ${registryEntries.length} registered page entries resolve to source files`);
const pages = ['KnowledgeBase','Posts','Brands','Scheduler','Director','Workflows'];
for (const page of pages) {
  assert.ok(fs.existsSync(path.join(root, `src/pages/${page}/index.tsx`)), `${page} page source missing`);
  assert.ok(registry.includes(`'${page.toLowerCase()}'`) || registry.toLowerCase().includes(page.toLowerCase()), `${page} not discoverable in page registry`);
  console.log(`PASS page source and registry presence: ${page}`);
}
const pkg = JSON.parse(read('package.json'));
const lock = JSON.parse(read('package-lock.json'));
const meta = JSON.parse(read('metadata.json'));
assert.match(pkg.version, /^\d+\.\d+\.\d+$/); assert.equal(lock.version, pkg.version); assert.equal(lock.packages?.['']?.version, pkg.version); assert.equal(meta.version, pkg.version);
console.log(`PASS release metadata alignment ${pkg.version}`);
console.log(`P90 MODULE INTEGRITY BASELINE: PASS (${registryEntries.length} registered page sources plus ${pages.length} focus-module checks; presence only, not runtime certification)`);
