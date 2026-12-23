import { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { Radio, ShieldAlert, Zap, Terminal, Sparkles, Trash2 } from 'lucide-react';
import { formatTimestamp } from '../../utils/formatters';
import { describeActivityType } from '../../lib/activityLanguage';

export function DashboardActivity() {
  const { activities, clearActivities } = useStore();
  const [filter, setFilter] = useState<'all' | 'guardian' | 'council' | 'switch'>('all');

  const filtered = activities.filter(act => filter === 'all' || act.source === filter);
  const sourceLabel = (source: string) => ({ guardian: 'Security', council: 'Council', switch: 'Command controls', metaengine: 'System intelligence' }[source] || 'KDO system');

  const getSourceIcon = (source: string) => {
    switch (source) {
      case 'guardian': return <ShieldAlert className="w-3.5 h-3.5 text-emerald-400" />;
      case 'council': return <Radio className="w-3.5 h-3.5 text-purple-400" />;
      case 'switch': return <Zap className="w-3.5 h-3.5 text-amber-400" />;
      case 'metaengine': return <Terminal className="w-3.5 h-3.5 text-sky-400" />;
      default: return <Sparkles className="w-3.5 h-3.5 text-cyan-400" />;
    }
  };

  return (
    <Card className="h-full justify-between">
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold font-mono text-white tracking-wide uppercase">
              Recent system activity
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={clearActivities}
              title="Clear activity log"
              className="p-1 text-slate-500 hover:text-slate-300 rounded hover:bg-slate-800 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <Badge variant={activities.length ? 'success' : 'secondary'} size="sm" liveDot={activities.length > 0}>
              {activities.length ? `${activities.length}` : 'EMPTY'}
            </Badge>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-1 mb-2 font-mono text-[11px]">
          {(['all', 'guardian', 'council', 'switch'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-2 py-0.5 rounded capitalize transition-colors ${
                filter === f
                  ? 'bg-slate-800 text-sky-300 font-bold border border-slate-700'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 overflow-y-auto max-h-[190px] pr-1 mt-1">
        {filtered.length === 0 ? (
          <div className="text-center py-6 text-xs font-mono text-slate-500">
            No logged telemetry events.
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="p-2 rounded-xl bg-[#090d16]/80 border border-slate-800/80 hover:border-slate-700 text-xs font-mono transition-colors"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-1.5 font-semibold text-slate-300">
                  {getSourceIcon(item.source ?? 'system')}
                  <span className="text-[11px] text-sky-400">{sourceLabel(item.source ?? 'system')} · {describeActivityType(item.type)}</span>
                </div>
                <span className="text-[10px] text-slate-500 tabular-nums">
                  {formatTimestamp(item.timestamp)}
                </span>
              </div>
              <p className="text-slate-300 text-[11px] leading-relaxed line-clamp-2">
                {item.message}
              </p>
            </div>
          ))
        )}
      </div>

      <div className="pt-2 border-t border-slate-800/80 text-[10px] font-mono text-slate-500 flex justify-between">
        <span>{activities.length} activity records</span>
        <span>Newest activity first</span>
      </div>
    </Card>
  );
}
