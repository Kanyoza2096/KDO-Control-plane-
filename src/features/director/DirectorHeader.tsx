// frontend/src/features/director/DirectorHeader.tsx
import type { Posture } from './directorPosture';
import { POSTURE_LABEL, POSTURE_TEXT_CLASS } from './directorPosture';

type Props = {
  posture: Posture;
  version: string | null;
  uptimeHours: number | null;
  observedAt: number | null;
  freshnessBudgetMs: number;
};

function formatUptime(hours: number | null): string | null {
  if (hours == null) return null;
  if (hours < 1) return `${Math.round(hours * 60)}m uptime`;
  if (hours < 48) return `${hours.toFixed(1)}h uptime`;
  return `${Math.round(hours / 24)}d uptime`;
}

export function DirectorHeader({
  posture,
  version,
  uptimeHours,
  observedAt,
  freshnessBudgetMs,
}: Props) {
  const ageMs = observedAt ? Date.now() - observedAt : null;
  const stale = ageMs !== null && ageMs > freshnessBudgetMs;

  return (
    <header className="director-header border-b border-white/10 pb-4">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="text-xl font-semibold tracking-wide text-zinc-100">
          DIRECTOR
        </h1>
        <span className="text-sm text-zinc-400">
          Executive brain — status, tasks, briefing
        </span>

        <span
          className={`ml-auto text-sm font-medium ${POSTURE_TEXT_CLASS[posture]}`}
        >
          {POSTURE_LABEL[posture]}
        </span>

        {version && (
          <span className="text-xs text-zinc-500">v{version}</span>
        )}

        {formatUptime(uptimeHours) && (
          <span className="text-xs text-zinc-500">{formatUptime(uptimeHours)}</span>
        )}

        {ageMs !== null && (
          <span
            className={`text-xs ${stale ? 'text-amber-400' : 'text-zinc-500'}`}
          >
            observed {Math.round(ageMs / 1000)}s ago
            {stale ? ' · stale' : ''}
          </span>
        )}
      </div>
    </header>
  );
}
