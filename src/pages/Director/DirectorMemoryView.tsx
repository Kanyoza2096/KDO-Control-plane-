import { Database, LockKeyhole, RefreshCw } from 'lucide-react';
import { useDirectorMemory } from './useDirectorModeSources';
import { Badge, EmptyState, formatTime, LoadingState, Metric, Panel, SourceBadge, isSourcePending, toneForStatus } from './DirectorDeckPrimitives';
import type { DirectorSourceState } from './useDirectorSource';

function field(row: any, keys: string[]): string | null {
  for (const key of keys) {
    const value = row?.[key];
    if (typeof value === 'string' && value.trim()) return value;
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return null;
}

export function DirectorMemoryView() {
  const { sources, refresh } = useDirectorMemory();
  const sourceCount = (source: { state: DirectorSourceState; count: number | null }) => isSourcePending(source.state) ? '…' : source.state === 'UNAVAILABLE' || source.state === 'ERROR' ? 'UNAVAILABLE' : source.count ?? 'UNKNOWN';

  return (
    <div className="kdo-dd-memory">
      <section className="kdo-dd-engine-hero">
        <div>
          <span className="kdo-dd-eyebrow">DECISION MEMORY · LEARNING EVIDENCE</span>
          <h2 className="kdo-dd-page-title">Memory & learning</h2>
          <p>
            Memory is shown only when an authoritative contract supplies it. Learning records below
            are observed evidence, not a claim that the Director has learned or improved.
          </p>
        </div>
        <button type="button" className="kdo-dd-iconbutton" onClick={refresh} aria-label="Refresh memory sources">
          <RefreshCw size={15} className={sources.contexts.refreshing || sources.failures.refreshing || sources.plans.refreshing ? 'is-spinning' : ''} />
        </button>
      </section>

      <div className="kdo-dd-engine-strip">
        <Metric label="Learning contexts" value={sourceCount(sources.contexts)} detail={sources.contexts.state} tone="neutral" />
        <Metric label="Learning failures" value={sourceCount(sources.failures)} detail={sources.failures.state} tone={sources.failures.count ? 'caution' : 'neutral'} />
        <Metric label="Strategic proposals" value={sourceCount(sources.plans)} detail={sources.plans.state} tone="neutral" />
        <Metric label="Decision memory" value="UNAVAILABLE" detail="No registered read contract" tone="caution" />
      </div>

      <Panel title="Decision memory" eyebrow="REQUIRED CONTRACT · NOT SIMULATED">
        <div className="kdo-dd-unavailable">
          <LockKeyhole size={18} />
          <div>
            <strong>Decision memory is not available in this build.</strong>
            <p>
              No authoritative precedent-search contract is registered. The page does not fabricate
              similar decisions, outcomes or recall.
            </p>
            <div className="kdo-dd-contract-list">
              <span>GET /director/memory/search</span>
              <span>Workspace-scoped, read-only authorization</span>
              <span>Precedent fields: decision_id, statement, outcome, evidence_refs, observed_at</span>
            </div>
          </div>
        </div>
      </Panel>

      <div className="kdo-dd-memory-grid">
        <Panel
          title="Learning contexts"
          eyebrow="OBSERVED VERDICTS"
          actions={<SourceBadge state={sources.contexts.state} />}
        >
          {isSourcePending(sources.contexts.state) ? <LoadingState label="Reading learning contexts" /> : sources.contexts.state === 'UNAVAILABLE' || sources.contexts.state === 'ERROR' ? (
            <EmptyState title="Learning contexts unavailable" detail={sources.contexts.error ?? 'The learning-context endpoint did not respond.'} tone="caution" icon="warning" />
          ) : !sources.contexts.data || sources.contexts.data.length === 0 ? (
            <EmptyState title="No learning contexts returned" detail="The endpoint responded without context records." />
          ) : (
            <div className="kdo-dd-record-list">
              {sources.contexts.data.slice(0, 12).map((row, index) => (
                <div key={String(row?.id ?? row?.context_id ?? index)} className="kdo-dd-record">
                  <div>
                    <strong>{field(row, ['capability', 'context', 'title', 'name']) ?? `Context ${index + 1}`}</strong>
                    <span>{field(row, ['verdict', 'status', 'reason']) ?? 'verdict not supplied'}</span>
                  </div>
                  <Badge tone={toneForStatus(field(row, ['verdict', 'status']))}>{field(row, ['verdict', 'status']) ?? 'UNKNOWN'}</Badge>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Learning failures"
          eyebrow="WHAT DID NOT WORK"
          actions={<SourceBadge state={sources.failures.state} />}
        >
          {isSourcePending(sources.failures.state) ? <LoadingState label="Reading learning failures" /> : sources.failures.state === 'UNAVAILABLE' || sources.failures.state === 'ERROR' ? (
            <EmptyState title="Learning failures unavailable" detail={sources.failures.error ?? 'The learning-failure endpoint did not respond.'} tone="caution" icon="warning" />
          ) : !sources.failures.data || sources.failures.data.length === 0 ? (
            <EmptyState title="No learning failures returned" detail="The endpoint responded without failure records. This is not a success claim." />
          ) : (
            <div className="kdo-dd-record-list">
              {sources.failures.data.slice(0, 12).map((row, index) => (
                <div key={String(row?.id ?? index)} className="kdo-dd-record">
                  <div>
                    <strong>{field(row, ['capability', 'failure', 'title', 'reason']) ?? `Failure ${index + 1}`}</strong>
                    <span>{field(row, ['detail', 'description', 'status']) ?? 'detail not supplied'}</span>
                  </div>
                  <Badge tone="caution">{field(row, ['status']) ?? 'OBSERVED'}</Badge>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel
        title="Strategic proposals"
        eyebrow="ADVISORY · NOT ADMITTED"
        actions={<SourceBadge state={sources.plans.state} />}
      >
        {isSourcePending(sources.plans.state) ? <LoadingState label="Reading strategic proposals" /> : sources.plans.state === 'UNAVAILABLE' || sources.plans.state === 'ERROR' ? (
          <EmptyState title="Strategic proposals unavailable" detail={sources.plans.error ?? 'The strategic-plan endpoint did not respond.'} tone="caution" icon="warning" />
        ) : !sources.plans.data || sources.plans.data.length === 0 ? (
          <EmptyState title="No strategic proposals returned" detail="The endpoint responded without proposal records. No objective is inferred." />
        ) : (
          <div className="kdo-dd-record-list">
            {sources.plans.data.slice(0, 12).map((plan, index) => (
              <div key={String(plan?.plan_id ?? index)} className="kdo-dd-record">
                <div>
                  <strong>{field(plan, ['title', 'summary', 'plan_id']) ?? `Proposal ${index + 1}`}</strong>
                  <span>{field(plan, ['plan_id', 'status']) ?? 'plan id not supplied'} · {formatTime(plan?.created_at ?? plan?.timestamp)}</span>
                </div>
                <Badge tone={toneForStatus(field(plan, ['status']))}>{field(plan, ['status']) ?? 'UNKNOWN'}</Badge>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <div className="kdo-dd-note">
        <Database size={13} /> Learning and proposal records are evidence, not proof of improved cognition or admission.
      </div>
    </div>
  );
}
