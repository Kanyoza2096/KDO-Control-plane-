import type { Posture } from './directorPosture';
import { POSTURE_DOT_CLASS } from './directorPosture';
import { useDirectorNavigation } from './directorNavigation';

type Props = { question: string; conclusion: string; status: Posture; facts: string[]; to: string; span?: 'full' };

export function DirectorCard({ question, conclusion, status, facts, to, span }: Props) {
  const { navigate } = useDirectorNavigation();
  return (
    <button type="button" onClick={() => navigate(to)}
      className={['director-card group block w-full text-left rounded-lg border border-white/10 bg-black/40 p-5', 'transition hover:border-white/30 hover:bg-black/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/40', span === 'full' ? 'md:col-span-2' : ''].join(' ')}>
      <div className="text-xs uppercase tracking-wide text-zinc-400">{question}</div>
      <div className="mt-2 flex items-center gap-2 text-lg font-medium text-zinc-100">
        <span className={'inline-block h-2 w-2 rounded-full ' + POSTURE_DOT_CLASS[status]} />{conclusion}
      </div>
      {facts.length > 0 && <ul className="mt-3 space-y-1 text-sm text-zinc-400">{facts.map((fact, index) => <li key={index}>{fact}</li>)}</ul>}
      <div className="mt-4 text-xs text-zinc-500 group-hover:text-zinc-300">Open →</div>
    </button>
  );
}
