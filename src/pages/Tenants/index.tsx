import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { Building2, Plus, Users, Database, Cpu, Globe, CheckCircle2 } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

interface Tenant {
  id: string;
  name: string;
  tier: 'ENTERPRISE' | 'PRO' | 'DEVELOPER';
  users: number;
  computeQuota: string;
  storage: string;
  status: 'active' | 'suspended';
  region: string;
}

export function TenantsPage() {
  const { showToast } = useStore();
  const [tenants] = useState<Tenant[]>([]);

  return (
    <PageContainer>
      <div className="elite-specialist-page elite-tenants-page">

      <LiveResourceList
        queryKey={['tenants', 'live']}
        fetcher={() => api.getTenants()}
        listKeys={['tenants','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Building2 className="w-5 h-5 text-cyan-400" />
            MULTI-TENANT ORG MANAGEMENT & QUOTA ALLOCATIONS
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Isolated tenant boundaries, compute compute slicing, quota management, and billing tiers
          </p>
        </div>

        <Button onClick={() => showToast('Tenant provisioning is not exposed by the backend contract yet.')} variant="primary" icon={<Plus className="w-4 h-4" />}>
          Provision Tenant
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
        {tenants.map((t) => (
          <Card key={t.id} variant="glass" className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-cyan-400" />
                <span className="font-bold text-sm text-slate-100">{t.name}</span>
              </div>
              <Badge variant={t.tier === 'ENTERPRISE' ? 'purple' : t.tier === 'PRO' ? 'cyan' : 'secondary'}>
                {t.tier}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-2 text-slate-400 pt-1">
              <div className="p-2 rounded-lg bg-white/5 border border-white/5">
                <span className="text-[10px] text-slate-500 block">COMPUTE QUOTA</span>
                <span className="text-slate-200 font-semibold">{t.computeQuota}</span>
              </div>
              <div className="p-2 rounded-lg bg-white/5 border border-white/5">
                <span className="text-[10px] text-slate-500 block">DEDICATED STORAGE</span>
                <span className="text-slate-200 font-semibold">{t.storage}</span>
              </div>
              <div className="p-2 rounded-lg bg-white/5 border border-white/5">
                <span className="text-[10px] text-slate-500 block">SEATS / USERS</span>
                <span className="text-slate-200 font-semibold">{t.users} Members</span>
              </div>
              <div className="p-2 rounded-lg bg-white/5 border border-white/5">
                <span className="text-[10px] text-slate-500 block">DATA REGION</span>
                <span className="text-cyan-300 font-semibold">{t.region}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
              <Button size="sm" variant="secondary" onClick={() => showToast(`Opening settings for ${t.name}`)}>
                Manage Quotas
              </Button>
            </div>
          </Card>
        ))}
      </div>
      </div>
    </PageContainer>
  );
}