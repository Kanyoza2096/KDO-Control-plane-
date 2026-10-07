import { Sparkles } from 'lucide-react';

export function ContentHeader() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
          <Sparkles className="w-5 h-5 text-cyan-400" />
          AUTONOMOUS CONTENT GENERATION ENGINE
        </h1>
        <p className="text-xs text-slate-400 font-mono mt-0.5">
          AI topic discovery, predictive engagement scoring, quality assessment, and dispatch queue
        </p>
      </div>

      <span className="text-[10px] font-mono text-slate-500 border border-white/10 rounded px-2 py-1">
        MODEL: BACKEND-REPORTED ONLY
      </span>
    </div>
  );
}
