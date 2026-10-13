import { Card } from '../../components/ui/Card';
import { Gauge } from '../../components/charts/Gauge';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useStore } from '../../store/useStore';
import { useBackendQuery, metricNum } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { ShieldCheck, Crosshair } from 'lucide-react';

export function ThreatGauge() {
  const { threatLevel: storeThreatLevel, showToast } = useStore();
  const statusQuery = useBackendQuery(['guardian', 'status', 'gauge'], () => api.getGuardianStatus(), { refetchInterval: 15_000 });
  const payload: any = statusQuery.data?.data ?? statusQuery.data ?? {};
  const threatLevel = metricNum(payload.threat_level, payload.threatLevel, payload.score) ?? (storeThreatLevel > 0 ? storeThreatLevel : null);
  const executeSweep = async () => {
    try {
      const result = await runGovernedCommand('guardian.scan');
      showToast(`Deep threat sweep ${result.lifecycle.toUpperCase()} — verification ${result.verification ?? 'unknown'}.`);
    } catch (error: any) {
      showToast(`Deep threat sweep failed: ${error?.message || 'backend error'}`);
    }
  };

  return (
    <Card className="h-full justify-between" glow="emerald">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
            Global Threat Vector Gauge
          </h3>
        </div>
        <Badge variant="success" size="sm" liveDot>
          {threatLevel == null ? 'UNKNOWN' : 'BACKEND OBSERVED'}
        </Badge>
      </div>

      <div className="py-2 flex justify-center">
        <Gauge
          value={threatLevel ?? 0}
          max={100}
          label="THREAT LEVEL"
          statusLabel={threatLevel == null ? 'NOT REPORTED' : 'BACKEND OBSERVED'}
          color="#10b981"
          size={160}
          strokeWidth={13}
        />
      </div>

      <div className="space-y-2 pt-2 border-t border-slate-800 text-xs font-mono">
        <div className="flex justify-between items-center text-slate-300">
          <span>VECTOR SCANNER:</span>
          <span className="text-emerald-400 font-bold">{threatLevel == null ? 'Not reported' : 'Backend reported'}</span>
        </div>
        <div className="flex justify-between items-center text-slate-300">
          <span>HONEYPOT DECEPTORS:</span>
          <span className="text-cyan-400 font-bold">Backend reported</span>
        </div>
        <Button
          size="sm"
          variant="cyber"
          onClick={() => void executeSweep()}
          className="w-full text-xs mt-1"
          leftIcon={<Crosshair className="w-3.5 h-3.5" />}
        >
          Execute Deep Sweep
        </Button>
      </div>
    </Card>
  );
}
