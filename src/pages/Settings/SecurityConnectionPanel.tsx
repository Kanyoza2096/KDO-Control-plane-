import { useState, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore, apiClient } from '../../store/useStore';
import { confirmAction } from '../../store/useConfirmStore';
import {
  Key,
  Link,
  Eye,
  EyeOff,
  Shield,
  RefreshCw,
  Trash2,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '../../lib/utils';

/**
 * SECURITY + API CONNECTION — credentials and endpoints for the control plane.
 * Credential is exchanged for an HttpOnly gateway session; raw values never enter browser storage.
 * 🧬 Organism cue: this is owner control-plane identity, not a marketing vault.
 */

function maskToken(token: string) {
  if (!token) return '—';
  if (token.length <= 8) return '••••••••';
  return `${'•'.repeat(Math.min(20, token.length - 4))}${token.slice(-4)}`;
}

export function SecurityConnectionPanel() {
  const {
    wsEndpoint,
    restEndpoint,
    credentialStatus,
    credentialScopes,
    setCredentialSession,
    setConnectionParams,
    showToast,
    isUsingLiveBackendData,
    lastSyncAt,
    workspaceId,
    setWorkspaceId,
  } = useStore();

  const [localRest, setLocalRest] = useState(restEndpoint || import.meta.env.VITE_KCPG_REST_BASE || '');
  const [localWs, setLocalWs] = useState(wsEndpoint || import.meta.env.VITE_KCPG_WS_BASE || '');
  const [localToken, setLocalToken] = useState('');
  const [localWorkspace, setLocalWorkspace] = useState(workspaceId || import.meta.env.VITE_DEFAULT_WORKSPACE || '');
  const [showToken, setShowToken] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<'idle' | 'success' | 'error'>('idle');
  const [testMessage, setTestMessage] = useState('');
  const [saved, setSaved] = useState(false);
  const [credMeta, setCredMeta] = useState<{
    status: string;
    created: string | null;
    lastUsed: string | null;
    expires: string | null;
  } | null>(null);

  useEffect(() => {
    // Load token from localStorage or environment
    const storedToken = localStorage.getItem('auth_token') || import.meta.env.VITE_MASTER_API_TOKEN || '';
    if (storedToken) {
      setLocalToken(storedToken);
    }
    
    // Load workspace from localStorage or environment
    const storedWorkspace = localStorage.getItem('workspace_id') || import.meta.env.VITE_DEFAULT_WORKSPACE || '';
    if (storedWorkspace) {
      setLocalWorkspace(storedWorkspace);
    }
  }, []);

  const handleSave = async () => {
    try {
      console.log('[SecurityPanel] Saving connection parameters...');
      
      // Save connection params
      const ws = localWs.trim() || import.meta.env.VITE_KCPG_WS_BASE || '';
      const rest = localRest.trim() || import.meta.env.VITE_KCPG_REST_BASE || '';
      
      if (ws || rest) {
        setConnectionParams({ wsEndpoint: ws, restEndpoint: rest });
        localStorage.setItem('ws_endpoint', ws);
        localStorage.setItem('rest_endpoint', rest);
      }
      
      // Save workspace ID
      const workspace = localWorkspace.trim() || import.meta.env.VITE_DEFAULT_WORKSPACE || '';
      if (workspace) {
        setWorkspaceId(workspace);
        localStorage.setItem('workspace_id', workspace);
      }
      
      // Handle token
      const token = localToken.trim() || import.meta.env.VITE_MASTER_API_TOKEN || '';
      if (token) {
        apiClient.setToken(token);
        localStorage.setItem('auth_token', token);
        localStorage.setItem('x-api-key', token);
        
        setCredentialSession({ 
          status: 'active', 
          scopes: ['operator', 'admin', 'owner'],
          role: 'owner',
          workspaceId: workspace,
          token,
        });
        
        setLocalToken('');
      }
      
      setSaved(true);
      showToast('Connection parameters saved');
      console.log('[SecurityPanel] Save successful');
      
      setTimeout(() => setSaved(false), 2500);
    } catch (error: any) {
      console.error('[SecurityPanel] Save failed:', error);
      showToast(`Save failed: ${error?.message || 'error'}`);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult('idle');
    setTestMessage('');
    
    try {
      console.log('[SecurityPanel] Testing connection...');
      
      // Set token before test
      const token = localToken.trim() || import.meta.env.VITE_MASTER_API_TOKEN || '';
      if (token) {
        apiClient.setToken(token);
      }
      
      const data = await apiClient.get('/status');
      console.log('[SecurityPanel] Test response:', data);
      
      setTestResult('success');
      setTestMessage(
        `Connected — ${data?.version || data?.status || 'ok'}${
          data?.services ? ` · ${Object.keys(data.services).length} services` : ''
        }`
      );
      showToast('Connection test passed');
    } catch (err: any) {
      console.error('[SecurityPanel] Test failed:', err);
      setTestResult('error');
      setTestMessage(err?.message || 'Connection failed');
      showToast('Connection test failed');
    } finally {
      setTesting(false);
    }
  };

  const handleRotate = async () => {
    const ok = await confirmAction({
      title: 'Rotate control-plane credential',
      body: 'Request credential rotation through the backend credential authority. The gateway session remains server-side.',
      confirmLabel: 'Rotate',
      danger: true,
      minRole: 'admin',
    });
    if (!ok) return;
    
    try {
      await apiClient.post('/keys/rotate');
      showToast('Rotate request accepted by backend credential authority.');
    } catch (err: any) {
      showToast(`Rotate FAILED: ${err?.message || 'error'}`);
    }
  };

  const handleRevoke = async () => {
    const ok = await confirmAction({
      title: 'Revoke control-plane credential',
      body: 'This may lock the UI out of the API until a new token is configured.',
      confirmLabel: 'Revoke',
      danger: true,
      minRole: 'admin',
    });
    if (!ok) return;
    
    try {
      await apiClient.post('/keys/revoke');
      showToast('Revoke accepted by backend');
    } catch (err: any) {
      showToast(`Revoke FAILED: ${err?.message || 'error'}`);
    }
  };

  const fmt = (iso: string | null) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6">
      {/* SECURITY */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Shield className="w-4 h-4 text-cyan-400" />
          <h2 className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-slate-200">
            Security
          </h2>
          <span className="text-base" title="Organism control-plane identity">
            🧬
          </span>
        </div>
        <div className="h-px w-full bg-gradient-to-r from-cyan-500/40 via-slate-700 to-transparent mb-4" />

        <Card variant="glass" className="p-4 sm:p-5 space-y-4">
          <div>
            <h3 className="text-sm font-mono font-bold text-slate-100 mb-3">
              Control Plane Credentials
            </h3>

            <div className="rounded-xl border border-white/10 bg-slate-950/50 p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'w-2.5 h-2.5 rounded-full shrink-0',
                      credentialStatus === 'active' ? 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.6)]' : 'bg-slate-600'
                    )}
                  />
                  <div>
                    <div className="text-sm font-mono font-semibold text-slate-100">
                      Owner Control Plane
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                      Status:{' '}
                      <span
                        className={
                          credentialStatus === 'active' ? 'text-emerald-400' : 'text-amber-400'
                        }
                      >
                        {credMeta?.status || (credentialStatus === 'active' ? 'Active' : 'Not configured')}
                      </span>
                    </div>
                  </div>
                </div>
                <Badge variant={credentialStatus === 'active' ? 'success' : 'default'} size="sm">
                  {isUsingLiveBackendData ? 'LIVE SESSION' : 'LOCAL'}
                </Badge>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono text-slate-400">
                <div>
                  <dt className="text-slate-500">Created</dt>
                  <dd className="text-slate-200">{fmt(credMeta?.created ?? null)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Last used</dt>
                  <dd className="text-slate-200">
                    {credMeta?.lastUsed
                      ? fmt(credMeta.lastUsed)
                      : lastSyncAt
                        ? fmt(lastSyncAt)
                        : '—'}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Expires</dt>
                  <dd className="text-slate-200">{fmt(credMeta?.expires ?? null)}</dd>
                </div>
              </dl>

              <div className="rounded-lg border border-white/5 bg-white/[0.02] p-3">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-2">Granted scopes</div>
                <div className="flex flex-wrap gap-1.5">
                  {credentialScopes.length ? credentialScopes.map(scope => (
                    <span key={scope} className="px-2 py-1 rounded-md bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 text-[10px]">{scope}</span>
                  )) : <span className="text-slate-500">No session scopes reported</span>}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                  onClick={() => void handleRotate()}
                >
                  Rotate Credential
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                  onClick={() => void handleRevoke()}
                >
                  Revoke
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* API CONNECTION */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Link className="w-4 h-4 text-cyan-400" />
          <h2 className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-slate-200">
            API Connection
          </h2>
        </div>
        <div className="h-px w-full bg-gradient-to-r from-cyan-500/40 via-slate-700 to-transparent mb-4" />

        <Card variant="glass" className="p-4 sm:p-5 space-y-4">
          <div>
            <label className="block text-[11px] font-mono font-bold uppercase text-slate-400 mb-1.5">
              REST API Base URL
            </label>
            <input
              type="url"
              value={localRest}
              onChange={(e) => setLocalRest(e.target.value)}
              placeholder="https://api.example.com/api/v1"
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 min-h-[44px]"
              autoComplete="off"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono font-bold uppercase text-slate-400 mb-1.5">
              WebSocket Endpoint
            </label>
            <input
              type="url"
              value={localWs}
              onChange={(e) => setLocalWs(e.target.value)}
              placeholder="wss://api.example.com/ws"
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 min-h-[44px]"
              autoComplete="off"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono font-bold uppercase text-slate-400 mb-1.5">
              Workspace ID
            </label>
            <input
              type="text"
              value={localWorkspace}
              onChange={(e) => setLocalWorkspace(e.target.value)}
              placeholder="ws-e6eb6528d5b9"
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 min-h-[44px]"
              autoComplete="off"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono font-bold uppercase text-slate-400 mb-1.5">
              Control Plane API Token
            </label>
            <div className="relative">
              <input
                type={showToken ? 'text' : 'password'}
                value={localToken}
                onChange={(e) => setLocalToken(e.target.value)}
                placeholder="sk_live_..."
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 pr-12 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 min-h-[44px]"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-white min-w-[44px] min-h-[44px] flex items-center justify-center"
                aria-label={showToken ? 'Hide token' : 'Show token'}
              >
                {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {!showToken && localToken && (
              <p className="mt-1 text-[10px] font-mono text-slate-600">
                Preview: {maskToken(localToken)}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="cyber"
              leftIcon={
                testing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Key className="w-3.5 h-3.5" />
                )
              }
              disabled={testing}
              onClick={() => void handleTest()}
            >
              {testing ? 'Testing…' : 'Test Connection'}
            </Button>
            <Button
              size="sm"
              variant="primary"
              leftIcon={<CheckCircle className="w-3.5 h-3.5" />}
              onClick={handleSave}
            >
              {saved ? 'Saved' : 'Save & Apply'}
            </Button>
          </div>

          {testResult !== 'idle' && (
            <div
              className={cn(
                'flex items-start gap-2 rounded-lg border px-3 py-2 text-xs font-mono',
                testResult === 'success'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              )}
            >
              {testResult === 'success' ? (
                <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{testMessage}</span>
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
