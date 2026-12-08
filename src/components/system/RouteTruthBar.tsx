import { useId, useState } from 'react';
import { ChevronDown, Database, LockKeyhole, ShieldCheck } from 'lucide-react';
import { getRouteTruth, type RouteTruthState } from '../../lib/routeTruth';
import { cn } from '../../lib/utils';

const STATE_LABEL: Record<RouteTruthState, string> = {
  AUTHORITATIVE: 'AUTHORITATIVE AGGREGATE',
  BACKEND_BOUND: 'BACKEND-BOUND',
  LEGACY_MUTATION: 'LEGACY MUTATION',
  LOCAL_TOOL: 'LOCAL TOOL',
  UNBOUND: 'NO ALIGNED CONTRACT',
  UNKNOWN: 'UNKNOWN ROUTE',
};

function sourceList(values: readonly string[]): string {
  return values.length ? values.join(', ') : 'None declared in contract metadata';
}

/**
 * Route-level data posture. The label comes from generated contract metadata,
 * not from a runtime probe, and it never upgrades an unbound route to healthy.
 */
export function RouteTruthBar({ pageId }: { pageId: string }) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const truth = getRouteTruth(pageId);
  const tone = truth.state.toLowerCase();

  return (
    <section className="kdo-route-truth" aria-label="Route data posture">
      <div className="kdo-route-truth__row">
        <div className="kdo-route-truth__identity">
          <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-cyan-300" />
          <span>Route truth</span>
          <strong>{truth.label}</strong>
        </div>
        <div className="kdo-route-truth__badges">
          <span className={cn('kdo-route-truth__badge', `kdo-route-truth__badge--${tone}`)}>
            <LockKeyhole aria-hidden="true" className="h-3 w-3" />
            {STATE_LABEL[truth.state]}
          </span>
          <span className="kdo-route-truth__badge">{truth.level}</span>
          {truth.legacy && <span className="kdo-route-truth__badge">legacy link</span>}
          <span className="kdo-route-truth__badge">
            <Database aria-hidden="true" className="h-3 w-3" />
            {truth.dataSources.length} sources
          </span>
          <span className="kdo-route-truth__badge">{truth.actions.length} actions</span>
        </div>
        <button
          type="button"
          className="kdo-route-truth__toggle"
          aria-expanded={expanded}
          aria-controls={detailsId}
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? 'Hide' : 'Details'}
          <ChevronDown aria-hidden="true" className={cn('h-3 w-3 transition-transform', expanded && 'rotate-180')} />
        </button>
      </div>
      {expanded && (
        <div id={detailsId} className="kdo-route-truth__details">
          <p className="kdo-route-truth__note">{truth.disclosure}</p>
          <div className="kdo-route-truth__detail-grid">
            <div className="kdo-route-truth__detail">
              <b>Contract posture</b>
              <code>{truth.contractStatus}</code>
            </div>
            <div className="kdo-route-truth__detail">
              <b>Data sources</b>
              <span>{sourceList(truth.dataSources)}</span>
            </div>
            <div className="kdo-route-truth__detail">
              <b>Governed actions</b>
              <span>{sourceList(truth.actions)}</span>
            </div>
          </div>
          {truth.notes && <p className="kdo-route-truth__note">{truth.notes}</p>}
          <p className="kdo-route-truth__note">
            Source metadata only. This bar does not probe the gateway and does not prove runtime health, readiness or admission.
          </p>
        </div>
      )}
    </section>
  );
}
