import { Badge } from '../../components/ui/Badge';
import { LockdownMode } from './types';
import { Zap } from 'lucide-react';

interface ReflexesHeaderProps {
  lockdownMode: LockdownMode;
}

export function ReflexesHeader({ lockdownMode }: ReflexesHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Zap className="w-5 h-5 text-amber-400 fill-amber-400/20 animate-pulse" />
          AUTONOMOUS REFLEXES & DEFENSE INTERCEPTOR
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Sub-millisecond reaction policy engine, threat action blockades, and lockdown matrix
        </p>
      </div>

      <Badge
        variant={lockdownMode === 'NORMAL' ? 'success' : lockdownMode === 'ELEVATED' ? 'warning' : 'rose'}
        size="md"
      >
        MODE: {lockdownMode}
      </Badge>
    </div>
  );
}
