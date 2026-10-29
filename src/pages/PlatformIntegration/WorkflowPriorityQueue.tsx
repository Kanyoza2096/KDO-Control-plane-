import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowDownWideNarrow, CheckCircle2, ClipboardList, Download, Filter, Search, ShieldCheck, Save, CloudUpload, Activity, FileCheck2 } from 'lucide-react';
import { api } from '../../lib/apiClient';
import queue from '../../contracts/phase15-workflow-priority-queue.v1.json';

type Priority = 'all' | 'P0' | 'P1' | 'P2' | 'P3';
type QueueItem = (typeof queue.items)[number];
type WorkflowStatus = 'identified' | 'investigating' | 'blocked' | 'ready-for-verification' | 'verified';
type EvidenceEnvironment = 'unspecified' | 'local' | 'ci' | 'staging' | 'production';
type WorkflowRecord = { status: WorkflowStatus; assignee: string; notes: string; evidenceRef: string; testId?: string; verificationOutcome?: string; environment?: EvidenceEnvironment; buildId?: string; runTimestamp?: string; attestationRef?: string; version?: number; updatedBy?: string; updatedAt: string };
type WorkflowRecords = Record<string, WorkflowRecord>;
type EvidenceTier = 'no-evidence' | 'reference-recorded' | 'test-linked' | 'outcome-recorded';
function classifyEvidence(record?: WorkflowRecord): EvidenceTier {
  if (!record) return 'no-evidence';
  if (record.testId?.trim() && record.verificationOutcome?.trim()) return 'outcome-recorded';
  if (record.testId?.trim()) return 'test-linked';
  if (record.evidenceRef?.trim()) return 'reference-recorded';
  return 'no-evidence';
}
const evidenceTierLabel: Record<EvidenceTier, string> = { 'no-evidence': 'No evidence reference', 'reference-recorded': 'Reference recorded', 'test-linked': 'Test linked', 'outcome-recorded': 'Test + outcome recorded' };
const RECORDS_KEY = 'kdo.phase16.workflow-records.v1';
const emptyRecord = (): WorkflowRecord => ({ status: 'identified', assignee: '', notes: '', evidenceRef: '', environment: 'unspecified', buildId: '', runTimestamp: '', attestationRef: '', updatedAt: new Date().toISOString() });
function loadRecords(): WorkflowRecords {
  if (typeof window === 'undefined') return {};
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RECORDS_KEY) || '{}') as WorkflowRecords;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch { return {}; }
}
function downloadRecords(records: WorkflowRecords, items: QueueItem[]) {
  const payload = { schema: 'kdo.phase20.shared-release-assurance-evidence.v1', exportedAt: new Date().toISOString(), storage: 'shared API fields are workspace-persisted; unsaved edits remain browser-local', records: items.map((item) => ({ itemId: item.id, title: item.title, priority: item.priority, kind: item.kind, ...records[item.id], evidenceTier: classifyEvidence(records[item.id]), evidenceTierLabel: evidenceTierLabel[classifyEvidence(records[item.id])], assurance: { environment: records[item.id]?.environment || 'unspecified', buildId: records[item.id]?.buildId || '', runTimestamp: records[item.id]?.runTimestamp || '', attestationRef: records[item.id]?.attestationRef || '', assuranceCompleteness: [records[item.id]?.testId, records[item.id]?.verificationOutcome, records[item.id]?.environment && records[item.id]?.environment !== 'unspecified', records[item.id]?.buildId, records[item.id]?.runTimestamp].filter(Boolean).length } })).filter((record) => record.status !== undefined) };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = `kdo-workflow-evidence-${new Date().toISOString().slice(0,10)}.json`; anchor.click(); URL.revokeObjectURL(url);
}

const priorityStyle: Record<string, string> = {
  P0: 'border-rose-400/30 bg-rose-400/10 text-rose-200',
  P1: 'border-orange-400/30 bg-orange-400/10 text-orange-200',
  P2: 'border-amber-400/25 bg-amber-400/[0.07] text-amber-200',
  P3: 'border-slate-400/20 bg-slate-400/[0.05] text-slate-300',
};

function QueueStat({ label, value, detail }: { label: string; value: number; detail: string }) {
  return <div className="rounded-2xl border border-white/10 bg-black/10 p-4"><div className="text-[10px] font-mono uppercase tracking-[.16em] text-slate-500">{label}</div><div className="mt-2 text-2xl font-semibold text-white">{value}</div><div className="mt-1 text-[11px] text-slate-500">{detail}</div></div>;
}

export function WorkflowPriorityQueue() {
  const [query, setQuery] = useState('');
  const [priority, setPriority] = useState<Priority>('all');
  const [kind, setKind] = useState('all');
  const [limit, setLimit] = useState(30);
  const [records, setRecords] = useState<WorkflowRecords>(loadRecords);
  const [statusFilter, setStatusFilter] = useState<'all' | WorkflowStatus>('all');
  const [sharedState, setSharedState] = useState<'loading' | 'connected' | 'unavailable'>('loading');
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState('');
  const [historyFor, setHistoryFor] = useState<string | null>(null);
  const [history, setHistory] = useState<Record<string, any[]>>({});
  const [historyLoading, setHistoryLoading] = useState(false);
  const items = queue.items as QueueItem[];
  useEffect(() => {
    try { window.localStorage.setItem(RECORDS_KEY, JSON.stringify(records)); } catch { /* local storage may be disabled; export remains available */ }
  }, [records]);
  useEffect(() => {
    let active = true;
    api.getOperatorEvidenceRecords().then((response: any) => {
      if (!active) return;
      const shared = Array.isArray(response?.records) ? response.records : [];
      const mapped: WorkflowRecords = {};
      for (const row of shared) {
        if (!row?.item_id) continue;
        mapped[String(row.item_id)] = {
          status: row.status || 'identified', assignee: row.assignee || '', notes: row.notes || '',
          evidenceRef: row.evidence_ref || '', testId: row.test_id || '', verificationOutcome: row.verification_outcome || '',
          environment: row.environment || 'unspecified', buildId: row.build_id || '', runTimestamp: row.run_timestamp || '', attestationRef: row.attestation_ref || '',
          version: Number(row.version || 1), updatedBy: row.updated_by || '', updatedAt: row.updated_at || new Date().toISOString(),
        };
      }
      setRecords((current) => ({ ...current, ...mapped }));
      setSharedState('connected');
      setSyncMessage(`Loaded ${shared.length} shared records`);
    }).catch(() => { if (active) { setSharedState('unavailable'); setSyncMessage('Shared store unavailable; local edits remain available'); } });
    return () => { active = false; };
  }, []);
  const toggleHistory = async (id: string) => {
    if (historyFor === id) { setHistoryFor(null); return; }
    setHistoryFor(id);
    if (history[id]) return;
    setHistoryLoading(true);
    try {
      const response: any = await api.getOperatorEvidenceEvents(id);
      setHistory((current) => ({ ...current, [id]: Array.isArray(response?.events) ? response.events : [] }));
    } catch (error: any) {
      setHistory((current) => ({ ...current, [id]: [{ _error: error?.message || 'Audit history unavailable' }] }));
    } finally { setHistoryLoading(false); }
  };

  const saveSharedRecord = async (id: string) => {
    const record = { ...emptyRecord(), ...records[id] };
    if (record.status === 'verified' && !record.evidenceRef.trim()) {
      setSyncMessage('Add an evidence reference before saving a verified record');
      return;
    }
    setSyncingId(id); setSyncMessage('Saving shared record…');
    try {
      const result: any = await api.saveOperatorEvidenceRecord(id, {
        status: record.status, assignee: record.assignee, notes: record.notes,
        evidence_ref: record.evidenceRef, test_id: record.testId || '',
        verification_outcome: record.verificationOutcome || '', environment: record.environment || 'unspecified',
        build_id: record.buildId || '', run_timestamp: record.runTimestamp || '', attestation_ref: record.attestationRef || '', expected_version: record.version,
      });
      const saved = result?.record;
      if (saved) setRecords((current) => ({ ...current, [id]: { ...record, version: Number(saved.version || record.version || 1), updatedBy: saved.updated_by || '', updatedAt: saved.updated_at || new Date().toISOString() } }));
      setSharedState('connected'); setSyncMessage('Shared record saved, including release-assurance fields, with backend audit history');
    } catch (error: any) {
      setSyncMessage(error?.message || 'Shared save failed; local record was retained');
      setSharedState('unavailable');
    } finally { setSyncingId(null); }
  };
  const updateRecord = (id: string, patch: Partial<WorkflowRecord>) => setRecords((current) => ({ ...current, [id]: { ...emptyRecord(), ...current[id], ...patch, updatedAt: new Date().toISOString() } }));
  const kinds = useMemo(() => [...new Set(items.map((item) => item.kind))].sort(), [items]);
  const evidenceMetrics = useMemo(() => {
    const metrics = { noEvidence: 0, reference: 0, testLinked: 0, outcome: 0, stale: 0, blocked: 0, verifiedOperatorMarked: 0 };
    const now = Date.now();
    for (const item of items) {
      const record = records[item.id];
      const tier = classifyEvidence(record);
      if (tier === 'no-evidence') metrics.noEvidence += 1;
      else if (tier === 'reference-recorded') metrics.reference += 1;
      else if (tier === 'test-linked') metrics.testLinked += 1;
      else metrics.outcome += 1;
      if (record?.status === 'blocked') metrics.blocked += 1;
      if (record?.status === 'verified') metrics.verifiedOperatorMarked += 1;
      const updated = record?.updatedAt ? Date.parse(record.updatedAt) : NaN;
      if (Number.isFinite(updated) && now - updated > 30 * 24 * 60 * 60 * 1000) metrics.stale += 1;
    }
    return metrics;
  }, [items, records]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const text = `${item.id} ${item.kind} ${item.title} ${item.source} ${item.evidence} ${item.nextAction} ${item.rationale}`.toLowerCase();
      return (!q || text.includes(q)) && (priority === 'all' || item.priority === priority) && (kind === 'all' || item.kind === kind) && (statusFilter === 'all' || (records[item.id]?.status ?? 'identified') === statusFilter);
    });
  }, [items, query, priority, kind, statusFilter, records]);
  const setPreset = (next: Priority) => { setPriority(next); setLimit(30); };

  return <section className="space-y-4">
    <header className="rounded-3xl border border-violet-400/20 bg-gradient-to-br from-violet-400/[0.10] via-transparent to-cyan-400/[0.06] p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <div className="mb-2 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.2em] text-violet-200"><ArrowDownWideNarrow className="h-4 w-4" /> Phase 16 / Operational Excellence</div>
          <h2 className="text-xl font-semibold text-white sm:text-2xl">Workflow Priority Queue</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">A ranked, actionable backlog that brings backend handler gaps, governed-command contract reviews, and page workflow evidence into one place. Priority scores are triage heuristics—not production risk certification.</p>
        </div>
        <div className="flex flex-wrap gap-2"><span className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2 text-[10px] font-mono uppercase tracking-wider text-amber-200"><AlertTriangle className="h-3.5 w-3.5" /> Static evidence only</span><button onClick={() => downloadRecords(records, items)} className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/[0.05] px-3 py-2 text-xs text-cyan-100 hover:bg-cyan-400/[0.1]"><Download className="h-4 w-4" /> Export evidence records</button></div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 xl:grid-cols-5">
        <QueueStat label="All review items" value={queue.totals.items} detail="deterministic inventory" />
        <QueueStat label="P0 · urgent" value={queue.totals.p0} detail="resolve first" />
        <QueueStat label="P1 · high" value={queue.totals.p1} detail="next priority" />
        <QueueStat label="Handler reviews" value={queue.totals.handlerReviewItems} detail="static handler evidence" />
        <QueueStat label="Page evidence" value={queue.totals.pageEvidenceItems} detail="connectivity / interaction" />
      </div>
    </header>

    <section aria-label="Operational evidence intelligence" className="rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.025] p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-cyan-200"><Activity className="h-3.5 w-3.5" /> Phase 18 / Evidence intelligence</div><h3 className="mt-1 text-sm font-semibold text-slate-100">Evidence maturity and release signals</h3><p className="mt-1 max-w-3xl text-xs leading-5 text-slate-400">Derived from recorded fields only. A reference, test ID, or outcome note is not independently validated proof of execution. Use the backend test and release gates to establish actual verification.</p></div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-amber-400/20 bg-amber-400/[0.05] px-2.5 py-1.5 text-[10px] text-amber-200"><ShieldCheck className="h-3.5 w-3.5" /> No automatic certification</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        <QueueStat label="No evidence reference" value={evidenceMetrics.noEvidence} detail="needs traceable reference" />
        <QueueStat label="Reference recorded" value={evidenceMetrics.reference} detail="operator-supplied reference" />
        <QueueStat label="Test linked" value={evidenceMetrics.testLinked} detail="test ID recorded" />
        <QueueStat label="Outcome recorded" value={evidenceMetrics.outcome} detail="test + outcome fields" />
        <QueueStat label="Blocked" value={evidenceMetrics.blocked} detail="requires unblocking" />
        <QueueStat label="Stale records" value={evidenceMetrics.stale} detail="last edit over 30 days" />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-3 text-[10px] text-slate-400"><FileCheck2 className="h-3.5 w-3.5 text-cyan-200" /><span>{evidenceMetrics.verifiedOperatorMarked} operator-marked verified records</span><span>·</span><span>Review evidence freshness and independently confirm tests before release.</span></div>
    </section>

    <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><input aria-label="Search workflow priority queue" value={query} onChange={(event) => { setQuery(event.target.value); setLimit(30); }} placeholder="Search workflow, command, route, evidence or next action…" className="w-full rounded-xl border border-white/10 bg-black/20 py-2.5 pl-9 pr-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-violet-400/40" /></div>
        <label className="flex items-center gap-2 text-xs text-slate-400"><Filter className="h-4 w-4" /><span>Category</span><select aria-label="Filter queue category" value={kind} onChange={(event) => { setKind(event.target.value); setLimit(30); }} className="max-w-[220px] rounded-xl border border-white/10 bg-slate-950 px-3 py-2.5 text-xs text-slate-200"> <option value="all">All categories</option>{kinds.map((value) => <option key={value} value={value}>{value.replaceAll('-', ' ')}</option>)}</select></label>
        <label className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400"><span>Lifecycle</span><select aria-label="Filter workflow lifecycle" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as 'all' | WorkflowStatus); setLimit(30); }} className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs text-slate-200"><option value="all">All lifecycle states</option><option value="identified">Identified</option><option value="investigating">Investigating</option><option value="blocked">Blocked</option><option value="ready-for-verification">Ready for verification</option><option value="verified">Verified (operator-marked)</option></select><span className={`text-[10px] ${sharedState === 'connected' ? 'text-emerald-300' : sharedState === 'loading' ? 'text-amber-200' : 'text-slate-500'}`}>{sharedState === 'connected' ? 'Shared store connected' : sharedState === 'loading' ? 'Checking shared store…' : 'Local-only fallback'}</span><span className="text-[10px] text-slate-500">{Object.keys(records).length} tracked records · {syncMessage || 'browser-local draft'}</span></label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2"><span className="mr-1 text-[10px] uppercase tracking-wider text-slate-500">Priority</span>{(['all', 'P0', 'P1', 'P2', 'P3'] as Priority[]).map((value) => <button key={value} onClick={() => setPreset(value)} className={`rounded-lg border px-3 py-2 text-xs transition ${priority === value ? 'border-violet-400/30 bg-violet-400/10 text-violet-200' : 'border-white/10 bg-white/[0.02] text-slate-400 hover:bg-white/[0.05]'}`}>{value === 'all' ? 'All priorities' : value}</button>)}<span className="ml-auto text-xs text-slate-500">{filtered.length} matching items</span></div>
    </div>

    <div className="space-y-3">
      {filtered.slice(0, limit).map((item) => <article key={item.id} className="rounded-2xl border border-white/10 bg-white/[0.025] p-4 transition hover:border-white/20">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><span className={`rounded-md border px-2 py-1 text-[10px] font-mono font-semibold ${priorityStyle[item.priority] ?? priorityStyle.P3}`}>{item.priority}</span><span className="rounded-md border border-white/10 px-2 py-1 text-[10px] uppercase tracking-wide text-slate-400">{item.kind.replaceAll('-', ' ')}</span><span className="text-[10px] font-mono text-slate-500">score {item.priorityScore}/100</span></div>
            <h3 className="mt-2 text-sm font-semibold text-slate-100">{item.title}</h3>
            <div className="mt-1 break-all font-mono text-[10px] text-slate-500">{item.source || item.id}</div>
            <p className="mt-2 text-xs leading-5 text-slate-400">{item.rationale}</p>
          </div>
          <div className="flex items-center gap-2 self-start rounded-xl border border-white/10 bg-black/10 px-3 py-2"><span className="text-[10px] uppercase text-slate-500">Risk</span><span className={`text-xs font-semibold uppercase ${item.risk === 'critical' || item.risk === 'high' ? 'text-rose-200' : item.risk === 'medium' ? 'text-amber-200' : 'text-slate-300'}`}>{item.risk}</span></div>
        </div>
        <div className="mt-3 grid gap-3 border-t border-white/[0.07] pt-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div><div className="mb-1 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500"><ClipboardList className="h-3.5 w-3.5" /> Evidence status <span className="rounded-md border border-white/10 px-2 py-0.5 normal-case tracking-normal text-cyan-200">{evidenceTierLabel[classifyEvidence(records[item.id])]}</span></div><p className="break-words text-xs leading-5 text-slate-300">{item.evidence}</p></div>
          <div><div className="mb-1 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-cyan-200/80"><CheckCircle2 className="h-3.5 w-3.5" /> Recommended next action</div><p className="text-xs leading-5 text-slate-300">{item.nextAction}</p></div>
        </div>
        <div className="mt-3 rounded-xl border border-cyan-400/15 bg-cyan-400/[0.025] p-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 text-xs font-semibold text-cyan-100"><Save className="h-3.5 w-3.5" /> Phase 17 · Shared workflow governance</div><div className="flex flex-wrap items-center gap-2"><span className="text-[10px] text-slate-500">{records[item.id]?.version ? `Shared v${records[item.id]?.version}` : 'Not yet shared'}</span><button type="button" onClick={() => void saveSharedRecord(item.id)} disabled={syncingId === item.id || sharedState === 'loading'} className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/25 bg-cyan-400/[0.07] px-2.5 py-1.5 text-[10px] font-medium text-cyan-100 disabled:cursor-not-allowed disabled:opacity-50"><CloudUpload className="h-3.5 w-3.5" />{syncingId === item.id ? 'Saving…' : 'Save shared record'}</button></div></div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="space-y-1 text-[10px] uppercase tracking-wide text-slate-500">Lifecycle state<select aria-label={`Lifecycle for ${item.id}`} value={records[item.id]?.status ?? 'identified'} onChange={(event) => updateRecord(item.id, { status: event.target.value as WorkflowStatus })} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-2.5 py-2 text-xs normal-case text-slate-200"><option value="identified">Identified</option><option value="investigating">Investigating</option><option value="blocked">Blocked</option><option value="ready-for-verification">Ready for verification</option><option value="verified">Verified (operator-marked)</option></select></label>
            <label className="space-y-1 text-[10px] uppercase tracking-wide text-slate-500">Assignee / owner<input aria-label={`Assignee for ${item.id}`} maxLength={120} value={records[item.id]?.assignee ?? ''} onChange={(event) => updateRecord(item.id, { assignee: event.target.value })} placeholder="Owner or team" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-2.5 py-2 text-xs normal-case text-slate-200 placeholder:text-slate-600" /></label>
            <label className="space-y-1 text-[10px] uppercase tracking-wide text-slate-500 md:col-span-2">Evidence reference / test ID<input aria-label={`Evidence reference for ${item.id}`} maxLength={300} value={records[item.id]?.evidenceRef ?? ''} onChange={(event) => updateRecord(item.id, { evidenceRef: event.target.value })} placeholder="Test run, commit, report, or verification reference" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-2.5 py-2 text-xs normal-case text-slate-200 placeholder:text-slate-600" /></label>
            <label className="space-y-1 text-[10px] uppercase tracking-wide text-slate-500">Automated / manual test run ID<input aria-label={`Test run ID for ${item.id}`} maxLength={160} value={records[item.id]?.testId ?? ''} onChange={(event) => updateRecord(item.id, { testId: event.target.value })} placeholder="CI job, test run, or test case ID" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-2.5 py-2 text-xs normal-case text-slate-200 placeholder:text-slate-600" /></label>
            <label className="space-y-1 text-[10px] uppercase tracking-wide text-slate-500 md:col-span-2">Observed verification outcome<textarea aria-label={`Verification outcome for ${item.id}`} maxLength={1200} rows={2} value={records[item.id]?.verificationOutcome ?? ''} onChange={(event) => updateRecord(item.id, { verificationOutcome: event.target.value })} placeholder="Observed result, pass/fail, assertions, or unresolved deviations" className="mt-1 w-full resize-y rounded-lg border border-white/10 bg-black/20 px-2.5 py-2 text-xs normal-case text-slate-200 placeholder:text-slate-600" /></label>
            <label className="space-y-1 text-[10px] uppercase tracking-wide text-slate-500">Evidence environment<select aria-label={`Evidence environment for ${item.id}`} value={records[item.id]?.environment ?? 'unspecified'} onChange={(event) => updateRecord(item.id, { environment: event.target.value as EvidenceEnvironment })} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-2.5 py-2 text-xs normal-case text-slate-200"><option value="unspecified">Unspecified</option><option value="local">Local / developer</option><option value="ci">CI / automated</option><option value="staging">Staging</option><option value="production">Production</option></select></label>
            <label className="space-y-1 text-[10px] uppercase tracking-wide text-slate-500">Build / release identity<input aria-label={`Build identity for ${item.id}`} maxLength={180} value={records[item.id]?.buildId ?? ''} onChange={(event) => updateRecord(item.id, { buildId: event.target.value })} placeholder="Commit SHA, build number, release tag" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-2.5 py-2 text-xs normal-case text-slate-200 placeholder:text-slate-600" /></label>
            <label className="space-y-1 text-[10px] uppercase tracking-wide text-slate-500">Test / run timestamp<input aria-label={`Run timestamp for ${item.id}`} type="datetime-local" value={records[item.id]?.runTimestamp ?? ''} onChange={(event) => updateRecord(item.id, { runTimestamp: event.target.value })} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-2.5 py-2 text-xs normal-case text-slate-200" /></label>
            <label className="space-y-1 text-[10px] uppercase tracking-wide text-slate-500">Attestation / approver reference<input aria-label={`Attestation reference for ${item.id}`} maxLength={180} value={records[item.id]?.attestationRef ?? ''} onChange={(event) => updateRecord(item.id, { attestationRef: event.target.value })} placeholder="Approval ticket or signed report ID" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-2.5 py-2 text-xs normal-case text-slate-200 placeholder:text-slate-600" /></label>
            <label className="space-y-1 text-[10px] uppercase tracking-wide text-slate-500 md:col-span-2 xl:col-span-4">Investigation / remediation notes<textarea aria-label={`Notes for ${item.id}`} maxLength={3000} rows={2} value={records[item.id]?.notes ?? ''} onChange={(event) => updateRecord(item.id, { notes: event.target.value })} placeholder="Record the finding, code path, proposed repair, test outcome, and any blocker. Do not paste secrets." className="mt-1 w-full resize-y rounded-lg border border-white/10 bg-black/20 px-2.5 py-2 text-xs normal-case text-slate-200 placeholder:text-slate-600" /></label>
          </div>
          {records[item.id]?.status === 'verified' && !records[item.id]?.evidenceRef?.trim() && <p className="mt-2 text-[11px] text-amber-200">Add an evidence reference before treating this item as verified. This UI records an operator assertion; it does not validate the evidence automatically.</p>}
          <p className="mt-2 text-[10px] leading-5 text-slate-500">Release assurance completeness: {[records[item.id]?.testId, records[item.id]?.verificationOutcome, records[item.id]?.environment && records[item.id]?.environment !== 'unspecified', records[item.id]?.buildId, records[item.id]?.runTimestamp].filter(Boolean).length}/5 fields recorded. This is metadata completeness, not proof of a successful run or a verified approver.</p><p className="mt-2 text-[10px] text-slate-600">Last edited: {records[item.id]?.updatedAt ? new Date(records[item.id].updatedAt).toLocaleString() : 'not edited'} · use Save shared record to persist these fields in the workspace store.</p>
          <button type="button" onClick={() => void toggleHistory(item.id)} className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[10px] text-slate-300 hover:bg-white/[0.04]"><ClipboardList className="h-3.5 w-3.5" />{historyFor === item.id ? 'Hide audit history' : 'View audit history'}</button>
          {historyFor === item.id && <div className="mt-2 space-y-2 rounded-lg border border-white/10 bg-black/10 p-3">{historyLoading && <p className="text-xs text-slate-400">Loading shared audit history…</p>}{(history[item.id] || []).map((event: any, index: number) => <div key={String(event.id ?? index)} className="border-b border-white/[0.06] pb-2 last:border-0 last:pb-0"><div className="flex flex-wrap justify-between gap-2 text-[10px] text-slate-400"><span>{event.event_type || 'history'}</span><span>{event.occurred_at ? new Date(event.occurred_at).toLocaleString() : ''}</span></div><p className="mt-1 break-words text-[10px] text-slate-500">Actor: {event.actor_id || 'unknown'}{event._error ? ` · ${event._error}` : ''}</p></div>)}{!historyLoading && (history[item.id] || []).length === 0 && <p className="text-xs text-slate-500">No shared history yet.</p>}</div>}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3 text-[10px] text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-slate-500" /><span>Audit did not execute operations</span><span>·</span><span>Shared storage requires authenticated operator scope</span><span>·</span><span>Live verification required where applicable</span><span className="ml-auto font-mono">{item.id}</span></div>
      </article>)}
      {filtered.length === 0 && <div className="rounded-2xl border border-white/10 p-10 text-center"><ClipboardList className="mx-auto h-8 w-8 text-slate-600" /><p className="mt-3 text-sm text-slate-300">No items match the current filters.</p><button onClick={() => { setQuery(''); setPriority('all'); setKind('all'); setStatusFilter('all'); setLimit(30); }} className="mt-3 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Clear filters</button></div>}
      {filtered.length > limit && <button onClick={() => setLimit((current) => current + 30)} className="w-full rounded-xl border border-violet-400/20 bg-violet-400/[0.05] px-4 py-3 text-sm text-violet-200 hover:bg-violet-400/[0.09]">Load next {Math.min(30, filtered.length - limit)} items · {filtered.length - limit} remaining</button>}
    </div>
    <footer className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.035] p-4"><div className="flex items-start gap-3"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" /><div><div className="text-sm font-medium text-amber-100">Governance guardrail</div><p className="mt-1 text-xs leading-5 text-slate-400">Absence of static evidence is not proof that a workflow is broken. Validate aliases, shared clients, Action Kernel dispatch, authorization, workspace scope, approval policy, persistence, and postconditions before changing a contract. This queue does not call the backend or trigger production actions.</p></div></div></footer>
  </section>;
}
