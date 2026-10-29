import { CheckCircle2, Database, ShieldCheck, TriangleAlert } from 'lucide-react';
import { Badge } from '../ui/Badge';

export interface ModuleTruthBarProps {
  source: string;
  authority?: string;
  posture?: 'LIVE' | 'PARTIAL' | 'UNKNOWN';
  detail: string;
}

export function ModuleTruthBar({ source, authority = 'Backend read model', posture = 'LIVE', detail }: ModuleTruthBarProps) {
  const icon = posture === 'LIVE' ? <CheckCircle2 className="h-3.5 w-3.5" /> : posture === 'PARTIAL' ? <TriangleAlert className="h-3.5 w-3.5" /> : <Database className="h-3.5 w-3.5" />;
  const variant = posture === 'LIVE' ? 'success' : posture === 'PARTIAL' ? 'warning' : 'secondary';
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-white/[.07] bg-slate-950/45 p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 rounded-lg border border-cyan-300/10 bg-cyan-300/[.04] p-2 text-cyan-300"><ShieldCheck className="h-4 w-4" /></div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><Badge variant={variant} size="sm">{icon} {posture}</Badge><span className="text-[10px] font-mono uppercase tracking-[.16em] text-slate-500">{source}</span></div>
          <p className="mt-1 text-xs leading-5 text-slate-400">{detail}</p>
        </div>
      </div>
      <div className="shrink-0 text-left sm:text-right"><div className="text-[9px] font-mono uppercase tracking-[.16em] text-slate-600">authority</div><div className="mt-1 text-[11px] font-mono text-slate-300">{authority}</div></div>
    </div>
  );
}
