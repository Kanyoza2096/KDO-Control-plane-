import { useState } from 'react';
import { ArrowUpRight, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';
import { asRecord, num, text, type DirectorCore } from './useDirectorCore';
import { useDirectorMissionDetail } from './useDirectorMissionDetail';
import { orderTimelineEvents } from './directorTimeline';
import { Badge, EmptyState, formatDateTime, formatTime, GovernanceBoundary, LoadingState, Metric, Panel, SourceBadge, isSourcePending, toneForStatus } from './DirectorDeckPrimitives';

function asList(value: unknown): any[] {
  return Array.isArray(value) ? value : [];
}

function objectiveTitle(objective: any): string {
  return text(objective?.title ?? objective?.description ?? objective?.summary) ?? 'Objective not supplied';
}

export function DirectorMissionsView({ core, selectedMissionId, onSelectMission, onOpenOperations }: {
  core: DirectorCore;
  selectedMissionId: string;
  onSelectMission: (missionId: string) => void;
  onOpenOperations: () => void;
}) {
  const missions = core.missions ?? [];
  const [query, setQuery] = useState('');
  const filteredMissions = query.trim()
    ? missions.filter((mission) => `${mission.id} ${mission.status ?? ''} ${mission.phase ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))
    : missions;
  const selected = missions.find((mission) => mission.id === selectedMissionId) ?? missions[0] ?? null;
  const missionId = selected?.id ?? '';
  const detail = useDirectorMissionDetail(missionId);
  const projection = asRecord(detail.control.data);
  const objective = asRecord(projection?.objective);
  const admission = asRecord(projection?.admission);
  const health = asRecord(projection?.health);
  const taskGraph = asRecord(projection?.task_graph);
  const consultations = asRecord(projection?.consultations);
  const recommendation = asRecord(projection?.recommendation);
  const recovery = asRecord(projection?.recovery);
  const nodes = asList(taskGraph?.nodes);
  const edges = asList(taskGraph?.edges);
  const engines = asList(consultations?.engines);
  const recommendationItems = asList(recommendation?.items);
  const timelineEvents = asList(detail.timeline.data?.events);
  const orderedTimeline = orderTimelineEvents(timelineEvents);

  const missionStatus = text(projection?.mission_status ?? selected?.status) ?? 'UNKNOWN';
  const missionPhase = text(projection?.mission_phase ?? selected?.phase) ?? 'unknown';
  const missionVersion = num(projection?.mission_version) ?? selected?.version ?? '—';
  const planId = text(projection?.plan_id ?? selected?.planId) ?? 'NOT RECORDED';

  return (
    <div className="kdo-dd-missions">
      <aside className="kdo-dd-mission-index" aria-label="Mission index">
        <div className="kdo-dd-mission-index__head">
          <div>
            <span className="kdo-dd-eyebrow">AUTHORITATIVE INDEX</span>
            <h2 className="kdo-dd-title">Missions</h2>
          </div>
          <SourceBadge state={core.sources.missions.state} />
        </div>
        {isSourcePending(core.sources.missions.state) ? <LoadingState label="Reading the mission index" /> : core.sources.missions.state === 'UNAVAILABLE' || core.sources.missions.state === 'ERROR' ? (
          <EmptyState title="Mission index unavailable" detail={core.sources.missions.error ?? 'The authoritative mission index did not respond.'} tone="caution" icon="warning" />
        ) : missions.length === 0 ? (
          <EmptyState title="No missions returned" detail="The mission index responded without workspace missions. No mission state is inferred." />
        ) : (
          <>
            <label className="kdo-dd-index-search">
              <Search size={13} aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter missions…"
                aria-label="Filter missions by identifier, status or phase"
              />
            </label>
            {filteredMissions.length === 0 ? (
              <EmptyState title="No missions match the filter" detail="The authoritative index returned missions, but none match this local filter." />
            ) : (
              <ul className="kdo-dd-mission-index__list">
                {filteredMissions.map((mission) => (
                  <li key={mission.id}>
                    <button
                      type="button"
                      className={cn('kdo-dd-mission-index__item', mission.id === missionId && 'is-active')}
                      onClick={() => onSelectMission(mission.id)}
                      aria-current={mission.id === missionId ? 'true' : undefined}
                    >
                      <span className="kdo-dd-mission-index__id">{mission.id}</span>
                      <span className="kdo-dd-mission-index__meta">
                        <Badge tone={toneForStatus(mission.status)}>{mission.status ?? 'UNKNOWN'}</Badge>
                        <span>{mission.phase ?? 'phase unknown'}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <div className="kdo-dd-mission-index__foot">
          <button type="button" className="kdo-dd-textbutton" onClick={onOpenOperations}>Detailed operations <ArrowUpRight size={13} /></button>
        </div>
      </aside>

      <section className="kdo-dd-mission-room" aria-label="Selected mission">
        {!missionId && isSourcePending(core.sources.missions.state) ? (
          <LoadingState label="Reading mission index" />
        ) : !missionId ? (
          <EmptyState title="No mission selected" detail="Select a mission from the authoritative index. No mission detail is invented." />
        ) : (
          <>
            <header className="kdo-dd-mission-room__head">
              <div>
                <span className="kdo-dd-eyebrow">MISSION THREAD</span>
                <h2 className="kdo-dd-mission-room__id">{missionId}</h2>
                <div className="kdo-dd-mission-room__meta">
                  <Badge tone={toneForStatus(missionStatus)}>{missionStatus}</Badge>
                  <span>phase {missionPhase}</span>
                  <span>version {String(missionVersion)}</span>
                  <span>plan {planId}</span>
                  <span>observed {formatDateTime(detail.control.observedAt)}</span>
                </div>
              </div>
              <div className="kdo-dd-mission-room__actions">
                <button type="button" className="kdo-dd-textbutton" onClick={onOpenOperations}>Shared mission context <ArrowUpRight size={13} /></button>
                <button type="button" className="kdo-dd-iconbutton" onClick={detail.refresh} aria-label="Refresh mission detail">
                  <RefreshCw size={15} className={detail.control.refreshing || detail.timeline.refreshing ? 'is-spinning' : ''} />
                </button>
              </div>
            </header>

            {isSourcePending(detail.control.state) ? <LoadingState label="Reading Mission Control projection" /> : detail.control.state === 'UNAVAILABLE' || detail.control.state === 'ERROR' ? (
              <EmptyState title="Mission detail unavailable" detail={detail.control.error ?? 'The Mission Control projection did not respond.'} tone="caution" icon="warning" />
            ) : (
              <div className="kdo-dd-mission-room__body">
                <div className="kdo-dd-mission-strip">
                  <Metric label="Mission health" value={text(health?.classification) ?? 'UNKNOWN'} detail="Persisted mission projection" tone={toneForStatus(health?.classification)} />
                  <Metric label="Recovery" value={text(asRecord(recovery?.partial_result)?.classification) ?? 'UNKNOWN'} detail="No automatic retry is implied" tone="neutral" />
                  <Metric label="Execution authority" value={projection?.execution_authority_granted === false ? 'NONE' : 'UNKNOWN'} detail="Admission is separate" tone={projection?.execution_authority_granted === false ? 'active' : 'caution'} />
                  <Metric label="Admission" value={admission?.mission_admission_approval_required === true ? 'SEPARATE' : 'UNKNOWN'} detail="Recommendation is advisory" tone="neutral" />
                </div>

                <Panel title="Mission objective" eyebrow="APPROVED PLAN CONTEXT">
                  {objective?.status === 'available' ? (
                    <div className="kdo-dd-prose">
                      <h3>{objectiveTitle(objective)}</h3>
                      {objective?.description && <p>{String(objective.description)}</p>}
                      {objective?.summary && <p className="is-muted">{String(objective.summary)}</p>}
                      <div className="kdo-dd-two-col">
                        <Metric label="Plan" value={text(objective?.plan_id) ?? planId} />
                        <Metric label="Revision" value={num(objective?.revision_version) ?? '—'} />
                      </div>
                      {asList(objective?.success_criteria).length > 0 && (
                        <div>
                          <span className="kdo-dd-eyebrow">SUCCESS CRITERIA</span>
                          <ul className="kdo-dd-bullets">{asList(objective.success_criteria).slice(0, 12).map((item, index) => <li key={index}>{String(item)}</li>)}</ul>
                        </div>
                      )}
                      {asList(objective?.constraints).length > 0 && (
                        <div>
                          <span className="kdo-dd-eyebrow">CONSTRAINTS</span>
                          <ul className="kdo-dd-bullets is-caution">{asList(objective.constraints).slice(0, 12).map((item, index) => <li key={index}>{String(item)}</li>)}</ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <EmptyState title="Objective unavailable" detail={text(objective?.reason) ?? 'The approved plan objective is not exposed for this mission.'} />
                  )}
                </Panel>

                <div className="kdo-dd-mission-grid">
                  <Panel title="Task graph" eyebrow={`${nodes.length} NODES · ${edges.length} DEPENDENCIES`}>
                    {nodes.length === 0 ? <EmptyState title="No task nodes reported" detail="The projection contains no task graph nodes." /> : (
                      <div className="kdo-dd-task-list">
                        {nodes.slice(0, 10).map((node) => (
                          <article key={String(node?.task_id ?? node?.id)} className="kdo-dd-task">
                            <div className="kdo-dd-task__top">
                              <strong>{String(node?.task_id ?? node?.id ?? 'Task')}</strong>
                              <Badge tone={toneForStatus(node?.status)}>{String(node?.status ?? 'UNKNOWN')}</Badge>
                            </div>
                            {node?.description && <p>{String(node.description)}</p>}
                            <div className="kdo-dd-task__meta">
                              <span>engine {String(node?.engine_id ?? 'UNKNOWN')}</span>
                              <span>capability {String(node?.capability ?? 'UNKNOWN')}</span>
                              <span>progress {num(asRecord(node?.progress)?.percent) === null ? 'UNKNOWN' : `${num(asRecord(node?.progress)?.percent)}%`}</span>
                              <span>agents {num(node?.agent_count) ?? 'UNKNOWN'}</span>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                    {edges.length > 0 && (
                      <div className="kdo-dd-edge-list">
                        {edges.slice(0, 12).map((edge, index) => <span key={index}>{String(edge?.prerequisite)} → {String(edge?.dependent)}</span>)}
                      </div>
                    )}
                  </Panel>

                  <Panel title="Consulted engines" eyebrow={`${engines.length} ENGINE RECORDS`}>
                    {engines.length === 0 ? <EmptyState title="No engine consultations reported" detail="No consultation activity was returned for this mission." /> : (
                      <div className="kdo-dd-engine-list">
                        {engines.slice(0, 8).map((engine) => (
                          <article key={String(engine?.engine_id)} className="kdo-dd-engine-row">
                            <div className="kdo-dd-engine-row__top">
                              <strong>{String(engine?.engine_id ?? 'Engine')}</strong>
                              <Badge tone={toneForStatus(engine?.status)}>{String(engine?.status ?? 'UNKNOWN')}</Badge>
                            </div>
                            <div className="kdo-dd-engine-row__meta">
                              <span>{num(engine?.task_count) ?? 'UNKNOWN'} tasks</span>
                              <span>{num(engine?.agent_count) ?? 'UNKNOWN'} agents</span>
                              <span>{num(engine?.contribution_count) ?? 'UNKNOWN'} contributions</span>
                              <span>{num(engine?.pending_handoff_count) ?? 'UNKNOWN'} handoffs</span>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </Panel>
                </div>

                <Panel title="Advisory recommendation" eyebrow="NOT ADMISSION · NOT EXECUTION">
                  {recommendationItems.length === 0 ? <EmptyState title="No recommendation recorded" detail="No advisory recommendation was returned for this mission." /> : (
                    <div className="kdo-dd-recommendations">
                      {recommendationItems.slice(0, 8).map((item, index) => (
                        <article key={index} className="kdo-dd-recommendation">
                          <p>{String(item?.recommendation ?? 'Recommendation text not supplied')}</p>
                          <div>
                            {item?.task_id && <span>task {String(item.task_id)}</span>}
                            {item?.engine_id && <span>engine {String(item.engine_id)}</span>}
                            {item?.confidence != null && <span>confidence {String(item.confidence)}</span>}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                  <div className="kdo-dd-inline-boundary">
                    <ShieldCheck size={14} />
                    Admission required: {recommendation?.admission_required === true ? 'yes' : 'unknown'}. Recommendation → strategic plan → mission admission remain separate governed transitions.
                  </div>
                </Panel>

                <Panel
                  title="Mission timeline"
                  eyebrow="DURABLE JOURNAL EVENTS"
                  actions={<SourceBadge state={detail.timeline.state} />}
                >
                  {isSourcePending(detail.timeline.state) ? <LoadingState label="Reading mission timeline" /> : detail.timeline.state === 'UNAVAILABLE' || detail.timeline.state === 'ERROR' ? (
                    <EmptyState title="Timeline unavailable" detail={detail.timeline.error ?? 'The mission timeline did not respond.'} tone="caution" icon="warning" />
                  ) : timelineEvents.length === 0 ? (
                    <EmptyState title="No timeline events returned" detail="The timeline responded without events. This is not a completion claim." />
                  ) : (
                    <ol className="kdo-dd-timeline">
                      {orderedTimeline.map(({ event, at, index }) => (
                        <li key={String(event?.event_id ?? event?.sequence_number ?? index)} className="kdo-dd-timeline__item">
                          <span className="kdo-dd-timeline__marker" aria-hidden="true" />
                          <div>
                            <div className="kdo-dd-timeline__meta">
                              <span>{String(event?.event_type ?? 'event')}</span>
                              <time title={at === null ? 'Timestamp not supplied or invalid' : formatDateTime(at)}>{formatTime(event?.occurred_at ?? event?.timestamp)}</time>
                            </div>
                            <strong>{String(event?.summary ?? event?.message ?? event?.event_type ?? 'Event')}</strong>
                            <p>#{String(event?.sequence_number ?? '?')} · {String(event?.actor_id ?? event?.actor_type ?? 'Actor not supplied')}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </Panel>

                <div className="kdo-dd-inline-boundary">
                  <ShieldCheck size={14} />
                  The mission timeline is the authoritative journal. Shared mission context, the organism graph and Director conversation remain in the detailed operations workspace; this deck does not fabricate a second conversation or duplicate mission state.
                </div>
                <GovernanceBoundary compact />
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
