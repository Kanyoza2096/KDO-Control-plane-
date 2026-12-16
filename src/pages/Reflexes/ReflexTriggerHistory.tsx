import { describeFieldValue } from '../../lib/activityLanguage';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ReflexTrigger } from './types';
import { Zap, ShieldCheck } from 'lucide-react';

interface ReflexTriggerHistoryProps {
  triggers: ReflexTrigger[];
}

export function ReflexTriggerHistory({ triggers }: ReflexTriggerHistoryProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Zap className="w-4 h-4 text-cyan-400" />
          Reflex Trigger History (Sub-ms Interceptions)
        </h2>
        <Badge variant="cyan" size="sm">
          {triggers.length} EXECUTIONS
        </Badge>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/10 text-slate-400 text-[11px]">
              <th className="pb-2 font-medium">REFLEX POLICY</th>
              <th className="pb-2 font-medium">TRIGGER EVENT</th>
              <th className="pb-2 font-medium">ACTION TAKEN</th>
              <th className="pb-2 font-medium">LATENCY</th>
              <th className="pb-2 font-medium">TIME</th>
              <th className="pb-2 font-medium text-right">STATUS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {triggers.map((trg) => (
              <tr key={trg.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="py-2.5 font-bold text-slate-200 flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  {trg.ruleName}
                </td>
                <td className="py-2.5 text-amber-300">{trg.triggerEvent}</td>
                <td className="py-2.5 text-slate-300">{trg.actionTaken}</td>
                <td className="py-2.5 text-emerald-400 font-bold">{trg.latencyMs} ms</td>
                <td className="py-2.5 text-slate-400 text-[11px]">{trg.timestamp}</td>
                <td className="py-2.5 text-right">
                  <Badge variant={trg.status === 'executed' ? 'success' : 'warning'} size="sm">
                    {describeFieldValue('status', trg.status)}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
