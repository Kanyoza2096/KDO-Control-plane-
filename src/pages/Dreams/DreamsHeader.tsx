import { Badge } from '../../components/ui/Badge';
import { Sparkles } from 'lucide-react';

interface DreamsHeaderProps {
  dreamCount: number | null;
  lastDreamTime: string | null;
}

export function DreamsHeader({ dreamCount, lastDreamTime }: DreamsHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Sparkles className="w-5 h-5 text-purple-400 animate-pulse" />
          OFFLINE COGNITIVE CONSOLIDATION (DREAMS)
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          Background latent space memory consolidation, pattern discovery, and self-supervised learning cycles
        </p>
      </div>

      <div className="flex items-center gap-3">
        <Badge variant="purple" size="md">
          LAST CYCLE: {lastDreamTime ?? 'not observed'}
        </Badge>
        <Badge variant="cyan" size="md">
          {dreamCount ?? '—'} DREAM CYCLES
        </Badge>
      </div>
    </div>
  );
}
