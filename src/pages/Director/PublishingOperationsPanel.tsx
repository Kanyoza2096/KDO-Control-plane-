import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/apiClient';
import { RefreshCw, RadioTower, ShieldCheck, Workflow, BrainCircuit, CalendarClock, Database, Link2, BarChart3, AlertTriangle } from 'lucide-react';

type Feed = {
  value: any | null;
  loading: boolean;
  error: string | null;
  observedAt: string | null;
};

const EMPTY: Feed = { value: null, loading: true, error: null, observedAt: null };

function unwrap(value: any): any {
  return value?.data?.data ?? value?.data ?? value;
}

function responseError(value: any): string | null {
  const payload = unwrap(value);
  if (value?.ok === false || payload?.ok === false) {
    return String(value?.message ?? payload?.message ?? value?.error ?? payload?.error ?? 'Publishing evidence read was rejected');
  }
  if (typeof value?.error === 'string' || typeof payload?.error === 'string') {
    return value?.error ?? payload.error;
  }
  return null;
}

function formatTime(value: unknown): string {
  if (typeof value !== 'string' && typeof value !== 'number') return 'Not supplied';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : 'Time unavailable';
}

function display(value: unknown): string {
  if (value === undefined || value === null || value === '') return 'UNKNOWN';
  return String(value);
}

function sourceTone(status: unknown): string {
  const normalized = String(status ?? 'unknown').toLowerCase();
  if (normalized === 'available') return 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200';
  if (normalized === 'empty') return 'border-amber-500/25 bg-amber-500/10 text-amber-200';
  if (normalized === 'unavailable') return 'border-rose-500/25 bg-rose-500/10 text-rose-200';
  return 'border-slate-600/50 bg-slate-800/60 text-slate-300';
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

function SourceStatus({ name, source }: { name: string; source: any }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-900/40 px-3 py-2">
      <span className="text-[10px] text-slate-300">{name}</span>
      <div className="flex items-center gap-2">
        <span className="text-[9px] text-slate-500">{source?.row_count === null ? 'count unknown' : `${display(source?.row_count)} rows`}</span>
        <span className={`rounded-full border px-2 py-0.5 text-[8px] uppercase tracking-wide ${sourceTone(source?.status)}`}>{display(source?.status)}</span>
      </div>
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
  const [feed, setFeed] = useState<Feed>(EMPTY);

  const refresh = useCallback(async () => {
    setFeed((current) => ({ ...current, loading: true, error: null }));
    try {
      const response = await api.getPublishingEvidence(100);
      const error = responseError(response);
      const value = unwrap(response);
      if (error || !value || typeof value !== 'object') {
        throw new Error(error ?? 'Publishing evidence endpoint returned an invalid response');
      }
      setFeed({
        value,
        loading: false,
        error: null,
        observedAt: new Date().toISOString(),
      });
    } catch (error) {
      setFeed((current) => ({
        ...current,
        loading: false,
        error: error instanceof Error ? error.message : 'Publishing evidence could not be loaded',
      }));
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const summary = feed.value?.summary ?? {};
  const sources = feed.value?.sources ?? {};
  const receipts = Array.isArray(feed.value?.receipts) ? feed.value.receipts : [];
  const unlinkedJobs = Array.isArray(feed.value?.unlinked_jobs) ? feed.value.unlinked_jobs : [];
  const engagement = feed.value?.engagement ?? {};
  const engagementMetrics = engagement?.metrics;
  const sourceFailures = Object.entries(sources).filter(([, value]: [string, any]) => value?.status === 'unavailable').map(([key]) => key);
  const latestReceipts = useMemo(
    () => [...receipts].sort((a: any, b: any) => String(b?.published_at ?? '').localeCompare(String(a?.published_at ?? ''))).slice(0, 20),
    [receipts],
  );

  const jobMetric = sources.automation_jobs?.status === 'unavailable'
    ? 'UNKNOWN'
    : display(summary.published_jobs ?? summary.automation_jobs);
  const receiptMetric = sources.post_history?.status === 'unavailable'
    ? 'UNKNOWN'
    : display(summary.confirmed_facebook_receipts);
  const matchedMetric = sources.post_history?.status === 'unavailable'
    ? 'UNKNOWN'
    : display(summary.receipts_linked_to_jobs);
  const verifiedMetric = sources.social_engagement_observations?.status === 'unavailable'
    ? 'UNKNOWN'
    : display(summary.verified_engagement_observation_rows);

  return (
    <section className="space-y-4" aria-label="Director publishing operations">
      <header className="rounded-xl border border-cyan-500/15 bg-slate-950/65 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[9px] font-semibold uppercase tracking-[.18em] text-cyan-200/70">DIRECTOR · PUBLISHING OPERATIONS</div>
            <h2 className="mt-1 text-base font-semibold text-slate-100">Publishing evidence & supervision</h2>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-400">
              Director reads the Brand Scheduler's durable job lifecycle, Facebook publication receipts and available outcome evidence.
              It may analyse and recommend; it is not a second scheduler or publisher.
            </p>
          </div>
          <button type="button" onClick={() => void refresh()} disabled={feed.loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-[11px] text-slate-200 hover:bg-slate-800 disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 ${feed.loading ? 'animate-spin' : ''}`} />
            Refresh evidence
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[9px] text-slate-500">
          <span className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-2 py-1 text-cyan-200">READ ONLY</span>
          <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-1 text-amber-200">NO PUBLISH DISPATCH</span>
          <span>Source: authenticated workspace-scoped publishing evidence endpoint</span>
          <span>·</span>
          <span>Last successful read: {feed.observedAt ? formatTime(feed.observedAt) : 'Not yet observed'}</span>
        </div>
      </header>

      {feed.error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/[.04] p-3 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/>
          <span>{feed.error}. Previous successful evidence is retained where available; no zero counts or healthy state are inferred.</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Metric label="Published jobs in window" value={feed.value ? jobMetric : '—'} detail={`PUBLISHED automation jobs within the latest ${display(feed.value?.query_limit)}-record query window`}/>
        <Metric label="Facebook receipts in window" value={feed.value ? receiptMetric : '—'} detail="post_history receipt rows returned by the bounded workspace query"/>
        <Metric label="Receipt ↔ job links" value={feed.value ? matchedMetric : '—'} detail="Returned receipts correlated to jobs by provider post ID"/>
        <Metric label="Verified engagement samples" value={feed.value ? verifiedMetric : '—'} detail="Only verified social engagement observations" />
      </div>

      <div className="rounded-xl border border-amber-500/20 bg-amber-500/[.04] p-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-100">
          <ShieldCheck className="h-4 w-4" /> Governance and evidence boundary
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
          A durable Facebook post ID and publication timestamp in post_history are treated as a persisted publication receipt.
          A PUBLISHED job without a matched history receipt is reported separately. Engagement and business outcomes are not
          inferred from publication alone.
        </p>
      </div>

      {feed.value && (
        <>
          <section className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-cyan-200"/>
              <h3 className="text-sm font-semibold text-slate-100">Evidence source status</h3>
            </div>
            <p className="mt-1 text-[10px] leading-relaxed text-slate-500">An empty source means the workspace query succeeded and returned no rows. An unavailable source means the read failed; it is not treated as zero.</p>
            <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
              <SourceStatus name="Durable automation jobs" source={sources.automation_jobs}/>
              <SourceStatus name="Facebook post history receipts" source={sources.post_history}/>
              <SourceStatus name="Canonical social delivery ledger" source={sources.content_social_deliveries}/>
              <SourceStatus name="Verified engagement observations" source={sources.social_engagement_observations}/>
              <SourceStatus name="Canonical post analytics" source={sources.posts}/>
              <SourceStatus name="Campaign outcome attribution" source={sources.social_campaign_outcomes}/>
            </div>
            {sourceFailures.length > 0 && <div className="mt-3 text-[10px] text-rose-200">Unavailable sources: {sourceFailures.join(', ')}</div>}
          </section>

          <section className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2"><Link2 className="h-4 w-4 text-cyan-200"/><h3 className="text-sm font-semibold text-slate-100">Recent Facebook publication receipts</h3></div>
                <p className="mt-1 text-[10px] text-slate-500">Workspace-scoped post_history records joined to durable scheduler jobs where their provider post IDs match.</p>
              </div>
              <span className="text-[9px] text-slate-500">{sources.post_history?.status === 'unavailable' ? 'RECEIPTS UNKNOWN' : `${receipts.length} RECEIPTS RETURNED`}</span>
            </div>
            {sources.post_history?.status === 'unavailable' ? (
              <div className="mt-3 text-xs text-rose-200">Facebook publication history could not be read.</div>
            ) : latestReceipts.length === 0 ? (
              <div className="mt-3 rounded-lg border border-dashed border-white/10 p-4 text-center text-xs text-slate-500">No Facebook publication receipts were returned for this workspace.</div>
            ) : (
              <div className="mt-3 space-y-2">
                {latestReceipts.map((receipt: any, index: number) => (
                  <article key={String(receipt?.history_id ?? receipt?.platform_post_id ?? index)} className="rounded-lg border border-white/10 bg-slate-900/55 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="break-all text-xs font-semibold text-slate-100">{String(receipt?.platform_post_id ?? 'Facebook post ID unavailable')}</div>
                        <div className="mt-1 text-[9px] text-slate-500">Brand: {display(receipt?.brand_id)} · Published: {formatTime(receipt?.published_at)}</div>
                      </div>
                      <span className={`rounded-full border px-2 py-1 text-[9px] ${receipt?.receipt_confirmed ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200' : 'border-amber-500/25 bg-amber-500/10 text-amber-200'}`}>
                        {receipt?.receipt_confirmed ? 'RECEIPT CONFIRMED' : 'RECEIPT INCOMPLETE'}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[9px] text-slate-500">
                      <span>Scheduler job: {display(receipt?.job_id)}</span>
                      <span>Job status: {display(receipt?.job_status)}</span>
                      <span>Decision: {display(receipt?.decision_id)}</span>
                      <span>Job match: {display(receipt?.job_match_status).replace(/_/g, ' ')}</span>
                      <span>Media: {display(receipt?.media_status)}</span>
                      <span>Generation mode: {display(receipt?.intelligence_mode)}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
            <section className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
              <div className="flex items-center gap-2"><Workflow className="h-4 w-4 text-cyan-200"/><h3 className="text-sm font-semibold text-slate-100">Jobs without a returned receipt match</h3></div>
              <p className="mt-1 text-[10px] text-slate-500">This bounded view lists jobs with no matching receipt in the records returned for this query window; older receipts may fall outside the limit.</p>
              {sources.automation_jobs?.status === 'unavailable' ? (
                <div className="mt-3 text-xs text-rose-200">Automation job state unavailable.</div>
              ) : sources.post_history?.status === 'unavailable' ? (
                <div className="mt-3 text-xs text-amber-100">Receipt history is unavailable, so job-to-receipt matching cannot be determined.</div>
              ) : unlinkedJobs.length ? (
                <div className="mt-3 space-y-2">{unlinkedJobs.slice(0, 12).map((job: any, index: number) => (
                  <div key={String(job?.job_id ?? index)} className="rounded-lg border border-amber-500/15 bg-amber-500/[.03] p-2">
                    <div className="break-all text-[10px] font-semibold text-slate-200">{display(job?.job_id)}</div>
                    <div className="mt-1 text-[9px] text-slate-500">Brand: {display(job?.brand_id)} · {display(job?.status)} · Provider post ID present: {String(job?.platform_post_id_present ?? 'unknown')}</div>
                  </div>
                ))}</div>
              ) : (
                <div className="mt-3 text-xs text-slate-500">No unmatched jobs were returned.</div>
              )}
            </section>

            <section className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
              <div className="flex items-center gap-2"><BarChart3 className="h-4 w-4 text-cyan-200"/><h3 className="text-sm font-semibold text-slate-100">Engagement and business outcomes</h3></div>
              <p className="mt-1 text-[10px] text-slate-500">Only verified engagement observations contribute to totals. Publication is not treated as business success.</p>
              {sources.social_engagement_observations?.status === 'unavailable' ? (
                <div className="mt-3 text-xs text-rose-200">Engagement evidence unavailable.</div>
              ) : engagementMetrics ? (
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {Object.entries(engagementMetrics).map(([key, value]) => <div key={key} className="rounded-lg border border-white/10 bg-slate-900/45 p-2"><div className="text-[9px] uppercase text-slate-500">{key.replace(/_/g, ' ')}</div><div className="mt-1 text-sm font-semibold tabular-nums text-slate-100">{String(value)}</div></div>)}
                </div>
              ) : (
                <div className="mt-3 rounded-lg border border-dashed border-white/10 p-3 text-xs text-amber-100">No verified engagement metrics are currently recorded. Metrics remain unknown; they are not assumed to be zero.</div>
              )}
              <div className="mt-3 text-[10px] text-slate-500">Campaign outcome records: {sources.social_campaign_outcomes?.status === 'unavailable' ? 'UNKNOWN' : display(summary.social_campaign_outcome_rows)} · Post analytics records: {sources.posts?.status === 'unavailable' ? 'UNKNOWN' : display(summary.post_analytics_rows)}</div>
            </section>
          </div>
        </>
      )}

      <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
        <CapabilityStage icon={CalendarClock} title="Planning" status="ADVISORY ONLY" detail="Director can frame publishing goals using historical receipts and verified outcome evidence." />
        <CapabilityStage icon={Workflow} title="Coordination" status="NOT CONNECTED" detail="A governed Content Engine handoff to the Brand Scheduler is not exposed by this read-only surface." />
        <CapabilityStage icon={RadioTower} title="Supervision" status={feed.value ? 'EVIDENCE CONNECTED' : 'AWAITING EVIDENCE'} detail="Durable jobs and Facebook publication receipts are shown separately, with explicit job-to-receipt reconciliation." />
        <CapabilityStage icon={BrainCircuit} title="Learning" status={engagementMetrics ? 'VERIFIED SAMPLES AVAILABLE' : 'EVIDENCE GAP'} detail="Learning from engagement or campaign outcomes requires verified observations and explicit attribution." />
      </div>

      <footer className="rounded-xl border border-white/10 bg-slate-900/35 p-3 text-[10px] leading-relaxed text-slate-500">
        Current operator instruction: keep all brands paused and do not resume publishing. This panel has no schedule, retry, pause/resume, content-generation or publish controls.
      </footer>
    </section>
  );
}

export default PublishingOperationsPanel;
