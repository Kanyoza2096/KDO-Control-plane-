import { useMemo } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  CircleDot,
  Command,
  GitBranch,
  Search,
  ShieldCheck,
  TimerReset,
  XCircle,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { describeActor, describeFieldValue } from '../../lib/activityLanguage';
import {
  selectFilteredEvidence,
  useEvidenceTimelineStore,
  type EvidenceKind,
  type EvidenceState,
} from '../../store/useEvidenceTimelineStore';

const KIND_META: Record<EvidenceKind, { label: string; icon: typeof Activity }> = {
  event: { label: 'Event', icon: Activity },
  telemetry: { label: 'System signal', icon: Activity },
  command: { label: 'Command', icon: Command },
  decision: { label: 'Decision', icon: GitBranch },
  evidence: { label: 'Evidence', icon: ShieldCheck },
  trace: { label: 'Execution trace', icon: GitBranch },
  actor: { label: 'Participant', icon: Bot },
};

const STATE_META: Record<EvidenceState, { label: string; className: string }> = {
  verified: { label: 'Verified', className: 'text-emerald-300 border-emerald-400/20 bg-emerald-400/[0.06]' },
  observed: { label: 'Observed', className: 'text-cyan-300 border-cyan-400/20 bg-cyan-400/[0.06]' },
  pending: { label: 'Pending', className: 'text-amber-300 border-amber-400/20 bg-amber-400/[0.06]' },
  unknown: { label: 'Not confirmed', className: 'text-slate-400 border-white/10 bg-white/[0.02]' },
  failed: { label: 'Failed', className: 'text-rose-300 border-rose-400/20 bg-rose-400/[0.06]' },
};

function relativeTime(value: string) {
  const ms = Date.now() - Date.parse(value);
  if (!Number.isFinite(ms)) return 'TIME UNKNOWN';
  const seconds = Math.max(0, Math.floor(ms / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function EvidenceTimeline() {
  const items = useEvidenceTimelineStore(selectFilteredEvidence);
  const selectedId = useEvidenceTimelineStore((state) => state.selectedId);
  const activeKinds = useEvidenceTimelineStore((state) => state.activeKinds);
  const query = useEvidenceTimelineStore((state) => state.query);
  const toggleKind = useEvidenceTimelineStore((state) => state.toggleKind);
  const setQuery = useEvidenceTimelineStore((state) => state.setQuery);
  const resetFilters = useEvidenceTimelineStore((state) => state.resetFilters);
  const select = useEvidenceTimelineStore((state) => state.select);

  const selected = useMemo(
    () => items.find((item) => item.id === selectedId) ?? null,
    [items, selectedId],
  );

  return (
    <section className="rounded-2xl border border-white/10 bg-[#080c14] shadow-[0_18px_70px_rgba(0,0,0,.22)]">
      <header className="border-b border-white/10 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 font-mono text-[9px] font-bold tracking-[0.18em] text-cyan-300">
              <TimerReset className="h-3.5 w-3.5" aria-hidden="true" />
              EVIDENCE TIMELINE
            </div>
            <h2 className="mt-1 text-base font-semibold text-white">Temporal operator record</h2>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
              Correlate observed facts, decisions, commands and verification without treating missing telemetry as fact.
            </p>
          </div>
          <div className="font-mono text-[9px] tracking-[0.12em] text-slate-600">
            {items.length} records shown · {activeKinds.length} record types selected
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" aria-hidden="true" />
            <span className="sr-only">Search evidence timeline</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search title, actor, target, correlation or transaction…"
              className="h-11 w-full rounded-xl border border-white/10 bg-black/20 pl-9 pr-3 font-mono text-xs text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-400/40 focus:ring-2 focus:ring-cyan-400/10"
            />
          </label>

          <div className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Evidence type filters">
            {(Object.keys(KIND_META) as EvidenceKind[]).map((kind) => {
              const meta = KIND_META[kind];
              const Icon = meta.icon;
              const active = activeKinds.includes(kind);
              return (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleKind(kind)}
                  className={cn(
                    'flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[9px] font-bold tracking-[0.08em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400',
                    active
                      ? 'border-cyan-400/20 bg-cyan-400/[0.06] text-cyan-200'
                      : 'border-white/5 bg-white/[0.01] text-slate-600 hover:text-slate-300',
                  )}
                >
                  <Icon className="h-3 w-3" aria-hidden="true" />
                  {meta.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-9 shrink-0 rounded-lg border border-white/5 px-2.5 font-mono text-[9px] text-slate-600 hover:text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              RESET
            </button>
          </div>
        </div>
      </header>

      <div className="grid lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          {items.length === 0 ? (
            <div className="flex min-h-56 items-center justify-center p-8 text-center">
              <div>
                <CircleDot className="mx-auto h-7 w-7 text-slate-700" aria-hidden="true" />
                <p className="mt-3 text-xs font-semibold text-slate-500">NO AUTHORITATIVE RECORDS MATCH</p>
                <p className="mt-1 max-w-sm text-[11px] leading-5 text-slate-600">
                  The timeline does not infer events to fill gaps. Adjust filters or wait for an authoritative record.
                </p>
              </div>
            </div>
          ) : (
            <ol className="divide-y divide-white/5" aria-label="Evidence timeline">
              {items.map((item) => {
                const meta = KIND_META[item.kind];
                const Icon = meta.icon;
                const state = STATE_META[item.state];
                const active = item.id === selectedId;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => select(active ? null : item.id)}
                      aria-expanded={active}
                      className={cn(
                        'w-full px-4 py-4 text-left transition sm:px-5',
                        active ? 'bg-cyan-400/[0.035]' : 'hover:bg-white/[0.02]',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400',
                      )}
                    >
                      <div className="flex gap-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.02] text-slate-500">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[8px] font-bold tracking-[0.14em] text-slate-600">{meta.label}</span>
                            <span className={cn('rounded-md border px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-[0.08em]', state.className)}>
                              {state.label}
                            </span>
                            <span className="ml-auto text-[9px] text-slate-500">{relativeTime(item.occurredAt)}</span>
                          </div>
                          <h3 className="mt-1 text-sm font-semibold text-slate-200">{item.title}</h3>
                          <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{item.summary}</p>
                          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[8px] text-slate-700">
                            {item.actor && <span>By {describeActor(item.actor)}</span>}
                            {item.target && <span>Affects: {item.target}</span>}
                            {item.correlationId && <span>CORR:{item.correlationId}</span>}
                          </div>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <aside className="border-t border-white/10 bg-black/10 p-4 lg:border-l lg:border-t-0 sm:p-5" aria-label="Selected evidence details">
          {selected ? (
            <>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <span className="font-mono text-[9px] font-bold tracking-[0.16em] text-cyan-200">SELECTED RECORD</span>
              </div>
              <h3 className="mt-3 text-sm font-semibold text-white">{selected.title}</h3>
              <p className="mt-2 text-xs leading-5 text-slate-500">{selected.summary}</p>
              <div className="mt-4 space-y-2">
                <Detail label="Record status" value={describeFieldValue('status', selected.state)} />
                <Detail label="Occurred" value={new Date(selected.occurredAt).toISOString()} />
                <Detail label="Source" value={selected.source ?? 'UNKNOWN'} />
                <Detail label="Recorded by" value={describeActor(selected.actor)} />
                <Detail label="Related item" value={selected.target ?? 'Not supplied'} />
                <details className="rounded-xl border border-white/5 bg-black/20 p-3"><summary className="cursor-pointer text-[9px] text-slate-400">Technical references</summary><div className="mt-2 space-y-2"><Detail label="Correlation reference" value={selected.correlationId ?? 'Not supplied'} /><Detail label="Transaction reference" value={selected.transactionId ?? 'Not supplied'} /></div></details>
              </div>
            </>
          ) : (
            <div className="flex min-h-44 items-center justify-center text-center">
              <div>
                <CircleDot className="mx-auto h-6 w-6 text-slate-700" aria-hidden="true" />
                <p className="mt-2 font-mono text-[9px] tracking-[0.12em] text-slate-600">SELECT A RECORD</p>
              </div>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/5 bg-black/20 p-3">
      <span className="block font-mono text-[8px] uppercase tracking-[0.12em] text-slate-600">{label}</span>
      <span className="mt-1 block break-all font-mono text-[9px] text-slate-300">{value}</span>
    </div>
  );
}
