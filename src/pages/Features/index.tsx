import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { ToggleRight, CheckCircle2, AlertCircle, Plus, Sparkles } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

interface FeatureFlag {
  id: string;
  key: string;
  description: string;
  rolloutPercentage: number;
  enabled: boolean;
  environment: string;
}

export function FeaturesPage() {
  const { showToast } = useStore();
  const [flags, setFlags] = useState<FeatureFlag[]>([]);

  const toggleFlag = (id: string) => {
    setFlags(flags.map(f => {
      if (f.id === id) {
        const next = !f.enabled;
        showToast(`Feature flag "${f.key}" ${next ? 'enabled' : 'disabled'}.`);
        return { ...f, enabled: next };
      }
      return f;
    }));
  };

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['features', 'live']}
        fetcher={() => api.getFeatures()}
        listKeys={['features','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <ToggleRight className="w-5 h-5 text-cyan-400" />
            FEATURE FLAGS & CANARY ROLLOUTS
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Dynamic runtime toggles, canary percentage traffic splitting, and kill-switches
          </p>
        </div>

        <Button onClick={() => showToast('Feature-flag creation is not exposed by the backend contract yet.')} variant="primary" icon={<Plus className="w-4 h-4" />}>
          Create Flag
        </Button>
      </div>

      <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Runtime Feature Toggles ({flags.length})
        </h2>

        <div className="space-y-3">
          {flags.map((flag) => (
            <div
              key={flag.id}
              className="p-3.5 rounded-xl bg-white/5 border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-white/10 transition-colors"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-cyan-300">{flag.key}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-white/5">
                    {flag.environment}
                  </span>
                </div>
                <p className="text-slate-400 text-[11px] font-sans">{flag.description}</p>
                <div className="text-[10px] text-slate-500">Rollout: {flag.rolloutPercentage}% Traffic</div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <Badge variant={flag.enabled ? 'emerald' : 'secondary'}>
                  {flag.enabled ? 'ACTIVE' : 'DISABLED'}
                </Badge>
                <Button
                  size="sm"
                  variant={flag.enabled ? 'danger' : 'primary'}
                  onClick={() => toggleFlag(flag.id)}
                >
                  {flag.enabled ? 'Disable' : 'Enable'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </PageContainer>
  );
}