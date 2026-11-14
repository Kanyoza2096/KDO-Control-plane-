import { useMemo } from 'react';
import { AlertTriangle, RefreshCw, ToggleRight } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { api } from '../../lib/apiClient';

function textField(row: Record<string, unknown>, fields: string[], fallback = '—') {
  for (const field of fields) {
    const value = row[field];
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number') return String(value);
  }
  return fallback;
}

export function FeaturesPage() {
  const { data, isLoading, isError, error, refetch } = useBackendQuery(['features', 'live'], () => api.getFeatures(), { refetchInterval: 20_000 });
  const rows = useMemo(() => asList(data, ['features', 'flags', 'items', 'records', 'data']).map((raw: any, index: number) => {
    const row = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
    const enabledValue = row.enabled ?? row.is_enabled ?? row.active;
    return {
      id: textField(row, ['id', 'feature_id', 'key', 'name'], `record-${index + 1}`),
      key: textField(row, ['key', 'name', 'flag', 'feature_key'], 'Unnamed feature'),
      description: textField(row, ['description', 'summary'], 'No description provided'),
      environment: textField(row, ['environment', 'env'], 'Not provided'),
      enabled: typeof enabledValue === 'boolean' ? enabledValue : typeof enabledValue === 'string' ? ['true', 'enabled', 'active', 'on'].includes(enabledValue.toLowerCase()) : null,
      rollout: textField(row, ['rollout_percentage', 'rolloutPercentage', 'percentage'], 'Not provided'),
      status: textField(row, ['status', 'state'], 'UNKNOWN'),
    };
  }), [data]);

  return <PageContainer>
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div><h1 className="text-xl md:text-2xl font-bold text-slate-100 flex items-center gap-2 font-mono"><ToggleRight className="w-5 h-5 text-cyan-400" /> FEATURE FLAGS & ROLLOUT INVENTORY</h1><p className="text-xs text-slate-400 font-mono mt-1">Backend-observed feature configuration · mutation controls remain unavailable until an authoritative command contract is registered</p></div>
      <div className="flex items-center gap-2"><Badge variant={isError ? (rows.length ? 'warning' : 'error') : isLoading ? 'warning' : 'cyan'}>{isError ? (rows.length ? 'STALE SNAPSHOT' : 'BACKEND ERROR') : isLoading ? 'SYNCING' : `${rows.length} RECORDS`}</Badge><Button onClick={() => void refetch()} variant="outline" leftIcon={<RefreshCw className="w-4 h-4" />}>Refresh</Button></div>
    </div>

    <Card variant="glass" className="p-4">
      <div className="flex items-start gap-3"><AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" /><div><h2 className="font-mono text-sm font-bold text-slate-200">Mutation contract not registered</h2><p className="mt-1 text-sm text-slate-400">This surface intentionally does not offer local Enable/Disable or Create Flag buttons. A UI-only toggle would not change runtime state and could falsely report success. Add a backend-governed feature mutation command, authorization policy, execution record, and read-after-write verification before enabling those controls.</p></div></div>
    </Card>

    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between"><h2 className="font-bold uppercase tracking-wider text-slate-300">Observed feature configuration</h2><span className="text-slate-500">Read model only</span></div>
      {isLoading && !rows.length ? <AwaitingTelemetry label="Loading feature configuration from backend…" />
        : isError && !rows.length ? <AwaitingTelemetry error={error?.message || 'Feature endpoint request failed'} />
        : !rows.length ? <AwaitingTelemetry label="No feature records returned" detail="No local/demo flags are inserted when the backend returns no rows." />
        : <div>{isError && <div className="mb-3 rounded-lg border border-amber-400/20 bg-amber-400/5 p-2 text-[10px] text-amber-200">Refresh failed · last successful feature configuration is retained and may be stale.</div>}<div className="grid gap-3 md:grid-cols-2">{rows.map(row => <div key={`${row.id}-${row.key}`} className="rounded-xl border border-white/5 bg-white/[0.03] p-3.5">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="font-bold text-sm text-cyan-300 break-words">{row.key}</span><Badge variant={row.enabled === true ? 'success' : row.enabled === false ? 'secondary' : 'warning'}>{row.enabled === true ? 'ENABLED' : row.enabled === false ? 'DISABLED' : row.status}</Badge></div><p className="mt-1 font-sans text-slate-400">{row.description}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-slate-500"><span>ID: <b className="text-slate-300 break-all">{row.id}</b></span><span>Environment: <b className="text-slate-300">{row.environment}</b></span><span>Rollout: <b className="text-slate-300">{row.rollout}{row.rollout === 'Not provided' ? '' : '%'}</b></span></div></div><Badge variant="outline">OBSERVED CONFIG</Badge></div>
        </div>)}</div></div>}
    </Card>
  </PageContainer>;
}
