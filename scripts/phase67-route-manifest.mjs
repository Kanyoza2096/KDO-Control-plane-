import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const rawSource = fs.readFileSync(path.join(root, 'src/lib/apiClient.ts'), 'utf8');
const source = rawSource
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');

function findCallEnd(text, openIndex) {
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let index = openIndex; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (char === '\\') { escaped = true; continue; }
      if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') { quote = char; continue; }
    if (char === '(') depth += 1;
    else if (char === ')') {
      depth -= 1;
      if (depth === 0) return index + 1;
    }
  }
  return text.length;
}

function toSnakeCase(value) {
  const aliases = {
    activeWorkspaceId: 'workspace_id',
    brandId: 'brand_id',
    accountId: 'account_id',
    workspaceId: 'workspace_id',
    postId: 'post_id',
    jobId: 'job_id',
    decisionId: 'decision_id',
    incidentId: 'incident_id',
    blockageId: 'blockage_id',
    breakerId: 'breaker_id',
    candidateId: 'candidate_id',
    insightId: 'insight_id',
    keyId: 'key_id',
    runId: 'run_id',
    scenarioId: 'scenario_id',
    commandId: 'command_id',
    transactionId: 'transaction_id',
    taskId: 'task_id',
    itemId: 'item_id',
    executionId: 'execution_id',
    intentId: 'intent_id',
    correlationId: 'correlation_id',
    ruleId: 'rule_id',
  };
  return aliases[value] || value.replace(/[A-Z]/g, (letter) => '_' + letter.toLowerCase());
}

const routes = new Map();
const callStart = /request\s*\(\s*(`(?:\\.|[^`])*`|'(?:\\.|[^'])*'|"(?:\\.|[^"])*")/g;
let match;
while ((match = callStart.exec(source))) {
  const rawArgument = match[1];
  const openIndex = source.indexOf('(', match.index);
  const callEnd = findCallEnd(source, openIndex);
  const call = source.slice(match.index, callEnd);
  const methodMatch = call.match(/method\s*:\s*['"](GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)['"]/i);
  const method = methodMatch ? methodMatch[1].toUpperCase() : 'GET';
  let endpoint = rawArgument.slice(1, -1);
  endpoint = endpoint.replace(/\$\{([^}]+)\}/g, (_whole, expression) => {
    if (/\bquery\b/.test(expression)) return '';
    const identifiers = expression.match(/[A-Za-z_$][\w$]*/g) || [];
    return '{' + toSnakeCase(identifiers.at(-1) || 'param') + '}';
  });
  if (endpoint.startsWith('http')) continue;
  endpoint = endpoint.split('?')[0].replace(/\/+/g, '/');
  if (!endpoint.startsWith('/')) continue;
  if (endpoint.length > 1) endpoint = endpoint.replace(/\/+$/, '');
  routes.set(method + ' ' + endpoint, {
    method,
    path: endpoint,
    source: 'src/lib/apiClient.ts',
    line: source.slice(0, match.index).split('\n').length,
  });
}

const output = path.join(root, 'src/contracts/route-manifest.v1.json');
const payload = {
  schema: 'KDORouteManifest/v1',
  generatedFrom: 'api-client-static-analysis',
  parser: 'balanced-request-call-scanner/v2',
  routes: [...routes.values()].sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method)),
  gatewayNativePrefixes: ['/auth', '/commands', '/control-plane', '/command-center', '/director'],
  dedicatedGatewayPrefixes: ['/engineering/console'],
};
fs.writeFileSync(output, JSON.stringify(payload, null, 2) + '\n');
console.log(`wrote ${output} routes=${payload.routes.length}`);
