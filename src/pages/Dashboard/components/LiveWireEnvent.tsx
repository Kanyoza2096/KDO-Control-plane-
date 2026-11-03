import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  Rocket,
  ShieldCheck,
  User,
  Zap,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../../lib/utils';

export type EventKind =
  | 'deploy'
  | 'incident'
  | 'incident_resolved'
  | 'policy_change'
  | 'workflow_run'
  | 'user_action'
  | 'system';

export interface WireEvent {
  id: string;
  kind: EventKind;
  actor: string;
  summary: string;
  target?: string;
  at: number;
}

const KIND_META: Record<EventKind, { icon: ReactNode; tone: string }> = {
  deploy: { icon: <Rocket className="w-3.5 h-3.5" />, tone: 'text-cyan-300' },
  incident: { icon: <AlertTriangle className="w-3.5 h-3.5" />, tone: 'text-rose-300' },
  incident_resolved: {
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    tone: 'text-emerald-300',
  },
  policy_change: {
    icon: <ShieldCheck className="w-3.5 h-3.5" />,
    tone: 'text-amber-300',
  },
  workflow_run: { icon: <GitBranch className="w-3.5 h-3.5" />, tone: 'text-violet-300' },
  user_action: { icon: <User className="w-3.5 h-3.5" />, tone: 'text-slate-400' },
  system: { icon: <Zap className="w-3.5 h-3.5" />, tone: 'text-slate-400' },
};

function relativeTime(at: number): string {
  const sec = Math.floor((Date.now() - at) / 1000);
  if (sec < 5) return 'now';
  if (sec < 60) return `${sec}s`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h`;
  return `${Math.floor(sec / 86400)}d`;
}

interface LiveWireEventProps {
  event: WireEvent;
  onOpen?: (id: string) => void;
}

export function LiveWireEvent({ event, onOpen }: LiveWireEventProps) {
  const meta = KIND_META[event.kind];

  return (
    <li className="group relative flex items-start gap-2.5 px-3 py-2 hover:bg-white/[0.025] transition-colors">
      <span
        className={cn(
          'mt-0.5 shrink-0 flex items-center justify-center w-6 h-6 rounded-md',
          'bg-white/[0.03] border border-white/[0.06]',
          meta.tone,
        )}
        aria-hidden="true"
      >
        {meta.icon}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="text-xs text-slate-200 truncate">{event.summary}</span>
          {event.target && (
            <code className="font-mono text-[10px] text-slate-500 truncate">
              {event.target}
            </code>
          )}
        </div>
        <div className="flex items-center gap-1.5 mt-0.5 text-[10px] font-mono text-slate-500">
          <span>@{event.actor}</span>
          <span>·</span>
          <span>{relativeTime(event.at)}</span>
        </div>
      </div>

      {onOpen && (
        <button
          type="button"
          onClick={() => onOpen(event.id)}
          className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-slate-400 hover:text-slate-100 px-1.5 py-0.5 rounded hover:bg-white/5"
          aria-label={`Open event ${event.id}`}
        >
          open
        </button>
      )}
    </li>
  );
}
