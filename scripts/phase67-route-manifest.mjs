import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const root = process.cwd();
const sourcePath = path.join(root, 'src/lib/apiClient.ts');
const outputPath = path.join(root, 'src/contracts/route-manifest.v1.json');
const text = fs.readFileSync(sourcePath, 'utf8');
const source = ts.createSourceFile(sourcePath, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const routes = new Map();
const unresolved = [];
const specialNames = { activeWorkspaceId: 'workspace_id' };
function snake(name) { return specialNames[name] || name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase(); }
function expressionName(node) {
  if (ts.isIdentifier(node)) return node.text;
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  if (ts.isElementAccessExpression(node)) return expressionName(node.expression);
  if (ts.isCallExpression(node) && node.arguments.length) return expressionName(node.arguments[0]);
  const ids = node.getText(source).match(/[A-Za-z_$][\\w$]*/g) || [];
  return ids.at(-1) || 'param';
}
function literalPath(node) {
  if (ts.isStringLiteralLike(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isTemplateExpression(node)) {
    let result = node.head.text;
    for (const span of node.templateSpans) result += '{' + snake(expressionName(span.expression)) + '}' + span.literal.text;
    return result;
  }
  return null;
}
function routePath(node) {
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'directorUrl') {
    const inner = node.arguments[0] && literalPath(node.arguments[0]);
    return inner === null || inner === undefined ? null : '/director' + (inner.startsWith('/') ? inner : '/' + inner);
  }
  return literalPath(node);
}
function optionProperty(node, name) {
  if (!node || !ts.isObjectLiteralExpression(node)) return null;
  return node.properties.find((p) => ts.isPropertyAssignment(p) && ((ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) && p.name.text === name))?.initializer ?? null;
}
function visit(node) {
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'request') {
    const first = node.arguments[0];
    const route = first && routePath(first);
    if (typeof route !== 'string' || !route.startsWith('/')) {
      const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
      unresolved.push({ line: line + 1, call: node.getText(source).slice(0, 120) });
    } else {
      const methodNode = optionProperty(node.arguments[1], 'method');
      const method = methodNode && ts.isStringLiteralLike(methodNode) ? methodNode.text.toUpperCase() : 'GET';
      const endpoint = route.split('?')[0].replace(/\\/{2,}/g, '/');
      routes.set(method + ' ' + endpoint, { method, path: endpoint, source: 'src/lib/apiClient.ts' });
    }
  }
  ts.forEachChild(node, visit);
}
visit(source);
if (unresolved.length) {
  console.error('Unresolved API route expressions:', JSON.stringify(unresolved, null, 2));
  process.exit(2);
}
const payload = {
  schema: 'KDORouteManifest/v1',
  generatedFrom: 'typescript-ast-api-client-analysis',
  routes: [...routes.values()].sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method)),
  gatewayNativePrefixes: ['/auth', '/commands', '/control-plane', '/command-center', '/director', '/jobs', '/proxy'],
};
fs.writeFileSync(outputPath, JSON.stringify(payload, null, 2) + '\\n');
console.log('Frontend route manifest: ' + payload.routes.length + ' routes');
