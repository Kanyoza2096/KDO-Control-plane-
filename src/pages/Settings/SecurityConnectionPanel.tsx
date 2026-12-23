import { useState, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { requestAuthoritativeSessionRefresh } from '../../lib/sessionAuthoritySync';
import {
  Key,
  Link,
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

export function SecurityConnectionPanel() {
  const {
    wsEndpoint,
    restEndpoint,
    credentialStatus,
    credentialScopes,
    setCredentialSession,
    showToast,
    isUsingLiveBackendData,
    lastSyncAt,
    workspaceId,
  } = useStore();

  const [localWorkspace, setLocalWorkspace] = useState(workspaceId || import.meta.env.VITE_DEFAULT_WORKSPACE || '');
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
    // Authentication is represented by the HttpOnly gateway session; no token or
    // Workspace context is session-authoritative and held in memory only.
    if (workspaceId) setLocalWorkspace(workspaceId);
  }, [workspaceId]);

  const handleSave = async () => {
    try {
      console.log('[SecurityPanel] Saving connection parameters...');
      
      // Gateway endpoints are deployment-owned configuration. Operators cannot redirect the browser transport.
      // Workspace context requires authoritative gateway session re-binding.
      const workspace = localWorkspace.trim();
      if (workspace && workspace !== workspaceId) {
        const switched = await api.switchWorkspace(workspace);
        setCredentialSession(switched.session);
        requestAuthoritativeSessionRefresh('workspace-switch');
      }

      setSaved(true);
      showToast('Connection parameters saved; workspace context is gateway-authoritative.');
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
      
      const data = await api.getSystemHealth() as Record<string, any>;
      if (data?.ok === false) throw new Error(String(data?.message || data?.error || 'Backend health check was rejected.'));
      const health = data?.data && typeof data.data === 'object' ? data.data : data;
      const services = health?.services && typeof health.services === 'object' ? Object.values(health.services) as Array<Record<string, unknown>> : null;
      const healthyServices = services ? services.filter((service) => service?.ok === true || service?.healthy === true || String(service?.status || '').toLowerCase() === 'healthy').length : null;
      console.log('[SecurityPanel] Test response:', data);
      
      setTestResult('success');
      setTestMessage(
        `Gateway health responded — ${health?.status || 'status not supplied'}${
          services ? ` · ${healthyServices}/${services.length} services healthy` : ' · service inventory not supplied'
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

              <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-[11px] font-mono text-amber-200">
                Credential rotation/revocation is intentionally unavailable here until a real identity-provider contract is exposed. No simulated security command is offered.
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
            <label htmlFor="sec-rest-endpoint" className="block text-[11px] font-mono font-bold uppercase text-slate-400 mb-1.5">
              REST API Base URL
            </label>
            <input
              id="sec-rest-endpoint"
              type="url"
              value={restEndpoint || import.meta.env.VITE_KCPG_REST_BASE || ''}
              readOnly
              placeholder="Deployment-configured KCPG REST endpoint"
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 min-h-[44px]"
              autoComplete="off"
            />
          </div>

          <div>
            <label htmlFor="sec-ws-endpoint" className="block text-[11px] font-mono font-bold uppercase text-slate-400 mb-1.5">
              WebSocket Endpoint
            </label>
            <input
              id="sec-ws-endpoint"
              type="url"
              value={wsEndpoint || import.meta.env.VITE_KCPG_WS_BASE || ''}
              readOnly
              placeholder="Deployment-configured KCPG WebSocket endpoint"
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 min-h-[44px]"
              autoComplete="off"
            />
          </div>

          <div>
            <label htmlFor="sec-workspace-id" className="block text-[11px] font-mono font-bold uppercase text-slate-400 mb-1.5">
              Workspace ID
            </label>
            <input
              id="sec-workspace-id"
              type="text"
              value={localWorkspace}
              onChange={(e) => setLocalWorkspace(e.target.value)}
              placeholder="ws-e6eb6528d5b9"
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 min-h-[44px]"
              autoComplete="off"
            />
          </div>

          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-[11px] font-mono text-emerald-300">Upstream credentials are held by the gateway. This client uses the HttpOnly session cookie only.</div>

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
