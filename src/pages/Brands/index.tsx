import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { Tag, Plus, Globe, Palette, Sparkles, CheckCircle2 } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

interface Brand {
  id: string;
  name: string;
  domain: string;
  themeColor: string;
  voiceTone: string;
  postsCount: number;
}

export function BrandsPage() {
  const { showToast } = useStore();
  const [brands] = useState<Brand[]>([]); // pure projector — no local seed data

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['brands', 'live']}
        fetcher={() => api.getBrands()}
        listKeys={['brands','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Tag className="w-5 h-5 text-cyan-400" />
            BRAND IDENTITIES & VOICE GUIDELINES
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Multi-brand style guides, tone-of-voice embeddings, and visual identity tokens
          </p>
        </div>

        <Button onClick={() => showToast('Create Brand profile wizard opened.')} variant="primary" icon={<Plus className="w-4 h-4" />}>
          New Brand Identity
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
        {brands.map((b) => (
          <Card key={b.id} variant="glass" className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div style={{ backgroundColor: b.themeColor }} className="w-3.5 h-3.5 rounded-full shadow-[0_0_10px_currentColor]" />
                <span className="font-bold text-sm text-slate-100">{b.name}</span>
              </div>
              <Badge variant="cyan">{b.postsCount} Posts</Badge>
            </div>

            <div className="space-y-2 text-slate-400 pt-1">
              <div className="flex justify-between py-1 border-b border-white/5">
                <span>Domain</span>
                <span className="text-slate-200">{b.domain}</span>
              </div>
              <div className="py-1 border-b border-white/5">
                <span className="block text-slate-500 text-[10px] mb-0.5">TONE OF VOICE</span>
                <span className="text-cyan-300 font-sans text-xs">{b.voiceTone}</span>
              </div>
            </div>

            <div className="pt-2">
              <Button size="sm" variant="secondary" className="w-full" onClick={() => showToast(`Editing brand identity for ${b.name}`)}>
                Configure Brand
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}