import { AlertTriangle, ShieldOff } from 'lucide-react';
import type { SecurityIncident } from '../../../store/useStore';
import { cn } from '../../../lib/utils';

interface IncidentBannerProps {
  incidents: ReadonlyArray<SecurityIncident>;
  onNeutralize: (id: string) => void;
  onOpen: (id: string) => void;
  neutralizingId?: string | null;
}

function ageLabel(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '—';
  const sec = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (sec < 60) return `${sec}s`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h`;
  return `${Math.floor(sec / 86400)}d`;
}

const SEVERITY_DOT: Record<SecurityIncident['severity'], string> = {
  critical: 'bg-rose-400',
  high: 'bg-amber-400',
  medium: 'bg-yellow-400',
  low: 'bg-slate-400',
  unknown: 'bg-slate-500',
};

export function IncidentBanner({
  incidents,
  onNeutralize,
  onOpen,
  neutralizingId,
}: IncidentBannerProps) {
  if (incidents.length === 0) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/[0.08] overflow-hidden"
    >
      <div className="flex items-start gap-3 px-4 py-3 border-b border-rose-500/20">
        <AlertTriangle className="w-4 h-4 text-rose-300 mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="text-sm text-rose-100 font-medium">
            {incidents.length} open incident{incidents.length === 1 ? '' : 's'} requiring attention
          </div>
          <div className="text-xs text-rose-200/70 mt-0.5">
            Each requires a gated neutralize action. All actions are governed and audited.
          </div>
        </div>
      </div>

      <ul className="divide-y divide-rose-500/15">
        {incidents.map((incident) => {
          const busy = neutralizingId === incident.id;
          return (
            <li
              key={incident.id}
              className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 px-4 py-2.5"
            >
              <button
                type="button"
                onClick={() => onOpen(incident.id)}
                className="flex items-center gap-2 text-left min-w-0 flex-1 group"
              >
                <span
                  className={cn('h-1.5 w-1.5 rounded-full shrink-0', SEVERITY_DOT[incident.severity])}
                  aria-hidden="true"
                />
                <code className="font-mono text-[10px] text-rose-200/80 shrink-0">
                  {incident.id.slice(0, 12)}
                </code>
                <span className="text-xs text-rose-100 truncate group-hover:underline">
                  {incident.title ?? incident.description ?? 'Untitled incident'}
                </span>
              </button>

              <div className="flex items-center gap-3 text-[10px] font-mono text-rose-200/60 shrink-0">
                <span>open {ageLabel(incident.detectedAt)}</span>
                <span>·</span>
                <span>{incident.threatActor ?? 'unknown actor'}</span>
                {incident.affectedNodes != null && (
                  <>
                    <span>·</span>
                    <span>{incident.affectedNodes} nodes</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onNeutralize(incident.id)}
                  disabled={busy}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-medium transition-colors',
                    busy
                      ? 'bg-rose-500/10 text-rose-200/50 cursor-wait'
                      : 'bg-rose-500/20 text-rose-100 hover:bg-rose-500/30',
                  )}
                >
                  <ShieldOff className="w-3 h-3" aria-hidden="true" />
                  {busy ? 'Neutralizing…' : 'Neutralize'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpen(incident.id)}
                  className="px-2 py-1 rounded-md text-[10px] text-rose-200/80 hover:text-rose-100 hover:bg-rose-500/10 transition-colors"
                >
                  Open
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
