import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { Share2, Plus, X } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';

const PLATFORMS = ['twitter', 'facebook', 'linkedin', 'instagram', 'telegram', 'whatsapp'] as const;

/**
 * Channel registration against real backend.
 * Full browser OAuth is not implemented here — operators paste credentials
 * the backend expects per platform (twitter: client_id/secret, etc.).
 */
export function SocialAccountsPage() {
  const { showToast, workspaceId } = useStore();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [platform, setPlatform] = useState<string>('twitter');
  const [handle, setHandle] = useState('');
  // Twitter-shaped
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  // Generic / other platforms
  const [token, setToken] = useState('');
  const [pageId, setPageId] = useState('');
  const [busy, setBusy] = useState(false);
  const [healthBusy, setHealthBusy] = useState<string | null>(null);
  const [providerMsg, setProviderMsg] = useState<string>('');
  const [providerState, setProviderState] = useState<'unknown' | 'ready' | 'not_ready'>('unknown');

  const handleConnect = async () => {
    if (!workspaceId) {
      showToast('No workspace selected — open Workspaces and activate one');
      return;
    }
    setBusy(true);
    try {
      const body: Record<string, unknown> = {
        platform,
        handle: handle.trim() || undefined,
        display_name: handle.trim() || platform,
      };

      if (platform === 'twitter') {
        if (clientId.trim()) body.client_id = clientId.trim();
        if (clientSecret.trim()) body.client_secret = clientSecret.trim();
      } else if (platform === 'telegram') {
        if (token.trim()) body.bot_token = token.trim();
      } else if (platform === 'facebook' || platform === 'instagram') {
        if (pageId.trim()) body.page_id = pageId.trim();
        if (token.trim()) body.page_access_token = token.trim();
      } else if (platform === 'linkedin') {
        if (token.trim()) body.access_token = token.trim();
        if (pageId.trim()) body.person_urn = pageId.trim();
      } else if (token.trim()) {
        body.access_token = token.trim();
      }

      const result = await runGovernedCommand('social_account.create', { ...(body as { platform: string }), workspace_id: workspaceId });
      if (!result.ok) throw new Error(result.message);
      showToast(`Channel registered: ${platform}`);
      setHandle('');
      setClientId('');
      setClientSecret('');
      setToken('');
      setPageId('');
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['social', 'live', workspaceId] });
    } catch (err: any) {
      showToast(`FAILED connect: ${err?.message || 'backend error'}`);
    } finally {
      setBusy(false);
    }
  };

  const runHealth = async (accountId: string) => {
    setHealthBusy(accountId);
    try {
      const result = await runGovernedCommand('social_account.health_check', { account_id: accountId });
      if (!result.ok) throw new Error(result.message);
      showToast(`Health check requested for ${accountId}`);
      await queryClient.invalidateQueries({ queryKey: ['social', 'live', workspaceId] });
    } catch (err: any) {
      showToast(`Health check failed: ${err?.message || 'error'}`);
    } finally {
      setHealthBusy(null);
    }
  };

  return (
    <PageContainer>
      <LiveResourceList
        queryKey={['social', 'live', workspaceId]}
        fetcher={() => api.getSocialAccounts()}
        listKeys={['social_accounts', 'accounts', 'items', 'data']}
        title="Backend social accounts"
        columns={['Account', 'Actions']}
        emptyHint="No social accounts — register a channel below (credentials stored server-side)"
        renderRow={(item: any, idx: number) => {
          const id = String(item.id || item.account_id || idx);
          return (
            <tr key={id} className="border-b border-slate-900/80 text-slate-300">
              <td className="px-4 py-2">
                <div className="text-slate-200">{item.platform || item.name || 'account'}</div>
                <div className="text-[10px] text-slate-600 font-mono">{item.handle || item.display_name || id}</div>
              </td>
              <td className="px-4 py-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={healthBusy === id}
                  onClick={() => void runHealth(id)}
                >
                  {healthBusy === id ? '…' : 'Health check'}
                </Button>
              </td>
            </tr>
          );
        }}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Share2 className="w-5 h-5 text-cyan-400" />
            CONNECTED SOCIAL CHANNELS
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Backend registration (not browser OAuth). X/Twitter uses client_id + client_secret fields.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={async () => {
              try {
                const res: any = await api.getTwitterProviderStatus();
                const ready = res?.available === true || res?.provider_ready === true || res?.data?.provider_ready === true;
                const unknown = res?.status === 'unknown' || res?.available == null;
                const msg = res?.message || res?.data?.message || (unknown ? 'Provider status could not be verified.' : ready ? 'Backend reports the X/Twitter provider as connected.' : 'Backend reports the X/Twitter provider is not connected.');
                setProviderState(unknown ? 'unknown' : ready ? 'ready' : 'not_ready');
                setProviderMsg(String(msg));
                showToast(unknown ? 'X/Twitter provider status unknown' : ready ? 'X/Twitter provider ready' : 'X/Twitter provider not connected');
              } catch (err: any) {
                setProviderState('unknown');
                setProviderMsg(err?.message || 'Provider status could not be verified.');
                showToast(`Provider status unavailable: ${err?.message || 'error'}`);
              }
            }}
          >
            Check X provider
          </Button>
          <Button onClick={() => setOpen((v) => !v)} variant="primary" icon={<Plus className="w-4 h-4" />}>
            Connect Channel
          </Button>
        </div>
      </div>

      {providerMsg && (
        <Card variant="glass" className={`p-3 font-mono text-[11px] ${providerState === 'ready' ? 'text-emerald-300' : providerState === 'not_ready' ? 'text-amber-300' : 'text-slate-400'}`} role="status" aria-live="polite">
          <div className="mb-1 font-bold">Provider state: {providerState === 'ready' ? 'READY' : providerState === 'not_ready' ? 'NOT CONNECTED' : 'UNKNOWN'}</div>
          {providerMsg}
        </Card>
      )}

      {open && (
        <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <span className="text-slate-200 font-bold">Register channel</span>
            <button type="button" onClick={() => setOpen(false)} className="text-slate-500 hover:text-white" aria-label="Close">
              <X className="w-4 h-4" />
            </button>
          </div>
          <label className="block text-slate-400">
            Platform *
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200"
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-slate-400">
            Handle / display
            <input
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200"
              placeholder="@brand"
            />
          </label>

          {platform === 'twitter' ? (
            <>
              <label className="block text-slate-400">
                X/Twitter client_id
                <input
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200"
                  autoComplete="off"
                />
              </label>
              <label className="block text-slate-400">
                X/Twitter client_secret
                <input
                  type="password"
                  value={clientSecret}
                  onChange={(e) => setClientSecret(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200"
                  autoComplete="off"
                />
              </label>
            </>
          ) : (
            <>
              {(platform === 'facebook' || platform === 'instagram' || platform === 'linkedin') && (
                <label className="block text-slate-400">
                  {platform === 'linkedin' ? 'Person URN' : 'Page ID'}
                  <input
                    value={pageId}
                    onChange={(e) => setPageId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200"
                  />
                </label>
              )}
              <label className="block text-slate-400">
                {platform === 'telegram' ? 'Bot token' : 'Access / page token'}
                <input
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200"
                  autoComplete="off"
                />
              </label>
            </>
          )}

          <Button onClick={() => void handleConnect()} variant="primary" disabled={busy} className="w-full">
            {busy ? 'Registering…' : 'Register on backend'}
          </Button>
        </Card>
      )}
    </PageContainer>
  );
}
