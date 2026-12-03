import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, CircleHelp, Clock3, RefreshCw, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/apiClient';

type SupervisorSnapshot = Record<string, any>;

const DEFAULT_RECONCILIATION_EVIDENCE = [
  'render-log:2026-12-03T12:58:40Z:director_supervisor_checkpoint_evidence_digest_mismatch',
  'github-pr:507:58057c7bb587ca08cff3766d1e124da89606c26b',
  'supabase-migration:20261203130239',
].join('\n');

function unwrap(value: any): any {
  return value?.data ?? value;
}

function responseError(value: any): string | null {
  const payload = unwrap(value);
  if (value?.ok === false || payload?.ok === false) {
    return String(value?.message ?? payload?.message ?? value?.error ?? payload?.error ?? 'The backend did not confirm the read.');
  }
  if (typeof value?.error === 'string' || typeof payload?.error === 'string') {
    return String(value?.error ?? payload?.error);
  }
  return null;
}

function text(value: any, fallback = 'Not recorded'): string {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

function formatTime(value: any): string {
  if (typeof value !== 'string' || !value.trim()) return 'Time not recorded';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

function statusTone(value: any): string {
  const status = String(value ?? 'unknown').toLowerCase();
  if (['complete', 'committed', 'healthy', 'available', 'accepted'].includes(status)) {
    return 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200';
  }
  if (['running', 'reserved', 'partial', 'degraded', 'stale'].includes(status)) {
    return 'border-amber-500/25 bg-amber-500/10 text-amber-200';
  }
  if (['failed', 'unavailable', 'outcome_unknown', 'invalid', 'quarantined', 'rejected'].includes(status)) {
    return 'border-rose-500/25 bg-rose-500/10 text-rose-200';
  }
  return 'border-slate-600/40 bg-slate-800/40 text-slate-300';
}

function StatusPill({ value }: { value: any }) {
  return <span className={`inline-flex max-w-full items-center rounded-full border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${statusTone(value)}`}>{text(String(value ?? ''), 'UNKNOWN').replaceAll('_', ' ')}</span>;
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="rounded-lg border border-dashed border-slate-700 bg-slate-950/35 p-4">
    <div className="text-xs font-semibold text-slate-200">{title}</div>
    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{detail}</p>
  </div>;
}

function HistoryPager({
  label,
  offset,
  limit,
  hasMore,
  busy,
  onPrevious,
  onNext,
}: {
  label: string;
  offset: number;
  limit: number;
  hasMore: boolean;
  busy: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3">
    <span className="text-[10px] text-slate-500">{label}: {offset + 1}–{offset + limit}</span>
    <div className="flex gap-2">
      <button type="button" onClick={onPrevious} disabled={busy || offset === 0} className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-[10px] text-slate-300 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30">
        <ChevronLeft className="h-3 w-3"/>Previous
      </button>
      <button type="button" onClick={onNext} disabled={busy || !hasMore} className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-[10px] text-slate-300 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30">
        Next<ChevronRight className="h-3 w-3"/>
      </button>
    </div>
  </div>;
}

/**
 * Evidence view of the Persistent Director supervisor aggregate and bounded
 * append-only evidence pages. The only mutation is the explicitly confirmed,
 * platform-Super-Admin-only closure of one outcome-unknown cycle as failed.
 */
export function PersistentSupervisionPanel() {
  const [snapshot, setSnapshot] = useState<SupervisorSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [transitionOffset, setTransitionOffset] = useState(0);
  const [receiptOffset, setReceiptOffset] = useState(0);
  const [lastReadAt, setLastReadAt] = useState<number | null>(null);
  const [reconciliationEvidenceText, setReconciliationEvidenceText] = useState(DEFAULT_RECONCILIATION_EVIDENCE);
  const [reconciliationConfirmed, setReconciliationConfirmed] = useState(false);
  const [reconciliationBusy, setReconciliationBusy] = useState(false);
  const [reconciliationFeedback, setReconciliationFeedback] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const result = await api.getDirectorSupervisionState({
        transitionOffset,
        transitionLimit: 25,
        receiptOffset,
        receiptLimit: 25,
      });
      const failure = responseError(result);
      if (failure) throw new Error(failure);
      const payload = unwrap(result);
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new Error('The supervisor-state endpoint returned an invalid response.');
      }
      setSnapshot(payload);
      setError(null);
      setLastReadAt(Date.now());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Persistent supervision state is unavailable.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [transitionOffset, receiptOffset]);

  useEffect(() => { void refresh(); }, [refresh]);

  const aggregate = snapshot?.aggregate && typeof snapshot.aggregate === 'object' ? snapshot.aggregate : null;
  const cycle = snapshot?.cycle && typeof snapshot.cycle === 'object' ? snapshot.cycle : null;
  const checkpoint = snapshot?.checkpoint && typeof snapshot.checkpoint === 'object' ? snapshot.checkpoint : null;
  const assessment = snapshot?.assessment && typeof snapshot.assessment === 'object' ? snapshot.assessment : null;
  const transitions = useMemo(() => Array.isArray(snapshot?.transitions) ? snapshot.transitions : [], [snapshot]);
  const receipts = useMemo(() => Array.isArray(snapshot?.receipts) ? snapshot.receipts : [], [snapshot]);
  const transitionPage = snapshot?.transitions_page ?? {};
  const receiptPage = snapshot?.receipts_page ?? {};
  const uninitialized = snapshot?.status === 'uninitialized' || (!aggregate && !error && !loading);
  const aggregateStatus = aggregate?.status ?? snapshot?.status ?? 'unknown';
  const assessmentPayload = assessment?.assessment_payload && typeof assessment.assessment_payload === 'object'
    ? assessment.assessment_payload
    : {};
  const unknowns = Array.isArray(assessmentPayload.unknowns) ? assessmentPayload.unknowns : [];
  const reasons = Array.isArray(assessmentPayload.reason_codes) ? assessmentPayload.reason_codes : [];
  const cycleId = String(cycle?.cycle_id ?? aggregate?.last_cycle_id ?? '');
  const platformSupervisor = snapshot?.scope_type === 'platform'
    && snapshot?.scope_id === 'platform'
    && snapshot?.supervisor_id === 'director-platform-supervisor';
  const cycleStatus = String(cycle?.status ?? aggregateStatus).toLowerCase();
  const reconciliationEligible = platformSupervisor
    && Boolean(cycleId)
    && cycleStatus === 'outcome_unknown'
    && Number.isInteger(aggregate?.version);
  const reconciliationEvidenceRefs = useMemo(
    () => reconciliationEvidenceText.split(/\r?\n/).map((value) => value.trim()).filter(Boolean),
    [reconciliationEvidenceText],
  );

  const submitReconciliation = useCallback(async () => {
    if (!reconciliationEligible || !reconciliationConfirmed || reconciliationEvidenceRefs.length < 1) return;
    setReconciliationBusy(true);
    setReconciliationFeedback(null);
    try {
      const idempotencyKey = `director-reconcile:${cycleId.slice(-12)}`;
      const result = await api.reconcileDirectorSupervisionCycle(cycleId, {
        expected_version: Number(aggregate.version),
        idempotency_key: idempotencyKey,
        evidence_refs: reconciliationEvidenceRefs,
        reason_code: 'live_test_commit_digest_mismatch',
      });
      const failure = responseError(result);
      if (failure) throw new Error(failure);
      const payload = unwrap(result);
      const reconciledStatus = String(payload?.status ?? payload?.cycle?.status ?? '').toLowerCase();
      if (reconciledStatus !== 'failed') {
        throw new Error('The backend response did not confirm that the cycle was closed as failed. The state must be checked before retrying.');
      }
      setReconciliationFeedback({
        kind: 'success',
        message: 'The backend confirmed the unknown cycle was closed as failed. No provider replay or execution authority was granted.',
      });
      setReconciliationConfirmed(false);
      await refresh();
    } catch (caught) {
      setReconciliationFeedback({
        kind: 'error',
        message: caught instanceof Error ? caught.message : 'Reconciliation was not confirmed. Refresh the evidence before retrying.',
      });
    } finally {
      setReconciliationBusy(false);
    }
  }, [aggregate?.version, cycleId, reconciliationConfirmed, reconciliationEligible, reconciliationEvidenceRefs, refresh]);

  return <section className="space-y-4 rounded-xl border border-cyan-500/15 bg-slate-950/70 p-4" aria-label="Persistent Director supervision evidence and reconciliation">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 p-2 text-cyan-200"><Activity className="h-4 w-4"/></div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-white">Persistent Director supervision</h2>
            <StatusPill value={aggregateStatus}/>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">Durable supervisor state, cycle journal and observation receipts. Reconciliation is available only for an uncertain platform cycle and requires a signed Super Admin session plus explicit evidence review.</p>
        </div>
      </div>
      <button type="button" onClick={() => void refresh()} disabled={refreshing} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/10 px-3 py-2 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/15 disabled:opacity-50">
        <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}/>Refresh
      </button>
    </div>

    {error && <div role="status" className="flex gap-2 rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 text-[11px] text-amber-100">
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0"/>
      <div><div className="font-semibold">Supervisor state unavailable</div><p className="mt-1 text-amber-100/75">{error}</p>{snapshot && <p className="mt-1 text-amber-100/60">The last successful snapshot is retained and should be treated as stale.</p>}</div>
    </div>}

    {loading && !snapshot && <EmptyState title="Loading supervisor evidence" detail="Reading the authenticated supervisor scope and bounded history pages."/>}
    {!loading && !error && uninitialized && <EmptyState title="Supervisor not initialized" detail="No durable cycle has been recorded for this supervisor scope. This is distinct from a failed or unavailable evidence read."/>}

    {aggregate && <>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-white/8 bg-slate-900/55 p-3">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Supervisor scope</div>
          <div className="mt-1 break-all text-xs font-semibold text-slate-100">{text(snapshot?.scope_type, 'unknown')} / {text(snapshot?.scope_id, 'unknown')}</div>
          <div className="mt-1 break-all text-[10px] text-slate-500">{text(snapshot?.supervisor_id, 'Supervisor ID not supplied')}</div>
        </div>
        <div className="rounded-lg border border-white/8 bg-slate-900/55 p-3">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Aggregate version</div>
          <div className="mt-1 text-lg font-semibold tabular-nums text-white">{Number.isInteger(aggregate.version) ? aggregate.version : '—'}</div>
          <div className="mt-1 text-[10px] text-slate-500">Policy {text(aggregate.policy_version, 'not supplied')}</div>
        </div>
        <div className="rounded-lg border border-white/8 bg-slate-900/55 p-3">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Latest cycle</div>
          <div className="mt-1 break-all text-xs font-semibold text-slate-100">{text(cycle?.cycle_id ?? aggregate.last_cycle_id, 'No cycle')}</div>
          <div className="mt-1 text-[10px] text-slate-500">{cycle?.started_at ? formatTime(cycle.started_at) : 'Start time not recorded'}</div>
        </div>
        <div className="rounded-lg border border-white/8 bg-slate-900/55 p-3">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Assessment</div>
          <div className="mt-1"><StatusPill value={assessment?.status ?? aggregate.status}/></div>
          <div className="mt-1 text-[10px] text-slate-500">{assessmentPayload.authority === 'advisory' || snapshot?.authority === 'advisory' ? 'Advisory only' : 'Authority not declared'}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <section className="rounded-lg border border-white/8 bg-black/15 p-3">
          <div className="mb-3 flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-cyan-300"/><h3 className="text-xs font-semibold text-slate-100">Latest checkpoint</h3></div>
          {checkpoint ? <div className="space-y-2 text-[10px]">
            <div className="break-all text-slate-300">{text(checkpoint.checkpoint_id)}</div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-500"><span>Aggregate version: {text(String(checkpoint.aggregate_version ?? ''), '—')}</span><span>Receipts: {Array.isArray(checkpoint.receipt_ids) ? checkpoint.receipt_ids.length : 0}</span></div>
            <div className="break-all font-mono text-slate-500">Digest: {text(checkpoint.evidence_digest, 'Not recorded')}</div>
          </div> : <EmptyState title="No checkpoint" detail="No committed checkpoint is attached to this supervisor aggregate."/>}
        </section>
        <section className="rounded-lg border border-white/8 bg-black/15 p-3">
          <div className="mb-3 flex items-center gap-2"><CircleHelp className="h-3.5 w-3.5 text-cyan-300"/><h3 className="text-xs font-semibold text-slate-100">Assessment notes</h3></div>
          {unknowns.length || reasons.length ? <div className="space-y-2">
            {unknowns.length > 0 && <div><div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-amber-300">Unknowns / limitations</div><ul className="space-y-1 text-[10px] text-slate-300">{unknowns.slice(0, 8).map((item: any, index: number) => <li key={index}>• {String(item)}</li>)}</ul></div>}
            {reasons.length > 0 && <div><div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500">Reason codes</div><ul className="space-y-1 text-[10px] text-slate-400">{reasons.slice(0, 8).map((item: any, index: number) => <li key={index}>• {String(item)}</li>)}</ul></div>}
          </div> : <EmptyState title="No assessment notes" detail="The stored assessment does not provide unknowns or reason codes."/>}
        </section>
      </div>

      {reconciliationEligible && <section className="space-y-3 rounded-lg border border-amber-500/25 bg-amber-500/[0.04] p-3" aria-label="Platform Super Admin cycle reconciliation">
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"/>
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-amber-100">Resolve uncertain supervisory cycle</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-300">This operation records a human-reviewed closure from <strong>outcome_unknown</strong> to <strong>failed</strong>. It does not retry or replay providers, dispatch workers, or grant execution authority.</p>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-md border border-white/8 bg-slate-950/50 p-2">
            <div className="text-[9px] uppercase tracking-wider text-slate-500">Cycle ID</div>
            <div className="mt-1 break-all font-mono text-[10px] text-slate-200">{cycleId}</div>
          </div>
          <div className="rounded-md border border-white/8 bg-slate-950/50 p-2">
            <div className="text-[9px] uppercase tracking-wider text-slate-500">Expected aggregate version</div>
            <div className="mt-1 text-sm font-semibold tabular-nums text-slate-100">{String(aggregate?.version)}</div>
          </div>
        </div>
        <label className="block space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Evidence references (one per line)</span>
          <textarea
            value={reconciliationEvidenceText}
            onChange={(event) => { setReconciliationEvidenceText(event.target.value); setReconciliationFeedback(null); }}
            rows={4}
            maxLength={8000}
            spellCheck={false}
            className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 font-mono text-[10px] leading-relaxed text-slate-200 outline-none focus:border-cyan-400/50"
            aria-label="Evidence references for Director cycle reconciliation"
          />
        </label>
        <div className="text-[10px] text-slate-500">Reason code: <span className="font-mono text-slate-300">live_test_commit_digest_mismatch</span> · {reconciliationEvidenceRefs.length} evidence references</div>
        <label className="flex min-h-11 items-start gap-2 rounded-lg border border-white/8 bg-slate-950/60 p-3 text-[11px] leading-relaxed text-slate-200">
          <input
            type="checkbox"
            checked={reconciliationConfirmed}
            onChange={(event) => { setReconciliationConfirmed(event.target.checked); setReconciliationFeedback(null); }}
            className="mt-0.5 h-4 w-4 shrink-0 accent-cyan-400"
          />
          <span>I have reviewed these evidence references and authorize closing this platform supervisory cycle as failed.</span>
        </label>
        {reconciliationFeedback && <div role="status" className={reconciliationFeedback.kind === 'success'
          ? 'rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3 text-[11px] text-emerald-100'
          : 'rounded-lg border border-rose-500/25 bg-rose-500/5 p-3 text-[11px] text-rose-100'}>
          {reconciliationFeedback.message}
        </div>}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] text-slate-500">The gateway verifies your signed platform role. Workspace roles alone cannot perform this operation.</p>
          <button
            type="button"
            onClick={() => void submitReconciliation()}
            disabled={!reconciliationConfirmed || reconciliationEvidenceRefs.length < 1 || reconciliationBusy}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-[11px] font-semibold text-amber-100 hover:bg-amber-400/15 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {reconciliationBusy ? <RefreshCw className="h-3.5 w-3.5 animate-spin"/> : <CheckCircle2 className="h-3.5 w-3.5"/>}
            {reconciliationBusy ? 'Reconciling…' : 'Confirm reconciliation'}
          </button>
        </div>
      </section>}

      <section className="space-y-3 rounded-lg border border-white/8 bg-black/15 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2"><Clock3 className="h-3.5 w-3.5 text-cyan-300"/><h3 className="text-xs font-semibold text-slate-100">Cycle transition journal</h3></div>
          <span className="text-[10px] text-slate-500">{transitions.length} records in this page</span>
        </div>
        {transitions.length ? <div className="space-y-2">
          {transitions.map((item: any, index: number) => <div key={String(item.transition_id ?? item.sequence_number ?? index)} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 rounded-md border border-white/5 bg-slate-950/50 p-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-[9px] tabular-nums text-slate-400">{text(String(item.sequence_number ?? ''), String(index + 1))}</span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2"><span className="text-[10px] text-slate-500">{text(item.from_status, 'START')}</span><span className="text-slate-600">→</span><StatusPill value={item.to_status}/><span className="text-[10px] text-slate-500">{formatTime(item.occurred_at ?? item.created_at)}</span></div>
              <div className="mt-1 break-all text-[10px] text-slate-400">{text(item.actor_type, 'Actor')} · {text(item.actor_id, 'Identity not recorded')}{item.reason_code ? ` · ${String(item.reason_code)}` : ''}</div>
            </div>
          </div>)}
        </div> : <EmptyState title="No transitions in this page" detail="The selected history page contains no transition records."/>}
        <HistoryPager label="Transitions" offset={transitionOffset} limit={25} hasMore={transitionPage.has_more === true} busy={refreshing} onPrevious={() => setTransitionOffset(Math.max(0, transitionOffset - 25))} onNext={() => setTransitionOffset(Number(transitionPage.next_offset ?? transitionOffset + 25))}/>
      </section>

      <section className="space-y-3 rounded-lg border border-white/8 bg-black/15 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-cyan-300"/><h3 className="text-xs font-semibold text-slate-100">Observation receipts</h3></div>
          <span className="text-[10px] text-slate-500">{receipts.length} records in this page</span>
        </div>
        {receipts.length ? <div className="space-y-2">
          {receipts.map((item: any, index: number) => <div key={String(item.receipt_id ?? item.observation_id ?? index)} className="grid grid-cols-1 gap-2 rounded-md border border-white/5 bg-slate-950/50 p-2 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <div className="break-all text-[10px] font-semibold text-slate-200">{text(item.receipt_id, 'Receipt ID not supplied')}</div>
              <div className="mt-1 break-all text-[10px] text-slate-500">{text(item.producer_id, 'Producer unknown')} · {text(item.contract_name, 'Contract unknown')}</div>
              <div className="mt-1 break-all text-[10px] text-slate-500">Source: {text(item.source_scope_type, 'unknown')} / {text(item.source_scope_id, 'unknown')} · {text(item.source_version, 'Version not supplied')}</div>
              <div className="mt-1 text-[10px] text-slate-500">{formatTime(item.observed_at)}</div>
            </div>
            <div className="sm:text-right"><StatusPill value={item.disposition}/><div className="mt-1 break-all text-[9px] text-slate-600">{text(item.evidence_ref, 'Evidence ref not supplied')}</div></div>
          </div>)}
        </div> : <EmptyState title="No receipts in this page" detail="The selected receipt page is empty. This does not imply that the read itself failed."/>}
        <HistoryPager label="Receipts" offset={receiptOffset} limit={25} hasMore={receiptPage.has_more === true} busy={refreshing} onPrevious={() => setReceiptOffset(Math.max(0, receiptOffset - 25))} onNext={() => setReceiptOffset(Number(receiptPage.next_offset ?? receiptOffset + 25))}/>
      </section>
    </>}

    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3 text-[10px] text-slate-500">
      <span>Authority: advisory · Grants execution authority: no · Provider replay: never</span>
      <span>Last read: {lastReadAt ? new Date(lastReadAt).toLocaleTimeString() : 'Not yet read'}</span>
    </div>
  </section>;
}
