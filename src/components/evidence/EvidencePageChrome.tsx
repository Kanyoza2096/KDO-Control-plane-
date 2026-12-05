import type { ReactNode } from 'react';
import { Badge } from '../ui/Badge';
import { Activity, Database, ShieldCheck } from 'lucide-react';

type EvidenceState = 'LIVE' | 'STALE' | 'DEGRADED' | 'UNKNOWN' | 'ERROR';

export function EvidencePageChrome({
  eyebrow,
  title,
  description,
  source,
  state = 'UNKNOWN',
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  source: string;
  state?: EvidenceState;
  children?: ReactNode;
}) {
  const variant: 'success' | 'warning' | 'error' | 'default' = state === 'LIVE' ? 'success' : state === 'STALE' || state === 'DEGRADED' ? 'warning' : state === 'ERROR' ? 'error' : 'default';
  return (
    <div className="mb-4 rounded-2xl border border-slate-800/80 bg-slate-950/50 overflow-hidden">
      <div className="px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[9px] font-mono tracking-[0.24em] text-cyan-400 uppercase">{eyebrow}</div>
          <div className="mt-1 flex items-center gap-2 flex-wrap">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-100 font-mono">{title}</h1>
            <Badge variant={variant} size="sm" liveDot={state === 'LIVE'}>{state}</Badge>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500 font-mono">{description}</p>
        </div>
        <div className="flex items-center gap-3 text-[9px] font-mono uppercase tracking-wider text-slate-500">
          <span className="inline-flex items-center gap-1.5"><Database className="w-3.5 h-3.5 text-cyan-400" /> SOURCE <b className="text-slate-300 normal-case">{source}</b></span>
          <span className="inline-flex items-center gap-1.5"><Activity className="w-3.5 h-3.5 text-emerald-400" /> OBSERVED</span>
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-amber-400" /> POLICY / AUTH</span>
        </div>
      </div>
      {children && <div className="px-4 py-2 border-t border-slate-800/70 bg-slate-900/20">{children}</div>}
    </div>
  );
}
