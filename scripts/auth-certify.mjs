import fs from 'node:fs';
const files = ['src/pages/Auth/LoginPage.tsx','src/store/useStore.ts','src/lib/apiClient.ts','src/lib/kcpgTransport.ts','src/lib/kcpgEndpoint.ts'];
const text = files.map(f => fs.readFileSync(f,'utf8')).join('\n');
const failures = [];
if (!text.includes('/auth/session')) failures.push('Gateway session exchange route missing');
if (!text.includes('signInForGateway')) failures.push('identity-provider sign-in is not wired');
if (text.includes('/auth/control-login')) failures.push('retired control-login route is still referenced');
if (!text.includes("credentials: 'include'")) failures.push('gateway session cookie contract missing');
if (/VITE_MASTER_API_TOKEN|VITE_PYTHON_SERVICE_TOKEN|VITE_REMOTE_BACKEND_CREDENTIAL/.test(text)) failures.push('privileged credential found in client code');
if (/localStorage\.setItem\(['"](?:auth_token|master_token|x-api-key|supabase_token)/.test(text)) failures.push('credential persisted in browser storage');
if (failures.length) { console.error('Auth certification FAILED'); failures.forEach(f => console.error('- '+f)); process.exit(1); }
console.log('Auth certification: PASS');
