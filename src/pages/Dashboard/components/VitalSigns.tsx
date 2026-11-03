import { Activity, Radio, ShieldCheck, Workflow } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../../lib/utils';

export type PostureTone = 'healthy' | 'degraded' | 'critical' | 'unknown' | 'live';

export interface VitalSignal {
  key: string;
  label: string;
  value: string;
  tone: PostureTone;
  icon: ReactNode;
  hint?: string;
}

const TONE_TEXT: Record<PostureTone, string> = {
  healthy:  'text-[color:var(--state-healthy-text)]',
  degraded: 'text-[color:var(--state-degraded-text)]',
  critical: 'text-[color:var(--state-critical-text)]',
  unknown:  'text-[color:var(--state-unknown-text)]',
  live:     'text-[color:var(--state-live-text)]',
};

const TONE_DOT: Record<PostureTone, string> = {
  healthy:  'bg-[color:var(--state-healthy-dot)]',
  degraded: 'bg-[color:var(--state-degraded-dot)]',
  critical: 'bg-[color:var(--state-critical-dot)]',
  unknown:  'bg-[color:var(--state-unknown-dot)]',
  live:     'bg-[color:var(--state-live-dot)]',
};

interface VitalSignsProps {
  signals: ReadonlyArray<VitalSignal>;
}

export function VitalSigns({ signals }: VitalSignsProps) {
  return (
    <div
      className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-xl overflow-hidden border"
      style={{
        borderColor: 'var(--brand-border)',
        backgroundColor: 'var(--surface-divider)',
      }}
    >
      {signals.map((s) => (
        <VitalSignCell key={s.key} signal={s} />
      ))}
    </div>
  );
}

function VitalSignCell({ signal }: { signal: VitalSignal }) {
  return (
    <div
      role="status"
      aria-label={`${signal.label}: ${signal.value}`}
      className="cc-vital-cell"
    >
      <div className="flex items-center gap-1.5 text-[10px] text-[color:var(--brand-text-muted)]">
        <span className={TONE_TEXT[signal.tone]}>{signal.icon}</span>
        <span className="tracking-wide">{signal.label}</span>
      </div>
      <div className="flex items-center gap-1.5 min-w-0">
        <span
          className={cn('h-1.5 w-1.5 rounded-full shrink-0', TONE_DOT[signal.tone])}
          aria-hidden="true"
        />
        <span className={cn('font-mono text-xs font-medium truncate', TONE_TEXT[signal.tone])}>
          {signal.value}
        </span>
      </div>
      {signal.hint && (
        <div className="text-[10px] text-[color:var(--brand-text-muted)] font-mono truncate">
          {signal.hint}
        </div>
      )}
    </div>
  );
}

export function buildVitalSignals(args: {
  wsConnected: boolean;
  live: boolean;
  lastSyncLabel: string;
  activeWorkflows: number;
  totalWorkflows: number;
  criticalIncidents: number;
}): VitalSignal[] {
  return [
    {
      key: 'realtime',
      label: 'Realtime bus',
      value: args.wsConnected ? 'Connected' : 'Disconnected',
      tone: args.wsConnected ? 'healthy' : 'degraded',
      icon: <Radio className="w-3 h-3" />,
      hint: args.wsConnected ? 'socket.io' : 'reconnecting…',
    },
    {
      key: 'telemetry',
      label: 'Telemetry',
      value: args.live ? 'Live' : 'Unavailable',
      tone: args.live ? 'live' : 'degraded',
      icon: <Activity className="w-3 h-3" />,
      hint: args.live ? args.lastSyncLabel : 'no source',
    },
    {
      key: 'workflows',
      label: 'Workflows',
      value:
        args.totalWorkflows > 0
          ? `${args.activeWorkflows}/${args.totalWorkflows} active`
          : 'None',
      tone:
        args.totalWorkflows === 0
          ? 'unknown'
          : args.activeWorkflows > 0
            ? 'live'
            : 'unknown',
      icon: <Workflow className="w-3 h-3" />,
    },
    {
      key: 'guardian',
      label: 'Guardian',
      value:
        args.criticalIncidents > 0
          ? `${args.criticalIncidents} critical`
          : args.live
            ? 'Clear'
            : 'Unknown',
      tone:
        args.criticalIncidents > 0
          ? 'critical'
          : args.live
            ? 'healthy'
            : 'unknown',
      icon: <ShieldCheck className="w-3 h-3" />,
    },
  ];
}
