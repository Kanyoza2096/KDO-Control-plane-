import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { Zap, Power, CheckCircle2 } from 'lucide-react';

export function SwitchMatrix() {
  const { switches, toggleSwitch, showToast } = useStore();

  return (
    <Card className="h-full justify-between">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Breaker Control Matrix
          </h3>
        </div>
        <Badge variant="warning" size="sm">
          {switches.length} RELAYS
        </Badge>
      </div>

      <div className="space-y-2 overflow-y-auto max-h-[260px] pr-1">
        {switches.map((sw) => {
          const isActive = sw.state === 'active';
          return (
            <div
              key={sw.id}
              className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-3 text-xs font-mono"
            >
              <div>
                <div className="font-bold text-slate-200">{sw.name}</div>
                <div className="text-[10px] text-slate-400">
                  {sw.gridZone} &bull; Priority {sw.priority.toUpperCase()} &bull; {sw.frequencyHz} Hz
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Badge variant={isActive ? 'success' : 'outline'} size="sm">
                  {sw.state.toUpperCase()}
                </Badge>
                <Button
                  size="sm"
                  variant={isActive ? 'danger' : 'primary'}
                  onClick={() => toggleSwitch(sw.id)}
                  className="text-[11px] py-1 px-2.5"
                  leftIcon={<Power className="w-3 h-3" />}
                >
                  {isActive ? 'Trip' : 'Close'}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-2 border-t border-slate-800 text-[10px] font-mono text-slate-500 flex justify-between">
        <span>TRIP TIME: NOT REPORTED</span>
        <span>ARC SUPPRESSION: NOT REPORTED</span>
      </div>
    </Card>
  );
}
