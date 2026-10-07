import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const src = path.join(root, 'src');
const registry = fs.readFileSync(path.join(src, 'contracts', 'capabilities.ts'), 'utf8');
const pagesRoot = path.join(src, 'pages');
const pageDirs = fs.readdirSync(pagesRoot, { withFileTypes: true }).filter(e => e.isDirectory());
const registryText = fs.readFileSync(path.join(pagesRoot, 'registry.tsx'), 'utf8');
const registered = new Set([...registryText.matchAll(/id:\s*'([^']+)'/g)].map(m => m[1]));
const failures = [];

for (const dir of pageDirs) {
  const index = path.join(pagesRoot, dir.name, 'index.tsx');
  if (!fs.existsSync(index)) continue;
  const idGuess = dir.name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
  if (!registered.has(idGuess) && !registryText.includes(`./${dir.name}`)) failures.push(`unregistered page directory: ${dir.name}`);
}

const directMutation = [];
function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (/\.(tsx?|jsx?)$/.test(ent.name)) {
      const text = fs.readFileSync(p, 'utf8');
      if (text.includes('api.request(') && /method:\s*['"](?:POST|PUT|PATCH|DELETE)['"]/.test(text)) directMutation.push(path.relative(root, p));
    }
  }
}
walk(pagesRoot);
if (directMutation.length) failures.push(...directMutation.map(p => `direct page mutation transport: ${p}`));

if (!registry.includes('CAPABILITY_REGISTRY')) failures.push('capability registry missing');
console.log(`Capability registry entries: ${(registry.match(/id:\s*'/g) || []).length}`);
console.log(`Page directories inspected: ${pageDirs.length}`);
console.log(`Registered page ids: ${registered.size}`);
console.log(`Direct page mutation transports: ${directMutation.length}`);
if (failures.length) { console.error('\nFAIL'); for (const f of failures) console.error(`- ${f}`); process.exit(1); }
console.log('PASS — command-center capability/navigation static contract is clean');
