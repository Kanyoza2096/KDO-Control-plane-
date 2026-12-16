import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  FileSearch,
  FileText,
  Gavel,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  XCircle,
} from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { OperatorStatePanel, OperatorStatus, type OperatorStateTone } from '../../components/ui/OperatorState';
import { StructuredRecord } from '../../components/ui/StructuredRecord';
import { describeFieldValue } from '../../lib/activityLanguage';
import { api } from '../../lib/apiClient';
import { cn } from '../../lib/utils';

type RecordRow = Record<string, unknown>;

const asRows = (value: unknown): RecordRow[] => {
  if (Array.isArray(value)) {
    return value.filter((item): item is RecordRow => !!item && typeof item === 'object');
  }
  if (!value || typeof value !== 'object') return [];
  const obj = value as Record<string, unknown>;
  for (const key of ['approvals', 'items', 'tasks', 'data', 'results']) {
    if (Array.isArray(obj[key])) {
      return (obj[key] as unknown[]).filter(
        (item): item is RecordRow => !!item && typeof item === 'object',
      );
    }
  }
  return [];
};

const field = (row: RecordRow, ...keys: string[]) => {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === 'string' && value.trim()) return value;
    if (typeof value === 'number') return String(value);
  }
  return '';
};

const statusOf = (row: RecordRow) =>
  field(row, 'status', 'state', 'approval_status') || 'UNKNOWN';

const isPending = (row: RecordRow) =>
  /pending|awaiting|needs_review|requires_approval/i.test(statusOf(row));

const statusTone = (status: string): OperatorStateTone => {
  if (/pending|awaiting|needs_review|requires_approval/i.test(status)) return 'degraded';
  if (/approved|completed|resolved|accepted/i.test(status)) return 'live';
  if (/rejected|failed|cancelled|blocked|denied/i.test(status)) return 'blocked';
  return 'unknown';
};

const evidenceItems = (row: RecordRow): unknown[] => {
  for (const key of ['evidence', 'evidence_refs', 'references', 'supporting_evidence']) {
    const value = row[key];
    if (Array.isArray(value)) return value;
    if (typeof value === 'string' && value.trim()) return [value];
  }
  return [];
};

const recordId = (row: RecordRow) => field(row, 'task_id', 'id', 'approval_id');

export function ApprovalWorkbenchPage() {
  const [raw, setRaw] = useState<unknown>(null);
  const [rows, setRows] = useState<RecordRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedRow, setSelectedRow] = useState<RecordRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setActionError(null);
    setNotice(null);
    try {
      const result = await api.getDirectorApprovals();
      const recognized = Array.isArray(result) || Boolean(result && typeof result === 'object' && ['approvals', 'items', 'tasks', 'data', 'results'].some((key) => Array.isArray((result as Record<string, unknown>)[key])));
      if (!recognized) throw new Error('The approvals endpoint payload shape is not recognized. The last successful queue snapshot is retained.');
      const nextRows = asRows(result);
      setRaw(result);
      setRows(nextRows);
      setSelectedRow((current) => current ? nextRows.find((row) => recordId(row) === recordId(current)) ?? current : null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Approval queue could not be loaded from the Director backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(
      (row) =>
        !q ||
        [
          field(row, 'id', 'task_id', 'approval_id'),
          field(row, 'title', 'name', 'summary', 'description'),
          field(row, 'status', 'state', 'approval_status'),
          field(row, 'risk_level', 'risk'),
          field(row, 'workspace_id', 'tenant_id'),
        ].some((value) => value.toLowerCase().includes(q)),
    );
  }, [rows, search]);

  const selectedId = selectedRow ? recordId(selectedRow) : '';
  const selectedEvidence = selectedRow ? evidenceItems(selectedRow) : [];
  const selectedPending = selectedRow ? isPending(selectedRow) : false;

  async function decide(row: RecordRow, decision: 'approve' | 'reject') {
    if (error || loading) {
      setActionError('The approval queue is not freshly verified. Refresh successfully before sending a decision.');
      return;
    }
    const id = field(row, 'task_id', 'id', 'approval_id');
    if (!id) {
      setActionError(
        'This record has no recognized authoritative task identifier. No command was sent.',
      );
      return;
    }
    if (!isPending(row)) {
      setActionError(
        'This record is not explicitly marked pending. No decision command was sent.',
      );
      return;
    }
    const label = field(row, 'title', 'name', 'summary') || id;
    if (
      !window.confirm(
        `${decision === 'approve' ? 'Approve' : 'Reject'} pending Director task “${label}” (${id})? This sends a governed command to the backend.`,
      )
    )
      return;

    setActionBusy(id);
    setActionError(null);
    setNotice(null);
    try {
      const result =
        decision === 'approve'
          ? await api.approveDirectorTask(id)
          : await api.rejectDirectorTask(id);
      await load();
      setNotice(
        result === null || result === undefined
          ? `Governed ${decision} command returned no response body for task ${id}. Refresh the queue to verify its state.`
          : `Governed ${decision} command returned a response for task ${id}. The queue was refreshed; this does not independently prove downstream execution.`,
      );
    } catch (cause) {
      setActionError(
        cause instanceof Error
          ? cause.message
          : `Governed ${decision} command failed.`,
      );
    } finally {
      setActionBusy(null);
    }
  }

  return (
    <PageContainer className="elite-approval-page">
      <div className="kdo-approval-workbench kdo-phase6-approval space-y-5">
        <header className="elite-page-heading rounded-[2rem] border border-amber-300/15 bg-amber-300/[.025] p-5 sm:p-6">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-amber-200">
            <ShieldCheck className="h-4 w-4" />
            KDO / GOVERNANCE / HUMAN CONTROL
          </div>
          <h1 className="mt-2 text-3xl font-semibold text-white sm:text-4xl">
            Approval Workbench
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">
            Review the Director's authoritative approval queue, inspect available
            task context, and submit decisions through the existing governed
            command path. Approval is not execution authorization by itself.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-mono">
            <span className="rounded-full border border-emerald-300/20 bg-emerald-300/[.05] px-3 py-1 text-emerald-200">
              DIRECTOR APPROVAL QUEUE
            </span>
            <span className="rounded-full border border-white/10 px-3 py-1 text-slate-400">
              NO SYNTHETIC RECORDS
            </span>
            <span className="rounded-full border border-amber-300/20 px-3 py-1 text-amber-100">
              GOVERNED MUTATIONS
            </span>
          </div>
        </header>

        <BentoGrid className="sm:grid-cols-2" aria-label="Approval queue overview">
          <BentoItem span="stat"><div className="h-full rounded-2xl border border-white/[.08] bg-white/[.02] p-4">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Records observed
            </div>
            <div className="mt-2 text-2xl font-semibold text-white">
              {raw === null ? 'UNKNOWN' : rows.length}
            </div>
          </div></BentoItem>
          <BentoItem span="stat"><div className="h-full rounded-2xl border border-white/[.08] bg-white/[.02] p-4">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Pending by reported status
            </div>
            <div className="mt-2 text-2xl font-semibold text-amber-100">
              {raw === null ? 'UNKNOWN' : rows.filter(isPending).length}
            </div>
          </div></BentoItem>
          <BentoItem span="stat"><div className="h-full rounded-2xl border border-white/[.08] bg-white/[.02] p-4">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Queue source
            </div>
            <div className="mt-2 text-sm font-semibold text-slate-200">
              {error && rows.length ? 'Last successful snapshot · stale' : 'Director approvals'}
            </div>
            <div className="mt-1 text-[10px] text-slate-500">
              {error && rows.length ? 'Decision controls are paused until refresh succeeds' : 'Read-only projection until an explicit pending decision'}
            </div>
          </div></BentoItem>
          <BentoItem span="stat"><div className="h-full rounded-2xl border border-white/[.08] bg-white/[.02] p-4"><div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Connection posture</div><div className="mt-2 text-sm font-semibold text-white">{loading ? 'REFRESHING' : error ? (rows.length ? 'STALE' : 'UNAVAILABLE') : raw === null ? 'UNKNOWN' : 'OBSERVED'}</div><div className="mt-1 text-[10px] text-slate-500">{error ? 'Backend refresh needs attention' : 'Latest approvals read completed'}</div></div></BentoItem>
        </BentoGrid>

        <section className="rounded-3xl border border-white/[.08] bg-white/[.02] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search approvals</span>
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search ID, title, state, risk, workspace…"
                className="h-10 w-full rounded-xl border border-white/10 bg-black/20 pl-9 pr-3 text-sm text-white outline-none focus:border-cyan-300/30"
              />
            </label>
            <button
              onClick={() => void load()}
              disabled={loading}
              className="h-10 rounded-xl border border-cyan-300/20 bg-cyan-300/[.06] px-4 text-xs text-cyan-100 disabled:opacity-50"
            >
              <RefreshCw
                className={`mr-2 inline h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              {loading ? 'Refreshing…' : 'Refresh queue'}
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className={`mt-4 flex gap-2 rounded-xl border p-3 text-xs leading-5 ${rows.length ? 'border-amber-300/20 bg-amber-300/[.04] text-amber-100' : 'border-rose-300/20 bg-rose-300/[.04] text-rose-100'}`}
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {rows.length ? `Refresh failed; showing ${rows.length} previously observed approval record(s). Decision actions are disabled until a successful refresh. ${error}` : error}
            </div>
          )}
          {actionError && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-rose-300/20 bg-rose-300/[.04] p-3 text-xs text-rose-100"
            >
              {actionError}
            </div>
          )}
          {notice && (
            <div
              role="status"
              className="mt-3 rounded-xl border border-cyan-300/20 bg-cyan-300/[.04] p-3 text-xs leading-5 text-cyan-100"
            >
              {notice}
            </div>
          )}

          {selectedRow && (
            <section
              id="approval-case"
              aria-label="Approval case detail"
              className={cn(
                'kdo-approval-case mt-4 rounded-2xl border p-4',
                selectedPending
                  ? 'border-amber-300/20 bg-amber-300/[.025]'
                  : 'border-cyan-300/15 bg-cyan-300/[.025]',
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[9px] uppercase tracking-[.18em] text-cyan-300/80">
                      APPROVAL CASE
                    </span>
                    <OperatorStatus
                      state={statusTone(statusOf(selectedRow))}
                      label={statusOf(selectedRow)}
                    />
                  </div>
                  <h2 className="mt-2 break-words text-base font-semibold text-white">
                    {field(selectedRow, 'title', 'name', 'summary', 'description') || 'Untitled task'}
                  </h2>
                  <p className="mt-1 break-all font-mono text-[10px] text-slate-500">
                    {selectedId || 'ID UNKNOWN'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRow(null)}
                  className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[10px] text-slate-400 hover:bg-white/5 hover:text-white"
                >
                  Close case
                </button>
              </div>

              <p className="mt-3 whitespace-pre-wrap break-words text-xs leading-5 text-slate-300">
                {field(selectedRow, 'description', 'details', 'reason') ||
                  'No additional description was provided by the backend.'}
              </p>

              <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  ['RISK', field(selectedRow, 'risk_level', 'risk') || 'NOT SUPPLIED', ShieldAlert],
                  ['AUTHORITY', field(selectedRow, 'approval_authority', 'authority', 'required_role', 'approver_role') || 'NOT SUPPLIED', Gavel],
                  ['REQUESTER', field(selectedRow, 'requested_by', 'created_by', 'requester') || 'NOT SUPPLIED', UserRound],
                  ['EXPIRY', field(selectedRow, 'expires_at', 'expiresAt', 'due_at', 'deadline') || 'NOT SUPPLIED', CalendarClock],
                ].map(([label, value, Icon]) => (
                  <div key={String(label)} className="rounded-xl border border-white/5 bg-black/20 px-3 py-2">
                    <div className="flex items-center gap-1.5 font-mono text-[8px] tracking-[.12em] text-slate-600">
                      <Icon className="h-3 w-3" />
                      {String(label)}
                    </div>
                    <div className="mt-1 break-words text-[11px] text-slate-200">{String(value)}</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 grid gap-3 lg:grid-cols-[1.1fr_.9fr]">
                <div className="rounded-xl border border-white/5 bg-black/20 p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[8px] tracking-[.12em] text-slate-600">
                    <FileText className="h-3 w-3" />
                    EVIDENCE REFERENCES · {selectedEvidence.length}
                  </div>
                  {selectedEvidence.length ? (
                    <ul className="mt-2 space-y-1.5">
                      {selectedEvidence.slice(0, 12).map((item, index) => (
                        <li key={index} className="break-all rounded-lg border border-white/5 bg-black/20 px-2 py-1.5 font-mono text-[9px] text-slate-400">
                          {typeof item === 'string' ? item : JSON.stringify(item)}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-[10px] leading-5 text-slate-500">
                      No evidence references were supplied by the backend. Absence of evidence is not treated as approval justification.
                    </p>
                  )}
                </div>
                <div className="rounded-xl border border-violet-300/10 bg-violet-300/[.02] p-3">
                  <div className="flex items-center gap-1.5 font-mono text-[8px] tracking-[.12em] text-violet-200/60">
                    <Gavel className="h-3 w-3" />
                    GOVERNANCE BOUNDARY
                  </div>
                  <p className="mt-2 text-[10px] leading-5 text-slate-400">
                    Approval sends <code className="text-violet-200">director.task.approve</code>; rejection sends{' '}
                    <code className="text-violet-200">director.task.reject</code>. Both are governed commands, not direct execution.
                    The queue refresh after submission does not independently prove downstream execution.
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {selectedPending ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void decide(selectedRow, 'approve')}
                      disabled={!!actionBusy || loading || !!error}
                      className="rounded-xl border border-emerald-300/20 bg-emerald-300/[.06] px-3 py-2 text-xs text-emerald-100 disabled:opacity-50"
                    >
                      <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5" />
                      Approve case
                    </button>
                    <button
                      type="button"
                      onClick={() => void decide(selectedRow, 'reject')}
                      disabled={!!actionBusy}
                      className="rounded-xl border border-rose-300/20 bg-rose-300/[.05] px-3 py-2 text-xs text-rose-100 disabled:opacity-50"
                    >
                      <XCircle className="mr-1.5 inline h-3.5 w-3.5" />
                      Reject case
                    </button>
                  </>
                ) : (
                  <span className="text-[10px] text-slate-500">
                    No decision action: status is not pending.
                  </span>
                )}
              </div>

              <details className="mt-4">
                <summary className="cursor-pointer text-[10px] text-slate-500">
                  Inspect source record
                </summary>
                <pre className="mt-2 max-h-80 overflow-auto rounded-xl border border-white/5 bg-black/30 p-3 text-[10px] leading-5 text-slate-300">
                  {JSON.stringify(selectedRow, null, 2)}
                </pre>
              </details>
            </section>
          )}

          {!loading && !error && raw !== null && visible.length === 0 && (
            <OperatorStatePanel
              className="mt-4"
              state="unknown"
              title={rows.length === 0 ? 'The backend returned no approval records.' : 'No records match this search.'}
              detail={rows.length === 0 ? 'The queue is empty in the latest successful response. This is not evidence that no approvals exist elsewhere.' : 'Adjust the search term to inspect other observed records.'}
            />
          )}

          <div className="mt-4 space-y-3">
            {visible.map((row, index) => {
              const id =
                field(row, 'task_id', 'id', 'approval_id') ||
                `unidentified-${index}`;
              const title =
                field(row, 'title', 'name', 'summary', 'description') ||
                'Untitled task';
              const status = statusOf(row);
              const pending = isPending(row);
              const busy = actionBusy === id;
              const evidenceCount = evidenceItems(row).length;

              return (
                <article
                  key={`${id}-${index}`}
                  className="kdo-approval-record rounded-2xl border border-white/[.08] bg-black/15 p-4"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <details className="text-[10px] text-slate-500"><summary className="cursor-pointer">Approval reference recorded</summary><code className="block break-all">{field(row, 'task_id', 'id', 'approval_id') || 'Not supplied'}</code></details>
                        <OperatorStatus state={statusTone(status)} label={describeFieldValue('status', status)} />
                        {field(row, 'risk_level', 'risk') && (
                          <span className="rounded-full border border-violet-300/20 px-2 py-1 text-[9px] text-violet-100">
                            Risk: {describeFieldValue('risk', field(row, 'risk_level', 'risk'))}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-2 text-sm font-semibold text-white">
                        {title}
                      </h2>
                      <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-slate-400">
                        {field(row, 'description', 'details', 'reason') ||
                          'No additional description was provided by the backend.'}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-500">
                        {field(row, 'workspace_id', 'tenant_id') && (
                          <span>
                            Workspace reference recorded
                          </span>
                        )}
                        {field(row, 'created_at', 'createdAt', 'requested_at') && (
                          <span>
                            Created:{' '}
                            {field(row, 'created_at', 'createdAt', 'requested_at')}
                          </span>
                        )}
                        {field(row, 'requested_by', 'created_by', 'requester') && (
                          <span>
                            Requester:{' '}
                            {field(
                              row,
                              'requested_by',
                              'created_by',
                              'requester',
                            )}
                          </span>
                        )}
                        <span>
                          Evidence refs: {evidenceCount || 'none supplied'}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedRow(row)}
                        className="rounded-xl border border-cyan-300/20 bg-cyan-300/[.04] px-3 py-2 text-xs text-cyan-100"
                      >
                        <FileSearch className="mr-1.5 inline h-3.5 w-3.5" />
                        Review case
                      </button>
                      {pending ? (
                        <>
                          <button
                            onClick={() => void decide(row, 'approve')}
                            disabled={!!actionBusy || loading || !!error}
                            className="rounded-xl border border-emerald-300/20 bg-emerald-300/[.06] px-3 py-2 text-xs text-emerald-100 disabled:opacity-50"
                          >
                            <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5" />
                            {busy ? 'Submitting…' : 'Approve'}
                          </button>
                          <button
                            onClick={() => void decide(row, 'reject')}
                            disabled={!!actionBusy}
                            className="rounded-xl border border-rose-300/20 bg-rose-300/[.05] px-3 py-2 text-xs text-rose-100 disabled:opacity-50"
                          >
                            <XCircle className="mr-1.5 inline h-3.5 w-3.5" />
                            Reject
                          </button>
                        </>
                      ) : (
                        <span className="self-center text-[10px] text-slate-600">
                          No decision action: status is not pending
                        </span>
                      )}
                    </div>
                  </div>

                  <details className="mt-3">
                    <summary className="cursor-pointer text-[10px] text-slate-500">
                      Inspect source record
                    </summary>
                    <StructuredRecord value={row} className="mt-2"/>
                    <pre className="mt-2 max-h-72 overflow-auto rounded-xl border border-white/5 bg-black/30 p-3 text-[10px] leading-5 text-slate-400">
                      {JSON.stringify(row,null,2)}
                    </pre>
                  </details>
                </article>
              );
            })}
          </div>
        </section>

        <p className="text-[10px] leading-5 text-slate-600">
          Decision commands are sent only for records explicitly marked pending
          and with a recognized task identifier. The queue is refreshed after
          submission; the UI does not infer that a task executed or that
          downstream effects succeeded.
        </p>
      </div>
    </PageContainer>
  );
}

export default ApprovalWorkbenchPage;
