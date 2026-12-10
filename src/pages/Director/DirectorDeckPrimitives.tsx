import type { ReactNode } from 'react';
import { AlertTriangle, CircleHelp, Clock3, Loader2, Radio, ShieldAlert } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { DirectorSourceState } from './useDirectorSource';

export type DeckTone = 'verified' | 'active' | 'caution' | 'danger' | 'neutral' | 'advisory' | 'loading';

export function toneForStatus(value: string | null | undefined): DeckTone {
  const key = String(value ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (!key) return 'neutral';
  if (['verified', 'healthy'].includes(key)) return 'verified';
  if (['critical', 'failed', 'blocked', 'error', 'unavailable', 'down', 'offline', 'denied', 'revoked', 'rejected', 'expired', 'cancelled', 'canceled'].includes(key)) return 'danger';
  if (['degraded', 'warning', 'stale', 'partial', 'awaiting', 'awaiting_approval', 'approval', 'approval_required', 'pending', 'uncertain', 'retry_pending'].includes(key)) return 'caution';
  if (['observed', 'active', 'executing', 'running', 'started', 'queued', 'assigned', 'approved', 'completed', 'complete', 'success', 'succeeded', 'ready', 'operational', 'nominal', 'online', 'up', 'resolved'].includes(key)) return 'active';
  if (['advisory', 'preview', 'recommendation', 'suggest', 'suggested'].includes(key)) return 'advisory';
  if (['idle', 'stopped', 'unknown', 'unestablished', 'not_supplied', 'empty', 'none'].includes(key)) return 'neutral';
  return 'neutral';
}

export function isSourcePending(state: DirectorSourceState): boolean {
  return state === 'LOADING' || state === 'UNKNOWN';
}

export function sourceTone(state: DirectorSourceState): DeckTone {
  if (state === 'OBSERVED') return 'active';
  if (state === 'EMPTY') return 'neutral';
  if (state === 'LOADING') return 'loading';
  if (state === 'STALE') return 'caution';
  if (state === 'UNAVAILABLE') return 'caution';
  if (state === 'ERROR') return 'danger';
  return 'neutral';
}

export function formatTime(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return 'TIME UNKNOWN';
  const ms = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(ms)) return 'TIME UNKNOWN';
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return 'TIME UNKNOWN';
  const ms = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(ms)) return 'TIME UNKNOWN';
  return new Date(ms).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function formatRelative(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'time not supplied';
  const delta = Date.now() - value;
  if (delta < 45_000) return 'just now';
  if (delta < 3_600_000) return `${Math.max(1, Math.round(delta / 60_000))}m ago`;
  if (delta < 86_400_000) return `${Math.round(delta / 3_600_000)}h ago`;
  return `${Math.round(delta / 86_400_000)}d ago`;
}

export function shortId(value: string | null | undefined, head = 8, tail = 4): string {
  if (!value) return 'NOT SUPPLIED';
  if (value.length <= head + tail + 1) return value;
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export function Badge({ children, tone = 'neutral', dot = false, className }: {
  children: ReactNode;
  tone?: DeckTone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span className={cn('kdo-dd-badge', `is-${tone}`, className)}>
      {dot && <i className="kdo-dd-badge__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function SourceBadge({ state, label }: { state: DirectorSourceState; label?: string }) {
  return (
    <Badge tone={sourceTone(state)} dot={state === 'LOADING' || state === 'OBSERVED'}>
      {label ?? state}
    </Badge>
  );
}

export function Panel({ title, eyebrow, actions, children, className, bodyClassName }: {
  title: string;
  eyebrow?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn('kdo-dd-panel', className)}>
      <header className="kdo-dd-panel__head">
        <div className="kdo-dd-panel__heading">
          {eyebrow && <span className="kdo-dd-eyebrow">{eyebrow}</span>}
          <h2 className="kdo-dd-title">{title}</h2>
        </div>
        {actions && <div className="kdo-dd-panel__actions">{actions}</div>}
      </header>
      <div className={cn('kdo-dd-panel__body', bodyClassName)}>{children}</div>
    </section>
  );
}

export function Metric({ label, value, detail, tone = 'neutral' }: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  tone?: DeckTone;
}) {
  return (
    <div className={cn('kdo-dd-metric', `is-${tone}`)}>
      <span className="kdo-dd-metric__label">{label}</span>
      <strong className="kdo-dd-metric__value">{value}</strong>
      {detail && <span className="kdo-dd-metric__detail">{detail}</span>}
    </div>
  );
}

export function EmptyState({ title, detail, tone = 'neutral', icon = 'help' }: {
  title: string;
  detail: string;
  tone?: DeckTone;
  icon?: 'help' | 'warning' | 'clock' | 'radio';
}) {
  const Icon = icon === 'warning' ? AlertTriangle : icon === 'clock' ? Clock3 : icon === 'radio' ? Radio : CircleHelp;
  return (
    <div className={cn('kdo-dd-empty', `is-${tone}`)} role="status">
      <Icon className="kdo-dd-empty__icon" aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        <p>{detail}</p>
      </div>
    </div>
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="kdo-dd-empty is-loading" role="status">
      <Loader2 className="kdo-dd-empty__icon is-spinning" aria-hidden="true" />
      <div>
        <strong>{label}</strong>
        <p>No observation is asserted until the source responds.</p>
      </div>
    </div>
  );
}

export function SourceNote({ label, state, observedAt, readAt, count, error, path }: {
  label: string;
  state: DirectorSourceState;
  observedAt: number | null;
  readAt: number | null;
  count: number | null;
  error: string | null;
  path?: string;
}) {
  return (
    <div className="kdo-dd-source">
      <div className="kdo-dd-source__top">
        <span className="kdo-dd-source__label">{label}</span>
        <SourceBadge state={state} />
      </div>
      <div className="kdo-dd-source__meta">
        <span>{count === null ? 'count unknown' : `${count} record${count === 1 ? '' : 's'}`}</span>
        <span>observed {formatTime(observedAt)}</span>
        <span>read {formatRelative(readAt)}</span>
      </div>
      {path && <div className="kdo-dd-source__path">{path}</div>}
      {error && <div className="kdo-dd-source__error">{error}</div>}
    </div>
  );
}

export function GovernanceBoundary({ compact = false }: { compact?: boolean }) {
  return (
    <div className={cn('kdo-dd-governance', compact && 'is-compact')}>
      <ShieldAlert className="kdo-dd-governance__icon" aria-hidden="true" />
      <div>
        <strong>Intelligence is not execution authority.</strong>
        <p>
          Observation, recommendation, preview, admission, approval and execution remain separate
          governed transitions. This surface never dispatches from a preview or infers approval.
        </p>
      </div>
    </div>
  );
}
