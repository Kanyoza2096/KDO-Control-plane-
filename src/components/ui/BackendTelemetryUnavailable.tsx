import { Activity } from 'lucide-react';
import { Card } from './Card';
import { Badge } from './Badge';

export function BackendTelemetryUnavailable({ title, description = 'No authoritative backend telemetry is available for this view.' }: { title: string; description?: string }) {
  return (
    <Card className="h-full min-h-[180px] justify-center">
      <div className="flex items-center gap-2 mb-3">
        <Activity className="w-4 h-4 text-slate-500" />
        <h3 className="text-sm font-bold font-mono text-white uppercase tracking-wide">{title}</h3>
        <Badge variant="default" size="sm">UNKNOWN</Badge>
      </div>
      <p className="text-xs font-mono text-slate-500">{description}</p>
      <p className="text-[10px] font-mono text-amber-400/80 mt-2 uppercase tracking-wider">Awaiting backend evidence — no synthetic telemetry rendered</p>
    </Card>
  );
}
