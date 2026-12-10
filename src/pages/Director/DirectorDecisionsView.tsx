import { ArrowUpRight, Scale, ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { DirectorCore } from './useDirectorCore';
import { useDirectorDecisionContext } from './useDirectorModeSources';
import { DirectorStructuredData } from './DirectorStructuredData';
import { Badge, EmptyState, formatDateTime, formatTime, GovernanceBoundary, LoadingState, Metric, Panel, SourceBadge, isSourcePending, toneForStatus } from './DirectorDeckPrimitives';

function asList(value: unknown): any[] {
  return Array.isArray(value) ? value : [];
}

export function DirectorDecisionsView({ core, selectedDecisionId, onSelectDecision, onOpenGovernance }: {
  core: DirectorCore;
  selectedDecisionId: string;
  onSelectDecision: (decisionId: string) => void;
  onOpenGovernance: () => void;
}) {
  const decisions = core.decisions ?? [];
  const selected = decisions.find((decision) => decision.id === selectedDecisionId) ?? decisions[0] ?? null;
  const context = useDirectorDecisionContext();
  const payload = context.data;
  const facts = asList(payload?.facts);
  const inferences = asList(payload?.inferences);
  const unknowns = asList(payload?.unknowns);
  const conflicts = asList(payload?.conflicts);
  const contextUnavailable = context.state === 'UNAVAILABLE' || context.state === 'ERROR';
  const contextValue = (value: number) => isSourcePending(context.state) ? '…' : contextUnavailable ? 'UNAVAILABLE' : value;
  const contextTone = (value: number, observedTone: 'active' | 'advisory' | 'caution' | 'danger') => isSourcePending(context.state) ? 'loading' : contextUnavailable ? 'neutral' : value ? observedTone : 'neutral';

  return (
    <div className="kdo-dd-decisions">
      <aside className="kdo-dd-decision-index" aria-label="Decision ledger">
        <div className="kdo-dd-mission-index__head">
          <div>
            <span className="kdo-dd-eyebrow">EVIDENCE LEDGER</span>
            <h2 className="kdo-dd-title">Decisions</h2>
          </div>
          <SourceBadge state={core.sources.decisions.state} />
        </div>
        {isSourcePending(core.sources.decisions.state) ? <LoadingState label="Reading decision ledger" /> : core.sources.decisions.state === 'UNAVAILABLE' || core.sources.decisions.state === 'ERROR' ? (
          <EmptyState title="Decision ledger unavailable" detail={core.sources.decisions.error ?? 'The decision ledger did not respond.'} tone="caution" icon="warning" />
        ) : decisions.length === 0 ? (
          <EmptyState title="No decisions returned" detail="The decision ledger responded without records. No decision state is inferred." />
        ) : (
          <ul className="kdo-dd-decision-index__list">
            {decisions.map((decision) => (
              <li key={decision.id}>
                <button
                  type="button"
                  className={cn('kdo-dd-decision-index__item', decision.id === selected?.id && 'is-active')}
                  onClick={() => onSelectDecision(decision.id)}
                  aria-current={decision.id === selected?.id ? 'true' : undefined}
                >
                  <span className="kdo-dd-decision-index__title">{decision.title}</span>
                  <span className="kdo-dd-decision-index__meta">
                    <Badge tone={toneForStatus(decision.outcome ?? decision.status)}>{decision.outcome ?? decision.status ?? 'UNKNOWN'}</Badge>
                    <span>{formatTime(decision.at)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      <section className="kdo-dd-decision-room" aria-label="Decision room">
        {!selected && isSourcePending(core.sources.decisions.state) ? (
          <LoadingState label="Reading decision ledger" />
        ) : !selected ? (
          <EmptyState title="No decision selected" detail="Select a decision from the ledger. No decision detail is invented." />
        ) : (
          <>
            <header className="kdo-dd-mission-room__head">
              <div>
                <span className="kdo-dd-eyebrow">DECISION ROOM</span>
                <h2 className="kdo-dd-decision-room__title">{selected.title}</h2>
                <div className="kdo-dd-mission-room__meta">
                  <Badge tone={toneForStatus(selected.outcome ?? selected.status)}>{selected.outcome ?? selected.status ?? 'UNKNOWN'}</Badge>
                  <span>actor {selected.actor ?? 'not supplied'}</span>
                  <span>observed {formatDateTime(selected.at)}</span>
                  <span>id {selected.id}</span>
                </div>
              </div>
              <button type="button" className="kdo-dd-textbutton" onClick={onOpenGovernance}>Governance <ArrowUpRight size={13} /></button>
            </header>

            <div className="kdo-dd-decision-strip">
              <Metric label="Facts" value={contextValue(facts.length)} detail="Decision-context facts" tone={contextTone(facts.length, 'active')} />
              <Metric label="Inferences" value={contextValue(inferences.length)} detail="Advisory interpretation" tone={contextTone(inferences.length, 'advisory')} />
              <Metric label="Unknowns" value={contextValue(unknowns.length)} detail="Unobserved information" tone={contextTone(unknowns.length, 'caution')} />
              <Metric label="Conflicts" value={contextValue(conflicts.length)} detail="Contradictory evidence" tone={contextTone(conflicts.length, 'danger')} />
            </div>

            <Panel
              title="Decision record"
              eyebrow="AUTHORITATIVE LEDGER RECORD"
              actions={<SourceBadge state={core.sources.decisions.state} />}
            >
              <div className="kdo-dd-decision-summary">
                <div>
                  <span className="kdo-dd-eyebrow">OUTCOME</span>
                  <strong>{selected.outcome ?? selected.status ?? 'NOT SUPPLIED'}</strong>
                </div>
                <div>
                  <span className="kdo-dd-eyebrow">ACTOR</span>
                  <strong>{selected.actor ?? 'NOT SUPPLIED'}</strong>
                </div>
                <div>
                  <span className="kdo-dd-eyebrow">OBSERVED</span>
                  <strong>{formatDateTime(selected.at)}</strong>
                </div>
              </div>
              <details className="kdo-dd-disclosure">
                <summary>Full returned record</summary>
                <div className="kdo-dd-disclosure__body">
                  <DirectorStructuredData value={selected.raw} />
                </div>
              </details>
            </Panel>

            <Panel
              title="Workspace decision context"
              eyebrow="FACTS · INFERENCES · UNKNOWNS · CONFLICTS"
              actions={<SourceBadge state={context.state} />}
            >
              {isSourcePending(context.state) ? <LoadingState label="Reading decision context" /> : context.state === 'UNAVAILABLE' || context.state === 'ERROR' ? (
                <EmptyState title="Decision context unavailable" detail={context.error ?? 'The decision-context source did not respond.'} tone="caution" icon="warning" />
              ) : (
                <div className="kdo-dd-context-grid">
                  <div className="kdo-dd-context-column">
                    <div className="kdo-dd-context-column__head"><Scale size={14} /><strong>Facts</strong><span>{facts.length}</span></div>
                    {facts.length ? facts.slice(0, 8).map((item, index) => <p key={index}>{String(item?.statement ?? item?.fact ?? item?.claim ?? item)}</p>) : <p className="is-muted">No facts reported.</p>}
                  </div>
                  <div className="kdo-dd-context-column is-advisory">
                    <div className="kdo-dd-context-column__head"><Scale size={14} /><strong>Inferences</strong><span>{inferences.length}</span></div>
                    {inferences.length ? inferences.slice(0, 8).map((item, index) => <p key={index}>{String(item?.statement ?? item?.inference ?? item?.claim ?? item)}</p>) : <p className="is-muted">No inferences reported.</p>}
                  </div>
                  <div className="kdo-dd-context-column is-caution">
                    <div className="kdo-dd-context-column__head"><Scale size={14} /><strong>Unknowns</strong><span>{unknowns.length}</span></div>
                    {unknowns.length ? unknowns.slice(0, 8).map((item, index) => <p key={index}>{String(item?.statement ?? item?.unknown ?? item?.kind ?? item)}</p>) : <p className="is-muted">No unknowns reported.</p>}
                  </div>
                  <div className="kdo-dd-context-column is-danger">
                    <div className="kdo-dd-context-column__head"><Scale size={14} /><strong>Conflicts</strong><span>{conflicts.length}</span></div>
                    {conflicts.length ? conflicts.slice(0, 8).map((item, index) => <p key={index}>{String(item?.statement ?? item?.conflict ?? item?.kind ?? item)}</p>) : <p className="is-muted">No conflicts reported.</p>}
                  </div>
                </div>
              )}
              <div className="kdo-dd-inline-boundary">
                <ShieldCheck size={14} />
                This is workspace decision context, not a decision-scoped detail contract. A recommendation is advisory; admission and execution remain separate governed transitions.
              </div>
            </Panel>

            <GovernanceBoundary compact />
          </>
        )}
      </section>
    </div>
  );
}
