import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Cpu, ShieldCheck, Activity } from 'lucide-react';

export function EBPFStreamPanel() {
  const probes = [
    { hook: 'xdp_socket_recv', hits: '48.1k/s', status: 'ACTIVE', latency: '0.12µs' },
    { hook: 'tcp_retransmit_skb', hits: '12/s', status: 'ACTIVE', latency: '0.45µs' },
    { hook: 'sys_enter_writev', hits: '124.5k/s', status: 'ACTIVE', latency: '0.08µs' },
    { hook: 'crypto_ecdsa_verify', hits: '4.2k/s', status: 'ACTIVE', latency: '1.20µs' },
  ];

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-purple-400" />
          <span className="font-bold text-slate-200 uppercase tracking-wider">
            Active eBPF Kernel Probes
          </span>
        </div>
        <Badge variant="purple" size="sm">
          JIT COMPILED
        </Badge>
      </div>

      <div className="space-y-2">
        {probes.map((p, idx) => (
          <div
            key={idx}
            className="p-2 rounded-lg bg-slate-950/60 border border-white/5 flex items-center justify-between"
          >
            <div className="space-y-0.5">
              <span className="text-cyan-300 font-bold">{p.hook}</span>
              <div className="text-[10px] text-slate-400 flex items-center gap-2">
                <span>Latency: {p.latency}</span>
                <span>Throughput: {p.hits}</span>
              </div>
            </div>
            <Badge variant="emerald" size="sm">
              {p.status}
            </Badge>
          </div>
        ))}
      </div>
    </Card>
  );
}
