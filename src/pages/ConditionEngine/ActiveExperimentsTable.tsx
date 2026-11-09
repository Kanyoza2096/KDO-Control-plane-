import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { ActiveExperiment } from './types';
import { Beaker } from 'lucide-react';

interface ActiveExperimentsTableProps { experiments: ActiveExperiment[]; }

export function ActiveExperimentsTable({ experiments }: ActiveExperimentsTableProps) {
  const running = experiments.filter((experiment) => experiment.status === 'running').length;
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Beaker className="w-4 h-4 text-purple-400" /> Growth & Engagement Experiments
        </h2>
        <Badge variant="purple" size="sm">{running} RUNNING · {experiments.length} TOTAL</Badge>
      </div>
      {!experiments.length ? <AwaitingTelemetry label="No experiment records observed" detail="No experiment state is inferred from the absence of backend records." /> : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead><tr className="border-b border-white/10 text-slate-400 text-[11px]"><th className="pb-2 font-medium">EXPERIMENT</th><th className="pb-2 font-medium">VARIANT A vs B</th><th className="pb-2 font-medium">SAMPLE SIZE</th><th className="pb-2 font-medium">DELTA</th><th className="pb-2 font-medium text-right">STATUS</th></tr></thead>
            <tbody className="divide-y divide-white/5">
              {experiments.map((exp) => (
                <tr key={exp.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-2.5 font-bold text-slate-200">{exp.experimentName}</td>
                  <td className="py-2.5 text-slate-400 text-[11px]">{exp.variantA ?? '—'} <span className="text-purple-400">vs</span> {exp.variantB ?? '—'}</td>
                  <td className="py-2.5 text-slate-300">{exp.sampleSize != null ? `${exp.sampleSize.toLocaleString()} users` : '—'}</td>
                  <td className="py-2.5 text-slate-300 font-bold">{exp.conversionDelta ?? '—'}</td>
                  <td className="py-2.5 text-right"><Badge variant={exp.status === 'running' ? 'success' : exp.status === 'unknown' ? 'secondary' : 'default'} size="sm">{exp.status.toUpperCase()}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
