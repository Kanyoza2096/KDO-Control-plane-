import { useMemo, useState, type ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CircleDashed,
  Clock3,
  FileSearch,
  GitMerge,
  Inbox,
  LockKeyhole,
  Radio,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { formatAge } from '../../lib/observability';
import { OperatorStatus, type OperatorStateTone } from '../ui/OperatorState';
import type {
  AttentionAction,
  AttentionLifecycleStage,
  AttentionPaginationState,
  AttentionSeverity,
  AttentionSourceSummary,
  OperationalAttentionItem,
  OperationalAttentionProjection,
} from '../../lib/operationalAttention';
import { attentionItemMatchesFilter } from '../../lib/operationalAttention';

export type AttentionFilter = 'all' | 'decisions' | 'executing' | 'evidence' | 'director';

export interface AttentionActionFeedback {
  itemId: string;
  actionLabel: string;
  state: 'SUBMITTED' | 'RETURNED' | 'FAILED' | 'DENIED';
  message: string;
  at: string;
}

const FILTERS: Array<{ id: AttentionFilter; label: string }> = [
  { id: 'all', label: 'All activity' },
  { id: 'decisions', label: 'Needs decision' },
  { id: 'executing', label: 'In flight' },
  { id: 'evidence', label: 'Evidence' },
  { id: 'director', label: 'Director' },
];

const KIND_META: Record<OperationalAttentionItem['kind'], { label: string; icon: LucideIcon }> = {
  approval: { label: 'APPROVAL', icon: ShieldAlert },
  execution: { label: 'EXECUTION', icon: Activity },
  reconciliation: { label: 'RECONCILIATION', icon: GitMerge },
  incident: { label: 'INCIDENT', icon: AlertTriangle },
  security: { label: 'SECURITY', icon: ShieldCheck },
  evidence: { label: 'EVIDENCE GAP', icon: FileSearch },
  director_alert: { label: 'DIRECTOR ALERT', icon: Radio },
  director_recommendation: { label: 'DIRECTOR ADVISORY', icon: Sparkles },
};

const SEVERITY_TONE: Record<AttentionSeverity, string> = {
  critical: 'is-critical',
  high: 'is-high',
  medium: 'is-medium',
  low: 'is-low',
  info: 'is-info',
};

const SOURCE_TONE: Record<AttentionSourceSummary['state'], string> = {
  OBSERVED: 'is-observed',
  EMPTY: 'is-empty',
  ERROR: 'is-error',
  UNAVAILABLE: 'is-unavailable',
  STALE: 'is-stale',
  DEGRADED: 'is-degraded',
  LOADING: 'is-loading',
  UNKNOWN: 'is-unknown',
};

const CORE_LIFECYCLE: AttentionLifecycleStage[] = [
  'PROPOSED',
  'AWAITING_APPROVAL',
  'AUTHORISED',
  'QUEUED',
  'RUNNING',
  'VERIFYING',
  'COMPLETED',
];

const TERMINAL_LIFECYCLE = new Set<AttentionLifecycleStage>(['FAILED', 'CANCELLED', 'UNCERTAIN', 'BLOCKED']);

function lifecycleLabel(stage: AttentionLifecycleStage): string {
  return stage.replaceAll('_', ' ');
}

function overallTone(projection: OperationalAttentionProjection): OperatorStateTone {
  const unavailable = projection.sources.filter((source) => ['ERROR', 'UNAVAILABLE'].includes(source.state)).length;
  const critical = projection.counts.critical;
  if (critical > 0) return 'degraded';
  if (unavailable > 0) return 'stale';
  if (projection.items.length === 0) return 'unknown';
  return 'live';
}

function overallLabel(projection: OperationalAttentionProjection): string {
  if (projection.counts.critical > 0) return `${projection.counts.critical} critical signal${projection.counts.critical === 1 ? '' : 's'}`;
  const unavailable = projection.sources.filter((source) => ['ERROR', 'UNAVAILABLE'].includes(source.state)).length;
  if (unavailable > 0) return `${unavailable} source${unavailable === 1 ? '' : 's'} unavailable`;
  if (projection.items.length === 0) return 'No ambient activity observed';
  return `${projection.items.length} ambient item${projection.items.length === 1 ? '' : 's'}`;
}

function KindBadge({ kind }: { kind: OperationalAttentionItem['kind'] }) {
  const meta = KIND_META[kind];
  const Icon = meta.icon;
  return (
    <span className="kdo-attention-kind">
      <Icon aria-hidden="true" />
      {meta.label}
    </span>
  );
}

function OriginTag({ origin }: { origin: 'BACKEND' | 'DERIVED' }) {
  return (
    <span className={cn('kdo-attention-origin', origin === 'BACKEND' ? 'is-backend' : 'is-derived')}>
      {origin === 'BACKEND' ? 'BACKEND' : 'DERIVED'}
    </span>
  );
}

function SourceChip({ source }: { source: AttentionSourceSummary }) {
  return (
    <div className={cn('kdo-attention-source', SOURCE_TONE[source.state])} title={source.detail}>
      <span className="kdo-attention-source__dot" aria-hidden="true" />
      <span className="kdo-attention-source__name">{source.label}</span>
      <span className="kdo-attention-source__state">{source.state}</span>
      <span className="kdo-attention-source__count">{source.recordCount === null ? '—' : source.recordCount}</span>
    </div>
  );
}

function LifecycleRail({ item }: { item: OperationalAttentionItem }) {
  const stage = item.lifecycle.stage;
  const observed = new Set(item.lifecycle.stagesObserved);
  const terminal = TERMINAL_LIFECYCLE.has(stage);
  return (
    <div className="kdo-attention-lifecycle">
      <ol aria-label="Action lifecycle reported by the backend">
        {CORE_LIFECYCLE.map((step) => {
          const isObserved = observed.has(step);
          const isCurrent = stage === step;
          return (
            <li
              key={step}
              className={cn('kdo-attention-lifecycle__step', isObserved && 'is-observed', isCurrent && 'is-current')}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <span className="kdo-attention-lifecycle__dot" aria-hidden="true" />
              <span>{lifecycleLabel(step)}</span>
            </li>
          );
        })}
      </ol>
      {terminal && (
        <div className={cn('kdo-attention-lifecycle__terminal', `is-${stage.toLowerCase()}`)} role="status">
          <XCircle aria-hidden="true" />
          <span>{lifecycleLabel(stage)}</span>
        </div>
      )}
      <p className="kdo-attention-lifecycle__note">
        Only backend-exposed states are marked. Unmarked stages were not reported, not inferred.
        {item.lifecycle.completionVerified === true && ' Outcome explicitly verified by backend evidence.'}
        {item.lifecycle.completionVerified === false && ' Completion was reported without explicit verification evidence.'}
      </p>
    </div>
  );
}

function ActionButton({
  action,
  busy,
  onAction,
}: {
  action: AttentionAction;
  busy: boolean;
  onAction: (action: AttentionAction) => void;
}) {
  return (
    <div className="kdo-attention-action">
      <button
        type="button"
        className={cn(
          'kdo-attention-action__button',
          action.permission === 'APPROVE' && 'is-approve',
          action.permission === 'READ' && 'is-read',
        )}
        disabled={!action.available || busy}
        onClick={() => onAction(action)}
        aria-describedby={`${action.id}-boundary`}
        title={action.reason}
      >
        {busy ? <RefreshCw className="animate-spin" aria-hidden="true" /> : action.permission === 'READ' ? <ArrowRight aria-hidden="true" /> : <ShieldCheck aria-hidden="true" />}
        {busy ? 'Working…' : action.label}
      </button>
      <p id={`${action.id}-boundary`} className="kdo-attention-action__boundary">
        {action.executionBoundary}
        {!action.available && <span className="kdo-attention-action__reason"> {action.reason}</span>}
      </p>
    </div>
  );
}

export function OperationalAttentionDetail({
  item,
  busyActionId,
  feedback,
  onAction,
}: {
  item: OperationalAttentionItem;
  busyActionId: string | null;
  feedback: AttentionActionFeedback | null;
  onAction: (item: OperationalAttentionItem, action: AttentionAction) => void;
}) {
  const itemFeedback = feedback?.itemId === item.id ? feedback : null;
  return (
    <section
      className="kdo-attention-detail"
      aria-label={`Operational detail for ${item.title}`}
      data-kind={item.kind}
    >
      <header className="kdo-attention-detail__head">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <KindBadge kind={item.kind} />
            <span className={cn('kdo-attention-severity', SEVERITY_TONE[item.severity])}>{item.severity.toUpperCase()}</span>
            <span className="kdo-attention-freshness">SOURCE {item.source.freshness}</span>
          </div>
          <h3>{item.title}</h3>
          <p className="kdo-attention-detail__summary">{item.summary}</p>
        </div>
      </header>

      <div className="kdo-attention-provenance">
        <div>
          <span>SOURCE</span>
          <strong>{item.source.label}</strong>
          <small>{item.source.path}</small>
        </div>
        <div>
          <span>OBSERVED</span>
          <strong>{item.source.observedAt ? formatAge(item.source.observedAt) : 'TIME UNKNOWN'}</strong>
          <small>{item.source.observedAt ?? 'No backend timestamp supplied'}</small>
        </div>
        <div>
          <span>AUTHORITY</span>
          <strong>{item.source.authority}</strong>
          <small>Projected, not re-authored</small>
        </div>
        <div>
          <span>FRESHNESS</span>
          <strong>{item.source.freshness}</strong>
          <small>{item.source.state} · {item.source.freshness === 'FRESH' ? 'Observation state only' : 'Decisions disabled until fresh'}</small>
        </div>
      </div>

      <div className="kdo-attention-detail__grid">
        <div className="kdo-attention-block">
          <div className="kdo-attention-block__title">
            <span>EXPLANATION</span>
            <OriginTag origin={item.explanation.origin} />
          </div>
          <p>{item.explanation.text}</p>
        </div>
        <div className="kdo-attention-block">
          <div className="kdo-attention-block__title">
            <span>IMPACT</span>
            <OriginTag origin={item.impact.origin} />
          </div>
          <p>{item.impact.text}</p>
        </div>
        <div className="kdo-attention-block kdo-attention-block--recommendation">
          <div className="kdo-attention-block__title">
            <span>RECOMMENDED NEXT STEP · ADVISORY ONLY</span>
            {item.recommendation && <OriginTag origin={item.recommendation.origin} />}
          </div>
          {item.recommendation ? (
            <p>{item.recommendation.text}</p>
          ) : (
            <p className="kdo-attention-muted">No recommendation was supplied by the backend or derived from the observed lifecycle.</p>
          )}
          <p className="kdo-attention-boundary">A recommendation is not approval, admission, or execution authority.</p>
        </div>
      </div>

      <div className="kdo-attention-block">
        <div className="kdo-attention-block__title">
          <span>EVIDENCE</span>
          <span className={cn('kdo-attention-evidence-state', `is-${item.evidence.state.toLowerCase()}`)}>{item.evidence.state.replaceAll('_', ' ')}</span>
        </div>
        {item.evidence.state === 'UNAVAILABLE' ? (
          <p className="kdo-attention-muted">The source did not provide evidence. Unavailable is not healthy.</p>
        ) : item.evidence.state === 'NONE_REPORTED' ? (
          <p className="kdo-attention-muted">No evidence fields were reported. Absence of evidence is not success.</p>
        ) : (
          <>
            {item.evidence.facts.length > 0 && (
              <dl className="kdo-attention-facts">
                {item.evidence.facts.map((fact) => (
                  <div key={`${fact.label}-${fact.value}`}>
                    <dt>{fact.label}</dt>
                    <dd title={fact.value}>{fact.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {item.evidence.refs.length > 0 && (
              <ul className="kdo-attention-refs" aria-label="Evidence references">
                {item.evidence.refs.map((ref) => <li key={ref}>{ref}</li>)}
              </ul>
            )}
          </>
        )}
      </div>

      <div className="kdo-attention-block">
        <div className="kdo-attention-block__title">
          <span>ACTION LIFECYCLE</span>
          <span className="kdo-attention-raw-status">{item.lifecycle.rawStatus ?? 'NOT REPORTED'}</span>
        </div>
        {item.lifecycle.applicable ? (
          <LifecycleRail item={item} />
        ) : (
          <p className="kdo-attention-muted">
            The action lifecycle is not applicable to this record. The backend status is shown above and is not interpreted as execution success.
          </p>
        )}
      </div>

      <div className="kdo-attention-block">
        <div className="kdo-attention-block__title">
          <span>AVAILABLE ACTIONS</span>
          <span className="kdo-attention-muted">Only actions supported by existing KDO APIs</span>
        </div>
        {item.actions.length > 0 ? (
          <div className="kdo-attention-actions">
            {item.actions.map((action) => (
              <ActionButton
                key={action.id}
                action={action}
                busy={busyActionId === action.id}
                onAction={(selected) => onAction(item, selected)}
              />
            ))}
          </div>
        ) : (
          <p className="kdo-attention-muted">No action is exposed for this record.</p>
        )}
      </div>

      {itemFeedback && (
        <div className={cn('kdo-attention-feedback', `is-${itemFeedback.state.toLowerCase()}`)} role="status" aria-live="polite">
          <strong>{itemFeedback.state}</strong>
          <span>{itemFeedback.actionLabel}</span>
          <p>{itemFeedback.message}</p>
          <small>{formatAge(itemFeedback.at)}</small>
        </div>
      )}

      <footer className="kdo-attention-detail__footer">
        <LockKeyhole aria-hidden="true" />
        <span>Intelligence is not execution authority. KCPG admission, approval and verification remain separate gates.</span>
      </footer>
    </section>
  );
}

export function OperationalAttentionPanel({
  projection,
  loading,
  error,
  selectedId,
  onSelect,
  onRefresh,
  onAction,
  busyActionId,
  feedback,
  composer,
  pagination,
  onLoadMore,
  loadingMore,
}: {
  projection: OperationalAttentionProjection;
  loading: boolean;
  error: string | null;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onRefresh: () => void;
  onAction: (item: OperationalAttentionItem, action: AttentionAction) => void;
  busyActionId: string | null;
  feedback: AttentionActionFeedback | null;
  composer?: ReactNode;
  pagination?: AttentionPaginationState | null;
  onLoadMore?: () => void;
  loadingMore?: boolean;
}) {
  const [filter, setFilter] = useState<AttentionFilter>('all');
  const filtered = useMemo(
    () => projection.items.filter((item) => attentionItemMatchesFilter(item, filter)),
    [projection.items, filter],
  );
  const selected = projection.items.find((item) => item.id === selectedId) ?? null;
  const tone = overallTone(projection);
  const unavailable = projection.sources.filter((source) => ['ERROR', 'UNAVAILABLE'].includes(source.state));

  return (
    <section className="kdo-attention-surface" aria-label="Operational activity and ambient attention">
      <header className="kdo-attention-surface__head">
        <div className="min-w-0">
          <div className="kdo-attention-surface__eyebrow">
            <Radio aria-hidden="true" />
            AMBIENT / OPERATIONAL ACTIVITY
          </div>
          <h2>What is happening. What needs a decision. What Director is advising.</h2>
          <p>
            One shared entry point for observed events, governed decisions, execution evidence and advisory Director
            recommendations. Nothing here is fabricated, and nothing executes from this surface without the existing
            governed command path.
          </p>
        </div>
        <div className="kdo-attention-surface__status">
          <OperatorStatus state={tone} label={overallLabel(projection)} />
          <button
            type="button"
            className="kdo-attention-refresh"
            onClick={onRefresh}
            disabled={loading}
            aria-label={loading ? 'Refreshing operational activity' : 'Refresh operational activity'}
          >
            <RefreshCw className={cn(loading && 'animate-spin')} aria-hidden="true" />
            {loading ? 'Refreshing' : 'Refresh'}
          </button>
        </div>
      </header>

      <div className="kdo-attention-sources" aria-label="Operational activity source state">
        {projection.sources.map((source) => <SourceChip key={source.key} source={source} />)}
      </div>

      {unavailable.length > 0 && (
        <div className="kdo-attention-alert" role="status">
          <AlertTriangle aria-hidden="true" />
          <div>
            <strong>{unavailable.length} source{unavailable.length === 1 ? '' : 's'} unavailable</strong>
            <span>{unavailable.map((source) => `${source.label}: ${source.state}`).join(' · ')}. A failed feed is not an empty feed.</span>
          </div>
        </div>
      )}

      {composer && <div className="kdo-attention-composer-slot">{composer}</div>}

      <div className="kdo-attention-toolbar">
        <div className="kdo-attention-filters" role="group" aria-label="Filter operational activity">
          {FILTERS.map((option) => {
            const count = projection.items.filter((item) => attentionItemMatchesFilter(item, option.id)).length;
            return (
              <button
                key={option.id}
                type="button"
                className={cn('kdo-attention-filter', filter === option.id && 'is-active')}
                aria-pressed={filter === option.id}
                onClick={() => setFilter(option.id)}
              >
                {option.label}
                <span>{count}</span>
              </button>
            );
          })}
        </div>
        <div className="kdo-attention-summary" aria-label="Operational activity summary">
          <span><b>{projection.counts.decisions}</b> decisions</span>
          <span><b>{projection.counts.executing}</b> in flight</span>
          <span><b>{projection.counts.evidence}</b> evidence</span>
          <span><b>{projection.counts.director}</b> director</span>
        </div>
      </div>

      {pagination && (
        <div className="kdo-attention-pagination" role="status">
          <span>
            Showing {pagination.returned} of {pagination.totalObserved} observed item(s) · page limit {pagination.limit} · canonical cursor pagination
          </span>
          {pagination.hasMore && onLoadMore && (
            <button
              type="button"
              className="kdo-attention-refresh"
              onClick={onLoadMore}
              disabled={loadingMore}
              aria-label={loadingMore ? 'Loading more operational activity' : 'Load more operational activity'}
            >
              <RefreshCw className={cn(loadingMore && 'animate-spin')} aria-hidden="true" />
              {loadingMore ? 'Loading' : 'Load more'}
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="kdo-attention-alert is-error" role="alert">
          <XCircle aria-hidden="true" />
          <div>
            <strong>Operational activity read failed</strong>
            <span>{error}. Retained items are marked stale; decisions remain disabled until a fresh read succeeds.</span>
          </div>
        </div>
      )}

      {feedback && feedback.itemId !== selectedId && (
        <div className={cn('kdo-attention-feedback', 'is-global', `is-${feedback.state.toLowerCase()}`)} role="status" aria-live="polite">
          <strong>{feedback.state}</strong>
          <span>{feedback.actionLabel}</span>
          <p>{feedback.message}</p>
          <small>{formatAge(feedback.at)}</small>
        </div>
      )}

      <div className="kdo-attention-body">
        <div className="kdo-attention-list-wrap">
          {loading && projection.items.length === 0 ? (
            <div className="kdo-attention-skeleton" aria-label="Loading operational activity">
              {[0, 1, 2].map((row) => <div key={row} className="kdo-attention-skeleton__row" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="kdo-attention-empty" role="status">
              <Inbox aria-hidden="true" />
              <h3>{projection.items.length === 0 ? 'No ambient activity observed' : 'No items match this filter'}</h3>
              <p>
                {projection.items.length === 0
                  ? unavailable.length > 0
                    ? 'No attention records are available. The sources above report why; a failed or denied feed is not an empty feed.'
                    : 'The backend returned no attention records. Absence is not success; source states remain visible above.'
                  : 'Switch filters or refresh. The projection does not invent records to fill the view.'}
              </p>
            </div>
          ) : (
            <ul className="kdo-attention-list" aria-label="Operational activity items">
              {filtered.map((item) => {
                const isSelected = item.id === selectedId;
                const meta = KIND_META[item.kind];
                const Icon = meta.icon;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={cn('kdo-attention-item', SEVERITY_TONE[item.severity], isSelected && 'is-selected')}
                      aria-current={isSelected ? 'true' : undefined}
                      aria-expanded={isSelected}
                      aria-controls="kdo-attention-detail"
                      onClick={() => onSelect(isSelected ? null : item.id)}
                    >
                      <span className="kdo-attention-item__icon" aria-hidden="true"><Icon /></span>
                      <span className="kdo-attention-item__body">
                        <span className="kdo-attention-item__top">
                          <KindBadge kind={item.kind} />
                          <span className="kdo-attention-item__age">
                            <Clock3 aria-hidden="true" />
                            {item.source.observedAt ? formatAge(item.source.observedAt) : 'TIME UNKNOWN'}
                          </span>
                        </span>
                        <span className="kdo-attention-item__title">{item.title}</span>
                        <span className="kdo-attention-item__summary">{item.summary}</span>
                        <span className="kdo-attention-item__meta">
                          <span className={cn('kdo-attention-stage', `is-${item.lifecycle.stage.toLowerCase()}`)}>
                            {item.lifecycle.applicable ? lifecycleLabel(item.lifecycle.stage) : 'STATUS ONLY'}
                          </span>
                          <span>{item.source.label}</span>
                          <span>{item.source.freshness}</span>
                          {item.actions.some((action) => action.available && action.permission === 'APPROVE') && (
                            <span className="kdo-attention-action-available">DECISION AVAILABLE</span>
                          )}
                        </span>
                      </span>
                      <ChevronRight className={cn('kdo-attention-item__chevron', isSelected && 'is-open')} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="kdo-attention-list-note">
            <CircleDashed aria-hidden="true" />
            <span>
              Derived text is deterministic and labelled. Backend text is projected as observed. No confidence,
              progress, or success is invented.
            </span>
          </div>
        </div>

        <div className="kdo-attention-detail-wrap" id="kdo-attention-detail">
          {selected ? (
            <OperationalAttentionDetail
              item={selected}
              busyActionId={busyActionId}
              feedback={feedback}
              onAction={onAction}
            />
          ) : (
            <div className="kdo-attention-placeholder">
              <FileSearch aria-hidden="true" />
              <h3>Select an item to inspect context and evidence</h3>
              <p>
                The detail view exposes source, evidence, explanation, impact, the recommended next step, the
                lifecycle the backend actually reported, and only the actions supported by existing APIs.
              </p>
              <div className="kdo-attention-placeholder__boundary">
                <LockKeyhole aria-hidden="true" />
                <span>Recommendation is not admission. Approval is not execution.</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <footer className="kdo-attention-surface__footer">
        <span><CheckCircle2 aria-hidden="true" /> Unknown is a valid state.</span>
        <span><Clock3 aria-hidden="true" /> Accepted or queued is not completed.</span>
        <span><ShieldCheck aria-hidden="true" /> KCPG remains the authority boundary.</span>
        <span>
          <ShieldCheck aria-hidden="true" />
          Read model declares actionAuthorityGranted=false
          {projection.provenance?.evidenceFingerprint
            ? ` · ${projection.provenance.source} · ${projection.provenance.dataClass} · ${projection.provenance.evidenceFingerprint.slice(0, 23)}…`
            : ''}
        </span>
      </footer>
    </section>
  );
}
