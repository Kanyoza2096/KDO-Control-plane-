import type { ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Clock3,
  MinusCircle,
  ShieldX,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type OperatorStateTone = 'live' | 'healthy' | 'stale' | 'degraded' | 'blocked' | 'unknown';

const STATE_META: Record<OperatorStateTone, { label: string; icon: LucideIcon }> = {
  live: { label: 'Live', icon: Activity },
  healthy: { label: 'Healthy', icon: CheckCircle2 },
  stale: { label: 'Stale', icon: Clock3 },
  degraded: { label: 'Degraded', icon: AlertTriangle },
  blocked: { label: 'Blocked', icon: ShieldX },
  unknown: { label: 'Unknown', icon: CircleDashed },
};

export function OperatorStatus({
  state,
  label,
  detail,
  className,
}: {
  state: OperatorStateTone;
  label?: ReactNode;
  detail?: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn('kdo-operator-status', `is-${state}`, className)} role="status">
      <span className="kdo-operator-status__dot" aria-hidden="true" />
      <span className="kdo-operator-status__label">{label ?? STATE_META[state].label}</span>
      {detail && <span className="kdo-operator-status__detail">{detail}</span>}
    </span>
  );
}

export function OperatorStatePanel({
  state = 'unknown',
  title,
  detail,
  action,
  icon,
  className,
}: {
  state?: OperatorStateTone;
  title: ReactNode;
  detail: ReactNode;
  action?: ReactNode;
  icon?: LucideIcon;
  className?: string;
}) {
  const Icon = icon ?? (state === 'blocked' || state === 'degraded' ? AlertTriangle : state === 'stale' ? MinusCircle : STATE_META[state].icon);
  const alert = state === 'blocked' || state === 'degraded';

  return (
    <section
      className={cn('kdo-operator-state-panel', `is-${state}`, className)}
      role={alert ? 'alert' : 'status'}
    >
      <span className="kdo-operator-state-panel__icon" aria-hidden="true"><Icon /></span>
      <div className="min-w-0">
        <h3 className="kdo-operator-state-panel__title">{title}</h3>
        <p className="kdo-operator-state-panel__detail">{detail}</p>
        {action && <div className="kdo-operator-state-panel__action">{action}</div>}
      </div>
    </section>
  );
}
