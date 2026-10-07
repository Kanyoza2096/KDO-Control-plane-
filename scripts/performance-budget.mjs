import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const DIST = new URL('../dist/assets/', import.meta.url);
const budgets = { js: 700_000, css: 250_000 };

async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    const path = join(dir.pathname, entry.name);
    if (entry.isDirectory()) result.push(...await files(new URL(`file://${path}/`)));
    else result.push(path);
  }
  return result;
}

const paths = await files(DIST);
const violations = [];
for (const path of paths) {
  const size = (await stat(path)).size;
  const type = path.endsWith('.js') ? 'js' : path.endsWith('.css') ? 'css' : null;
  if (!type) continue;
  const budget = budgets[type];
  if (size > budget) violations.push({ path, size, budget });
}

const totalJs = paths.filter((p) => p.endsWith('.js')).reduce(async (sum, p) => (await sum) + (await stat(p)).size, Promise.resolve(0));
const totalCss = paths.filter((p) => p.endsWith('.css')).reduce(async (sum, p) => (await sum) + (await stat(p)).size, Promise.resolve(0));
console.log(`[perf-budget] JS: ${await totalJs} bytes | CSS: ${await totalCss} bytes`);

if (violations.length) {
  for (const v of violations) console.error(`[perf-budget] OVER BUDGET ${v.path}: ${v.size} > ${v.budget}`);
  if (process.env.PERF_BUDGET_STRICT === '1') process.exit(1);
  console.warn('[perf-budget] Advisory mode: set PERF_BUDGET_STRICT=1 in CI to fail the build.');
}
