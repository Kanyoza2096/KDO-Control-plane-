import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const rawSrc = fs.readFileSync(path.join(root, 'src/lib/apiClient.ts'), 'utf8');
// Remove source comments before extracting transport calls. Otherwise retired
// endpoint examples in documentation can be mistaken for live API requests.
const src = rawSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const out = path.join(root, 'src/contracts/route-manifest.v1.json');
const routes = new Map();
const re = /request\(\s*(`[^`]+`|'[^']+'|"[^"]+")([\s\S]{0,260}?)(?:\)|\n\s*\}),/g;
let m;
while ((m = re.exec(src))) {
  const raw = m[1]; const rest = m[2] || '';
  const mm = rest.match(/method\s*:\s*['"](GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)['"]/i);
  const method = mm ? mm[1].toUpperCase() : 'GET';
  let endpoint = raw.slice(1, -1);
  if (endpoint.startsWith('${') || endpoint.includes('directorUrl(')) continue;
  endpoint = endpoint.replace(/\$\{([^}]+)\}/g, (_, expr) => {
    const ids = expr.match(/[A-Za-z_$][\w$]*/g) || [];
    const raw = ids.at(-1) || 'param';
    const canonical = {
      id: 'id', brandId: 'brand_id', accountId: 'account_id', workspaceId: 'workspace_id',
      postId: 'post_id', jobId: 'job_id', decisionId: 'decision_id', incidentId: 'incident_id',
      blockageId: 'blockage_id', breakerId: 'breaker_id', candidateId: 'candidate_id', insightId: 'insight_id',
      keyId: 'key_id', runId: 'run_id', scenarioId: 'scenario_id', commandId: 'command_id', transactionId: 'transaction_id',
    }[raw] || raw;
    return `{${canonical}}`;
  });
  if (endpoint.startsWith('http')) continue;
  endpoint = endpoint.split('?')[0].replace(/\/+/g, '/');
  routes.set(`${method} ${endpoint}`, { method, path: endpoint, source: 'src/lib/apiClient.ts' });
}
const payload = { schema:'KDORouteManifest/v1', generatedFrom:'api-client-static-analysis', routes:[...routes.values()].sort((a,b)=>a.path.localeCompare(b.path)||a.method.localeCompare(b.method)), gatewayNativePrefixes:['/auth','/commands','/control-plane','/command-center','/director'] };
fs.writeFileSync(out, JSON.stringify(payload,null,2)+'\n');
console.log(`wrote ${out} routes=${payload.routes.length}`);
