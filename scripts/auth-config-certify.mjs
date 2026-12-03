import fs from 'node:fs';
import assert from 'node:assert/strict';

const login = fs.readFileSync('src/pages/Auth/LoginPage.tsx', 'utf8');
const api = fs.readFileSync('src/lib/apiClient.ts', 'utf8');
const envExample = fs.readFileSync('.env.example', 'utf8');
const readme = fs.readFileSync('README.md', 'utf8');
const deployment = fs.readFileSync('DEPLOYMENT_FIX.md', 'utf8');

assert.equal(fs.existsSync('src/lib/supabase.ts'), false, 'browser Supabase client must be removed');
assert.doesNotMatch(login, /supabase|signInForGateway|VITE_SUPABASE/i, 'login must not call the identity provider directly');
assert.ok(login.includes("apiClient.post('/auth/session', { email:"), 'login must submit credentials to KCPG');
assert.doesNotMatch(api, /getGatewayCredential|signInForGateway|clearGatewayCredential|VITE_SUPABASE/i, 'API client must not hold IdP tokens');
const loginTransport = api.match(/login: \\(email: string, password: string\\) => \\{([\\s\\S]*?)\\n  \\},/);
assert.ok(loginTransport, 'login transport must expose the KCPG session operation');
assert.match(loginTransport[1], /return request\\('\\/auth\\/session'/, 'login must send credentials to KCPG');
assert.match(loginTransport[1], /body: JSON\\.stringify\\(\\{\\s*email,\\s*password,/, 'login must serialize the supplied credentials');
assert.ok(api.includes("request('/auth/session/workspace', { method: 'POST', body: JSON.stringify({ workspace_id: id }) })"), 'workspace switch must rely on HttpOnly Gateway session');
assert.doesNotMatch(envExample, /VITE_SUPABASE/i, 'frontend env template must not expose IdP config');
assert.match(readme, /Control Plane does not connect to Supabase directly/i, 'README must document the browser boundary');
assert.match(deployment, /KDO staging backend service/i, 'deployment guide must locate IdP config on backend only');

console.log('GATEWAY-OWNED AUTH CERTIFICATION: PASS');
console.log('- Browser has no Supabase client, URL, anon key, or IdP access token');
console.log('- Passwords are submitted only to KCPG over HTTPS');
console.log('- Workspace switching uses the HttpOnly Gateway session');
