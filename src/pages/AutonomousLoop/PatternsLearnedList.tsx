import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { LearnedPattern } from './types';
import { Brain } from 'lucide-react';
import { describeFieldValue } from '../../lib/activityLanguage';

interface PatternsLearnedListProps {
  patterns: LearnedPattern[];
}

export function PatternsLearnedList({ patterns }: PatternsLearnedListProps) {
  const scored = patterns.filter((p) => p.confidence != null).length;
  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <Brain className="w-4 h-4 text-purple-400" /> Patterns identified from system learning
        </h2>
        <Badge variant="purple" size="sm">{scored} of {patterns.length} with confidence scores</Badge>
      </div>
      <div className="space-y-2">
        {patterns.map((pat) => (
          <div key={pat.id} className="p-3 rounded-xl bg-slate-950/60 border border-white/5 flex items-center justify-between gap-3 text-[11px]">
            <div className="space-y-0.5 min-w-0">
              <div className="font-bold text-slate-200 break-words">{pat.pattern}</div>
              <div className="text-[10px] text-slate-500">Last verified: {pat.lastVerified ?? 'Not recorded'}</div>
            </div>
            <div className="text-right space-y-0.5 shrink-0">
              <div className="text-slate-300 font-bold">{pat.confidence == null ? '—' : `${pat.confidence}% confidence`}</div>
              <div className="text-[10px] text-cyan-300 font-mono">{pat.weightDelta ?? 'No weight evidence'}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
