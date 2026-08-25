import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { Blocks, CheckCircle2, XCircle, ArrowUpRight, Zap, RefreshCw, Key, ShieldCheck } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

interface Integration {
  id: string;
  name: string;
  category: string;
  description: string;
  connected: boolean;
  eventsToday: string;
  latency: string;
}

export function IntegrationsPage() {
  const { showToast } = useStore();
  const [integrations, setIntegrations] = useState<Integration[]>([]);

  const toggleConnect = (id: string) => {
    setIntegrations(integrations.map(int => {
      if (int.id === id) {
        const next = !int.connected;
        showToast(`${int.name} integration ${next ? 'connected' : 'disconnected'}.`);
        return { ...int, connected: next };
      }
      return int;
    }));
  };

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['integrations', 'live']}
        fetcher={() => api.getIntegrations()}
        listKeys={['integrations','items','data','services']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Blocks className="w-5 h-5 text-cyan-400" />
            INTEGRATIONS & WEBHOOK GATEWAYS
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Cloud connectors, OAuth bridges, third-party webhook relays, and event sync
          </p>
        </div>
        <Badge variant="cyan" size="md">
          {integrations.filter(i => i.connected).length} / {integrations.length} Active
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {integrations.map((item) => (
          <Card key={item.id} variant="glass" className="p-4 flex flex-col justify-between space-y-4 font-mono text-xs">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 text-cyan-400 border border-white/5 font-semibold">
                  {item.category}
                </span>
                <Badge variant={item.connected ? 'emerald' : 'secondary'}>
                  {item.connected ? 'CONNECTED' : 'DISCONNECTED'}
                </Badge>
              </div>

              <h2 className="font-bold text-sm text-slate-100">{item.name}</h2>
              <p className="text-slate-400 text-[11px] font-sans leading-relaxed">{item.description}</p>
            </div>

            <div className="pt-2 border-t border-white/5 space-y-2">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Events Today: <strong className="text-slate-200">{item.eventsToday}</strong></span>
                <span>Latency: <strong className="text-emerald-400">{item.latency}</strong></span>
              </div>

              <Button
                size="sm"
                variant={item.connected ? 'secondary' : 'primary'}
                className="w-full"
                onClick={() => toggleConnect(item.id)}
              >
                {item.connected ? 'Disconnect' : 'Connect Integration'}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}