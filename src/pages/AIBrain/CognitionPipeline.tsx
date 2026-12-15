import { Activity, ArrowUpRight, Gavel, HeartPulse, Lightbulb, ScanLine } from 'lucide-react';
import { AIBrainPanel, ProvenancePill, SourceRoute } from './AIBrainPrimitives';
import {
  ARCHITECTURE_PATH_SOURCE,
  COGNITIVE_ARCHITECTURE_PATH,
  formatTimestamp,
  type ControlPlaneProjection,
  type MindCategory,
  type MindChannel,
  type MindProjection,
  type Provenance,
} from './brainProjection';

const CATEGORY_ICONS: Record<MindCategory, typeof Activity> = {
  decision: Gavel,
  proposal: Lightbulb,
  condition: HeartPulse,
  event: Activity,
};

function nodeTone(state: Provenance): string {
  switch (state) {
    case 'VERIFIED':
      return 'bg-emerald-400 shadow-[0_0_0_4px_rgba(52,211,153,.12)]';
    case 'OBSERVED':
      return 'bg-cyan-400 shadow-[0_0_0_4px_rgba(34,211,238,.12)]';
    case 'PARTIAL':
    case 'STALE':
      return 'bg-amber-400 shadow-[0_0_0_4px_rgba(251,191,36,.12)]';
    case 'LOADING':
      return 'bg-cyan-300 animate-pulse shadow-[0_0_0_4px_rgba(34,211,238,.12)]';
    case 'UNAVAILABLE':
      return 'bg-rose-400 shadow-[0_0_0_4px_rgba(251,113,133,.12)]';
    default:
      return 'bg-slate-500 shadow-[0_0_0_4px_rgba(100,116,139,.10)]';
  }
}

function channelState(channel: MindChannel, mindState: Provenance): Provenance {
  if (mindState === 'UNAVAILABLE' || mindState === 'STALE' || mindState === 'LOADING') return mindState;
  return channel.countState;
}

export function CognitionPipeline({
  mind,
  mindState,
  controlPlane,
  controlPlaneState,
  onSelectCategory,
  onOpenPage,
}: {
  mind: MindProjection;
  mindState: Provenance;
  controlPlane: ControlPlaneProjection;
  controlPlaneState: Provenance;
  onSelectCategory: (category: MindCategory) => void;
  onOpenPage: (page: string) => void;
}) {
  return (
    <AIBrainPanel
      id="aib-cognition-pipeline"
      title="Cognition & Intelligence Pipeline"
      subtitle="Observed mind channels sit beside the canonical architecture. The architecture lane is static KDO contract metadata; it is not runtime telemetry."
      icon={<ScanLine className="h-4 w-4" aria-hidden="true" />}
      badge={<ProvenancePill state={mindState} />}
      actions={
        <span className="font-mono text-[9px] uppercase tracking-[.1em] text-slate-500">
          Channel coverage {mind.presentChannels}/{mind.channelCount}
        </span>
      }
    >
      <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,.92fr)]">
        <section aria-label="Observed mind channels" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">Observed mind channels</h3>
            <span className="font-mono text-[9px] text-slate-600">GET /organism/mind</span>
          </div>
          <div className="aib-rail min-w-0">
            {mind.channels.map((channel) => {
              const state = channelState(channel, mindState);
              const Icon = CATEGORY_ICONS[channel.category];
              const countLabel = channel.countState === 'VERIFIED' ? 'reported count' : 'rows returned';
              return (
                <div key={channel.key} className="aib-node relative flex min-w-0 gap-3 pb-3 last:pb-0">
                  <span className={`aib-node-dot mt-3 h-2 w-2 shrink-0 rounded-full ${nodeTone(state)}`} aria-hidden="true" />
                  <article className="min-w-0 flex-1 rounded-xl border border-white/[.08] bg-black/15 p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                          <Icon className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                          <span className="break-words">{channel.label}</span>
                        </div>
                        <div className="mt-0.5 font-mono text-[8px] uppercase tracking-[.08em] text-slate-600">{channel.key}</div>
                      </div>
                      <ProvenancePill state={state} />
                    </div>
                    <div className="mt-3 flex flex-wrap items-end gap-x-5 gap-y-2">
                      <div>
                        <div className="font-mono text-xl font-semibold tabular-nums text-slate-100">
                          {channel.count == null ? '—' : channel.count}
                        </div>
                        <div className="font-mono text-[8px] uppercase tracking-[.1em] text-slate-600">
                          {channel.count == null ? 'not returned' : countLabel}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <div className="break-words font-mono text-[10px] text-slate-400">
                          {channel.latestTimestamp ? formatTimestamp(channel.latestTimestamp) : 'No timestamp supplied'}
                        </div>
                        <div className="font-mono text-[8px] uppercase tracking-[.1em] text-slate-600">latest event time</div>
                      </div>
                    </div>
                    {!channel.rowsPresent && channel.explicitCount != null && (
                      <p className="mt-2 text-[10px] leading-4 text-amber-200/80">
                        A count was reported, but no event rows were returned for this channel.
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectCategory(channel.category)}
                        className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-cyan-300/20 bg-cyan-300/[.05] px-2.5 font-mono text-[9px] font-bold uppercase tracking-[.08em] text-cyan-200 transition-colors hover:border-cyan-300/40 hover:bg-cyan-300/[.09]"
                      >
                        Inspect {channel.shortLabel} <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                      {channel.sourcePage && channel.sourcePageLabel && (
                        <button
                          type="button"
                          onClick={() => onOpenPage(channel.sourcePage as string)}
                          className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-white/10 px-2.5 font-mono text-[9px] uppercase tracking-[.08em] text-slate-400 transition-colors hover:border-white/20 hover:text-slate-200"
                        >
                          Open {channel.sourcePageLabel}
                        </button>
                      )}
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
          <div className="mt-3 rounded-xl border border-dashed border-white/[.08] bg-black/10 p-3">
            <p className="text-[10px] leading-4 text-slate-500">
              A missing channel is <span className="text-slate-300">UNKNOWN</span>, not zero. Counts are backend-reported
              or derived from returned rows; this page never estimates mind activity.
            </p>
          </div>
        </section>

        <section aria-label="Canonical cognition architecture" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">Canonical cognition path</h3>
            <ProvenancePill state="ARCHITECTURE" detail="Static KDO AI control contract metadata. Not runtime telemetry." />
          </div>
          <div className="rounded-2xl border border-violet-400/15 bg-violet-400/[.025] p-3">
            <p className="text-[10px] leading-4 text-violet-200/70">
              Architecture only · {ARCHITECTURE_PATH_SOURCE}. No runtime state is inferred from this lane.
            </p>
            <ol className="mt-3 space-y-2">
              {COGNITIVE_ARCHITECTURE_PATH.map((step, index) => (
                <li key={step.id} className="aib-arch-step relative flex min-w-0 gap-3 rounded-xl border border-white/[.07] bg-black/15 p-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-violet-300/20 bg-violet-300/[.08] font-mono text-[9px] font-bold text-violet-200">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-slate-200">{step.label}</div>
                    <p className="mt-0.5 text-[10px] leading-4 text-slate-500">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-3 rounded-xl border border-white/[.08] bg-black/20 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[9px] uppercase tracking-[.12em] text-slate-500">AI resource projection</span>
                <ProvenancePill state={controlPlaneState} />
              </div>
              <p className="mt-1 text-[10px] leading-4 text-slate-400">{controlPlane.summary}</p>
              <p className="mt-1 font-mono text-[9px] text-slate-600">
                AUTHORITY {controlPlane.authority ?? 'not supplied'}
              </p>
              <button
                type="button"
                onClick={() => onOpenPage('ai-control-plane')}
                className="mt-2 inline-flex min-h-8 items-center gap-1 rounded-lg border border-white/10 px-2.5 font-mono text-[9px] uppercase tracking-[.08em] text-slate-400 transition-colors hover:border-white/20 hover:text-slate-200"
              >
                Open AI Control Plane <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-white/[.06] pt-3">
        <SourceRoute>GET /organism/mind</SourceRoute>
        <span className="font-mono text-[9px] text-slate-600">
          The endpoint reports recent records, not a live neural trace.
        </span>
      </div>
    </AIBrainPanel>
  );
}
