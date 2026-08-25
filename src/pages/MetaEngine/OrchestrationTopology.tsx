import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Terminal, Cpu, CheckCircle2 } from 'lucide-react';

const CLUSTERS = [
  { id: 'CLUS-01', name: 'US-East Inference Gateway', workers: 128, throughput: '480k RPS', memory: '94GB / 128GB', status: 'optimal' },
  { id: 'CLUS-02', name: 'EU-Central Consensus Signer', workers: 64, throughput: '120k RPS', memory: '48GB / 64GB', status: 'optimal' },
  { id: 'CLUS-03', name: 'Asia-South Edge Tensor Pool', workers: 96, throughput: '310k RPS', memory: '72GB / 96GB', status: 'busy' },
  { id: 'CLUS-04', name: 'Cryo Supercomputing Kernel', workers: 256, throughput: '890k RPS', memory: '210GB / 256GB', status: 'optimal' },
];

export function OrchestrationTopology() {
  return (
    <Card className="h-full justify-between" glow="rose">
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-rose-400" />
            <h2 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
              Distributed Cluster Topologies
            </h2>
          </div>
          <Badge variant="error" size="sm" liveDot>
            4 REGIONS SYNCED
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
          {CLUSTERS.map((cluster) => (
            <div
              key={cluster.id}
              className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs font-mono"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-slate-200">{cluster.name}</span>
                <Badge
                  variant={cluster.status === 'optimal' ? 'success' : 'warning'}
                  size="sm"
                >
                  {cluster.status.toUpperCase()}
                </Badge>
              </div>

              <div className="space-y-1 text-[11px] text-slate-400 bg-[#080c16] p-2 rounded-lg border border-slate-800/80">
                <div className="flex justify-between">
                  <span>WORKERS:</span>
                  <strong className="text-sky-300">{cluster.workers} MicroVMs</strong>
                </div>
                <div className="flex justify-between">
                  <span>THROUGHPUT:</span>
                  <strong className="text-emerald-400">{cluster.throughput}</strong>
                </div>
                <div className="flex justify-between">
                  <span>MEM POOL:</span>
                  <strong className="text-slate-200">{cluster.memory}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-2 border-t border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
        <span>INTER-CLUSTER LATENCY: &lt;18ms GLOBAL MESH</span>
        <span className="text-rose-400 font-bold">TOTAL WORKERS: 544 RUNNING</span>
      </div>
    </Card>
  );
}
