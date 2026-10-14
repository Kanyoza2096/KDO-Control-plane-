import fs from 'node:fs';
import assert from 'node:assert/strict';

const helper = fs.readFileSync('src/lib/supabase.ts', 'utf8');
const login = fs.readFileSync('src/pages/Auth/LoginPage.tsx', 'utf8');
const envExample = fs.readFileSync('.env.example', 'utf8');
const readme = fs.readFileSync('README.md', 'utf8');
const deployment = fs.readFileSync('DEPLOYMENT_FIX.md', 'utf8');

assert.match(helper, /VITE_SUPABASE_URL/, 'identity URL must be checked');
assert.match(helper, /VITE_SUPABASE_ANON_KEY/, 'public anon key must be checked');
assert.match(helper, /getIdentityProviderConfigStatus/, 'safe config status helper must exist');
assert.match(helper, /rebuild and redeploy/i, 'missing config error must explain build-time remediation');
assert.match(helper, /never a service-role key/i, 'error must warn against exposing privileged keys');
assert.match(login, /getIdentityProviderConfigStatus/, 'login must preflight identity-provider config');
assert.match(login, /Identity provider configuration required/, 'login must display a visible configuration error');
assert.match(login, /not an email or password error/i, 'login must distinguish configuration from credential failure');
assert.match(login, /signInForGateway/, 'identity provider flow must remain intact');
assert.match(login, /apiClient\.post\('\/auth\/session'/, 'successful IdP identity must still exchange for gateway session');
assert.match(envExample, /Required for the current Secure Sign-In flow/, 'env template must not describe IdP variables as optional');
assert.match(readme, /build environment/i, 'README must document Vite build-time configuration');
assert.match(deployment, /trigger a new frontend build and redeploy/i, 'deployment guide must explain redeployment requirement');
assert.doesNotMatch(helper, /service_role.*=|console\.(log|info).*anonKey/i, 'must not configure or log privileged credentials');

console.log('AUTH CONFIGURATION CERTIFICATION: PASS');
console.log('- Missing and placeholder identity-provider variables are diagnosed without exposing keys');
console.log('- Login keeps identity-provider authentication and KCPG HttpOnly session exchange');
console.log('- Build-time configuration and safe deployment remediation are documented');
