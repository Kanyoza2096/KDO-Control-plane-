import { ArrowUpRight, BrainCircuit, ShieldCheck } from 'lucide-react';
import type { DirectorSnapshot } from '../../pages/Director/useDirectorSnapshot';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';

function tone(posture: string) {
  if (posture === 'healthy') return 'border-emerald-400/25 bg-emerald-400/[0.05] text-emerald-200';
  if (posture === 'degraded') return 'border-amber-400/25 bg-amber-400/[0.05] text-amber-200';
  if (posture === 'critical') return 'border-rose-400/25 bg-rose-400/[0.05] text-rose-200';
  return 'border-slate-600/40 bg-slate-500/[0.05] text-slate-300';
}

export function DirectorMissionLinkView({ snapshot, onOpen }: { snapshot: DirectorSnapshot; onOpen: () => void }) {
  const facts = [snapshot.system, snapshot.activity].flatMap((card) => card.facts).slice(0, 4);
  return (
    <section className="mc-panel" aria-label="Director conversation link">
      <div className="mc-panel-head">
        <div>
          <span className="mc-label">TERTIARY · DIRECTOR</span>
          <h2>Linked conversation</h2>
          <span className="mc-evidence-key">READ-ONLY PROJECTION</span>
        </div>
        <BrainCircuit className="h-5 w-5 text-cyan-300" />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className={cn('rounded-full border px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.1em]', tone(snapshot.overallPosture))}>
          {snapshot.loading ? 'loading' : snapshot.overallPosture}
        </span>
        {snapshot.version && <span className="font-mono text-[9px] text-slate-500">v{snapshot.version}</span>}
        {snapshot.observedAt && <span className="font-mono text-[9px] text-slate-600">observed {new Date(snapshot.observedAt).toLocaleTimeString()}</span>}
      </div>

      <p className="mt-2 text-[11px] leading-5 text-slate-400">
        {snapshot.loading
          ? 'Reading Director evidence. No conversation content is invented here.'
          : snapshot.error
            ? 'Director evidence is unavailable. The link still opens the authoritative Director surface.'
            : 'This panel links to the Director conversation. It does not duplicate or fabricate transcript content.'}
      </p>

      {facts.length > 0 && (
        <ul className="mt-2 space-y-1">
          {facts.map((fact) => <li key={fact} className="flex items-start gap-1.5 text-[10px] leading-4 text-slate-500"><ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-slate-600" />{fact}</li>)}
        </ul>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="cyber" onClick={onOpen} rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>Open Director</Button>
        <span className="font-mono text-[9px] text-slate-600">mission events stay on the left</span>
      </div>
    </section>
  );
}
