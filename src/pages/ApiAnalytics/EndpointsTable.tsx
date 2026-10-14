import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EndpointMetric } from './types';
import { Globe, ArrowUpRight } from 'lucide-react';

interface EndpointsTableProps {
  endpoints: EndpointMetric[];
}

export function EndpointsTable({ endpoints }: EndpointsTableProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Globe className="w-4 h-4 text-cyan-400" />
          Monitored API Ingress Endpoints & SLAs
        </h2>
        <Badge variant="cyan" size="sm">
          {endpoints.length ? `${endpoints.length} OBSERVED ROUTES` : 'ROUTES UNKNOWN'}
        </Badge>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/10 text-slate-400 text-[11px]">
              <th className="pb-2 font-medium">METHOD</th>
              <th className="pb-2 font-medium">PATH</th>
              <th className="pb-2 font-medium">REQUESTS</th>
              <th className="pb-2 font-medium">P95</th>
              <th className="pb-2 font-medium">P99</th>
              <th className="pb-2 font-medium">ERROR RATE</th>
              <th className="pb-2 font-medium text-right">STATUS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {endpoints.map((ep, i) => (
              <tr key={i} className="hover:bg-white/[0.02] transition-colors">
                <td className="py-2.5">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      ep.method === 'GET'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                    }`}
                  >
                    {ep.method}
                  </span>
                </td>
                <td className="py-2.5 font-bold text-slate-200">{ep.path}</td>
                <td className="py-2.5 text-slate-300">{ep.requests}</td>
                <td className="py-2.5 text-cyan-300">{ep.p95}</td>
                <td className="py-2.5 text-purple-300">{ep.p99}</td>
                <td className="py-2.5 text-emerald-400">{ep.errorRate}</td>
                <td className="py-2.5 text-right">
                  <Badge variant="success" size="sm">
                    {ep.status.toUpperCase()}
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
