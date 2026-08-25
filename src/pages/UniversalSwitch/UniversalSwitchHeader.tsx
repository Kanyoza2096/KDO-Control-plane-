import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { Zap, AlertOctagon, RotateCw } from 'lucide-react';

export function UniversalSwitchHeader() {
  const { emergencyGridScram, showToast } = useStore();

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono flex items-center gap-2">
            <Zap className="w-6 h-6 text-amber-400" />
            UNIVERSAL SWITCH MATRIX
          </h1>
          <Badge variant="warning" liveDot>
            HIGH VOLTAGE GRID
          </Badge>
        </div>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Cryo-Grid Load Balancer, Micro-Hydro &amp; Dynamic Compute Power Routing
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => showToast('Load Balancing auto-tuning recalculated across 6 power buses.')}
          leftIcon={<RotateCw className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Auto-Balance
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={emergencyGridScram}
          leftIcon={<AlertOctagon className="w-3.5 h-3.5" />}
          className="text-xs font-mono"
        >
          Emergency SCRAM
        </Button>
      </div>
    </div>
  );
}
