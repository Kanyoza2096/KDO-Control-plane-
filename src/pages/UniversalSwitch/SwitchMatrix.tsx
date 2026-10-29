import { useMemo } from 'react';
import { Power, RefreshCw } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';

/** Lists actual backend records; mutations still pass through governed command dispatch. */
export function SwitchMatrix() {
  const query = useBackendQuery(['getOrganismHands'], () => api.getOrganismHands());
  const toggleSwitch = useStore((state) => state.toggleSwitch);
  const payload = (query.data as any)?.data ?? query.data ?? null;
  const rows = useMemo(() => asList(payload, ['hands', 'switches', 'actuators', 'items', 'results']), [payload]);

  return <Card className="h-full justify-between">
    <div className="flex items-center justify-between gap-3 mb-3"><div className="flex items-center gap-2"><Power className="h-4 w-4 text-cyan-300"/><h3 className="text-sm font-bold font-mono text-white uppercase">Backend Actuator Records</h3></div><Badge variant="secondary">{rows.length} RECORDS</Badge></div>
    {query.isLoading ? <AwaitingTelemetry label="Loading backend records"/> : query.isError ? <AwaitingTelemetry error={query.error?.message || 'Actuator endpoint unavailable'}/> : rows.length === 0 ? <AwaitingTelemetry label="No controllable records reported" detail="No command buttons are generated without a backend record identifier. This avoids fake controls."/> : <div className="max-h-[360px] space-y-2 overflow-auto pr-1">{rows.map((row: any, index: number) => {
      const id = row?.switch_id ?? row?.actuator_id ?? row?.id;
      const label = row?.name ?? row?.label ?? id ?? `Record ${index + 1}`;
      const state = row?.state ?? row?.status ?? 'unknown';
      return <article key={String(id ?? index)} className="rounded-xl border border-white/10 bg-black/20 p-3"><div className="flex items-center justify-between gap-2"><span className="break-all text-xs font-semibold text-slate-100">{String(label)}</span><Badge variant="secondary">{String(state)}</Badge></div><pre className="mt-2 max-h-32 overflow-auto whitespace-pre-wrap break-words text-[10px] leading-5 text-slate-400">{JSON.stringify(row, null, 2)}</pre>{id != null && <div className="mt-2 flex justify-end"><Button size="sm" variant="outline" onClick={() => void toggleSwitch(String(id))} leftIcon={<RefreshCw className="h-3 w-3"/>}>Request governed toggle</Button></div>}</article>;
    })}</div>}
    <div className="mt-3 border-t border-slate-800 pt-2 text-[10px] font-mono text-slate-500">All changes are routed through the governed command boundary.</div>
  </Card>;
}
