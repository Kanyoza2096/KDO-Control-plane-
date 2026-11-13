import type { ReactNode } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { Bot, ShieldAlert, Eye, Hand, Zap } from 'lucide-react';

export type AutonomyMode = 'OBSERVE' | 'SUPERVISED' | 'AUTONOMOUS' | 'EMERGENCY_LOCKDOWN' | 'UNKNOWN';

interface Props {
  mode: AutonomyMode;
  onModeChange: (mode: AutonomyMode) => void;
  modeSource: 'backend' | 'unknown';
  busy?: boolean;
  /** True only when every required Autonomy feed returned a recognized payload. */
  pageIsLive: boolean;
}

const MODES: { id: AutonomyMode; label: string; risk: 'safe' | 'caution' | 'dangerous'; icon: ReactNode }[] = [
  { id: 'OBSERVE', label: 'Observe', risk: 'safe', icon: <Eye className="w-3.5 h-3.5" /> },
  { id: 'SUPERVISED', label: 'Supervised', risk: 'caution', icon: <Hand className="w-3.5 h-3.5" /> },
  { id: 'AUTONOMOUS', label: 'Autonomous', risk: 'dangerous', icon: <Zap className="w-3.5 h-3.5" /> },
  { id: 'EMERGENCY_LOCKDOWN', label: 'Lockdown', risk: 'dangerous', icon: <ShieldAlert className="w-3.5 h-3.5" /> },
];

export function AutonomousHeader({ mode, onModeChange, modeSource, pageIsLive, busy }: Props) {
  const showToast = useStore((s) => s.showToast);

  const handleSetMode = async (next: AutonomyMode) => {
    if (next === 'UNKNOWN' || next === mode || modeSource !== 'backend' || busy) return;
    if (next === 'AUTONOMOUS' || next === 'EMERGENCY_LOCKDOWN') {
      const ok = window.confirm(
        `Confirm autonomy mode change to ${next}?\n\nThis is a governance action. Failure will be reported as FAILED — not success.`
      );
      if (!ok) return;
    }
    try {
      const result = await runGovernedCommand('autonomy.mode.set', { mode: next });
      if (!result.ok || result.lifecycle !== 'completed' || result.verification !== 'verified') {
        throw new Error(result.message || 'KCPG acknowledgement is not authoritative verification; mode remains UNKNOWN.');
      }
      // Only update UI after authoritative transaction verification
      onModeChange(next);
      showToast(`Autonomy mode set to ${next}`);
    } catch (err: any) {
      // CRITICAL: never report success on transport/backend failure
      showToast(
        `REQUEST FAILED — autonomy mode UNKNOWN. Verify backend. (${err?.message || 'error'})`
      );
      onModeChange('UNKNOWN');
    }
  };

  return (
    <div className="flex flex-col gap-3 pb-3 border-b border-slate-800/80">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
              <Bot className="w-5 h-5 text-cyan-400" />
              AUTONOMY
            </h1>
            <Badge
              variant={pageIsLive ? 'success' : 'warning'}
              liveDot={pageIsLive}
            >
              {pageIsLive ? 'LIVE · ALL FEEDS' : 'PARTIAL / UNKNOWN'}
            </Badge>
            <Badge
              variant={
                mode === 'UNKNOWN'
                  ? 'default'
                  : mode === 'EMERGENCY_LOCKDOWN'
                    ? 'error'
                    : mode === 'AUTONOMOUS'
                      ? 'warning'
                      : 'cyan'
              }
              size="sm"
            >
              MODE · {mode}
              {modeSource === 'unknown' ? ' (unverified)' : ''}
            </Badge>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Governance console — mode changes require successful backend ack
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {MODES.map((m) => (
          <Button
            key={m.id}
            size="sm"
            variant={mode === m.id ? 'cyber' : 'outline'}
            disabled={busy || mode === m.id || modeSource !== 'backend'}
            onClick={() => handleSetMode(m.id)}
            leftIcon={m.icon as any}
            className="text-[11px] font-mono"
          >
            {m.label}
            {m.risk === 'dangerous' && (
              <span className="ml-1 text-rose-400/80">!</span>
            )}
          </Button>
        ))}
      </div>
    </div>
  );
}
