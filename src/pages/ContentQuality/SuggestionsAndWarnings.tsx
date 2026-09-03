import { Card } from '../../components/ui/Card';
import { Lightbulb, AlertTriangle } from 'lucide-react';

interface SuggestionsAndWarningsProps {
  suggestions: string[];
  warnings: string[];
}

export function SuggestionsAndWarnings({ suggestions, warnings }: SuggestionsAndWarningsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2 border-b border-white/5 pb-2">
          <Lightbulb className="w-4 h-4 text-amber-400" />
          AI Optimization Suggestions
        </h2>
        <div className="space-y-2">
          {suggestions.map((sug, i) => (
            <div
              key={i}
              className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px]"
            >
              • {sug}
            </div>
          ))}
        </div>
      </Card>

      <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2 border-b border-white/5 pb-2">
          <AlertTriangle className="w-4 h-4 text-rose-400" />
          Automated Quality Warnings
        </h2>
        <div className="space-y-2">
          {warnings.length === 0 ? (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px]">
              No warnings flagged for this post.
            </div>
          ) : (
            warnings.map((warn, i) => (
              <div
                key={i}
                className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px]"
              >
                • {warn}
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
