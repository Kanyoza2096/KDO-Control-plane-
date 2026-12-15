import type { ReactNode } from 'react';
import { Activity, Gavel, HeartPulse, Lightbulb, RadioTower, Users } from 'lucide-react';
import { displayMetric } from '../../utils/formatters';
import { ProvenancePill, SourceRoute } from './AIBrainPrimitives';
import {
  findMindChannel,
  type ControlPlaneProjection,
  type MindProjection,
  type ProfileProjection,
  type Provenance,
} from './brainProjection';

interface OverviewCard {
  label: string;
  value: number | null;
  state: Provenance;
  detail: string;
  route: string;
  icon: ReactNode;
  tone: string;
}

function channelState(mind: MindProjection, mindState: Provenance, category: 'decision' | 'proposal' | 'condition'): Provenance {
  if (mindState === 'UNAVAILABLE' || mindState === 'STALE' || mindState === 'LOADING') return mindState;
  return findMindChannel(mind, category)?.countState ?? 'UNKNOWN';
}

function channelDetail(mind: MindProjection, category: 'decision' | 'proposal' | 'condition'): string {
  const channel = findMindChannel(mind, category);
  if (!channel) return 'The backend did not report this channel.';
  if (channel.explicitCount != null) return 'Explicit count reported by GET /organism/mind.';
  if (channel.rowsPresent) return 'Derived from rows returned by GET /organism/mind.';
  return 'No collection was returned for this channel.';
}

export function BrainOverview({
  mind,
  profiles,
  controlPlane,
  mindState,
  profilesState,
  controlPlaneState,
  sourcesBound,
  sourcesTotal,
}: {
  mind: MindProjection;
  profiles: ProfileProjection;
  controlPlane: ControlPlaneProjection;
  mindState: Provenance;
  profilesState: Provenance;
  controlPlaneState: Provenance;
  sourcesBound: number;
  sourcesTotal: number;
}) {
  const sourceState: Provenance = sourcesTotal > 0 && sourcesBound === sourcesTotal
    ? 'OBSERVED'
    : sourcesBound > 0
      ? 'PARTIAL'
      : 'UNAVAILABLE';

  const cards: OverviewCard[] = [
    {
      label: 'Mind events observed',
      value: mind.total,
      state: mindState === 'UNAVAILABLE' || mindState === 'STALE' || mindState === 'LOADING' ? mindState : mind.totalState,
      detail: mind.summary,
      route: 'GET /organism/mind',
      icon: <Activity className="h-4 w-4" aria-hidden="true" />,
      tone: 'text-cyan-300',
    },
    {
      label: 'Council decisions',
      value: mind.counts.decision,
      state: channelState(mind, mindState, 'decision'),
      detail: channelDetail(mind, 'decision'),
      route: 'GET /organism/mind',
      icon: <Gavel className="h-4 w-4" aria-hidden="true" />,
      tone: 'text-violet-300',
    },
    {
      label: 'Director proposals',
      value: mind.counts.proposal,
      state: channelState(mind, mindState, 'proposal'),
      detail: channelDetail(mind, 'proposal'),
      route: 'GET /organism/mind',
      icon: <Lightbulb className="h-4 w-4" aria-hidden="true" />,
      tone: 'text-amber-300',
    },
    {
      label: 'Condition events',
      value: mind.counts.condition,
      state: channelState(mind, mindState, 'condition'),
      detail: channelDetail(mind, 'condition'),
      route: 'GET /organism/mind',
      icon: <HeartPulse className="h-4 w-4" aria-hidden="true" />,
      tone: 'text-emerald-300',
    },
    {
      label: 'Configured profiles',
      value: profiles.observed ? profiles.rows.length : null,
      state: profilesState,
      detail: profiles.summary,
      route: 'GET /workspaces/{workspace_id}/ai-profiles',
      icon: <Users className="h-4 w-4" aria-hidden="true" />,
      tone: 'text-cyan-300',
    },
    {
      label: 'Sources bound',
      value: sourcesTotal > 0 ? sourcesBound : null,
      state: sourceState,
      detail: `${sourcesBound} of ${sourcesTotal} read contracts responded. Partial sources remain explicitly labelled.`,
      route: 'AI Brain source ledger',
      icon: <RadioTower className="h-4 w-4" aria-hidden="true" />,
      tone: 'text-violet-300',
    },
  ];

  return (
    <section aria-label="AI Brain overview" className="min-w-0">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-mono text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Brain overview</h2>
        <span className="flex flex-wrap items-center gap-2 font-mono text-[9px] uppercase tracking-[.1em] text-slate-600">
          {controlPlane.observed ? `AI resources: ${controlPlane.resourceCount ?? 'unknown'}` : 'AI resource projection unavailable'}
          <ProvenancePill state={controlPlaneState} />
        </span>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {cards.map((card) => (
          <article
            key={card.label}
            className="aib-metric min-w-0 rounded-2xl border border-white/[.08] bg-white/[.022] p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <span className={`grid h-8 w-8 place-items-center rounded-xl border border-white/10 bg-black/20 ${card.tone}`}>
                {card.icon}
              </span>
              <ProvenancePill state={card.state} />
            </div>
            <div className="mt-4 font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-100">
              {card.value == null ? '—' : displayMetric(card.value)}
            </div>
            <div className="mt-1 font-mono text-[9px] uppercase tracking-[.12em] text-slate-500">{card.label}</div>
            <p className="mt-2 min-h-[2.5rem] text-[11px] leading-5 text-slate-400">{card.detail}</p>
            <SourceRoute className="mt-3 border-t border-white/[.06] pt-2">{card.route}</SourceRoute>
          </article>
        ))}
      </div>
    </section>
  );
}
