import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { UserCheck, Sparkles, Sliders, Plus, Brain } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

interface AIProfile {
  id: string;
  name: string;
  role: string;
  baseModel: string;
  systemPromptSummary: string;
  toolsEnabled: number;
}

export function AIProfilesPage() {
  const { showToast } = useStore();
  const [profiles] = useState<AIProfile[]>([]);

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['persona', 'live']}
        fetcher={() => api.getPersona()}
        listKeys={['personas','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <UserCheck className="w-5 h-5 text-cyan-400" />
            AI AGENT PERSONAS & PROFILES
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            System prompts, tool permissions, domain expertise boundaries, and reasoning profiles
          </p>
        </div>

        <Button onClick={() => showToast('Persona creation flow opened.')} variant="primary" icon={<Plus className="w-4 h-4" />}>
          Create Persona
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
        {profiles.map((p) => (
          <Card key={p.id} variant="glass" className="p-4 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 text-cyan-400 border border-white/5 font-semibold">
                  {p.role}
                </span>
                <Badge variant="cyan">{p.toolsEnabled} Tools</Badge>
              </div>

              <h2 className="font-bold text-sm text-slate-100">{p.name}</h2>
              <span className="text-[11px] text-slate-400 block font-mono">Model: {p.baseModel}</span>
              <p className="text-slate-300 text-[11px] font-sans leading-relaxed pt-1">{p.systemPromptSummary}</p>
            </div>

            <div className="pt-2 border-t border-white/5">
              <Button size="sm" variant="secondary" className="w-full" onClick={() => showToast(`Configuring ${p.name}`)}>
                Edit System Prompts
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}