import { useMemo } from 'react';
import { Users, UserRound } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { StructuredRecord } from '../../components/ui/StructuredRecord';

/** The former component read the mind event stream as if it were a model registry. */
export function ModelPerformance() {
  const query = useBackendQuery(['ai-profiles', 'live'], () => api.getAIProfiles());
  const profiles = useMemo(() => asList(query.data, ['ai_profiles', 'profiles', 'personas', 'items', 'data']), [query.data]);
  return <Card className="h-full space-y-3">
    <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><Users className="h-4 w-4 text-violet-300"/><h3 className="text-sm font-bold font-mono text-white uppercase">Configured AI Profiles</h3></div><Badge variant={query.isError ? (profiles.length ? 'warning' : 'danger') : 'secondary'}>{query.isError ? (profiles.length ? 'STALE SNAPSHOT' : 'UNAVAILABLE') : profiles.length + ' PROFILES'}</Badge></div>
    <p className="text-[11px] leading-5 text-slate-400">Workspace-scoped agent profiles from the AI Profiles endpoint. Model latency, throughput, VRAM and training performance are not supplied by this contract.</p>
    {query.isLoading && !profiles.length ? <AwaitingTelemetry label="Loading workspace AI profiles"/> : query.isError && !profiles.length ? <AwaitingTelemetry error={query.error?.message || 'AI profile inventory unavailable'}/> : !profiles.length ? <AwaitingTelemetry label="No AI profiles reported" detail="Create or connect a workspace profile to populate this inventory."/> : <>{query.isError && <div className="text-[10px] text-amber-300">Refresh failed · retained profiles may be stale.</div>}<div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">{profiles.map((profile: any, index: number) => {
      const id = profile?.id ?? profile?.profile_id ?? profile?.name ?? index;
      const name = profile?.name ?? profile?.display_name ?? profile?.id ?? ('Profile ' + (index + 1));
      return <article key={String(id)} className="min-w-0 rounded-xl border border-white/10 bg-black/20 p-3">
        <div className="flex items-center gap-2"><UserRound className="h-4 w-4 shrink-0 text-cyan-300"/><span className="break-words text-xs font-semibold text-slate-100">{String(name)}</span></div>
        <div className="mt-2 flex flex-wrap gap-2"><Badge variant="secondary">{String(profile?.role ?? profile?.type ?? 'ROLE UNKNOWN')}</Badge><Badge variant="secondary">{String(profile?.status ?? profile?.state ?? 'STATUS UNKNOWN')}</Badge></div>
        <div className="mt-3"><StructuredRecord value={profile}/></div>
      </article>;
    })}</div></>}
  </Card>;
}
