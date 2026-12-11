import { ArrowUpRight, GitBranch, ListChecks, RadioTower } from 'lucide-react';
import type { MissionContext, MissionSourceEvidence, MissionSourceState } from '../../lib/missionContext';

function stateTone(state: MissionSourceState): string {
  if (state === 'OBSERVED') return 'mission-brief-state-observed';
  if (state === 'EMPTY') return 'mission-brief-state-empty';
  if (state === 'STALE') return 'mission-brief-state-stale';
  if (state === 'ERROR' || state === 'UNAVAILABLE') return 'mission-brief-state-error';
  if (state === 'LOADING') return 'mission-brief-state-loading';
  return 'mission-brief-state-unknown';
}

function StateLabel({ state }: { state: MissionSourceState }) {
  return <span className={`mission-brief-state ${stateTone(state)}`}>{state.replaceAll('_', ' ')}</span>;
}

function SourceSignal({ source }: { source: MissionSourceEvidence }) {
  return (
    <div className="mission-brief-source" title={source.detail}>
      <span className="mission-brief-source-name">{source.label}</span>
      <StateLabel state={source.state} />
    </div>
  );
}

export function MissionSituationBrief({ context, onOpenDirector }: {
  context: MissionContext;
  onOpenDirector: () => void;
}) {
  const identity = context.identity;
  const graph = context.graph;
  const timelineObserved = context.timelineSources.filter((source) => source.state === 'OBSERVED' || source.state === 'EMPTY').length;
  const attention = context.sources.filter((source) =>
    source.state === 'ERROR' || source.state === 'STALE' || source.state === 'UNAVAILABLE' || source.state === 'UNKNOWN'
  );

  return (
    <section className="mission-brief" aria-labelledby="mission-brief-title">
      <div className="mission-brief-heading">
        <div>
          <span className="mc-label">MISSION SITUATION / EVIDENCE-LED SUMMARY</span>
          <h2 id="mission-brief-title">Mission situation</h2>
          <p>Read-only projection of mission identity, dependency graph and source observations.</p>
        </div>
        <button type="button" className="mission-brief-open" onClick={onOpenDirector}>
          Open Director <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mission-brief-grid">
        <article className="mission-brief-card">
          <div className="mission-brief-card-top"><RadioTower className="h-4 w-4" /><span>MISSION IDENTITY</span></div>
          <strong className="mission-brief-primary">{identity.missionId ?? 'NOT OBSERVED'}</strong>
          <div className="mission-brief-meta">
            <span>Status: {identity.status ?? 'UNKNOWN'}</span>
            <span>Phase: {identity.phase ?? 'UNKNOWN'}</span>
          </div>
          <div className="mission-brief-foot"><StateLabel state={identity.state} /> <span>{identity.provenance}</span></div>
        </article>

        <article className="mission-brief-card">
          <div className="mission-brief-card-top"><GitBranch className="h-4 w-4" /><span>DEPENDENCY GRAPH</span></div>
          <strong className="mission-brief-primary">{graph.nodes.length} <small>nodes</small></strong>
          <div className="mission-brief-meta">
            <span>{graph.edges.length} observed edges</span>
            <span>{graph.unresolvedEdges} unresolved</span>
          </div>
          <div className="mission-brief-foot"><StateLabel state={graph.state} /> <span>{graph.version ? `Version ${graph.version}` : graph.path}</span></div>
        </article>

        <article className="mission-brief-card">
          <div className="mission-brief-card-top"><ListChecks className="h-4 w-4" /><span>MISSION FEEDS</span></div>
          <strong className="mission-brief-primary">{timelineObserved}<small> / {context.timelineSources.length} observed</small></strong>
          <div className="mission-brief-meta"><span>Timeline and execution evidence</span></div>
          <div className="mission-brief-foot"><span>{context.events.length} event/task records projected</span></div>
        </article>
      </div>

      <div className="mission-brief-bottom">
        <div className="mission-brief-source-list">
          <span className="mc-label">SOURCE OBSERVATIONS</span>
          {context.sources.map((source) => <SourceSignal key={source.id} source={source} />)}
        </div>
        <div className="mission-brief-attention">
          <span className="mc-label">EVIDENCE REQUIRING ATTENTION</span>
          {attention.length
            ? attention.slice(0, 4).map((source) => <div key={source.id} className="mission-brief-attention-row"><b>{source.label}</b><StateLabel state={source.state} /></div>)
            : <p>No stale, failed, unavailable or unknown mission source is currently reported.</p>}
          {attention.length > 4 && <small>+{attention.length - 4} additional source observations require attention.</small>}
        </div>
      </div>
    </section>
  );
}
