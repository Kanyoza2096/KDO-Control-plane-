import { useState } from 'react';
import { Activity, BrainCircuit, Radar, ShieldCheck } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { runGovernedCommand, type CommandRunResult } from '../../lib/controlPlaneCommands';
import { useStore } from '../../store/useStore';

const ACTIONS = [
  { id: 'circulation.check', label: 'Run circulation check', detail: 'Inspect workspace circulation health and return governed diagnostic evidence.', icon: Activity },
  { id: 'director.observe', label: 'Run Director observation', detail: 'Refresh the Director observation cycle through its governed command.', icon: BrainCircuit },
  { id: 'guardian.scan', label: 'Run Guardian scan', detail: 'Request a governed security scan for the active workspace.', icon: Radar },
] as const;

export function GovernedActionLaunchpad() {
  const showToast = useStore((state) => state.showToast);
  const [running, setRunning] = useState<string | null>(null);
  const [outcomes, setOutcomes] = useState<Record<string, CommandRunResult>>({});

  const execute = async (commandId: typeof ACTIONS[number]['id'], label: string) => {
    if (running) return;
    setRunning(commandId);
    try {
      const result = await runGovernedCommand(commandId);
      setOutcomes((current) => ({ ...current, [commandId]: result }));
      if (result.lifecycle === 'completed' && result.verification === 'verified') {
        showToast(label + ': backend outcome verified');
      } else if (result.lifecycle === 'cancelled') {
        showToast(label + ': cancelled');
      } else {
        showToast(label + ': ' + result.message);
      }
    } catch (error) {
      const result: CommandRunResult = {
        ok: false,
        message: error instanceof Error ? error.message : 'Unknown command error',
        lifecycle: 'failed',
        commandId,
        verification: 'not_supported',
      };
      setOutcomes((current) => ({ ...current, [commandId]: result }));
      showToast(label + ' failed: ' + result.message);
    } finally {
      setRunning(null);
    }
  };

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-cyan-300" /><h2 className="text-sm font-bold font-mono uppercase text-white">Governed operator actions</h2></div>
        <Badge variant="success">KCPG AUTHORITY</Badge>
      </div>
      <p className="text-[11px] leading-5 text-slate-400">Launch bounded workspace operations from this page. Each action revalidates the live session, role, scopes, workspace, gateway registration and authoritative result. Consequential commands require confirmation.</p>
      <div className="grid grid-cols-1 gap-2 lg:grid-cols-3">
        {ACTIONS.map((action) => {
          const Icon = action.icon;
          const outcome = outcomes[action.id];
          const active = running === action.id;
          return (
            <div key={action.id} className="min-w-0 rounded-xl border border-white/[.08] bg-black/15 p-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200"><Icon className="h-4 w-4 shrink-0 text-cyan-300" />{action.label}</div>
              <p className="mt-1 min-h-[36px] text-[10px] leading-4 text-slate-500">{action.detail}</p>
              <Button size="sm" variant="outline" className="mt-2 w-full" disabled={Boolean(running)} onClick={() => void execute(action.id, action.label)}>
                {active ? 'Dispatching…' : 'Run governed action'}
              </Button>
              {outcome && <div className="mt-2 border-t border-white/[.07] pt-2" aria-live="polite">
                <div className="flex items-center justify-between gap-2"><Badge variant={outcome.lifecycle === 'completed' && outcome.verification === 'verified' ? 'success' : outcome.lifecycle === 'failed' ? 'danger' : 'warning'}>{outcome.lifecycle.toUpperCase()}</Badge><span className="text-[9px] text-slate-600">{outcome.verification === 'verified' ? 'Verified' : outcome.verification === 'pending' ? 'Pending verification' : 'Not verified'}</span></div>
                <p className="mt-1 break-words text-[10px] leading-4 text-slate-400">{outcome.message}</p>
                {outcome.transactionId && <div className="mt-1 break-all font-mono text-[9px] text-slate-600">TX · {outcome.transactionId}</div>}
              </div>}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export default GovernedActionLaunchpad;
