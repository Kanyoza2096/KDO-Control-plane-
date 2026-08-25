import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { ShoppingBag, Star, Download, ShieldCheck, Sparkles, Check } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

interface Plugin {
  id: string;
  name: string;
  author: string;
  category: string;
  downloads: string;
  rating: number;
  description: string;
  installed: boolean;
}

export function MarketplacePage() {
  const { showToast } = useStore();
  const [plugins, setPlugins] = useState<Plugin[]>([]);

  const toggleInstall = (id: string) => {
    setPlugins(plugins.map(p => {
      if (p.id === id) {
        const next = !p.installed;
        showToast(`${p.name} ${next ? 'installed successfully' : 'uninstalled'}.`);
        return { ...p, installed: next };
      }
      return p;
    }));
  };

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['plugins', 'live']}
        fetcher={() => api.getPlugins()}
        listKeys={['plugins','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <ShoppingBag className="w-5 h-5 text-cyan-400" />
            EXTENSIONS MARKETPLACE & AGENT SKILLS
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Verified WASM modules, neural kernels, hardware connectors, and ecosystem integrations
          </p>
        </div>
        <Badge variant="cyan" size="md">
          Certified Ecosystem
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {plugins.map((plugin) => (
          <Card key={plugin.id} variant="glass" className="p-4 flex flex-col justify-between space-y-4 font-mono text-xs">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 text-cyan-400 border border-white/5 font-semibold">
                  {plugin.category}
                </span>
                <div className="flex items-center gap-1 text-amber-400 text-[11px]">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span>{plugin.rating}</span>
                </div>
              </div>

              <h2 className="font-bold text-sm text-slate-100">{plugin.name}</h2>
              <span className="text-[11px] text-slate-500 block">by {plugin.author} · {plugin.downloads} downloads</span>
              <p className="text-slate-400 text-[11px] font-sans leading-relaxed pt-1">{plugin.description}</p>
            </div>

            <div className="pt-3 border-t border-white/5">
              <Button
                size="sm"
                variant={plugin.installed ? 'secondary' : 'primary'}
                className="w-full"
                onClick={() => toggleInstall(plugin.id)}
                icon={plugin.installed ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Download className="w-3.5 h-3.5" />}
              >
                {plugin.installed ? 'Installed' : 'Install Module'}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}