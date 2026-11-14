import { useMemo } from 'react';
import { AlertTriangle, Building2, RefreshCw } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { api } from '../../lib/apiClient';

function field(row: Record<string, unknown>, names: string[], fallback = '—') {
  for (const name of names) {
    const value = row[name];
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number') return String(value);
  }
  return fallback;
}

export function TenantsPage() {
  const { data, isLoading, isError, error, refetch } = useBackendQuery(['tenants', 'live'], () => api.getTenants(), { refetchInterval: 20_000 });
  const tenants = useMemo(() => asList(data, ['tenants', 'items', 'records', 'data']).map((raw: any, index: number) => {
    const row = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
    return {
      id: field(row, ['id', 'tenant_id', 'tenantId'], `record-${index + 1}`),
      name: field(row, ['name', 'display_name', 'label'], 'Unnamed tenant'),
      tier: field(row, ['tier', 'plan', 'billing_tier'], 'Not provided'),
      status: field(row, ['status', 'state', 'lifecycle_state'], 'UNKNOWN'),
      region: field(row, ['region', 'data_region', 'location'], 'Not provided'),
      quota: field(row, ['compute_quota', 'computeQuota', 'cpu_quota'], 'Not provided'),
      storage: field(row, ['storage_quota', 'storage', 'storage_limit'], 'Not provided'),
      seats: field(row, ['users', 'seats', 'member_count'], 'Not provided'),
    };
  }), [data]);

  return <PageContainer>
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div><h1 className="text-xl md:text-2xl font-bold text-slate-100 flex items-center gap-2 font-mono"><Building2 className="w-5 h-5 text-cyan-400" /> TENANT & ORGANIZATION INVENTORY</h1><p className="text-xs text-slate-400 font-mono mt-1">Backend-observed tenant records · quota and provisioning changes require a registered governed mutation contract</p></div>
      <div className="flex items-center gap-2"><Badge variant={isError ? (tenants.length ? 'warning' : 'error') : isLoading ? 'warning' : 'cyan'}>{isError ? (tenants.length ? 'STALE SNAPSHOT' : 'BACKEND ERROR') : isLoading ? 'SYNCING' : `${tenants.length} RECORDS`}</Badge><Button onClick={() => void refetch()} variant="outline" leftIcon={<RefreshCw className="w-4 h-4" />}>Refresh</Button></div>
    </div>

    <Card variant="glass" className="p-4"><div className="flex items-start gap-3"><AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5 shrink-0"/><div><h2 className="font-mono text-sm font-bold text-slate-200">Tenant mutation contract not registered</h2><p className="mt-1 text-sm text-slate-400">Provisioning and quota controls are intentionally withheld because no authoritative tenant-create or quota-update command is registered in the UI command contract. A toast-only button would not provision a tenant or change quotas.</p></div></div></Card>

    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs"><div className="flex items-center justify-between"><h2 className="font-bold uppercase tracking-wider text-slate-300">Observed tenant records</h2><span className="text-slate-500">Read model only</span></div>
      {isLoading && !tenants.length ? <AwaitingTelemetry label="Loading tenant records from backend…"/> : isError && !tenants.length ? <AwaitingTelemetry error={error?.message || 'Tenant endpoint request failed'}/> : !tenants.length ? <AwaitingTelemetry label="No tenant records returned" detail="No placeholder tenant cards are fabricated when the backend returns no rows."/> : <div>{isError && <div className="mb-3 rounded-lg border border-amber-400/20 bg-amber-400/5 p-2 text-[10px] text-amber-200">Refresh failed · last successful tenant records are retained and may be stale.</div>}<div className="grid grid-cols-1 md:grid-cols-2 gap-3">{tenants.map(tenant => <div key={`${tenant.id}-${tenant.name}`} className="rounded-xl border border-white/5 bg-white/[0.03] p-4 space-y-3"><div className="flex items-start justify-between gap-3"><div className="flex items-center gap-2 min-w-0"><Building2 className="w-4 h-4 text-cyan-400 shrink-0"/><span className="font-bold text-sm text-slate-100 break-words">{tenant.name}</span></div><Badge variant={tenant.status.toLowerCase() === 'active' ? 'success' : 'secondary'}>{tenant.status}</Badge></div><div className="grid grid-cols-2 gap-2 text-slate-400"><div className="rounded-lg bg-white/[0.03] p-2"><div className="text-slate-500">Tier / plan</div><div className="mt-1 text-slate-200">{tenant.tier}</div></div><div className="rounded-lg bg-white/[0.03] p-2"><div className="text-slate-500">Region</div><div className="mt-1 text-slate-200">{tenant.region}</div></div><div className="rounded-lg bg-white/[0.03] p-2"><div className="text-slate-500">Compute quota</div><div className="mt-1 text-slate-200">{tenant.quota}</div></div><div className="rounded-lg bg-white/[0.03] p-2"><div className="text-slate-500">Storage quota</div><div className="mt-1 text-slate-200">{tenant.storage}</div></div><div className="rounded-lg bg-white/[0.03] p-2"><div className="text-slate-500">Seats / users</div><div className="mt-1 text-slate-200">{tenant.seats}</div></div><div className="rounded-lg bg-white/[0.03] p-2"><div className="text-slate-500">Tenant ID</div><div className="mt-1 text-slate-200 break-all">{tenant.id}</div></div></div></div>)}</div></div>}
    </Card>
  </PageContainer>;
}
