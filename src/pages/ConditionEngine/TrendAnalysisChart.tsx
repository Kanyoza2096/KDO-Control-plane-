import { Card } from '../../components/ui/Card';
import { Activity } from 'lucide-react';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';

/** Condition Engine exposes current health, baselines, experiments and decisions, not historical metric series. */
export function TrendAnalysisChart() {
  return <Card variant="glass" className="h-full space-y-3 p-4">
    <div className="flex items-center gap-2"><Activity className="h-4 w-4 text-cyan-400"/><h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">Condition trend history</h2></div>
    <AwaitingTelemetry label="Condition trend series not exposed" detail="The current Condition Engine API exposes health, baseline, experiment and decision records, but no timestamped engagement, sentiment or reach series. No chart is inferred from decision records." />
  </Card>;
}
