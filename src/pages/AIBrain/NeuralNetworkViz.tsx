import { useMemo } from 'react';
import { Braces, Cpu } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';

/** Displays the actual organism/mind response; never invents model layers or architecture. */
export function NeuralNetworkViz() {
  const query = useBackendQuery(['getOrganismMind'], () => api.getOrganismMind());
  const payload = (query.data as any)?.data ?? query.data ?? null;
  const pretty = useMemo(() => payload == null ? '' : JSON.stringify(payload, null, 2), [payload]);

  return <Card className="h-full justify-between">
    <div className="flex items-center justify-between gap-3 mb-3">
      <div className="flex items-center gap-2"><Cpu className="h-4 w-4 text-violet-300"/><h2 className="text-sm font-bold font-mono text-white uppercase">Backend Mind / Model Payload</h2></div>
      <Badge variant={query.isError ? 'danger' : query.isLoading ? 'warning' : payload == null ? 'secondary' : 'success'}>{query.isError ? 'UNAVAILABLE' : query.isLoading ? 'LOADING' : payload == null ? 'NO PAYLOAD' : 'OBSERVED'}</Badge>
    </div>
    {query.isLoading ? <AwaitingTelemetry label="Loading backend mind payload" detail="GET /organism/mind"/> : query.isError ? <AwaitingTelemetry error={query.error?.message || 'Mind endpoint unavailable'}/> : payload == null ? <AwaitingTelemetry label="No mind payload returned" detail="The backend returned no usable response. No model architecture is fabricated."/> : <>
      <div className="mb-2 text-[11px] leading-5 text-slate-400">The structured view below is the sanitized response shape received from the backend. It is not an inferred neural topology.</div>
      <pre tabIndex={0} className="max-h-[320px] min-h-[160px] overflow-auto rounded-xl border border-white/10 bg-black/25 p-3 text-[10px] leading-5 text-slate-300">{pretty}</pre>
    </>}
    <div className="mt-3 border-t border-slate-800 pt-2 text-[10px] font-mono text-slate-500 flex items-center gap-2"><Braces className="h-3.5 w-3.5"/>SOURCE: GET /organism/mind · backend authority</div>
  </Card>;
}
