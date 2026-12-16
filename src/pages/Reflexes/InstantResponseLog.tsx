import { Card } from '../../components/ui/Card';
import { InstantResponseItem } from './types';
import { Terminal } from 'lucide-react';
import { describeActivityType, describeActor } from '../../lib/activityLanguage';

interface InstantResponseLogProps {
  logs: InstantResponseItem[];
}

export function InstantResponseLog({ logs }: InstantResponseLogProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2 border-b border-white/5 pb-2">
        <Terminal className="w-4 h-4 text-emerald-400" />
        Automated response activity
      </h2>

      <div className="space-y-1.5 font-mono text-[11px] max-h-52 overflow-y-auto pr-1 bg-slate-950/80 p-3 rounded-xl border border-white/5">
        {logs.map((log) => (
          <div key={log.id} className="flex items-center justify-between text-slate-300 border-b border-white/[0.03] pb-1">
            <div className="flex items-center gap-2">
              <span className="text-slate-500">[{log.time}]</span>
              <span className="text-cyan-400 font-bold">{describeActor(log.subsystem)}:</span>
              <span>{describeActivityType(log.event)}</span>
            </div>
            <span className="text-emerald-400 font-bold">{log.reactionTime}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
