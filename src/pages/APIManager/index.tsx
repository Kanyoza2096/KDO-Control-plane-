import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Copy, KeyRound, Plus, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react';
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
import { StructuredRecord } from '../../components/ui/StructuredRecord';

type ApiKeyRecord = {
  id: string;
  name: string;
  masked: string;
  status: string;
  role: string;
  createdAt: string;
  lastUsed: string;
  expiresAt: string;
  credentialPurpose: 'workspace_api' | 'service_integration' | 'website_connector' | 'engineering_worker';
  resourceConstraints: Record<string, unknown> | null;
};

function extractOneTimeToken(value: unknown, depth = 0): string | null {
  if (!value || typeof value !== 'object' || depth > 4) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.token === 'string' && record.token.trim()) return record.token.trim();
  for (const key of ['data', 'result', 'response', 'payload']) {
    const nested = extractOneTimeToken(record[key], depth + 1);
    if (nested) return nested;
  }
  return null;
}

function findEngineeringWorkerCredential(value: unknown, depth = 0): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || depth > 6) return null;
  const record = value as Record<string, unknown>;
  if (record.credential_purpose === 'engineering_worker' && typeof record.token === 'string' && record.token.trim()) {
    return record;
  }
  for (const key of ['data', 'result', 'response', 'payload']) {
    const nested = findEngineeringWorkerCredential(record[key], depth + 1);
    if (nested) return nested;
  }
  return null;
}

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
    credentialPurpose: (() => { const value = safeRow.credential_purpose ?? safeRow.credentialPurpose; return value === 'service_integration' || value === 'website_connector' || value === 'engineering_worker' ? value : 'workspace_api'; })(),
    resourceConstraints: (() => { const value = safeRow.resource_constraints ?? safeRow.resourceConstraints; return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null; })(),
  };
}

export function APIManagerPage() {
  const { showToast, workspaceId } = useStore();
  const queryClient = useQueryClient();
  const [newKeyName, setNewKeyName] = useState('');
  const [apiType, setApiType] = useState<'read' | 'read_write'>('read');
  const [expiresInDays, setExpiresInDays] = useState('30');
  const [oneTimeToken, setOneTimeToken] = useState<string | null>(null);
  const [workerToken, setWorkerToken] = useState<string | null>(null);
  const [workerKeyId, setWorkerKeyId] = useState<string | null>(null);
  const [workerExpiresAt, setWorkerExpiresAt] = useState<string | null>(null);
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
      setOneTimeToken(null);
      const result = await runGovernedCommand('api_key.generate', { label, workspace_id: workspaceId, scopes: apiType === 'read_write' ? ['read', 'write'] : ['read'], expires_in_days: expiresInDays === 'never' ? null : Number(expiresInDays) });
      if (!result.ok) throw new Error(result.message);
      const token = extractOneTimeToken(result.data);
      if (token) setOneTimeToken(token);
      setNewKeyName('');
      setApiType('read');
      setExpiresInDays('30');
      await refreshLedger();
      showToast('Governed generation command completed. Verify the refreshed backend ledger for the resulting record.');
    } catch (error: any) {
      showToast(`Credential generation failed: ${error?.message || 'backend error'}`);
    } finally { setBusy(false); }
  };

  const issueEngineeringWorkerCredential = async () => {
    if (!workspaceId) { showToast('No active workspace is bound; Engineering Worker credential issuance is blocked.'); return; }
    setBusy(true);
    try {
      setWorkerToken(null);
      setWorkerKeyId(null);
      setWorkerExpiresAt(null);
      // This deployment binds tenant_id to the active workspace. The scope is
      // deliberately not free-form so an owner cannot accidentally mint a
      // worker credential for a different tenant from this screen.
      const response = await api.issueEngineeringWorkerCredential({ tenant_id: workspaceId, expires_in_days: 90 });
      const credential = findEngineeringWorkerCredential(response);
      const keyId = credential && typeof credential.key_id === 'string' ? credential.key_id : '';
      const permissions = credential && Array.isArray(credential.permissions) ? credential.permissions : [];
      const constraintsValue = credential?.resource_constraints ?? credential?.resourceConstraints;
      const constraints = constraintsValue && typeof constraintsValue === 'object' && !Array.isArray(constraintsValue)
        ? constraintsValue as Record<string, unknown>
        : null;
      const allowedActions = constraints && Array.isArray(constraints.allowed_actions)
        ? constraints.allowed_actions
        : [];
      const constraintKeys = constraints ? Object.keys(constraints).sort() : [];
      const exactConstraints = constraintKeys.length === 2
        && constraintKeys[0] === 'allowed_actions'
        && constraintKeys[1] === 'tenant_id'
        && constraints?.tenant_id === workspaceId
        && allowedActions.length === 1
        && allowedActions[0] === 'execute_build';
      const validCredential = Boolean(
        credential
        && keyId
        && credential.workspace_id === workspaceId
        && credential.tenant_id === workspaceId
        && credential.credential_purpose === 'engineering_worker'
        && permissions.length === 1
        && permissions[0] === 'write'
        && exactConstraints
      );
      if (!validCredential || !credential || typeof credential.token !== 'string') {
        throw new Error('Backend did not confirm the exact Engineering Worker credential contract. No secret was displayed; check the authoritative ledger before retrying.');
      }
      setWorkerToken(credential.token);
      setWorkerKeyId(keyId);
      setWorkerExpiresAt(typeof credential.expires_at === 'string' ? credential.expires_at : null);
      await refreshLedger();
      showToast('Dedicated Engineering Worker credential issued. Copy it now and save it directly in Render secrets.');
    } catch (error: any) {
      showToast(`Engineering Worker credential issuance failed: ${error?.message || 'backend error'}`);
    } finally { setBusy(false); }
  };

  const copyEngineeringWorkerToken = async () => {
    if (!workerToken) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(workerToken);
      showToast('Engineering Worker token copied to clipboard.');
    } catch {
      const tokenInput = document.querySelector<HTMLInputElement>('[aria-label="New Engineering Worker token"]');
      tokenInput?.focus();
      tokenInput?.select();
      showToast('Clipboard access is unavailable; the Engineering Worker token is selected so you can copy it manually.');
    }
  };

  const copyOneTimeToken = async () => {
    if (!oneTimeToken) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(oneTimeToken);
      showToast('API token copied to clipboard.');
    } catch {
      const tokenInput = document.querySelector<HTMLInputElement>('[aria-label="New API token"]');
      tokenInput?.focus();
      tokenInput?.select();
      showToast('Clipboard access is unavailable; the token is selected so you can copy it manually.');
    }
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
        <p className="text-xs text-slate-400 font-mono mt-1">Governed credential lifecycle · backend ledger is authoritative · new secrets are shown once only</p>
      </div>
      <Badge variant={isError ? (keys.length ? 'warning' : 'error') : isLoading ? 'warning' : 'cyan'}>{isError ? (keys.length ? 'STALE SNAPSHOT' : 'LEDGER ERROR') : isLoading ? 'SYNCING' : `${keys.length} LEDGER RECORDS`}</Badge>
    </div>

    <Card variant="glass" className="p-4 space-y-4 font-mono text-xs">
      <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-amber-200">
        <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
        <div><div className="font-bold">Privileged operation</div><p className="mt-1 text-slate-400">Generation and revocation pass through the governed command gateway. Server-side authorization remains authoritative. A completed command is not, by itself, proof that the ledger has reached the requested state.</p></div>
      </div>
      <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3 space-y-2">
        <div className="font-bold text-slate-100">Credential purpose contract</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="rounded-lg bg-slate-950/50 p-2"><div className="text-cyan-300 font-semibold">Workspace API</div><div className="mt-1 text-slate-400">Current governed issuance flow</div><Badge variant="success">Available</Badge></div>
          <div className="rounded-lg bg-slate-950/50 p-2"><div className="text-slate-200 font-semibold">Service integration</div><div className="mt-1 text-slate-400">Requires purpose-specific authorization and resource policy</div><Badge variant="warning">Not enabled</Badge></div>
          <div className="rounded-lg bg-slate-950/50 p-2"><div className="text-cyan-300 font-semibold">Website connector</div><div className="mt-1 text-slate-400">Dedicated issuance for a registered integration, restricted to its event ingress</div><Badge variant="success">Available</Badge></div>
        </div>
        <p className="text-slate-500">This screen issues Workspace API credentials. Website connector credentials are issued from Plugins / Integrations only after an integration is registered. Service integration remains disabled until its dedicated authorization and resource policy are implemented.</p>
      </div>
      <div className="space-y-3 border-b border-white/5 pb-4">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_180px] gap-2">
          <input aria-label="Credential label" placeholder="Credential label (e.g. KDO_TEST_AUTOMATION)" value={newKeyName} onChange={e => setNewKeyName(e.target.value)} maxLength={64} className="min-w-0 rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200 outline-none focus:border-cyan-500/60" />
          <label className="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-300"><span className="text-slate-500">API type</span><select aria-label="API type" value={apiType} onChange={e => setApiType(e.target.value as 'read' | 'read_write')} className="mt-0.5 w-full bg-transparent font-semibold text-slate-100 outline-none"><option value="read">Read-only API token</option><option value="read_write">Read / write API token</option></select></label>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-slate-950/50 p-3 text-slate-400"><div>Granted scopes</div><div className="mt-2 font-semibold text-slate-100">{apiType === 'read_write' ? 'read + write' : 'read'}</div><p className="mt-2 text-slate-500">Choose the narrowest access level required by the integration.</p></div>
          <label className="rounded-xl border border-white/10 bg-slate-950/50 p-3 text-slate-400">
            <span>Expiration</span>
            <select value={expiresInDays} onChange={e => setExpiresInDays(e.target.value)} className="mt-2 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-slate-200">
              <option value="7">7 days</option>
              <option value="30">30 days (recommended)</option>
              <option value="90">90 days</option>
              <option value="180">180 days</option>
              <option value="365">365 days</option>
              <option value="never">Never expires</option>
            </select>
            <span className="mt-2 block text-slate-500">Never-expiring tokens remain active until revoked. Store them securely and rotate when exposure is suspected.</span>
          </label>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button onClick={() => void generateKey()} disabled={busy || !workspaceId || !newKeyName.trim()} loading={busy} variant="primary" icon={<Plus className="w-4 h-4" />}>Request generation</Button>
          <Button onClick={() => void refreshLedger()} disabled={busy} variant="outline" leftIcon={<RefreshCw className="w-4 h-4" />}>Refresh ledger</Button>
        </div>
      </div>
      {oneTimeToken && <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3" role="status">
        <div className="font-bold text-emerald-300">Token created — copy it now</div>
        <p className="text-slate-400">This plaintext is shown only once. It will not appear in the ledger or be recoverable after you leave this view.</p>
        <div className="flex flex-col sm:flex-row gap-2"><input aria-label="New API token" readOnly value={oneTimeToken} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-slate-100" /><Button variant="primary" onClick={() => void copyOneTimeToken()} icon={<Copy className="w-4 h-4" />}>Copy token</Button></div>
        <button type="button" onClick={() => setOneTimeToken(null)} className="text-xs text-slate-400 underline">Hide token</button>
      </div>}
      {!oneTimeToken && !busy && <p className="text-slate-500">The generated secret will appear here once, after the backend confirms creation.</p>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-slate-400">
        <div className="rounded-lg bg-white/[0.03] p-3"><div className="text-slate-500">Workspace scope</div><div className="mt-1 break-all text-slate-200">{workspaceId || 'UNBOUND — generation disabled'}</div></div>
        <div className="rounded-lg bg-white/[0.03] p-3"><div className="text-slate-500">Ledger refresh</div><div className="mt-1 text-slate-200">{dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleString() : 'Not yet observed'}</div></div>
        <div className="rounded-lg bg-white/[0.03] p-3"><div className="text-slate-500">Mutation contract</div><div className="mt-1 text-slate-200">Governed command gateway</div></div>
      </div>
    </Card>

    <Card variant="glass" className="p-4 space-y-4 font-mono text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-bold uppercase tracking-wider text-slate-100">Engineering Worker Credential</h2>
          <p className="mt-1 text-slate-400">Dedicated purpose-bound issuance · separate from Workspace API tokens</p>
        </div>
        <Badge variant="warning">Privileged · 90-day expiry</Badge>
      </div>
      <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-slate-300">
        Human workspace-administrator authorization is checked by the backend. The credential is write-only and restricted to the single <b className="text-amber-200">execute_build</b> action. Issuance is audited and the plaintext secret is returned only once.
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="rounded-lg bg-white/[0.03] p-3">
          <div className="text-slate-500">Workspace binding</div>
          <div className="mt-1 break-all text-slate-100">{workspaceId || 'UNBOUND — issuance disabled'}</div>
        </div>
        <div className="rounded-lg bg-white/[0.03] p-3">
          <div className="text-slate-500">Tenant constraint</div>
          <div className="mt-1 break-all text-slate-100">{workspaceId || 'UNBOUND — issuance disabled'}</div>
          <p className="mt-1 text-slate-500">Bound to the active workspace for this worker deployment.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 text-slate-300">
        <Badge variant="cyan">Purpose: engineering_worker</Badge>
        <Badge variant="secondary">Permission: write only</Badge>
        <Badge variant="secondary">Action: execute_build only</Badge>
      </div>
      <Button onClick={() => void issueEngineeringWorkerCredential()} disabled={busy || !workspaceId} loading={busy} variant="primary" icon={<KeyRound className="w-4 h-4" />}>Issue Engineering Worker credential</Button>
      {workerToken && <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3" role="status">
        <div className="font-bold text-emerald-300">Engineering Worker credential created — copy it now</div>
        <p className="text-slate-400">This plaintext is shown only once. Save it directly in Render Environment as <b>KDO_ENGINEERING_WORKER_API_TOKEN</b>. Save the credential ID below as <b>KDO_ENGINEERING_WORKER_ACTOR_ID</b>. Do not paste the token into chat.</p>
        <div className="flex flex-col sm:flex-row gap-2"><input aria-label="New Engineering Worker token" readOnly value={workerToken} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-slate-100" /><Button variant="primary" onClick={() => void copyEngineeringWorkerToken()} icon={<Copy className="w-4 h-4" />}>Copy worker token</Button></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-400">
          <div className="rounded-lg bg-white/[0.03] p-2"><div className="text-slate-500">Credential ID</div><div className="mt-1 break-all text-slate-100">{workerKeyId}</div></div>
          <div className="rounded-lg bg-white/[0.03] p-2"><div className="text-slate-500">Expires</div><div className="mt-1 break-all text-slate-100">{workerExpiresAt || 'Backend did not return expiry metadata'}</div></div>
        </div>
        <button type="button" onClick={() => setWorkerToken(null)} className="text-xs text-slate-400 underline">Hide worker token</button>
      </div>}
    </Card>

    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between"><h2 className="font-bold uppercase tracking-wider text-slate-300">Authoritative credential ledger</h2><span className="text-slate-500">No optimistic mutations</span></div>
      {isLoading && !keys.length ? <AwaitingTelemetry label="Loading credentials from backend…" />
        : isError && !keys.length ? <AwaitingTelemetry error={error?.message || 'Credential ledger request failed'} />
        : !keys.length ? <AwaitingTelemetry label="No credential records returned" detail="The backend returned no recognized credential rows. This view does not insert simulated records." />
        : <div>{isError && <div role="status" className="mb-3 rounded-lg border border-amber-400/20 bg-amber-400/5 p-2 text-[10px] text-amber-200">Refresh failed · the last successful credential ledger is retained. Revocation is disabled until a fresh read succeeds.</div>}<div className="space-y-2">{keys.map(key => <div key={`${key.id}-${key.name}`} className="rounded-xl border border-white/5 bg-white/[0.03] p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1"><div className="flex flex-wrap items-center gap-2"><span className="font-bold text-sm text-slate-100 break-words">{key.name}</span><Badge variant={key.status.toLowerCase() === 'active' ? 'success' : key.status.toLowerCase() === 'revoked' ? 'error' : 'secondary'}>{key.status}</Badge><Badge variant={key.credentialPurpose === 'workspace_api' ? 'cyan' : 'warning'}>{key.credentialPurpose === 'engineering_worker' ? 'Engineering Worker' : key.credentialPurpose === 'website_connector' ? 'Website connector' : key.credentialPurpose === 'service_integration' ? 'Service integration' : 'Workspace API'}</Badge></div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-400"><span>ID: <b className="text-slate-300 break-all">{key.id}</b></span><span>Safe identifier: <b className="text-cyan-300">{key.masked}</b></span><span>Role/scope: <b className="text-slate-300">{key.role}</b></span></div>
            <div className="flex flex-wrap gap-x-4 text-slate-500"><span>Created: {key.createdAt}</span><span>Expires: {key.expiresAt}</span><span>Last used: {key.lastUsed}</span></div>
            {key.resourceConstraints && Object.keys(key.resourceConstraints).length > 0 && <div className="mt-2"><div className="mb-1 text-[9px] uppercase tracking-wider text-slate-500">Resource constraints</div><StructuredRecord value={key.resourceConstraints}/></div>}
          </div>
          <Button size="sm" variant="danger" disabled={busy || isError || key.id.startsWith('record-')} onClick={() => void revokeKey(key)} icon={<Trash2 className="w-3.5 h-3.5" />}>Revoke</Button>
        </div>)}</div></div>}
    </Card>
  </PageContainer>;
}
