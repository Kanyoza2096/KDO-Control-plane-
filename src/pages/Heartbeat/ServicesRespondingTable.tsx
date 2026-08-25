import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ServiceHeartbeat } from './types';
import { Server, CheckCircle2 } from 'lucide-react';

interface ServicesRespondingTableProps {
  services: ServiceHeartbeat[];
}

export function ServicesRespondingTable({ services }: ServicesRespondingTableProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Server className="w-4 h-4 text-cyan-400" />
          Active Microservices Responding to Heartbeat
        </h2>
        <Badge variant="cyan" size="sm">
          {services.filter((s) => s.status === 'responding').length}/{services.length} ONLINE
        </Badge>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/10 text-slate-400 text-[11px]">
              <th className="pb-2 font-medium">SERVICE NAME</th>
              <th className="pb-2 font-medium">RPC ENDPOINT</th>
              <th className="pb-2 font-medium">LATENCY</th>
              <th className="pb-2 font-medium">VERSION</th>
              <th className="pb-2 font-medium text-right">STATUS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {services.map((svc, i) => (
              <tr key={i} className="hover:bg-white/[0.02] transition-colors">
                <td className="py-2.5 font-bold text-slate-200 flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  {svc.serviceName}
                </td>
                <td className="py-2.5 text-slate-400 font-mono text-[11px]">{svc.endpoint}</td>
                <td className="py-2.5 text-emerald-400 font-semibold">{svc.latencyMs} ms</td>
                <td className="py-2.5 text-slate-400">{svc.version}</td>
                <td className="py-2.5 text-right">
                  <Badge
                    variant={svc.status === 'responding' ? 'success' : svc.status === 'slow' ? 'warning' : 'rose'}
                    size="sm"
                  >
                    {svc.status.toUpperCase()}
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
