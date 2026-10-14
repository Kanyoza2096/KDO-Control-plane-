import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const pagesDir = path.join(root, 'src', 'pages');
const registry = fs.readFileSync(path.join(pagesDir, 'registry.tsx'), 'utf8');
const dirs = fs.readdirSync(pagesDir, { withFileTypes: true })
  .filter(d => d.isDirectory() && fs.existsSync(path.join(pagesDir, d.name, 'index.tsx')))
  .map(d => d.name);
const registeredPaths = [...registry.matchAll(/import\('\.\/([^']+)'\)/g)].map(m => m[1]);
const registeredDirs = new Set(registeredPaths.map(p => p.split('/')[0]));
const omitted = dirs.filter(d => !registeredDirs.has(d));

const toastOnly = [];
function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (/\.(tsx|ts)$/.test(ent.name)) {
      const s = fs.readFileSync(p, 'utf8');
      if (s.includes('onClick') && s.includes('showToast(')) {
        const lines = s.split(/\r?\n/);
        lines.forEach((line, i) => {
          if (line.includes('onClick') && line.includes('showToast(')) toastOnly.push(`${path.relative(root,p)}:${i+1}`);
        });
      }
    }
  }
}
walk(pagesDir);
console.log(JSON.stringify({pageDirectories:dirs.length, registeredImportDirs:registeredDirs.size, omitted, toastOnClick:toastOnly}, null, 2));
process.exitCode = omitted.length ? 1 : 0;
