import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ShieldCheck, Users, Lock } from 'lucide-react';

export function QuorumOverview() {
  const councilSeats = [
    { name: 'Core Infrastructure Guild', weight: '35%', status: 'APPROVED' },
    { name: 'Security & Zero-Trust SIG', weight: '25%', status: 'APPROVED' },
    { name: 'AI Inference Consortium', weight: '20%', status: 'DELIBERATING' },
    { name: 'Community Operators Pool', weight: '20%', status: 'VOTING' },
  ];

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="font-bold text-slate-200 uppercase tracking-wider">
            Consensus Guild Weights
          </span>
        </div>
        <Badge variant="emerald" size="sm">
          75% SUPERMAJORITY
        </Badge>
      </div>

      <div className="space-y-2">
        {councilSeats.map((seat, idx) => (
          <div key={idx} className="p-2 rounded-lg bg-slate-950/60 border border-white/5 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-slate-200 font-semibold">{seat.name}</span>
              <div className="text-[10px] text-slate-400">Weight: <span className="text-cyan-300">{seat.weight}</span></div>
            </div>
            <Badge variant={seat.status === 'APPROVED' ? 'success' : 'warning'} size="sm">
              {seat.status}
            </Badge>
          </div>
        ))}
      </div>
    </Card>
  );
}
