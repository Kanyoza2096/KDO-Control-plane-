import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { useStore } from '../../store/useStore';
import { KeyRound, Plus, Copy, Trash2, ShieldCheck, RefreshCw, Eye, EyeOff } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { confirmAction } from '../../store/useConfirmStore';
/* __LIVE_RESOURCE_INJECTED__ */

interface ApiKey {
  id: string;
  name: string;
  keyMasked: string;
  role: string;
  rateLimit: string;
  createdAt: string;
  lastUsed: string;
}

export function APIManagerPage() {
  const { showToast, workspaceId } = useStore();
  const [keys, setKeys] = useState<ApiKey[]>([]);

  const [newKeyName, setNewKeyName] = useState('');

  const generateKey = async () => {
    if (!newKeyName.trim()) return;
    try {
      if (!workspaceId) throw new Error('No workspace selected');
      const result = await runGovernedCommand('api_key.generate', { label: newKeyName.trim(), workspace_id: workspaceId });
      if (!result.ok) throw new Error(result.message);
      // KCPG deliberately returns transaction state; refresh the authoritative key ledger.
      setNewKeyName('');
      showToast('Credential generation command completed. Refresh the backend key ledger for the new record.');
      void api.getKeys();
    } catch (error: any) {
      showToast(`Credential creation failed: ${error?.message || 'backend error'}`);
    }
  };

  const deleteKey = async (id: string) => {
    const ok = await confirmAction({ title: 'Revoke API key', body: `Revoke key ${id} on the backend?`, confirmLabel: 'Revoke', danger: true, minRole: 'owner' });
    if (!ok) return;
    try {
      const result = await runGovernedCommand('api_key.revoke', { key_id: id });
      if (!result.ok) throw new Error(result.message);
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
            Scoped access tokens, rate-limit allowances, cryptographic signatures, and revocation
          </p>
        </div>

        <Badge variant="cyan" size="md">
          ECDSA Ed25519 Keys
        </Badge>
      </div>

      <Card variant="glass" className="p-4 space-y-4 font-mono text-xs">
        <div className="flex items-center gap-2 pb-3 border-b border-white/5">
          <Input
            placeholder="Enter token descriptor (e.g. Ingress Worker 09)..."
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            className="flex-1"
          />
          <Button onClick={generateKey} variant="primary" icon={<Plus className="w-4 h-4" />}>
            Generate API Key
          </Button>
        </div>

        <div className="space-y-3">
          {keys.map((k) => (
            <div
              key={k.id}
              className="p-3.5 rounded-xl bg-white/5 border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-white/10 transition-colors"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-100">{k.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-cyan-400 border border-white/5">
                    {k.role}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-slate-400">
                  <span className="font-mono text-cyan-300">{k.keyMasked}</span>
                  <span>· Limit: {k.rateLimit}</span>
                  <span>· Last Used: {k.lastUsed}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => showToast('Token hash copied.')}
                  icon={<Copy className="w-3.5 h-3.5" />}
                >
                  Copy
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={async () => {
                    const ok = await confirmAction({
                      title: 'Delete API key',
                      body: `Delete key ${k.id}? This cannot be undone on the backend.`,
                      confirmLabel: 'Delete',
                      danger: true,
                      minRole: 'owner',
                    });
                    if (ok) deleteKey(k.id);
                  }}
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </PageContainer>
  );
}