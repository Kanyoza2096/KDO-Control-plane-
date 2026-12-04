import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/apiClient';
import { RefreshCw, RadioTower, ShieldCheck, Workflow, BrainCircuit, CalendarClock } from 'lucide-react';

type WorkflowRun = {
  id?: string;
  job_id?: string;
  workflow_name?: string;
  name?: string;
  status?: string;
  state?: string;
  brand_id?: string;
  platform?: string;
  platform_post_id?: string;
  started_at?: string;
  created_at?: string;
  completed_at?: string;
  updated_at?: string;
  duration_ms?: number;
  [key: string]: unknown;
};

type LoadState = {
  runs: WorkflowRun[];
  loading: boolean;
  error: string | null;
  observedAt: string | null;
};

const ACTIVE = new Set(['CREATED', 'QUEUED', 'RUNNING', 'GENERATING', 'VALIDATING', 'RENDERING', 'READY', 'PUBLISHING', 'IN_PROGRESS', 'PROCESSING']);
const FAILED = new Set(['FAILED', 'ERROR', 'TIMED_OUT']);
const COMPLETED = new Set(['COMPLETED', 'SUCCEEDED', 'SUCCESS', 'FINISHED', 'PUBLISHED']);
const CANCELLED = new Set(['CANCELLED', 'CANCELED']);

function normalizedStatus(run: WorkflowRun): string {
  return String(run.status ?? run.state ?? 'UNKNOWN').trim().toUpperCase() || 'UNKNOWN';
}

function runTimestamp(run: WorkflowRun): number {
  const raw = run.completed_at ?? run.updated_at ?? run.started_at ?? run.created_at;
  if (typeof raw !== 'string' && typeof raw !== 'number') return 0;
  const parsed = typeof raw === 'number' ? (raw < 100000000000 ? raw * 1000 : raw) : Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatTime(value: unknown): string {
  if (typeof value !== 'string' && typeof value !== 'number') return 'Time not supplied';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : 'Time unavailable';
}

function statusTone(status: string): string {
  if (ACTIVE.has(status)) return 'border-cyan-500/25 bg-cyan-500/10 text-cyan-200';
  if (FAILED.has(status)) return 'border-rose-500/25 bg-rose-500/10 text-rose-200';
  if (COMPLETED.has(status)) return 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200';
  if (CANCELLED.has(status)) return 'border-slate-500/25 bg-slate-500/10 text-slate-300';
  return 'border-amber-500/25 bg-amber-500/10 text-amber-200';
}

function Metric({ label, value, detail }: { label: string; value: string | number; detail: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-slate-900/55 p-3">
      <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums text-slate-100">{value}</div>
      <div className="mt-1 text-[10px] leading-relaxed text-slate-500">{detail}</div>
    </div>
  );
}

function CapabilityStage({ icon: Icon, title, status, detail }: { icon: typeof Workflow; title: string; status: string; detail: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-slate-900/50 p-3">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-cyan-200" />
        <span className="text-xs font-semibold text-slate-100">{title}</span>
        <span className="ml-auto rounded-full border border-slate-700 px-2 py-0.5 text-[9px] uppercase tracking-wide text-slate-400">{status}</span>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-400">{detail}</p>
    </div>
  );
}

export function PublishingOperationsPanel() {
  const [state, setState] = useState<LoadState>({
    runs: [], loading: true, error: null, observedAt: null,
  });

  const refresh = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: null }));
    try {
      const response = await api.getJobs();
      if (!Array.isArray(response)) {
        throw new Error('Workspace workflow history returned an unexpected response shape');
      }
      setState({
        runs: response as WorkflowRun[],
        loading: false,
        error: null,
        observedAt: new Date().toISOString(),
      });
    } catch (error) {
      setState((current) => ({
        ...current,
        loading: false,
        error: error instanceof Error ? error.message : 'Workflow history could not be loaded',
        observedAt: new Date().toISOString(),
      }));
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const metrics = useMemo(() => {
    const statuses = state.runs.map(normalizedStatus);
    return {
      active: statuses.filter((status) => ACTIVE.has(status)).length,
      failed: statuses.filter((status) => FAILED.has(status)).length,
      completed: statuses.filter((status) => COMPLETED.has(status)).length,
      cancelled: statuses.filter((status) => CANCELLED.has(status)).length,
      unknown: statuses.filter((status) => !ACTIVE.has(status) && !FAILED.has(status) && !COMPLETED.has(status) && !CANCELLED.has(status)).length,
      withBrand: state.runs.filter((run) => typeof run.brand_id === 'string' && run.brand_id.trim()).length,
    };
  }, [state.runs]);

  const recentRuns = useMemo(
    () => [...state.runs].sort((a, b) => runTimestamp(b) - runTimestamp(a)).slice(0, 12),
    [state.runs],
  );

  return (
    <section className="space-y-4" aria-label="Director publishing operations">
      <header className="rounded-xl border border-cyan-500/15 bg-slate-950/65 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[9px] font-semibold uppercase tracking-[.18em] text-cyan-200/70">DIRECTOR · PUBLISHING OPERATIONS</div>
            <h2 className="mt-1 text-base font-semibold text-slate-100">Publishing operations awareness</h2>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-400">
              A read-only workspace view for understanding content workflow activity. The Director may analyse and recommend;
              the Brand Scheduler remains the sole scheduling and publishing authority.
            </p>
          </div>
          <button type="button" onClick={() => void refresh()} disabled={state.loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-[11px] text-slate-200 hover:bg-slate-800 disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 ${state.loading ? 'animate-spin' : ''}`} />
            Refresh evidence
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[9px] text-slate-500">
          <span className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-2 py-1 text-cyan-200">READ ONLY</span>
          <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-1 text-amber-200">NO PUBLISH DISPATCH</span>
          <span>Source: authenticated workspace-scoped workflow history</span>
          <span>·</span>
          <span>Last successful read: {state.observedAt ? formatTime(state.observedAt) : 'Not yet observed'}</span>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Metric label="Workflow records" value={state.error || (state.loading && !state.observedAt) ? '—' : state.runs.length} detail="Recent records returned by the workspace history endpoint" />
        <Metric label="Active workflow states" value={state.error || (state.loading && !state.observedAt) ? '—' : metrics.active} detail="Queued or in-progress states; not proof of publication" />
        <Metric label="Failed workflow states" value={state.error || (state.loading && !state.observedAt) ? '—' : metrics.failed} detail="Explicit failure labels in the returned history" />
        <Metric label="Unclassified states" value={state.error || (state.loading && !state.observedAt) ? '—' : metrics.unknown} detail="Missing or unrecognised status values stay unknown" />
      </div>

      <div className="rounded-xl border border-amber-500/20 bg-amber-500/[.04] p-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-100">
          <ShieldCheck className="h-4 w-4" /> Publication evidence boundary
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
          Workflow history is not a Facebook delivery receipt. This feed does not independently verify a published post,
          its Facebook post ID, page ownership, or final platform state. Publication can only be marked verified after a
          workspace-scoped durable job record is reconciled with an authoritative platform receipt.
        </p>
      </div>

      {state.error && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/[.04] p-3 text-xs text-rose-200">
          Workflow history unavailable: {state.error}. No zero counts or healthy state have been inferred.
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
        <CapabilityStage icon={CalendarClock} title="Planning" status="ADVISORY ONLY" detail="Director can frame publishing goals and evidence gaps. A publishing-specific strategic planner is not yet connected to the scheduler." />
        <CapabilityStage icon={Workflow} title="Coordination" status="NOT CONNECTED" detail="A governed Content Engine handoff is a future integration. No Director-to-scheduler dispatch is exposed here." />
        <CapabilityStage icon={RadioTower} title="Supervision" status={state.error ? 'UNAVAILABLE' : 'PARTIAL EVIDENCE'} detail="Recent workspace workflow history is visible. Durable per-brand automation-job state and verified Facebook receipts are not yet part of this Director feed." />
        <CapabilityStage icon={BrainCircuit} title="Learning" status="EVIDENCE GAP" detail="Outcome learning must wait for verified publication receipts and attributable engagement evidence. Generated or scheduled content alone is not a successful outcome." />
      </div>

      <section className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Recent workflow activity</h3>
            <p className="mt-1 text-[10px] text-slate-500">The endpoint returns a bounded recent history for the authenticated workspace; it is not a complete automation-job ledger.</p>
          </div>
          <span className="text-[9px] text-slate-500">{state.error ? 'SOURCE ERROR' : state.loading ? 'QUERYING' : `${state.runs.length} RECORDS RETURNED`}</span>
        </div>
        {!state.error && !state.loading && recentRuns.length === 0 && (
          <div className="mt-3 rounded-lg border border-dashed border-white/10 p-4 text-center text-xs text-slate-500">No workflow history records were returned for this workspace.</div>
        )}
        {recentRuns.length > 0 && (
          <div className="mt-3 space-y-2">
            {recentRuns.map((run, index) => {
              const status = normalizedStatus(run);
              const id = String(run.job_id ?? run.id ?? `workflow-${index}`);
              const name = String(run.workflow_name ?? run.name ?? run.workflow_type ?? 'Workflow run');
              return (
                <article key={id} className="rounded-lg border border-white/10 bg-slate-900/55 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="break-words text-xs font-semibold text-slate-100">{name}</div>
                      <div className="mt-1 break-all font-mono text-[9px] text-slate-500">{id}</div>
                    </div>
                    <span className={`rounded-full border px-2 py-1 text-[9px] ${statusTone(status)}`}>{status}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[9px] text-slate-500">
                    <span>Brand: {typeof run.brand_id === 'string' && run.brand_id ? run.brand_id : 'Not supplied'}</span>
                    <span>Platform: {typeof run.platform === 'string' && run.platform ? run.platform : 'Not supplied'}</span>
                    <span>Updated: {formatTime(run.completed_at ?? run.updated_at ?? run.started_at ?? run.created_at)}</span>
                    <span>Platform post reference: {typeof run.platform_post_id === 'string' && run.platform_post_id ? 'present (not independently verified)' : 'not supplied'}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <footer className="rounded-xl border border-white/10 bg-slate-900/35 p-3 text-[10px] leading-relaxed text-slate-500">
        Current operator instruction: keep all brands paused and do not resume publishing. This panel has no schedule, retry,
        pause/resume, content-generation or publish controls. Its purpose is evidence visibility only.
      </footer>
    </section>
  );
}

export default PublishingOperationsPanel;
