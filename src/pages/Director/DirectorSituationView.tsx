import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { DirectorCore, AttentionItem } from './useDirectorCore';
import { formatDateTime, formatRelative, formatTime, GovernanceBoundary, Badge, EmptyState, LoadingState, Metric, Panel, SourceBadge, SourceNote, isSourcePending, toneForStatus } from './DirectorDeckPrimitives';

function attentionTone(item: AttentionItem): 'critical' | 'warning' | 'info' {
  return item.severity;
}

function attentionLabel(item: AttentionItem): string {
  if (item.kind === 'APPROVAL') return 'APPROVAL';
  if (item.kind === 'DECISION') return 'DECISION';
  if (item.kind === 'ALERT') return 'ALERT';
  if (item.kind === 'EVIDENCE') return 'EVIDENCE';
  return 'RISK';
}

function valueOrUnknown(value: number | null | undefined): string {
  return value === null || value === undefined ? 'UNKNOWN' : String(value);
}

export function DirectorSituationView({ core, onOpenMission, onOpenMode }: {
  core: DirectorCore;
  onOpenMission: (missionId: string) => void;
  onOpenMode: (mode: 'missions' | 'decisions' | 'engines' | 'memory' | 'governance') => void;
}) {
  const meta = core.sources.meta;
  const resources = meta.data?.resources ?? {};
  const facts = [
    typeof meta.data?.engine_count === 'number' ? `${meta.data.engine_count} engines tracked` : null,
    typeof resources.memory_percent === 'number' ? `Memory ${Math.round(resources.memory_percent)}%` : null,
    typeof resources.disk_percent === 'number' ? `Disk ${Math.round(resources.disk_percent)}%${resources.disk_percent > 80 ? ' · high' : ''}` : null,
    meta.data?.version ? `Version ${meta.data.version}` : null,
    typeof meta.data?.uptime_hours === 'number' ? `${Math.round(meta.data.uptime_hours)}h uptime` : null,
  ].filter(Boolean) as string[];

  const approvalCount = core.tasks?.filter((task) => ['approval', 'approval_required', 'awaiting_approval', 'pending_approval'].includes(String(task.status ?? '').toLowerCase())).length ?? null;
  const pendingDecisionCount = core.decisions?.filter((decision) => ['pending', 'awaiting', 'awaiting_decision'].includes(String(decision.status ?? decision.outcome ?? '').toLowerCase())).length ?? null;
  const recent = [
    ...(core.decisions ?? []).map((decision) => ({
      id: `decision-${decision.id}`,
      kind: 'DECISION',
      title: decision.title,
      detail: decision.outcome ?? decision.status ?? 'Outcome not supplied',
      at: decision.at,
      tone: toneForStatus(decision.outcome ?? decision.status),
    })),
    ...(core.tasks ?? []).map((task) => ({
      id: `task-${task.id}`,
      kind: 'TASK',
      title: `Task ${task.id}`,
      detail: task.description ?? task.status ?? 'Status not supplied',
      at: task.at,
      tone: toneForStatus(task.status),
    })),
    ...(core.alerts ?? []).map((alert) => ({
      id: `alert-${alert.id}`,
      kind: 'ALERT',
      title: alert.title,
      detail: alert.severity ?? alert.status ?? 'Severity not supplied',
      at: alert.at,
      tone: toneForStatus(alert.severity ?? alert.status),
    })),
    ...(core.transactions ?? []).map((transaction) => ({
      id: `tx-${transaction.id}`,
      kind: 'COMMAND',
      title: transaction.commandId,
      detail: [transaction.phase, transaction.verification].filter(Boolean).join(' · ') || 'Lifecycle not supplied',
      at: transaction.at,
      tone: toneForStatus(transaction.phase),
    })),
  ].filter((item) => item.at !== null).sort((a, b) => (b.at ?? 0) - (a.at ?? 0)).slice(0, 8);

  const sourceRows = core.sourceHealth.filter(({ key }) => ['situation', 'meta', 'health', 'missions', 'decisions', 'tasks', 'alerts', 'diagnostics', 'guardian', 'transactions'].includes(key));
  const anyPending = core.sourceHealth.some(({ source }) => isSourcePending(source.state));
  const factsFallback = isSourcePending(meta.state)
    ? 'Reading Meta Engine resource facts.'
    : meta.state === 'UNAVAILABLE' || meta.state === 'ERROR'
      ? 'Meta Engine resource facts unavailable.'
      : 'No resource facts supplied by Meta Engine.';
  const recentUnavailable = recent.length === 0 && core.sourceHealth.every(({ source }) => ['UNAVAILABLE', 'ERROR', 'UNKNOWN'].includes(source.state));

  return (
    <div className="kdo-dd-situation">
      <section className="kdo-dd-situation__lead" aria-label="Director situation brief">
        <div className="kdo-dd-brief">
          <div className="kdo-dd-brief__eyebrow">
            <span className="kdo-dd-live-dot" aria-hidden="true" />
            DIRECTOR'S BRIEF <span>·</span> WORKSPACE OBSERVATION
          </div>
          <div className="kdo-dd-brief__posture">
            <span className={cn('kdo-dd-posture', `is-${core.posture.tone}`)}>{core.posture.label}</span>
            <span className="kdo-dd-brief__posture-note">{core.posture.detail}</span>
          </div>
          <p className="kdo-dd-brief__copy">
            A calm, source-bound picture of what is true now, what needs attention, and which governed
            transition may come next. Unknown evidence remains unknown.
          </p>
          <div className="kdo-dd-brief__facts">
            {facts.length > 0 ? facts.map((fact) => <span key={fact}>{fact}</span>) : <span>{factsFallback}</span>}
          </div>
          <div className="kdo-dd-brief__footer">
            <span><ShieldCheck size={13} /> Intelligence is advisory</span>
            <span>Observed {formatDateTime(core.observedAt)}</span>
          </div>
        </div>

        <div className="kdo-dd-truth-grid" aria-label="Director observation summary">
          <Metric label="Missions" value={valueOrUnknown(core.sources.missions.count)} detail={core.sources.missions.state} tone={core.sources.missions.state === 'OBSERVED' ? 'active' : 'neutral'} />
          <Metric label="Decisions" value={valueOrUnknown(core.sources.decisions.count)} detail={core.sources.decisions.state} tone={core.sources.decisions.state === 'OBSERVED' ? 'active' : 'neutral'} />
          <Metric label="Awaiting approval" value={valueOrUnknown(approvalCount)} detail="Explicit task approval states" tone={approvalCount ? 'caution' : 'neutral'} />
          <Metric label="Pending decisions" value={valueOrUnknown(pendingDecisionCount)} detail="Returned decision records" tone={pendingDecisionCount ? 'caution' : 'neutral'} />
          <Metric label="Sources observed" value={`${core.observedSources}/${core.sourceHealth.length}`} detail={core.degradedSources ? `${core.degradedSources} degraded` : anyPending ? 'Observation in progress' : 'No degraded reads reported'} tone={core.degradedSources ? 'caution' : anyPending ? 'loading' : 'active'} />
          <Metric label="Commands" value={valueOrUnknown(core.sources.transactions.count)} detail="Recent governed transactions" tone={core.sources.transactions.state === 'OBSERVED' ? 'active' : 'neutral'} />
        </div>
      </section>

      <div className="kdo-dd-situation__grid">
        <div className="kdo-dd-situation__stack">
          <Panel
            title="Attention"
            eyebrow="WHAT NEEDS THE DIRECTOR"
            actions={<Badge tone={core.attention && core.attention.length ? 'caution' : 'neutral'}>{core.attention === null ? 'UNAVAILABLE' : `${core.attention.length} ITEMS`}</Badge>}
          >
          {core.attention === null && core.sourceHealth.some(({ source }) => isSourcePending(source.state)) ? (
            <LoadingState label="Reading attention sources" />
          ) : core.attention === null ? (
            <EmptyState
              title="Attention cannot be established"
              detail="The task, decision, alert and diagnostic sources have not returned a usable observation. This is not a clean state."
              tone="caution"
              icon="warning"
            />
          ) : core.attention.length === 0 ? (
            <EmptyState
              title="No attention items reported"
              detail="This describes only the records returned by the current sources. It is not a claim that the organisation is healthy."
              tone="neutral"
              icon="radio"
            />
          ) : (
            <ol className="kdo-dd-attention">
              {core.attention.map((item) => (
                <li key={item.id} className={cn('kdo-dd-attention__item', `is-${attentionTone(item)}`)}>
                  <span className="kdo-dd-attention__rail" aria-hidden="true" />
                  <div className="kdo-dd-attention__body">
                    <div className="kdo-dd-attention__meta">
                      <Badge tone={item.severity === 'critical' ? 'danger' : item.severity === 'warning' ? 'caution' : 'active'}>{attentionLabel(item)}</Badge>
                      <span>{item.source}</span>
                      <time>{formatRelative(item.at)}</time>
                    </div>
                    <strong>{item.title}</strong>
                    <p>{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
          </Panel>

          <Panel
            title="Mission pulse"
            eyebrow="AUTHORITATIVE MISSION INDEX"
            actions={<><SourceBadge state={core.sources.missions.state} /><button type="button" className="kdo-dd-textbutton" onClick={() => onOpenMode('missions')}>Open missions <ArrowUpRight size={13} /></button></>}
          >
          {isSourcePending(core.sources.missions.state) ? <LoadingState label="Reading the mission index" /> : core.sources.missions.state === 'UNAVAILABLE' || core.sources.missions.state === 'ERROR' ? (
            <EmptyState title="Mission index unavailable" detail={core.sources.missions.error ?? 'The authoritative mission index did not respond.'} tone="caution" icon="warning" />
          ) : !core.missions || core.missions.length === 0 ? (
            <EmptyState title="No missions returned" detail="The mission index responded without workspace missions. No mission state is inferred." tone="neutral" />
          ) : (
            <ul className="kdo-dd-mission-list">
              {core.missions.slice(0, 6).map((mission) => (
                <li key={mission.id}>
                  <button type="button" className="kdo-dd-mission-row" onClick={() => onOpenMission(mission.id)}>
                    <span className="kdo-dd-mission-row__id">{mission.id}</span>
                    <span className="kdo-dd-mission-row__meta">
                      <Badge tone={toneForStatus(mission.status)}>{mission.status ?? 'UNKNOWN'}</Badge>
                      <span>{mission.phase ?? 'phase unknown'}</span>
                      <span>v{mission.version ?? '—'}</span>
                    </span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          </Panel>
        </div>

        <Panel
          title="Source truth"
          eyebrow="OBSERVATION, NOT HEALTH"
          actions={<Badge tone={core.degradedSources ? 'caution' : anyPending ? 'loading' : 'active'}>{core.degradedSources ? `${core.degradedSources} DEGRADED` : anyPending ? 'OBSERVING' : 'READS RESPONDED'}</Badge>}
        >
          <div className="kdo-dd-source-list">
            {sourceRows.map(({ key, label, source }) => (
              <SourceNote
                key={key}
                label={label}
                state={source.state}
                observedAt={source.observedAt}
                readAt={source.readAt}
                count={source.count}
                error={source.error}
              />
            ))}
          </div>
          <div className="kdo-dd-source-foot">
            <span><strong>{core.observedSources}</strong> of {core.sourceHealth.length} observed</span>
            <span className={core.degradedSources ? 'is-caution' : ''}>{core.degradedSources} degraded</span>
            <span>State is not health</span>
          </div>
        </Panel>
      </div>

      <Panel
        title="Recent operational signals"
        eyebrow="TIMESTAMPED RECORDS ONLY"
        actions={<button type="button" className="kdo-dd-textbutton" onClick={() => onOpenMode('governance')}>Open governance <ArrowUpRight size={13} /></button>}
      >
        {recent.length === 0 && core.sourceHealth.some(({ source }) => isSourcePending(source.state)) ? (
          <LoadingState label="Reading recent operational signals" />
        ) : recentUnavailable ? (
          <EmptyState
            title="Recent signals unavailable"
            detail="The activity sources did not return a usable observation. Absence of signals is not evidence of a quiet or healthy organisation."
            tone="caution"
            icon="warning"
          />
        ) : recent.length === 0 ? (
          <EmptyState
            title="No timestamped records in the returned collections"
            detail="Missing activity is not interpreted as an empty or healthy organisation. Source states remain authoritative."
            tone="neutral"
            icon="clock"
          />
        ) : (
          <ol className="kdo-dd-signals">
            {recent.map((item) => (
              <li key={item.id} className="kdo-dd-signals__item">
                <span className={cn('kdo-dd-signals__marker', `is-${item.tone}`)} aria-hidden="true" />
                <div className="kdo-dd-signals__body">
                  <div className="kdo-dd-signals__meta">
                    <span>{item.kind}</span>
                    <time>{formatTime(item.at)}</time>
                  </div>
                  <strong>{item.title}</strong>
                  <p>{item.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Panel>

      <div className="kdo-dd-design-targets">
        <span className="kdo-dd-eyebrow">CAPABILITY DIRECTION · DESIGN TARGETS</span>
        <p>
          World model, Confidence calibration, Causal attribution and Meta-cognition remain design
          targets until their authoritative backend contracts and runtime evidence are connected.
          They are not live capabilities on this page.
        </p>
      </div>

      <GovernanceBoundary />
    </div>
  );
}
