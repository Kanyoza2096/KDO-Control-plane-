import { useMemo } from 'react';
import { Cpu, RefreshCw } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { AwaitingTelemetry, asList } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';

/** Projects only model records actually present in the authoritative mind payload. */
export function ModelPerformance() {
  const query = useBackendQuery(['getOrganismMind'], () => api.getOrganismMind());
  const triggerModelOptimization = useStore((state) => state.triggerModelOptimization);
  const payload = (query.data as any)?.data ?? query.data ?? null;
  const models = useMemo(() => asList(payload, ['models', 'model_registry', 'personas', 'items', 'results']), [payload]);

  return <Card className="h-full justify-between">
    <div className="flex items-center justify-between gap-3 mb-3"><div className="flex items-center gap-2"><Cpu className="h-4 w-4 text-violet-300"/><h3 className="text-sm font-bold font-mono text-white uppercase">Backend-Reported Models</h3></div><Badge variant="secondary">{models.length} RECORDS</Badge></div>
    {query.isLoading ? <AwaitingTelemetry label="Loading model registry"/> : query.isError ? <AwaitingTelemetry error={query.error?.message || 'Model registry unavailable'}/> : models.length === 0 ? <AwaitingTelemetry label="No model records returned" detail="GET /organism/mind did not emit a recognized model collection. Runtime, speed, VRAM and loss are not invented."/> : <div className="max-h-[340px] space-y-2 overflow-auto pr-1">{models.map((model: any, index: number) => {
      const id = model?.id ?? model?.model_id ?? model?.name;
      const label = model?.name ?? model?.label ?? model?.model_name ?? id ?? `Backend record ${index + 1}`;
      return <article key={String(id ?? index)} className="rounded-xl border border-white/10 bg-black/20 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><span className="break-all text-xs font-semibold text-slate-100">{String(label)}</span><Badge variant="secondary">{String(model?.status ?? model?.state ?? 'STATUS UNKNOWN')}</Badge></div>
        <pre className="mt-2 max-h-36 overflow-auto whitespace-pre-wrap break-words text-[10px] leading-5 text-slate-400">{JSON.stringify(model, null, 2)}</pre>
        {id != null && <div className="mt-2 flex justify-end"><Button size="sm" variant="ghost" onClick={() => void triggerModelOptimization(String(id))} leftIcon={<RefreshCw className="h-3 w-3"/>}>Request governed optimization</Button></div>}
      </article>;
    })}</div>}
    <div className="mt-3 border-t border-slate-800 pt-2 text-[10px] font-mono text-slate-500">Performance metrics appear only when the backend emits them.</div>
  </Card>;
}
