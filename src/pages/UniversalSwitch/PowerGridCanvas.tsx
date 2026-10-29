import { useMemo } from 'react';
import { Braces, Database } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';

/** Backend payload view. No fabricated power grid, voltage, frequency or circuit state. */
export function PowerGridCanvas() {
  const query = useBackendQuery(['getOrganismHands'], () => api.getOrganismHands());
  const payload = (query.data as any)?.data ?? query.data ?? null;
  const records = useMemo(() => asList(payload, ['hands', 'switches', 'actuators', 'items', 'results']), [payload]);
  const pretty = useMemo(() => payload == null ? '' : JSON.stringify(payload, null, 2), [payload]);

  return <Card className="h-full justify-between">
    <div className="flex items-center justify-between gap-3 mb-3"><div className="flex items-center gap-2"><Database className="h-4 w-4 text-cyan-300"/><h2 className="text-sm font-bold font-mono text-white uppercase">Actuator / Switch Backend State</h2></div><Badge variant={query.isError ? 'danger' : query.isLoading ? 'warning' : records.length ? 'success' : 'secondary'}>{query.isError ? 'UNAVAILABLE' : query.isLoading ? 'LOADING' : records.length ? `${records.length} OBSERVED` : 'NO RECORDS'}</Badge></div>
    {query.isLoading ? <AwaitingTelemetry label="Loading actuator inventory" detail="GET /organism/hands"/> : query.isError ? <AwaitingTelemetry error={query.error?.message || 'Actuator inventory unavailable'}/> : records.length ? <div className="grid gap-2 sm:grid-cols-2">{records.map((record: any, index: number) => <article key={String(record?.id ?? record?.switch_id ?? record?.actuator_id ?? index)} className="rounded-xl border border-white/10 bg-black/20 p-3"><div className="flex items-start justify-between gap-2"><span className="break-all text-xs font-semibold text-slate-100">{String(record?.name ?? record?.label ?? record?.id ?? record?.switch_id ?? record?.actuator_id ?? `Record ${index + 1}`)}</span><Badge variant="secondary">{String(record?.status ?? record?.state ?? 'UNKNOWN')}</Badge></div><pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words text-[10px] leading-5 text-slate-400">{JSON.stringify(record, null, 2)}</pre></article>)}</div> : <AwaitingTelemetry label="No actuator or switch records emitted" detail="The backend did not return a recognized collection. No fictional voltage, load, frequency, or circuit state is displayed."/>}
    {payload != null && <details className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3"><summary className="flex cursor-pointer items-center gap-2 text-[11px] text-cyan-200"><Braces className="h-3.5 w-3.5"/>Inspect complete backend payload</summary><pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words text-[10px] leading-5 text-slate-400">{pretty}</pre></details>}
    <div className="mt-3 border-t border-slate-800 pt-2 text-[10px] font-mono text-slate-500">READ MODEL: GET /organism/hands · values are backend-reported only</div>
  </Card>;
}
