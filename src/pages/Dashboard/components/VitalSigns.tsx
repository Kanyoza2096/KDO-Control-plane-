import { Activity, Radio, ShieldCheck, Workflow } from 'lucide-react';
import type { ReactNode } from 'react';
import { STATE, type StateTone } from '../../../lib/state-colors';
import { cn } from '../../../lib/utils';

export interface VitalSignal {
  key: string;
  label: string;
  value: string;
  tone: StateTone;
  icon: ReactNode;
  hint?: string;
}

interface VitalSignsProps {
  signals: ReadonlyArray<VitalSignal>;
}

export function VitalSigns({ signals }: VitalSignsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-xl overflow-hidden border border-white/[0.07] bg-white/[0.06]">
      {signals.map((s) => (
        <VitalSignCell key={s.key} signal={s} />
      ))}
    </div>
  );
}

function VitalSignCell({ signal }: { signal: VitalSignal }) {
  const visual = STATE[signal.tone];
  return (
    <div
      role="status"
      aria-label={`${signal.label}: ${signal.value}`}
      className="bg-[#0b0f14] px-3.5 py-3 flex flex-col gap-1.5 min-w-0"
    >
      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
        <span className={visual.text}>{signal.icon}</span>
        <span className="tracking-wide">{signal.label}</span>
      </div>
      <div className="flex items-center gap-1.5 min-w-0">
        <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', visual.dot)} aria-hidden="true" />
        <span className={cn('font-mono text-xs font-medium truncate', visual.text)}>
          {signal.value}
        </span>
      </div>
      {signal.hint && (
        <div className="text-[10px] text-slate-600 font-mono truncate">{signal.hint}</div>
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
      hint: args.wsConnected ? 'ws://bus' : 'reconnecting…',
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
          ? `${args.activeWorkflows} / ${args.totalWorkflows} active`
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
