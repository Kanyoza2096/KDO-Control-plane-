import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = path.resolve(process.cwd());
const registryPath = path.join(root, 'src/pages/registry.tsx');
const registry = fs.readFileSync(registryPath, 'utf8');
const checks = [];
function check(name, condition, detail = '') {
  checks.push({ name, passed: Boolean(condition), detail });
}
function exists(relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

const requiredRoutes = [
  ['business-activation', 'Business Activation'],
  ['brands', 'Brands'],
  ['posts', 'Posts'],
  ['social', 'Social Accounts'],
  ['workflows', 'Workflows'],
  ['scheduler', 'Scheduler'],
  ['ai-fabric', 'AI Fabric'],
  ['workforce-operations', 'Workforce Operations'],
  ['governance-operations', 'Governance Operations'],
  ['execution-evidence', 'Receipt Propagation'],
  ['connector-fabric', 'Connector Fabric'],
  ['platform-integration', 'Platform Integration Map'],
  ['reliability-operations', 'Reliability & Operations'],
  ['security-governance', 'Security & Governance'],
  ['audit', 'Audit'],
  ['knowledge', 'Knowledge Base'],
  ['quality', 'Content Quality'],
  ['competitors', 'Competitors'],
  ['analytics', 'Analytics'],
];
for (const [id, label] of requiredRoutes) {
  check(`registered route: ${label}`, registry.includes(`id: '${id}'`), id);
}

const requiredFiles = [
  'src/pages/Competitors/index.tsx',
  'src/pages/Competitors/CompetitorListTable.tsx',
  'src/pages/Competitors/OpportunitiesFeed.tsx',
  'src/pages/ContentQuality/index.tsx',
  'src/pages/ContentQuality/PostQualityTable.tsx',
  'src/pages/ContentQuality/DimensionBreakdownCard.tsx',
  'src/pages/ContentQuality/QualityHistoryChart.tsx',
];
for (const file of requiredFiles) check(`source exists: ${file}`, exists(file), file);

const competitors = fs.readFileSync(path.join(root, 'src/pages/Competitors/index.tsx'), 'utf8');
const competitorTable = fs.readFileSync(path.join(root, 'src/pages/Competitors/CompetitorListTable.tsx'), 'utf8');
const opportunities = fs.readFileSync(path.join(root, 'src/pages/Competitors/OpportunitiesFeed.tsx'), 'utf8');
const quality = fs.readFileSync(path.join(root, 'src/pages/ContentQuality/index.tsx'), 'utf8');
const qualityTable = fs.readFileSync(path.join(root, 'src/pages/ContentQuality/PostQualityTable.tsx'), 'utf8');
const qualityHistory = fs.readFileSync(path.join(root, 'src/pages/ContentQuality/QualityHistoryChart.tsx'), 'utf8');
const dimensionCard = fs.readFileSync(path.join(root, 'src/pages/ContentQuality/DimensionBreakdownCard.tsx'), 'utf8');

check('competitor missing share-of-voice stays unknown', /numericShare !== null && Number\.isFinite\(numericShare\) \? numericShare : null/.test(competitors));
check('competitor threat level is allow-listed and nullable', /\['low', 'medium', 'high'\]\.includes\(rawThreat\)/.test(competitors) && /'UNKNOWN'/.test(competitorTable));
check('opportunity time sensitivity is backend-derived', /: null;/.test(competitors) && /opp\.timeSensitivity \?/.test(opportunities));
check('content quality score parsing rejects absent/invalid values', /function finiteScore\(value: unknown\)/.test(quality) && /Number\.isFinite\(parsed\)/.test(quality));
check('content quality timestamp comes from backend or is unknown', /p\.published_at \?\? p\.publishedAt \?\? p\.analyzed_at \?\? p\.analyzedAt \?\? null/.test(quality) && /post\.publishedAt \? String\(post\.publishedAt\) : 'UNKNOWN'/.test(qualityTable));
check('quality dimensions render unknown without invented score', /dim\.score == null \? 'UNKNOWN'/.test(dimensionCard));
check('quality history does not synthesize index-based dates', !/r\.timestamp\s*\?\?\s*i\s*\+\s*1/.test(qualityHistory) && /r\.timestamp\s*\?\?\s*'UNKNOWN'/.test(qualityHistory));
check('opportunity feed avoids unverified real-time claim', !opportunities.includes('REAL-TIME FEED') && opportunities.includes('BACKEND OPPORTUNITIES'));

const failed = checks.filter((item) => !item.passed);
for (const item of checks) console.log(`${item.passed ? 'PASS' : 'FAIL'} ${item.name}${item.detail ? ` — ${item.detail}` : ''}`);
console.log(`\nPhase 52 checks: ${checks.length - failed.length}/${checks.length} passed`);
if (failed.length) process.exitCode = 1;
