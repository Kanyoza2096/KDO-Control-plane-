import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { LockdownMode } from './types';
import { ShieldAlert, Lock, Unlock, AlertTriangle } from 'lucide-react';

interface LockdownStatusCardProps {
  lockdownMode: LockdownMode;
  setLockdownMode: (mode: LockdownMode) => void;
  onTriggerEmergencyLockdown: () => void;
}

export function LockdownStatusCard({
  lockdownMode,
  setLockdownMode,
  onTriggerEmergencyLockdown,
}: LockdownStatusCardProps) {
  return (
    <Card variant="glass" className="p-4 space-y-4 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-400" />
          System Lockdown Status & Override
        </h2>
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
            lockdownMode === 'NORMAL'
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              : lockdownMode === 'ELEVATED'
              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
              : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
          }`}
        >
          {lockdownMode}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => setLockdownMode('NORMAL')}
          className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
            lockdownMode === 'NORMAL'
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-bold'
              : 'bg-slate-950/60 border-white/5 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Unlock className="w-4 h-4 mx-auto mb-1 text-emerald-400" />
          <div className="text-[10px]">NORMAL</div>
        </button>

        <button
          onClick={() => setLockdownMode('ELEVATED')}
          className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
            lockdownMode === 'ELEVATED'
              ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 font-bold'
              : 'bg-slate-950/60 border-white/5 text-slate-400 hover:text-slate-200'
          }`}
        >
          <AlertTriangle className="w-4 h-4 mx-auto mb-1 text-amber-400" />
          <div className="text-[10px]">ELEVATED</div>
        </button>

        <button
          onClick={() => setLockdownMode('FULL_LOCKDOWN')}
          className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
            lockdownMode === 'FULL_LOCKDOWN'
              ? 'bg-rose-500/20 border-rose-500/40 text-rose-300 font-bold'
              : 'bg-slate-950/60 border-white/5 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Lock className="w-4 h-4 mx-auto mb-1 text-rose-400" />
          <div className="text-[10px]">LOCKDOWN</div>
        </button>
      </div>

      {lockdownMode !== 'FULL_LOCKDOWN' ? (
        <Button
          onClick={onTriggerEmergencyLockdown}
          variant="danger"
          className="w-full"
          icon={<Lock className="w-4 h-4" />}
        >
          Engage Full Reflex Lockdown
        </Button>
      ) : (
        <Button
          onClick={() => setLockdownMode('NORMAL')}
          variant="secondary"
          className="w-full"
          icon={<Unlock className="w-4 h-4 text-emerald-400" />}
        >
          Disengage Lockdown Mode
        </Button>
      )}
    </Card>
  );
}
