import { Card } from '../../components/ui/Card';
import { Search, Filter, Cpu, Shield, Layers } from 'lucide-react';

interface FilterPanelProps {
  filter: string;
  setFilter: (f: string) => void;
  selectedLevel: string;
  setSelectedLevel: (lvl: string) => void;
}

export function FilterPanel({ filter, setFilter, selectedLevel, setSelectedLevel }: FilterPanelProps) {
  const levels = ['ALL', 'INFO', 'WARN', 'ERROR', 'DEBUG'];

  return (
    <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
      <div className="flex items-center gap-2 font-bold text-slate-200 uppercase tracking-wider">
        <Filter className="w-4 h-4 text-cyan-400" />
        Filter & Regex Criteria
      </div>

      <div className="relative">
        <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
        <input
          type="text"
          placeholder="Grep pattern (e.g. eBPF, memory, scram)..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-full pl-8 pr-3 py-1.5 bg-slate-950/80 border border-white/10 rounded-lg text-slate-200 text-xs placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/50"
        />
      </div>

      <div className="space-y-1.5">
        <span className="text-[11px] text-slate-400">Log Level Filter:</span>
        <div className="flex flex-wrap gap-1.5">
          {levels.map((lvl) => (
            <button
              key={lvl}
              onClick={() => setSelectedLevel(lvl)}
              className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors ${
                selectedLevel === lvl
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.2)]'
                  : 'bg-slate-900/60 text-slate-400 border-white/5 hover:text-slate-200'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}
