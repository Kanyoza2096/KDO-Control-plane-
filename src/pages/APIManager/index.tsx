import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { KeyRound, Plus, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { confirmAction } from '../../store/useConfirmStore';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { asList, AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';

type ApiKeyRecord = {
  id: string;
  name: string;
  masked: string;
  status: string;
  role: string;
  createdAt: string;
  lastUsed: string;
  expiresAt: string;
};

const firstText = (row: Record<string, unknown>, fields: string[], fallback = '—') => {
  for (const field of fields) {
    const value = row[field];
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number') return String(value);
  }
  return fallback;
};

function normalizeKey(row: any, index: number): ApiKeyRecord {
  const safeRow = row && typeof row === 'object' ? row as Record<string, unknown> : {};
  return {
    id: firstText(safeRow, ['id', 'key_id', 'keyId', 'credential_id'], `record-${index + 1}`),
    name: firstText(safeRow, ['name', 'label', 'description'], 'Unnamed credential'),
    // Never expose a raw secret, token, API key, or private credential field.
    masked: firstText(safeRow, ['masked', 'key_masked', 'key_mask', 'masked_key', 'prefix', 'key_prefix'], 'Identifier not provided'),
    status: firstText(safeRow, ['status', 'state', 'lifecycle_state'], 'UNKNOWN'),
    role: Array.isArray(safeRow.permissions) ? (safeRow.permissions as unknown[]).filter((v): v is string => typeof v === 'string').join(', ') || 'Not provided' : firstText(safeRow, ['role', 'access_role', 'scope_summary', 'scope'], 'Not provided'),
    createdAt: firstText(safeRow, ['created_at', 'createdAt', 'issued_at'], '—'),
    lastUsed: firstText(safeRow, ['last_used_at', 'lastUsed', 'last_used'], '—'),
    expiresAt: firstText(safeRow, ['expires_at', 'expiresAt'], 'Not provided'),
  };
}

export function APIManagerPage() {
  const { showToast, workspaceId } = useStore();
  const queryClient = useQueryClient();
  const [newKeyName, setNewKeyName] = useState('');
  const [includeWriteScope, setIncludeWriteScope] = useState(false);
  const [expiresInDays, setExpiresInDays] = useState('30');
  const [busy, setBusy] = useState(false);
  const { data, isLoading, isError, error, refetch, dataUpdatedAt } = useBackendQuery(
    ['keys', 'live'],
    () => api.getKeys(),
    { refetchInterval: 20_000 },
  );
  const keys = useMemo(() => asList(data, ['keys', 'api_keys', 'credentials', 'items', 'records', 'data']).map(normalizeKey), [data]);

  const refreshLedger = async () => {
    await queryClient.invalidateQueries({ queryKey: ['keys', 'live'] });
    await refetch();
  };

  const generateKey = async () => {
    const label = newKeyName.trim();
    if (!label) { showToast('Enter a credential label before requesting generation.'); return; }
    if (!workspaceId) { showToast('No active workspace is bound; credential generation is blocked.'); return; }
    setBusy(true);
    try {
      const result = await runGovernedCommand('api_key.generate', { label, workspace_id: workspaceId, permissions: includeWriteScope ? ['read', 'write'] : ['read'], expires_in_days: Number(expiresInDays) });
      if (!result.ok) throw new Error(result.message);
      setNewKeyName('');
      setIncludeWriteScope(false);
      setExpiresInDays('30');
      await refreshLedger();
      showToast('Governed generation command completed. Verify the refreshed backend ledger for the resulting record.');
    } catch (error: any) {
      showToast(`Credential generation failed: ${error?.message || 'backend error'}`);
    } finally { setBusy(false); }
  };

  const revokeKey = async (key: ApiKeyRecord) => {
    const ok = await confirmAction({
      title: 'Revoke API credential',
      body: `Request backend revocation for ${key.name} (${key.id})? The ledger will be refreshed; the row will not be optimistically removed.`,
      confirmLabel: 'Revoke credential',
      danger: true,
      minRole: 'owner',
    });
    if (!ok) return;
    setBusy(true);
    try {
      const result = await runGovernedCommand('api_key.revoke', { key_id: key.id });
      if (!result.ok) throw new Error(result.message);
      await refreshLedger();
      showToast('Governed revocation command completed. Confirm the resulting status in the refreshed backend ledger.');
    } catch (error: any) {
      showToast(`Credential revocation failed: ${error?.message || 'backend error'}`);
    } finally { setBusy(false); }
  };

  return <PageContainer>
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-slate-100 flex items-center gap-2 font-mono"><KeyRound className="w-5 h-5 text-cyan-400" /> API CREDENTIALS & TOKEN MANAGEMENT</h1>
        <p className="text-xs text-slate-400 font-mono mt-1">Governed credential lifecycle · backend ledger is authoritative · secret material is never displayed here</p>
      </div>
      <Badge variant={isError ? 'error' : isLoading ? 'warning' : 'cyan'}>{isError ? 'LEDGER ERROR' : isLoading ? 'SYNCING' : `${keys.length} LEDGER RECORDS`}</Badge>
    </div>

    <Card variant="glass" className="p-4 space-y-4 font-mono text-xs">
      <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-amber-200">
        <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
        <div><div className="font-bold">Privileged operation</div><p className="mt-1 text-slate-400">Generation and revocation pass through the governed command gateway. Server-side authorization remains authoritative. A completed command is not, by itself, proof that the ledger has reached the requested state.</p></div>
      </div>
      <div className="space-y-3 border-b border-white/5 pb-4">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_180px] gap-2">
          <input aria-label="Credential label" placeholder="Credential label (e.g. KDO_TEST_AUTOMATION)" value={newKeyName} onChange={e => setNewKeyName(e.target.value)} maxLength={64} className="min-w-0 rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200 outline-none focus:border-cyan-500/60" />
          <div className="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-300" aria-label="Credential type"><span className="text-slate-500">Type</span><div className="mt-0.5 font-semibold">KDO API token</div></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <fieldset className="rounded-xl border border-white/10 bg-slate-950/50 p-3">
            <legend className="px-1 text-slate-400">Permissions</legend>
            <label className="flex items-start gap-2 py-1.5 text-slate-200">
              <input type="checkbox" checked disabled className="mt-0.5 accent-cyan-400" />
              <span><span className="font-semibold">read</span><span className="block text-slate-500">Required · inspect workspace resources</span></span>
            </label>
            <label className="flex items-start gap-2 py-1.5 text-slate-200">
              <input type="checkbox" checked={includeWriteScope} onChange={e => setIncludeWriteScope(e.target.checked)} className="mt-0.5 accent-cyan-400" />
              <span><span className="font-semibold">write</span><span className="block text-slate-500">Optional · create or modify permitted workspace resources</span></span>
            </label>
          </fieldset>
          <label className="rounded-xl border border-white/10 bg-slate-950/50 p-3 text-slate-400">
            <span>Expiration</span>
            <select value={expiresInDays} onChange={e => setExpiresInDays(e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-slate-200">
              <option value="7">7 days</option>
              <option value="30">30 days (recommended)</option>
              <option value="90">90 days</option>
              <option value="180">180 days</option>
              <option value="365">365 days</option>
            </select>
            <span className="mt-2 block text-slate-500">Tokens always expire; maximum lifetime is 365 days.</span>
          </label>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button onClick={() => void generateKey()} disabled={busy || !workspaceId || !newKeyName.trim()} loading={busy} variant="primary" icon={<Plus className="w-4 h-4" />}>Request generation</Button>
          <Button onClick={() => void refreshLedger()} disabled={busy} variant="outline" leftIcon={<RefreshCw className="w-4 h-4" />}>Refresh ledger</Button>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-slate-400">
        <div className="rounded-lg bg-white/[0.03] p-3"><div className="text-slate-500">Workspace scope</div><div className="mt-1 break-all text-slate-200">{workspaceId || 'UNBOUND — generation disabled'}</div></div>
        <div className="rounded-lg bg-white/[0.03] p-3"><div className="text-slate-500">Ledger refresh</div><div className="mt-1 text-slate-200">{dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleString() : 'Not yet observed'}</div></div>
        <div className="rounded-lg bg-white/[0.03] p-3"><div className="text-slate-500">Mutation contract</div><div className="mt-1 text-slate-200">Governed command gateway</div></div>
      </div>
    </Card>

    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between"><h2 className="font-bold uppercase tracking-wider text-slate-300">Authoritative credential ledger</h2><span className="text-slate-500">No optimistic mutations</span></div>
      {isLoading ? <AwaitingTelemetry label="Loading credentials from backend…" />
        : isError ? <AwaitingTelemetry error={error?.message || 'Credential ledger request failed'} />
        : !keys.length ? <AwaitingTelemetry label="No credential records returned" detail="The backend returned no recognized credential rows. This view does not insert simulated records." />
        : <div className="space-y-2">{keys.map(key => <div key={`${key.id}-${key.name}`} className="rounded-xl border border-white/5 bg-white/[0.03] p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1"><div className="flex flex-wrap items-center gap-2"><span className="font-bold text-sm text-slate-100 break-words">{key.name}</span><Badge variant={key.status.toLowerCase() === 'active' ? 'success' : key.status.toLowerCase() === 'revoked' ? 'error' : 'secondary'}>{key.status}</Badge></div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-400"><span>ID: <b className="text-slate-300 break-all">{key.id}</b></span><span>Safe identifier: <b className="text-cyan-300">{key.masked}</b></span><span>Role/scope: <b className="text-slate-300">{key.role}</b></span></div>
            <div className="flex flex-wrap gap-x-4 text-slate-500"><span>Created: {key.createdAt}</span><span>Expires: {key.expiresAt}</span><span>Last used: {key.lastUsed}</span></div>
          </div>
          <Button size="sm" variant="danger" disabled={busy || key.id.startsWith('record-')} onClick={() => void revokeKey(key)} icon={<Trash2 className="w-3.5 h-3.5" />}>Revoke</Button>
        </div>)}</div>}
    </Card>
  </PageContainer>;
}
