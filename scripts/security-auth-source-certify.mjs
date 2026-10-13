import fs from 'node:fs';
import path from 'node:path';

const loginPath = path.join(process.cwd(), 'src/pages/Auth/LoginPage.tsx');
const storePath = path.join(process.cwd(), 'src/store/useStore.ts');
const settingsPath = path.join(process.cwd(), 'src/pages/Settings/index.tsx');
const securityPanelPath = path.join(process.cwd(), 'src/pages/Settings/SecurityConnectionPanel.tsx');
const source = fs.readFileSync(loginPath, 'utf8');
const store = fs.readFileSync(storePath, 'utf8');
const settings = fs.readFileSync(settingsPath, 'utf8');
const securityPanel = fs.readFileSync(securityPanelPath, 'utf8');
const browserSources = store + settings + securityPanel;
const checks = [
  ['No embedded privileged master-token constant in login', !source.includes('MASTER_API_TOKEN =') && !source.includes('DEFAULT_MASTER_TOKEN')],
  ['No hard-coded privileged token in API client', !store.includes('sk_live_') && !store.includes('DEFAULT_MASTER_TOKEN')],
  ['No legacy master-token storage fallback', !store.includes("localStorage.getItem('master_token')") && !store.includes('localStorage.getItem("master_token")')],
  ['No browser-persisted bearer credential', !browserSources.includes("localStorage.setItem('auth_token', token)") && !browserSources.includes('localStorage.setItem("auth_token", token)')],
  ['No manual privileged token entry in Settings', !settings.includes('sk_live_') && !securityPanel.includes('sk_live_')],
  ['Settings cannot bypass session flow with direct token injection', !settings.includes('apiClient.setToken(') && !securityPanel.includes('apiClient.setToken(')],
  ['Settings cannot synthesize owner role or scopes', !browserSources.includes("scopes: ['operator', 'admin', 'owner']") && !browserSources.includes("role: 'owner'")],
  ['Workspace selection is Gateway-derived and read-only', settings.includes('Gateway Workspace ID (session-derived)') && securityPanel.includes("value={workspaceId || 'NOT ASSIGNED'}")],
  ['No browser master-token fallback', !source.includes('handleMasterTokenFallback') && !source.includes('Using master API token fallback')],
  ['No browser-synthesized owner identity', !source.includes("role: 'owner'") && !source.includes("authMethod: 'master_token'")],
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
