import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Sparkles, Trophy, Award, Users } from 'lucide-react';

export function FeaturedSummit() {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span className="font-bold text-slate-200 uppercase tracking-wider">
            Featured Global Hackathon 2026
          </span>
        </div>
        <Badge variant="purple" size="sm">
          BOUNTY: $50K
        </Badge>
      </div>

      <div className="p-3 rounded-xl bg-slate-950/60 border border-white/5 space-y-2">
        <h3 className="font-bold text-sm text-cyan-300">KDO Autonomous Systems Challenge</h3>
        <p className="text-[11px] text-slate-300">
          Build zero-trust consensus agents, low-latency eBPF XDP network filters, and distributed vector indexers.
        </p>
        <div className="pt-2 flex flex-wrap gap-2 text-[10px] text-slate-400">
          <span className="px-2 py-0.5 rounded bg-white/5 border border-white/5 text-slate-300">Track 1: Kernel & eBPF</span>
          <span className="px-2 py-0.5 rounded bg-white/5 border border-white/5 text-slate-300">Track 2: AI Agents</span>
          <span className="px-2 py-0.5 rounded bg-white/5 border border-white/5 text-slate-300">Track 3: Hardware Security</span>
        </div>
      </div>
    </Card>
  );
}
