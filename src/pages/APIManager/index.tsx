import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { useStore } from '../../store/useStore';
import { KeyRound, Plus, Trash2, ShieldCheck } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
import { confirmAction } from '../../store/useConfirmStore';
/* __LIVE_RESOURCE_INJECTED__ */

type CredentialPurpose = 'workspace_api' | 'service_integration' | 'website_connector';

interface ApiKey {
  id: string;
  name: string;
  keyMasked?: string;
  role?: string;
  rateLimit?: string;
  createdAt?: string;
  lastUsed?: string;
  credential_purpose?: CredentialPurpose;
  credentialPurpose?: CredentialPurpose;
  resource_constraints?: Record<string, unknown>;
  resourceConstraints?: Record<string, unknown>;
}

const PURPOSE_LABELS: Record<CredentialPurpose, string> = {
  workspace_api: 'Workspace API',
  service_integration: 'Service integration',
  website_connector: 'Website connector',
};

function credentialPurpose(key: ApiKey): CredentialPurpose {
  const purpose = key.credential_purpose ?? key.credentialPurpose;
  return purpose === 'service_integration' || purpose === 'website_connector'
    ? purpose
    : 'workspace_api';
}

function constraintsFor(key: ApiKey): Record<string, unknown> | undefined {
  return key.resource_constraints ?? key.resourceConstraints;
}

export function APIManagerPage() {
  const { showToast } = useStore();
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [newKeyName, setNewKeyName] = useState('');

  const generateKey = async () => {
    if (!newKeyName.trim()) return;
    try {
      // The current /keys contract only issues workspace API credentials.
      // Connector-specific issuance stays disabled until its governed backend
      // endpoint is available; never imply that a UI selection grants scope.
      const result: any = await api.createKey(newKeyName.trim());
      const key = result?.key || result?.credential || result?.data || result;
      if (!key || typeof key !== 'object' || !key.id) throw new Error('Backend did not return a credential record');
      setKeys((prev) => [key as ApiKey, ...prev]);
      setNewKeyName('');
      showToast('Workspace API credential created by backend.');
    } catch (error: any) {
      showToast(`Credential creation failed: ${error?.message || 'backend error'}`);
    }
  };

  const deleteKey = async (id: string) => {
    const ok = await confirmAction({ title: 'Revoke API key', body: `Revoke key ${id} on the backend?`, confirmLabel: 'Revoke', danger: true, minRole: 'admin' });
    if (!ok) return;
    try {
      await api.revokeKey(id);
      setKeys((prev) => prev.filter(k => k.id !== id));
      showToast('API key revoked by backend.');
    } catch (error: any) {
      showToast(`Credential revoke failed: ${error?.message || 'backend error'}`);
    }
  };

  return (
    <PageContainer>
      <LiveResourceList
        queryKey={['keys', 'live']}
        fetcher={() => api.getKeys()}
        listKeys={['keys','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <KeyRound className="w-5 h-5 text-cyan-400" />
            API CREDENTIALS & TOKEN MANAGEMENT
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Purpose-aware machine credentials, resource boundaries, and backend-enforced revocation
          </p>
        </div>
        <Badge variant="cyan" size="md">Governed credentials</Badge>
      </div>

      <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="font-semibold text-slate-100">Credential purpose</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="rounded-lg border border-cyan-400/30 bg-cyan-400/5 p-3">
            <div className="text-cyan-300 font-semibold">{PURPOSE_LABELS.workspace_api}</div>
            <div className="text-slate-400 mt-1">Available through the current API Manager flow</div>
            <Badge variant="success" size="sm">Available</Badge>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
            <div className="text-slate-200 font-semibold">{PURPOSE_LABELS.service_integration}</div>
            <div className="text-slate-400 mt-1">Requires endpoint-specific issuance and resource policy</div>
            <Badge variant="warning" size="sm">Not enabled</Badge>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
            <div className="text-slate-200 font-semibold">{PURPOSE_LABELS.website_connector}</div>
            <div className="text-slate-400 mt-1">Reserved for separately governed website connector credentials</div>
            <Badge variant="warning" size="sm">Not enabled</Badge>
          </div>
        </div>
        <p className="text-slate-400 leading-relaxed">
          New credentials created here remain Workspace API credentials. Connector purposes are displayed for clarity but cannot be issued until the backend provides their dedicated authorization and resource-scoping flow.
        </p>
      </Card>

      <Card variant="glass" className="p-4 space-y-4 font-mono text-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-white/5">
          <Input
            placeholder="Enter token descriptor (e.g. Ingress Worker 09)..."
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            className="flex-1"
          />
          <Button onClick={generateKey} variant="primary" icon={<Plus className="w-4 h-4" />}>
            Generate Workspace Key
          </Button>
        </div>

        <div className="space-y-3">
          {keys.map((k) => {
            const purpose = credentialPurpose(k);
            const constraints = constraintsFor(k);
            return (
              <div
                key={k.id}
                className="p-3.5 rounded-xl bg-white/5 border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-white/10 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-slate-100">{k.name || k.id}</span>
                    <Badge variant={purpose === 'workspace_api' ? 'cyan' : 'success'} size="sm">
                      {PURPOSE_LABELS[purpose]}
                    </Badge>
                    {k.role && <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-white/5">{k.role}</span>}
                  </div>
                  <div className="flex items-center gap-3 flex-wrap text-slate-400">
                    {k.keyMasked && <span className="font-mono text-cyan-300">{k.keyMasked}</span>}
                    {k.rateLimit && <span>· Limit: {k.rateLimit}</span>}
                    {k.lastUsed && <span>· Last Used: {k.lastUsed}</span>}
                  </div>
                  {constraints && Object.keys(constraints).length > 0 && (
                    <div className="text-[10px] text-slate-400 break-all">
                      Resource constraints: {JSON.stringify(constraints)}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => deleteKey(k.id)}
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                  >
                    Revoke
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </PageContainer>
  );
}
