import { AlertTriangle } from 'lucide-react';
import { cn } from '../../../lib/utils';

export interface Incident {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium';
  openedAt: number;
  owner: string;
}

interface IncidentBannerProps {
  incidents: ReadonlyArray<Incident>;
  onAcknowledge: (id: string) => void;
  onSnooze: (id: string) => void;
  onOpen: (id: string) => void;
}

function ageLabel(openedAt: number): string {
  const sec = Math.floor((Date.now() - openedAt) / 1000);
  if (sec < 60) return `${sec}s`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h`;
  return `${Math.floor(sec / 86400)}d`;
}

export function IncidentBanner({
  incidents,
  onAcknowledge,
  onSnooze,
  onOpen,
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
            {incidents.length} open critical incident
            {incidents.length === 1 ? '' : 's'}
          </div>
          <div className="text-xs text-rose-200/70 mt-0.5">
            Guardian escalated these to the on-call rotation.
          </div>
        </div>
      </div>

      <ul className="divide-y divide-rose-500/15">
        {incidents.map((incident) => (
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
                className={cn(
                  'h-1.5 w-1.5 rounded-full shrink-0',
                  incident.severity === 'critical' && 'bg-rose-400',
                  incident.severity === 'high' && 'bg-amber-400',
                  incident.severity === 'medium' && 'bg-yellow-400',
                )}
                aria-hidden="true"
              />
              <code className="font-mono text-[10px] text-rose-200/80 shrink-0">
                {incident.id}
              </code>
              <span className="text-xs text-rose-100 truncate group-hover:underline">
                {incident.title}
              </span>
            </button>

            <div className="flex items-center gap-3 text-[10px] font-mono text-rose-200/60 shrink-0">
              <span>open {ageLabel(incident.openedAt)}</span>
              <span>·</span>
              <span>@{incident.owner}</span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <ActionButton onClick={() => onAcknowledge(incident.id)} label="Ack" />
              <ActionButton onClick={() => onSnooze(incident.id)} label="Snooze" />
              <ActionButton onClick={() => onOpen(incident.id)} label="Open" primary />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActionButton({
  onClick,
  label,
  primary,
}: {
  onClick: () => void;
  label: string;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'px-2 py-1 rounded-md text-[10px] font-medium transition-colors',
        primary
          ? 'bg-rose-500/20 text-rose-100 hover:bg-rose-500/30'
          : 'text-rose-200/80 hover:text-rose-100 hover:bg-rose-500/10',
      )}
    >
      {label}
    </button>
  );
}
