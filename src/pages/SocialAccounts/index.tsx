import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { Share2, CheckCircle2, Plus, Globe, MessageSquare, Twitter, Linkedin, Github } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

interface Account {
  id: string;
  platform: string;
  handle: string;
  followers: string;
  status: 'connected' | 'auth_expired';
  lastSync: string;
}

export function SocialAccountsPage() {
  const { showToast } = useStore();
  const [accounts, setAccounts] = useState<Account[]>([]);

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['social', 'live']}
        fetcher={() => api.getIntegrations()}
        listKeys={['accounts','items','data','integrations']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Share2 className="w-5 h-5 text-cyan-400" />
            CONNECTED SOCIAL CHANNELS & OAUTH ACCOUNTS
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Cross-platform broadcast authorization, token refresh tokens, and channel audience metrics
          </p>
        </div>

        <Button onClick={() => showToast('OAuth account connection popup launched.')} variant="primary" icon={<Plus className="w-4 h-4" />}>
          Connect Channel
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
        {accounts.map((acc) => (
          <Card key={acc.id} variant="glass" className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-100">{acc.platform}</span>
              </div>
              <Badge variant={acc.status === 'connected' ? 'emerald' : 'amber'}>
                {acc.status.toUpperCase()}
              </Badge>
            </div>

            <div className="space-y-1 text-slate-400">
              <div className="text-cyan-300 font-semibold">{acc.handle}</div>
              <div className="text-[11px] text-slate-500">Audience: {acc.followers} · Last Sync: {acc.lastSync}</div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
              <Button size="sm" variant="secondary" onClick={() => showToast(`Syncing tokens for ${acc.handle}`)}>
                Sync Token
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}