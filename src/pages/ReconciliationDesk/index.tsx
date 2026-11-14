import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '../../styles/elite-operations-workspaces.css';
import { AlertTriangle, CheckCircle2, RefreshCw, Search, ShieldCheck, Clock3 } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { useStore } from '../../store/useStore';
import { confirmAction } from '../../store/useConfirmStore';
import { StructuredRecord } from '../../components/ui/StructuredRecord';

function arr(raw: any) {
  const value = Array.isArray(raw) ? raw : raw?.items ?? raw?.outbox ?? raw?.data?.items ?? raw?.data?.outbox ?? raw?.data ?? [];
  return Array.isArray(value) ? value : [];
}
function collectionObserved(raw: any) {
  return raw?.ok !== false && (Array.isArray(raw) || ['items', 'outbox'].some((key) => Array.isArray(raw?.[key])) || ['items', 'outbox'].some((key) => Array.isArray(raw?.data?.[key])) || Array.isArray(raw?.data));
}
function itemId(row: any) { return String(row?.item_id ?? row?.id ?? row?.outbox_id ?? ''); }
function itemStatus(row: any) { return String(row?.status ?? row?.state ?? row?.phase ?? 'unknown').toLowerCase(); }
function isUncertain(status: string) { return ['uncertain', 'pending', 'reconciliation', 'unknown'].includes(status); }
function v(x: any) { return x === null || x === undefined || x === '' ? 'UNKNOWN' : String(x); }

export function ReconciliationDeskPage() {
  const workspaceId = useStore((s) => s.workspaceId);
  const requestEpoch = useRef(0);
  const [rows, setRows] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mutating, setMutating] = useState<string | null>(null);
  const [inspecting, setInspecting] = useState<string | null>(null);
  const [lastSuccessfulAt, setLastSuccessfulAt] = useState<string | null>(null);

  const load = useCallback(async () => {
    const epoch = requestEpoch.current;
    const requestedWorkspace = workspaceId;
    setNotice(null);
    setError(null);
    if (!requestedWorkspace) {
      setRows([]);
      setSelected(null);
      setLastSuccessfulAt(null);
      setError('Workspace scope is required for reconciliation.');
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const payload = await api.getOutbox(requestedWorkspace, 100);
      if (epoch !== requestEpoch.current || useStore.getState().workspaceId !== requestedWorkspace) return;
      if (!collectionObserved(payload)) throw new Error('Backend response did not expose a recognized outbox collection. Inventory remains UNKNOWN.');
      setRows(arr(payload));
      setLastSuccessfulAt(new Date().toISOString());
    } catch (e) {
      if (epoch !== requestEpoch.current || useStore.getState().workspaceId !== requestedWorkspace) return;
      setError(e instanceof Error ? e.message : 'Reconciliation queue unavailable. The last successful snapshot is retained.');
    } finally {
      if (epoch === requestEpoch.current && useStore.getState().workspaceId === requestedWorkspace) setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    requestEpoch.current += 1;
    setRows([]);
    setSelected(null);
    setLastSuccessfulAt(null);
    setError(null);
    setLoading(false);
    void load();
    return () => { requestEpoch.current += 1; };
  }, [load]);

  async function inspect(id: string) {
    if (!workspaceId || !id) return;
    setSelected(null);
    setError(null);
    setInspecting(id);
    try {
      const detail = await api.getOutboxItem(workspaceId, id);
      if (useStore.getState().workspaceId !== workspaceId) return;
      setSelected(detail);
    } catch (e) {
      if (useStore.getState().workspaceId !== workspaceId) return;
      setError(e instanceof Error ? e.message : 'Outbox item unavailable; authoritative detail remains unknown.');
    } finally { setInspecting(null); }
  }

  async function reconcile(row: any) {
    const id = itemId(row);
    if (!workspaceId || !id) return;
    const requestedWorkspace = workspaceId;
    const ok = await confirmAction({ title: 'Reconcile external execution?', body: 'This invokes the canonical backend reconciliation route. It does not blindly retry the external action.', confirmLabel: 'Reconcile' });
    if (!ok || useStore.getState().workspaceId !== requestedWorkspace) return;
    const previousStatus = itemStatus(row);
    setMutating(id);
    setError(null);
    setNotice(null);
    try {
      const result = await runGovernedCommand('outbox.item.reconcile', { workspace_id: requestedWorkspace, item_id: id, reason: 'operator_reconciliation' });
      if (!result.ok) throw new Error(result.message);
      const payload = await api.getOutbox(requestedWorkspace, 100);
      if (useStore.getState().workspaceId !== requestedWorkspace) return;
      if (!collectionObserved(payload)) throw new Error('Reconciliation accepted, but the refreshed outbox collection is unavailable.');
      const refreshedRows = arr(payload);
      setRows(refreshedRows);
      setLastSuccessfulAt(new Date().toISOString());
      const updated = refreshedRows.find((candidate: any) => itemId(candidate) === id);
      const nextStatus = updated ? itemStatus(updated) : 'unknown';
      const verified = Boolean(updated && nextStatus !== previousStatus && !isUncertain(nextStatus));
      setNotice(verified ? 'Reconciliation verified for ' + id + ': ' + nextStatus.toUpperCase() : 'Reconciliation command accepted for ' + id + ', but refreshed outbox state does not yet confirm a completed transition.');
      try { setSelected(await api.getOutboxItem(requestedWorkspace, id)); }
      catch (detailError) { setSelected(null); setError(detailError instanceof Error ? detailError.message : 'Outbox detail could not be refreshed.'); }
    } catch (e) {
      if (useStore.getState().workspaceId !== requestedWorkspace) return;
      setError(e instanceof Error ? e.message : 'Reconciliation failed; authoritative outcome remains unknown. Last successful rows are retained.');
    } finally { setMutating(null); }
  }

  const filtered = useMemo(() => rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q.trim().toLowerCase())), [rows, q]);
  const uncertainCount = rows.filter((row) => isUncertain(itemStatus(row))).length;

  return <PageContainer><div className="elite-reconciliation-page space-y-5">
    <header className="elite-page-heading rounded-[2rem] border border-amber-300/15 bg-amber-300/[.025] p-5 sm:p-6">
      <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-amber-300"><AlertTriangle className="h-4 w-4"/> KDO / EXECUTION / RECONCILIATION</div>
      <h1 className="mt-2 text-3xl font-semibold text-white sm:text-4xl">Reconciliation Desk</h1>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">Resolve uncertain external truth through the canonical outbox reconciliation boundary. No blind retry and no UI-owned outcome.</p>
    </header>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-white/[.07] bg-white/[.02] p-4"><div className="text-[10px] uppercase tracking-wider text-slate-500">Outbox records</div><div className="mt-1 text-2xl font-semibold tabular-nums text-white">{rows.length}</div></div>
      <div className="rounded-2xl border border-amber-300/15 bg-amber-300/[.025] p-4"><div className="text-[10px] uppercase tracking-wider text-amber-200/70">Uncertain states</div><div className="mt-1 text-2xl font-semibold tabular-nums text-amber-100">{uncertainCount}</div></div>
      <div className="rounded-2xl border border-white/[.07] bg-white/[.02] p-4"><div className="text-[10px] uppercase tracking-wider text-slate-500">Last successful read</div><div className="mt-2 flex items-center gap-2 text-xs text-slate-300"><Clock3 className="h-3.5 w-3.5"/>{lastSuccessfulAt ? new Date(lastSuccessfulAt).toLocaleString() : 'Not observed'}</div></div>
    </div>
    <section className="elite-reconciliation-filter grid gap-3 md:grid-cols-[1fr_auto]">
      <label className="text-xs text-slate-500"><Search className="mr-2 inline h-3.5 w-3.5"/>Filter reconciliation evidence<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="item, action, provider, state…" className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-sm text-white outline-none focus:border-amber-300/30"/></label>
      <button onClick={() => void load()} disabled={loading} className="h-11 self-end rounded-xl border border-white/10 bg-white/[.03] px-4 text-xs text-slate-200 disabled:opacity-50"><RefreshCw className="mr-2 inline h-3.5 w-3.5"/>{loading ? 'Refreshing…' : 'Refresh'}</button>
    </section>
    {error && <div role="alert" className={'rounded-xl p-3 text-xs ' + (rows.length ? 'border border-amber-300/20 bg-amber-300/[.04] text-amber-100' : 'border border-rose-300/20 bg-rose-300/[.04] text-rose-200')}>{error}{rows.length > 0 && ' · Last successful rows remain visible and may be stale.'}</div>}
    {notice && <div role="status" className="rounded-xl border border-cyan-300/20 bg-cyan-300/[.04] p-3 text-xs text-cyan-100">{notice}</div>}
    <section className="rounded-3xl border border-white/[.08] bg-white/[.02] p-3 sm:p-4">
      {loading && !rows.length ? <div className="p-6 text-center text-sm text-slate-400">Loading workspace outbox…</div> : !filtered.length ? <div className="p-6 text-center text-sm text-slate-500">{rows.length ? 'No records match the current filter.' : 'No outbox/reconciliation rows are currently exposed for this workspace.'}</div> : <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {filtered.map((row, index) => {
          const id = itemId(row);
          const state = itemStatus(row);
          const uncertain = isUncertain(state);
          return <article key={id || index} className="min-w-0 rounded-2xl border border-white/[.06] bg-black/15 p-3">
            <div className="flex items-start justify-between gap-2"><div className="min-w-0"><div className="text-[9px] font-mono uppercase text-slate-600">Outbox item</div><div className="mt-1 break-all text-xs text-slate-200">{v(id)}</div></div><span className={'rounded-full px-2 py-1 text-[9px] uppercase ' + (uncertain ? 'bg-amber-300/10 text-amber-200' : 'bg-white/[.05] text-slate-400')}>{state}</span></div>
            <div className="mt-3 text-[9px] font-mono uppercase text-slate-600">Action / provider</div><div className="mt-1 break-all text-xs text-slate-300">{v(row.action ?? row.command_id)} · {v(row.provider ?? row.connector)}</div>
            <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={!id || inspecting === id} onClick={() => void inspect(id)} className="h-9 rounded-xl border border-white/10 px-3 text-[10px] text-slate-200 disabled:opacity-50">{inspecting === id ? 'Loading…' : 'Inspect evidence'}</button>{uncertain && <button type="button" disabled={mutating === id} onClick={() => void reconcile(row)} className="h-9 rounded-xl border border-amber-300/20 bg-amber-300/[.06] px-3 text-[10px] font-mono text-amber-100">{mutating === id ? 'Reconciling…' : 'Reconcile'}</button>}</div>
          </article>;
        })}
      </div>}
    </section>
    {selected && <section className="rounded-3xl border border-amber-300/15 bg-amber-300/[.02] p-4 sm:p-5"><div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-amber-300"><CheckCircle2 className="h-4 w-4"/> Canonical outbox evidence</div><StructuredRecord value={selected} className="mt-4"/><div className="mt-3 flex items-center gap-2 text-[10px] text-slate-500"><ShieldCheck className="h-3.5 w-3.5"/> Reconciliation is backend-owned and workspace-scoped.</div></section>}
  </div></PageContainer>;
}
