import fs from 'node:fs';
import path from 'node:path';

const loginPath = path.join(process.cwd(), 'src/pages/Auth/LoginPage.tsx');
const storePath = path.join(process.cwd(), 'src/store/useStore.ts');
const source = fs.readFileSync(loginPath, 'utf8');
const store = fs.readFileSync(storePath, 'utf8');
const checks = [
  ['No embedded privileged master-token constant in login', !/MASTER_API_TOKEN\s*=/.test(source)],
  ['No default privileged token constant in API client', !/DEFAULT_MASTER_TOKEN/.test(store)],
  ['No legacy master-token storage fallback', !/localStorage\.getItem\(['\"]master_token['\"]\)/.test(store)],
  ['No browser master-token fallback', !/handleMasterTokenFallback|Using master API token fallback/.test(source)],
  ['No browser-synthesized owner identity', !/role:\s*['"]owner['"]|authMethod:\s*['"]master_token['"]/.test(source)],
  ['Authentication uses configured identity provider', source.includes('supabase.auth.signInWithPassword(') && source.includes('isSupabaseConfigured')],
  ['Successful identity exchange must pass through Gateway session', source.includes("apiClient.post('/auth/session', { credential })")],
  ['Legacy browser credentials are cleared before login', source.includes("['auth_token', 'master_token', 'x-api-key', 'token', 'supabase_token', 'user']")],
  ['Failed authentication remains an error path', source.includes("setErrorMsg(err?.message || 'Authentication failed')")],
];
let failed = 0;
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`);
  if (!passed) failed++;
}
process.exitCode = failed ? 1 : 0;
