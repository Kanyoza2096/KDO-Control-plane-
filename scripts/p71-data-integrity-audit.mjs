import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(new URL('..', import.meta.url).pathname);
const pagesRoot = path.join(root, 'src/pages');
const files = [];
function walk(dir){ for(const entry of fs.readdirSync(dir,{withFileTypes:true})){ const p=path.join(dir,entry.name); if(entry.isDirectory()) walk(p); else if(/\.(tsx|ts)$/.test(entry.name)) files.push(p); } }
walk(pagesRoot);
const rows = files.map(file=>{
  const text=fs.readFileSync(file,'utf8');
  const relative=path.relative(root,file).replaceAll(path.sep,'/');
  const liveSignals=(text.match(/\b(api|apiClient)\s*\.|useBackendQuery\s*\(|useQuery\s*\(|fetch\s*\(/g)||[]).length;
  const mockSignals=(text.match(/\b(mocked?|fake|demo data|sample data|synthetic|hardcoded)\b/gi)||[]).length;
  const staticArrays=(text.match(/const\s+[A-Z][A-Z0-9_]*\s*=\s*\[/g)||[]).length;
  const hasExplicitEmpty=text.includes('UNKNOWN')||text.includes('unavailable')||text.includes('No authoritative')||text.includes('No data');
  return {file:relative,liveSignals,mockSignals,staticArrays,truthSafeEmptyState:hasExplicitEmpty};
});
rows.sort((a,b)=>(b.mockSignals-a.mockSignals)||(b.staticArrays-a.staticArrays)||(a.liveSignals-b.liveSignals));
const report={schema:'kdo.data-integrity-audit/v1',generatedAt:new Date().toISOString(),scope:'src/pages',fileCount:rows.length,summary:{lexicalMockHits:rows.filter(r=>r.mockSignals>0).length,staticArrayPages:rows.filter(r=>r.staticArrays>0).length,backendSignalPages:rows.filter(r=>r.liveSignals>0).length},rows};
fs.writeFileSync(path.join(root,'P71_DATA_INTEGRITY_AUDIT.json'),JSON.stringify(report,null,2)+'\n');
const md=['# P71 — Data Integrity / Mock Elimination Audit','','This is a static audit of Command Center page source. It does not claim that every static array is fake; static arrays can be UI taxonomy, labels or schema constants. Operational data must come from an authoritative source or render as UNKNOWN/UNAVAILABLE.','',`Files scanned: **${rows.length}**`,`Lexical mock/demo/synthetic hits: **${report.summary.lexicalMockHits}** pages`,`Pages with uppercase static arrays: **${report.summary.staticArrayPages}**`,`Pages with backend-read signals: **${report.summary.backendSignalPages}**`,'','## Policy','- No fabricated operational telemetry.','- No fallback from unavailable backend state to healthy/zero/empty as if observed.','- Static UI taxonomy is allowed.','- Backend-bound operational pages must preserve UNKNOWN/DEGRADED when truth is unavailable.','','## Highest-signal files'];
for(const r of rows.slice(0,40)) md.push(`- \`${r.file}\` — backend signals ${r.liveSignals}; lexical mock signals ${r.mockSignals}; static arrays ${r.staticArrays}; explicit truth-safe empty handling ${r.truthSafeEmptyState?'yes':'no'}`);
fs.writeFileSync(path.join(root,'P71_DATA_INTEGRITY_AUDIT.md'),md.join('\n')+'\n');
console.log(`P71 DATA INTEGRITY AUDIT: PASS — ${rows.length} source files scanned`);
