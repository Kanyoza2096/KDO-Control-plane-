import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { PatternDiscovery } from './types';
import { Sparkles, Network } from 'lucide-react';

interface PatternDiscoveriesGridProps {
  patterns: PatternDiscovery[];
}

export function PatternDiscoveriesGrid({ patterns }: PatternDiscoveriesGridProps) {
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Network className="w-4 h-4 text-cyan-400" />
          Discovered Latent Space Vector Patterns
        </h2>
        <Badge variant="cyan" size="sm">
          {patterns.length} PATTERNS CLUSTERED
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {patterns.map((pat) => (
          <div
            key={pat.id}
            className="p-3 rounded-xl bg-slate-950/80 border border-white/10 space-y-2 hover:border-cyan-500/30 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-100 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                {pat.patternName}
              </span>
              <span className="text-[10px] text-cyan-400 font-bold">
                Cosine Sim: {pat.vectorSimilarity}
              </span>
            </div>

            <div className="text-[11px] text-slate-400 flex items-center justify-between">
              <span>Occurrences: {pat.occurrences}</span>
              <span className="text-emerald-400 font-semibold">{pat.impact}</span>
            </div>

            <div className="flex flex-wrap gap-1 pt-1">
              {pat.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="px-1.5 py-0.5 rounded bg-white/5 text-[9px] text-slate-400 border border-white/5"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
