import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AlertTriangle, BrainCircuit, LockKeyhole, RefreshCw, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { api } from '../../lib/apiClient';

type AuthorityProps = { platformAuthority: any };

type AuthorityFeed = {
  value: any | null;
  error: string | null;
  loading: boolean;
  saving: boolean;
  assessing: boolean;
  assessment: any | null;
  message: string | null;
};

const INITIAL: AuthorityFeed = {
  value: null, error: null, loading: false, saving: false, assessing: false, assessment: null, message: null,
};

function unwrap(value: any): any {
  return value?.data?.data ?? value?.data ?? value;
}

function responseError(value: any): string | null {
  const payload = unwrap(value);
  if (value?.ok === false || payload?.ok === false) {
    return String(value?.message ?? payload?.message ?? value?.error ?? payload?.error ?? 'Authority request was rejected');
  }
  if (typeof value?.error === 'string' || typeof payload?.error === 'string') {
    return value?.error ?? payload.error;
  }
  return null;
}

function textValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return 'UNKNOWN';
  return String(value);
}

function Pill({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'success' | 'warning' }) {
  const styles = tone === 'success'
    ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200'
    : tone === 'warning'
      ? 'border-amber-500/25 bg-amber-500/10 text-amber-200'
      : 'border-slate-600/50 bg-slate-800/60 text-slate-300';
  return <span className={`inline-flex items-center rounded-full border px-2 py-1 text-[9px] font-semibold tracking-wide ${styles}`}>{children}</span>;
}

function AuthorityMetric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-slate-900/60 p-3">
      <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">{label}</div>
      <div className="mt-1 break-words text-sm font-semibold text-slate-100">{value}</div>
      <div className="mt-1 text-[9px] leading-relaxed text-slate-500">{detail}</div>
    </div>
  );
}

export function DirectorCognitionAuthorityPanel({ platformAuthority }: AuthorityProps) {
  const [feed, setFeed] = useState<AuthorityFeed>(INITIAL);
  const [reason, setReason] = useState(
    'Enable adaptive Director cognition for KDO development and testing while retaining calibration and promotion gates.',
  );

  const isPlatformSuperAdmin = platformAuthority?.authorized === true
    && String(platformAuthority?.principal_type ?? '').toLowerCase() === 'human'
    && String(platformAuthority?.platform_role ?? '').toLowerCase() === 'super_admin';

  const refresh = useCallback(async () => {
    if (!isPlatformSuperAdmin) return;
    setFeed((current) => ({ ...current, loading: true, error: null }));
    try {
      const response = await api.getDirectorCognitionAuthority();
      const error = responseError(response);
      const value = unwrap(response);
      if (error || !value || typeof value !== 'object') {
        throw new Error(error ?? 'Director cognition authority state was not returned');
      }
      setFeed((current) => ({ ...current, value, loading: false, error: null }));
    } catch (error) {
      setFeed((current) => ({
        ...current,
        loading: false,
        error: error instanceof Error ? error.message : 'Authority state read failed',
      }));
    }
  }, [isPlatformSuperAdmin]);

  useEffect(() => { void refresh(); }, [refresh]);

  const setAdaptive = async () => {
    if (!isPlatformSuperAdmin || !reason.trim() || reason.trim().length < 8) return;
    setFeed((current) => ({ ...current, saving: true, error: null, message: null }));
    try {
      const response = await api.setDirectorCognitionAuthorityMode('adaptive', reason.trim());
      const error = responseError(response);
      const value = unwrap(response);
      if (error || !value || typeof value !== 'object') {
        throw new Error(error ?? 'Cognition mode change was not confirmed by the backend');
      }
      setFeed((current) => ({
        ...current,
        value,
        saving: false,
        message: 'Adaptive mode configuration was accepted. Effective authority remains controlled by calibration, forecast freshness and promotion hysteresis.',
      }));
      await refresh();
    } catch (error) {
      setFeed((current) => ({
        ...current,
        saving: false,
        error: error instanceof Error ? error.message : 'Adaptive mode change failed',
      }));
    }
  };

  const runAssessment = async () => {
    if (!isPlatformSuperAdmin || feed.assessing || feed.saving) return;
    setFeed((current) => ({ ...current, assessing: true, error: null, message: null }));
    try {
      const response = await api.runDirectorCognitionAssessment();
      const error = responseError(response);
      const value = unwrap(response);
      if (error || value?.assessment_only !== true || !value?.trace?.trace_id) {
        throw new Error(error ?? 'The backend did not confirm an advisory cognition assessment');
      }
      setFeed((current) => ({
        ...current,
        assessing: false,
        assessment: value,
        message: `Cognition assessment recorded (${value.trace.trace_id}). No tasks were created or dispatched.`,
      }));
      await refresh();
    } catch (error) {
      setFeed((current) => ({
        ...current,
        assessing: false,
        error: error instanceof Error ? error.message : 'Cognition assessment failed',
      }));
    }
  };

  const authority = feed.value?.last_decision ?? {};
  const governor = feed.value?.governor ?? {};
  const calibration = feed.value?.calibration ?? {};
  const configuredMode = textValue(feed.value?.configured_mode);
  const effectiveMode = textValue(authority?.effective_mode);
  const authoritative = authority?.authoritative === true;
  const adaptiveConfigured = configuredMode.toLowerCase() === 'adaptive';

  return (
    <section className="rounded-xl border border-violet-500/20 bg-slate-950/65 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 rounded-lg border border-violet-400/20 bg-violet-500/10 p-2 text-violet-200"><BrainCircuit className="h-4 w-4"/></span>
          <div>
            <div className="text-[9px] font-semibold uppercase tracking-[.16em] text-violet-200/70">PLATFORM AUTHORITY · OPERATOR CONTROL</div>
            <h3 className="mt-1 text-sm font-semibold text-slate-100">Advanced cognition mode</h3>
            <p className="mt-1 max-w-3xl text-[10px] leading-relaxed text-slate-400">
              Set the Director to adaptive mode through the signed platform authority endpoint. Adaptive configuration does not skip the evidence gates or enable unrelated execution systems.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void runAssessment()} disabled={!isPlatformSuperAdmin || feed.loading || feed.saving || feed.assessing} className="inline-flex items-center gap-2 rounded-lg border border-violet-400/30 bg-violet-500/15 px-3 py-2 text-[10px] font-semibold text-violet-100 disabled:opacity-40">
            <BrainCircuit className={`h-3 w-3 ${feed.assessing ? 'animate-pulse' : ''}`}/>{feed.assessing ? 'Assessing…' : 'Run cognition assessment'}
          </button>
          <button type="button" onClick={() => void refresh()} disabled={!isPlatformSuperAdmin || feed.loading || feed.saving || feed.assessing} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-[10px] text-slate-200 disabled:opacity-40">
            <RefreshCw className={`h-3 w-3 ${feed.loading ? 'animate-spin' : ''}`}/>Refresh authority
          </button>
        </div>
      </div>

      {!isPlatformSuperAdmin && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/[.04] p-3 text-[10px] leading-relaxed text-amber-100">
          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0"/>
          This control requires a server-verified human Platform Super Admin session. The current session has not been confirmed with that grant.
        </div>
      )}

      {feed.error && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-500/20 bg-rose-500/[.04] p-3 text-[10px] leading-relaxed text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/>{feed.error}
        </div>
      )}

      {feed.message && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/[.04] p-3 text-[10px] leading-relaxed text-emerald-100">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0"/>{feed.message}
        </div>
      )}

      {feed.value && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone={adaptiveConfigured ? 'success' : 'warning'}>CONFIGURED: {configuredMode.toUpperCase()}</Pill>
            <Pill tone={authoritative ? 'success' : 'warning'}>LAST TRACE EFFECTIVE: {effectiveMode.toUpperCase()}</Pill>
            <Pill tone={authoritative ? 'success' : 'warning'}>DECISION MODE: {authoritative ? 'AUTHORITATIVE' : 'ADVISORY'}</Pill>
            <Pill>NO EXECUTION AUTHORITY</Pill>
          </div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <AuthorityMetric label="Calibration" value={textValue(calibration.readiness).toUpperCase()} detail={`${textValue(calibration.sample_count)} verified samples`}/>
            <AuthorityMetric label="Promotion streak" value={`${textValue(governor.promotion_streak)} / ${textValue(governor.required_promotion_cycles)}`} detail="Consecutive ready cognition cycles"/>
            <AuthorityMetric label="Forecast readiness" value={textValue(authority.forecast_ready).toUpperCase()} detail={`Samples: ${textValue(authority.forecast_samples)} · confidence: ${textValue(authority.forecast_confidence)}`}/>
            <AuthorityMetric label="Decision quality" value={textValue(authority.prior_decision_confidence)} detail="Prior verified decision confidence"/>
          </div>
          {feed.assessment && (
            <div className="rounded-lg border border-violet-400/20 bg-violet-500/[.04] p-3 text-[10px] leading-relaxed text-slate-300">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-violet-100">Latest manual cognition assessment</span>
                <Pill tone="success">TRACE RECORDED</Pill>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
                <AuthorityMetric label="Observation count" value={textValue(feed.assessment.trace?.evidence_summary?.observation_count)} detail="Platform observations read"/>
                <AuthorityMetric label="Goal gaps" value={textValue(feed.assessment.goal_gap_count)} detail="Detected from the current world model"/>
                <AuthorityMetric label="Task candidates" value={textValue(feed.assessment.task_candidate_count)} detail="Must remain zero for this action"/>
                <AuthorityMetric label="Execution" value="NOT RUN" detail="No dispatch or Action Kernel call"/>
              </div>
              <p className="mt-2 break-all text-slate-500">Trace: {textValue(feed.assessment.trace?.trace_id)} · {textValue(feed.assessment.trace?.created_at)}</p>
            </div>
          )}
          <div className="rounded-lg border border-white/10 bg-black/15 p-3 text-[10px] leading-relaxed text-slate-400">
            <div className="font-semibold text-slate-200">Authority rationale</div>
            <p className="mt-1">{textValue(authority.rationale)}</p>
            <p className="mt-2">Last trace: {textValue(feed.value.last_trace_at)} · Trace ID: {textValue(feed.value.last_trace_id)}</p>
            <p className="mt-1">Mode source: {textValue(feed.value.mode_source)} · Persistence: {textValue(feed.value.mode_persistence)} · Demotion reason: {textValue(authority.demotion_reason)}</p>
            <p className="mt-1 text-violet-100/80">The effective label above describes the latest persisted cognition trace. It is not a live prediction of the next decision after a mode change.</p>
          </div>
        </>
      )}

      {isPlatformSuperAdmin && (
        <div className="space-y-2 border-t border-white/10 pt-3">
          <label className="block text-[9px] font-semibold uppercase tracking-wider text-slate-500" htmlFor="director-adaptive-reason">Audited reason for authority change</label>
          <textarea
            id="director-adaptive-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={2}
            maxLength={500}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-[11px] text-slate-200 outline-none focus:border-violet-400/50"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[9px] text-slate-500">Adaptive mode only · no Enforce override · no publishing or mission activation</span>
            <button
              type="button"
              onClick={() => void setAdaptive()}
              disabled={feed.saving || !reason.trim() || reason.trim().length < 8 || adaptiveConfigured}
              className="inline-flex items-center gap-2 rounded-lg border border-violet-400/30 bg-violet-500/15 px-3 py-2 text-[10px] font-semibold text-violet-100 hover:bg-violet-500/20 disabled:opacity-40"
            >
              <SlidersHorizontal className="h-3 w-3"/>{feed.saving ? 'Saving mode…' : adaptiveConfigured ? 'Adaptive mode configured' : 'Set adaptive mode'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default DirectorCognitionAuthorityPanel;
