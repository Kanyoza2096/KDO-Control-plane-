import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, BookOpen, CheckCircle2, ChevronRight, FileCheck2, Play, RefreshCw, Search, ShieldCheck, XCircle } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';

type Brand = { id: string; name: string; [key: string]: any };
type Entry = { id: string; title?: string; content?: string; doc_type?: string; metadata?: Record<string, any>; created_at?: string; [key: string]: any };
type ReviewCase = { id: string; knowledge_entry_id: string; review_status: string; source_id?: string; source_url?: string; source_title?: string; source_type?: string; trust_class?: string; claim_scope?: string; review_notes?: string; content_sha256?: string; created_at?: string; [key: string]: any };

function collection(payload: any, keys: string[]): any[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  for (const key of keys) if (Array.isArray(payload[key])) return payload[key];
  if (Array.isArray(payload.data)) return payload.data;
  // KCPG may return the standard API envelope: { ok, data: { ... } }.
  // Unwrap only the data object; do not mistake arbitrary nested arrays for
  // the requested collection.
  if (payload.data && typeof payload.data === 'object' && payload.data !== payload) {
    return collection(payload.data, keys);
  }
  return [];
}
function errorText(error: any): string {
  const message = typeof error?.message === 'string'
    ? error.message
    : 'The request failed. Check your access and backend availability.';
  // Surface safe transport metadata so failures can be correlated with gateway
  // logs. Never expose response bodies, cookies, tokens, or request headers.
  const details: string[] = [];
  if (Number.isInteger(error?.status)) details.push(`HTTP ${error.status}`);
  const method = typeof error?.method === 'string' ? error.method.toUpperCase() : '';
  const path = typeof error?.path === 'string' ? error.path : '';
  if (path) details.push(`${method || 'REQUEST'} ${path}`);
  if (typeof error?.correlationId === 'string' && error.correlationId) {
    details.push(`Request ID ${error.correlationId}`);
  }
  return details.length ? `${message} (${details.join(' · ')})` : message;
}
const statusTone: Record<string, string> = {
  pending: 'border-amber-300/20 bg-amber-300/[.06] text-amber-200',
  approved: 'border-emerald-300/20 bg-emerald-300/[.06] text-emerald-200',
  rejected: 'border-rose-300/20 bg-rose-300/[.06] text-rose-200',
  superseded: 'border-slate-300/15 bg-slate-300/[.04] text-slate-400',
};

export function KnowledgeEvidenceReviewCenterPage() {
  const workspaceId = useStore((s) => s.workspaceId);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [brandId, setBrandId] = useState('brand-shipsandshrugs-550cb543');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [cases, setCases] = useState<ReviewCase[]>([]);
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected' | 'superseded' | 'all'>('pending');
  const [tab, setTab] = useState<'inventory' | 'reviews'>('inventory');
  const [selected, setSelected] = useState<Entry | null>(null);
  const [selectedCase, setSelectedCase] = useState<ReviewCase | null>(null);
  const [query, setQuery] = useState('');
  const [sourceId, setSourceId] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceTitle, setSourceTitle] = useState('');
  const [sourceType, setSourceType] = useState('handbook');
  const [trustClass, setTrustClass] = useState('primary');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshedAt, setRefreshedAt] = useState<string | null>(null);
  const [reviewRunBusy, setReviewRunBusy] = useState(false);
  const [reviewRunResult, setReviewRunResult] = useState<any | null>(null);
  const [applyRunBusy, setApplyRunBusy] = useState(false);
  const [applyRunResult, setApplyRunResult] = useState<any | null>(null);

  const loadBrands = useCallback(async () => {
    if (!workspaceId) return;
    try {
      const payload = await api.getBrands();
      const list = collection(payload, ['brands', 'items']).map((b: any) => ({ ...b, id: String(b.id ?? b.brand_id ?? '') }));
      setBrands(list.filter((b: Brand) => b.id));
      if (list.length && !list.some((b: Brand) => b.id === brandId)) setBrandId(list[0].id);
    } catch (e) {
      setError(errorText(e));
    }
  }, [workspaceId, brandId]);

  const load = useCallback(async () => {
    if (!workspaceId || !brandId) return;
    setLoading(true); setError(null); setNotice(null);
    try {
      const [knowledgePayload, reviewPayload] = await Promise.all([
        api.getBrandKnowledgeEntries(brandId),
        api.getKnowledgeEvidenceReviews(brandId, status),
      ]);
      setEntries(collection(knowledgePayload, ['knowledge_entries', 'documents', 'items']));
      setCases(collection(reviewPayload, ['review_cases', 'items']));
      setRefreshedAt(new Date().toISOString());
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, [workspaceId, brandId, status]);

  useEffect(() => { void loadBrands(); }, [loadBrands]);
  useEffect(() => { void load(); }, [load]);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => !q || [entry.title, entry.content, entry.doc_type, entry.id].some((v) => String(v ?? '').toLowerCase().includes(q)));
  }, [entries, query]);
  const verifiedCount = entries.filter((e) => e.metadata?.verified === true || e.metadata?.verified === 'true').length;
  const pendingCount = cases.filter((c) => c.review_status === 'pending').length;

  const run = async (action: () => Promise<any>, success: string) => {
    setBusy(true); setError(null); setNotice(null);
    try { await action(); setNotice(success); await load(); }
    catch (e) { setError(errorText(e)); }
    finally { setBusy(false); }
  };

  const launchLightweightReview = async () => {
    setReviewRunBusy(true); setError(null); setNotice(null); setReviewRunResult(null);
    try {
      const response = await api.runLightweightKnowledgeReview();
      const result = response?.data && typeof response.data === 'object' ? response.data : response;
      setReviewRunResult(result);
      setNotice('Lightweight integrity scan completed. This records checks only; it does not approve, verify, or promote evidence.');
      await load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setReviewRunBusy(false);
    }
  };

  const applyLightweightReview = async () => {
    const confirmed = window.confirm(
      'Apply deterministic lightweight review reports to knowledge entries in the current workspace? This writes review metadata only. It does NOT approve, verify, promote, or authorize publishing.'
    );
    if (!confirmed) return;
    setApplyRunBusy(true); setError(null); setNotice(null); setApplyRunResult(null);
    try {
      const response = await api.applyLightweightKnowledgeReview();
      const result = response?.data && typeof response.data === 'object' ? response.data : response;
      setApplyRunResult(result);
      setNotice('Lightweight review report application finished. Check confirmed and failed writes below; no approvals or promotions were performed.');
      await load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setApplyRunBusy(false);
    }
  };

  const submitEntry = (entry: Entry) => run(
    () => api.submitKnowledgeEvidenceReview(brandId, entry.id),
    'Evidence review case submitted. It is now available in the review queue.'
  );

  const decide = (decision: 'approved' | 'rejected') => {
    if (!selectedCase) return;
    const payload: any = { decision, notes: notes.trim() };
    if (decision === 'approved') Object.assign(payload, {
      source_id: sourceId.trim(), source_url: sourceUrl.trim(), source_title: sourceTitle.trim(),
      source_type: sourceType.trim(), trust_class: trustClass.trim(),
    });
    void run(() => api.decideKnowledgeEvidenceReview(brandId, selectedCase.id, payload),
      decision === 'approved' ? 'Source approved. Promotion remains a separate step.' : 'Source rejected and the decision was recorded.');
  };

  const promote = (reviewCase: ReviewCase) => run(
    () => api.promoteKnowledgeEvidenceReview(brandId, reviewCase.id),
    'Evidence promoted successfully. The publishing validator can now consider this verified source.'
  );

  const selectCase = (reviewCase: ReviewCase) => {
    setSelectedCase(reviewCase); setSelected(null);
    setSourceId(reviewCase.source_id || ''); setSourceUrl(reviewCase.source_url || '');
    setSourceTitle(reviewCase.source_title || ''); setSourceType(reviewCase.source_type || 'handbook');
    setTrustClass(reviewCase.trust_class || 'primary'); setNotes(reviewCase.review_notes || '');
  };

  const selectedEntry = selectedCase ? entries.find((e) => e.id === selectedCase.knowledge_entry_id) : selected;

  return <PageContainer>
    <header className="kdo-vx-card kdo-vx-card--roomy overflow-hidden bg-[radial-gradient(circle_at_85%_0%,rgba(34,211,238,.12),transparent_35%),radial-gradient(circle_at_15%_100%,rgba(16,185,129,.08),transparent_32%)]">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div><div className="mb-2 flex items-center gap-2 text-[9px] font-mono font-bold uppercase tracking-[.24em] text-cyan-300"><ShieldCheck className="h-3.5 w-3.5"/> KDO / KNOWLEDGE GOVERNANCE</div>
          <h1 className="text-2xl font-semibold tracking-[-.03em] text-white sm:text-3xl">Knowledge Evidence Review Center</h1>
          <p className="mt-2 max-w-3xl text-xs leading-6 text-slate-400 sm:text-sm">Inspect source material, record a human review decision, then explicitly promote approved evidence. Review approval never silently verifies or publishes content.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Select brand" value={brandId} onChange={(e) => { setBrandId(e.target.value); setSelected(null); setSelectedCase(null); }} className="min-h-10 max-w-full rounded-xl border border-white/10 bg-slate-950 px-3 text-xs text-slate-200">
            {brands.length ? brands.map((b) => <option key={b.id} value={b.id}>{b.name || b.brand_name || b.id}</option>) : <option value={brandId}>Ships &amp; Shrugs (configured brand)</option>}
          </select>
          <button onClick={() => void launchLightweightReview()} disabled={reviewRunBusy || applyRunBusy || busy || loading || !workspaceId} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-emerald-300/20 bg-emerald-300/[.08] px-3 text-xs font-semibold text-emerald-100 hover:bg-emerald-300/[.13] disabled:cursor-not-allowed disabled:opacity-50" title="Runs read-only deterministic checks for this authenticated workspace"><Play className={cn('h-3.5 w-3.5', reviewRunBusy && 'animate-pulse')}/>{reviewRunBusy ? 'Scanning knowledge…' : 'Run lightweight reviewer'}</button>
          <button onClick={() => void applyLightweightReview()} disabled={reviewRunBusy || applyRunBusy || busy || loading || !workspaceId} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-amber-300/25 bg-amber-300/[.08] px-3 text-xs font-semibold text-amber-100 hover:bg-amber-300/[.13] disabled:cursor-not-allowed disabled:opacity-50" title="Writes lightweight review reports only; never approves, verifies, promotes, or publishes"><FileCheck2 className={cn('h-3.5 w-3.5', applyRunBusy && 'animate-pulse')}/>{applyRunBusy ? 'Applying reports…' : 'Apply review reports'}</button>
          <button onClick={() => void load()} disabled={loading || busy} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-cyan-300/15 bg-cyan-300/[.05] px-3 text-xs font-semibold text-cyan-100 disabled:opacity-50"><RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')}/> Refresh</button>
        </div>
      </div>
    </header>

    {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-300/20 bg-rose-300/[.04] p-3 text-xs leading-5 text-rose-200"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0"/>{error}</div>}
    {notice && <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-300/20 bg-emerald-300/[.04] p-3 text-xs leading-5 text-emerald-200"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0"/>{notice}</div>}
    {applyRunResult && <section aria-live="polite" className="kdo-vx-card kdo-vx-card--dense border border-amber-300/15">
      <div className="flex items-center gap-2 text-xs font-semibold text-amber-100"><FileCheck2 className="h-4 w-4"/> Lightweight review report application</div>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Scanned', applyRunResult.scanned ?? applyRunResult.scanned_count ?? '—'],
          ['Write attempted', applyRunResult.write_attempted ?? applyRunResult.counts?.write_attempted ?? '—'],
          ['Write confirmed', applyRunResult.write_confirmed ?? applyRunResult.counts?.write_confirmed ?? '—'],
          ['Write failed', applyRunResult.write_failed ?? applyRunResult.counts?.write_failed ?? '—'],
        ].map(([label, value]) => <div key={String(label)}><div className="text-[9px] uppercase tracking-wider text-slate-500">{label}</div><div className="mt-1 text-lg font-semibold text-white">{value}</div></div>)}
      </div>
      <p className="mt-3 text-[10px] leading-5 text-slate-400">This operation stores deterministic check reports in entry metadata only. It does not approve, verify, promote, or authorize publishing.</p>
    </section>}
    {reviewRunResult && <section aria-live="polite" className="kdo-vx-card kdo-vx-card--dense border border-emerald-300/15">
      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-100"><CheckCircle2 className="h-4 w-4"/> Lightweight reviewer results</div>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Scanned', reviewRunResult.scanned ?? reviewRunResult.scanned_count ?? '—'],
          ['Checked', reviewRunResult.counts?.checked ?? '—'],
          ['Needs attention', reviewRunResult.counts?.needs_attention ?? '—'],
          ['Verified entries created', reviewRunResult.verified_entries_created ?? 0],
        ].map(([label, value]) => <div key={String(label)}><div className="text-[9px] uppercase tracking-wider text-slate-500">{label}</div><div className="mt-1 text-lg font-semibold text-white">{value}</div></div>)}
      </div>
      <p className="mt-3 text-[10px] leading-5 text-slate-400">Mode: {reviewRunResult.mode || 'dry_run'} · Workspace scoped: {reviewRunResult.workspace_scoped ? 'yes' : 'no'} · Promotions performed: {reviewRunResult.promotions_performed ?? 0}. No entries were approved, verified, or promoted.</p>
    </section>}

    <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[['Knowledge entries', entries.length], ['Verified', verifiedCount], ['Review cases', cases.length], ['Pending', pendingCount]].map(([label, value]) => <div key={String(label)} className="kdo-vx-card kdo-vx-card--dense"><div className="kdo-vx-label">{label}</div><div className="mt-2 text-xl font-semibold text-white">{value}</div></div>)}
    </section>

    <div className="flex flex-wrap gap-2 border-b border-white/[.07] pb-2">
      <button onClick={() => { setTab('inventory'); setSelectedCase(null); }} className={cn('rounded-lg px-3 py-2 text-xs font-semibold', tab === 'inventory' ? 'bg-cyan-300/10 text-cyan-100' : 'text-slate-400 hover:bg-white/[.04]')}><BookOpen className="mr-2 inline h-3.5 w-3.5"/>Knowledge inventory</button>
      <button onClick={() => { setTab('reviews'); setSelected(null); }} className={cn('rounded-lg px-3 py-2 text-xs font-semibold', tab === 'reviews' ? 'bg-cyan-300/10 text-cyan-100' : 'text-slate-400 hover:bg-white/[.04]')}><FileCheck2 className="mr-2 inline h-3.5 w-3.5"/>Evidence review queue</button>
      {tab === 'reviews' && <select aria-label="Review status" value={status} onChange={(e) => setStatus(e.target.value as any)} className="ml-auto min-h-9 rounded-lg border border-white/10 bg-slate-950 px-2 text-xs text-slate-300"><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="superseded">Superseded</option><option value="all">All statuses</option></select>}
    </div>

    {tab === 'inventory' ? <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,.9fr)]">
      <section className="kdo-vx-card kdo-vx-card--dense min-w-0">
        <div className="mb-3 flex items-center gap-2"><Search className="h-4 w-4 text-slate-500"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search documents, titles or content…" className="min-h-10 w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-600"/></div>
        <div className="max-h-[65vh] space-y-2 overflow-auto">
          {filteredEntries.map((entry) => { const verified = entry.metadata?.verified === true || entry.metadata?.verified === 'true'; const existing = cases.find((c) => c.knowledge_entry_id === entry.id && ['pending','approved'].includes(c.review_status)); return <button key={entry.id} onClick={() => { setSelected(entry); setSelectedCase(null); }} className={cn('w-full rounded-xl border p-3 text-left transition', selected?.id === entry.id ? 'border-cyan-300/30 bg-cyan-300/[.06]' : 'border-white/[.06] bg-white/[.015] hover:bg-white/[.04]')}>
            <div className="flex items-start justify-between gap-3"><span className="min-w-0 text-xs font-semibold text-slate-200">{entry.title || entry.content?.slice(0,90) || entry.id}</span><span className={cn('shrink-0 rounded-full border px-2 py-1 text-[9px]', verified ? statusTone.approved : existing ? statusTone[existing.review_status] : statusTone.pending)}>{verified ? 'Verified' : existing ? existing.review_status : 'Unreviewed'}</span></div>
            <div className="mt-2 text-[10px] text-slate-500">{entry.doc_type || 'document'} · {entry.id}</div>
          </button>; })}
          {!loading && !filteredEntries.length && <div className="p-6 text-center text-xs text-slate-500">No knowledge entries matched this view.</div>}
        </div>
      </section>
      <section className="kdo-vx-card kdo-vx-card--dense min-w-0">
        {selected ? <><div className="flex items-center justify-between gap-2"><h2 className="text-sm font-semibold text-white">Document inspection</h2><span className="text-[9px] font-mono text-slate-500">{selected.doc_type || 'document'}</span></div>
          <div className="mt-3 text-xs font-semibold text-cyan-100">{selected.title || selected.id}</div>
          <pre className="mt-3 max-h-[48vh] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/[.06] bg-black/20 p-3 text-[11px] leading-6 text-slate-300">{selected.content || 'No document text was returned by the backend.'}</pre>
          <div className="mt-3 rounded-xl border border-white/[.07] bg-white/[.02] p-3 text-[10px] leading-5 text-slate-500">Source metadata: {JSON.stringify(selected.metadata || {}, null, 2)}</div>
          <button disabled={busy || selected.metadata?.verified === true || selected.metadata?.verified === 'true' || cases.some((c) => c.knowledge_entry_id === selected.id && ['pending','approved'].includes(c.review_status))} onClick={() => void submitEntry(selected)} className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-cyan-300/10 px-3 text-xs font-semibold text-cyan-100 hover:bg-cyan-300/15 disabled:cursor-not-allowed disabled:opacity-40">Submit this entry for source review <ChevronRight className="h-3.5 w-3.5"/></button>
        </> : <div className="flex min-h-64 flex-col items-center justify-center text-center"><BookOpen className="h-8 w-8 text-slate-600"/><p className="mt-3 text-sm text-slate-300">Select a knowledge entry</p><p className="mt-1 text-xs text-slate-500">Inspect its full content and provenance before submitting it for review.</p></div>}
      </section>
    </div> : <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,.9fr)]">
      <section className="kdo-vx-card kdo-vx-card--dense min-w-0"><div className="space-y-2">
        {cases.map((reviewCase) => <button key={reviewCase.id} onClick={() => selectCase(reviewCase)} className={cn('w-full rounded-xl border p-3 text-left', selectedCase?.id === reviewCase.id ? 'border-cyan-300/30 bg-cyan-300/[.06]' : 'border-white/[.06] bg-white/[.015] hover:bg-white/[.04]')}>
          <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-200">{entries.find((e) => e.id === reviewCase.knowledge_entry_id)?.title || reviewCase.knowledge_entry_id}</span><span className={cn('rounded-full border px-2 py-1 text-[9px]', statusTone[reviewCase.review_status] || statusTone.superseded)}>{reviewCase.review_status}</span></div>
          <div className="mt-2 text-[10px] text-slate-500">Case {reviewCase.id} · {reviewCase.source_id || 'Source ID missing'}</div>
        </button>)}
        {!loading && !cases.length && <div className="p-8 text-center text-xs text-slate-500">No {status === 'all' ? '' : status + ' '}review cases. Submit individual entries from the Knowledge inventory tab.</div>}
      </div></section>
      <section className="kdo-vx-card kdo-vx-card--dense min-w-0">
        {selectedCase ? <><h2 className="text-sm font-semibold text-white">Human evidence decision</h2>
          <div className="mt-2 text-[10px] leading-5 text-slate-500">Knowledge entry: {selectedCase.knowledge_entry_id}<br/>Content SHA-256: {selectedCase.content_sha256 || 'Not supplied'}<br/>Claim scope: {selectedCase.claim_scope || 'Not specified'}</div>
          {selectedEntry?.content && <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap rounded-xl border border-white/[.06] bg-black/20 p-3 text-[10px] leading-5 text-slate-300">{selectedEntry.content}</pre>}
          {selectedCase.review_status === 'pending' ? <>
            <label htmlFor="ker-notes" className="mt-4 block text-[10px] text-slate-400">Reviewer notes (required)</label><textarea id="ker-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-white" placeholder="Explain what you checked and why this source supports the claim…"/>
            <label htmlFor="ker-source-id" className="mt-3 block text-[10px] text-slate-400">Stable source ID (required for approval)</label><input id="ker-source-id" value={sourceId} onChange={(e) => setSourceId(e.target.value)} className="mt-1 min-h-10 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-xs text-white" placeholder="publisher-document-version"/>
            <label htmlFor="ker-source-url" className="mt-3 block text-[10px] text-slate-400">Original source URL (required for approval)</label><input id="ker-source-url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} className="mt-1 min-h-10 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-xs text-white" placeholder="https://…"/>
            <label htmlFor="ker-source-title" className="mt-3 block text-[10px] text-slate-400">Source title</label><input id="ker-source-title" value={sourceTitle} onChange={(e) => setSourceTitle(e.target.value)} className="mt-1 min-h-10 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-xs text-white"/>
            <div className="mt-3 grid grid-cols-2 gap-2"><div><label htmlFor="ker-source-type" className="block text-[10px] text-slate-400">Source type</label><input id="ker-source-type" value={sourceType} onChange={(e) => setSourceType(e.target.value)} className="mt-1 min-h-10 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-xs text-white"/></div><div><label htmlFor="ker-trust-class" className="block text-[10px] text-slate-400">Trust class</label><input id="ker-trust-class" value={trustClass} onChange={(e) => setTrustClass(e.target.value)} className="mt-1 min-h-10 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-xs text-white"/></div></div>
            <div className="mt-4 grid grid-cols-2 gap-2"><button disabled={busy || notes.trim().length < 3} onClick={() => decide('rejected')} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-rose-300/20 bg-rose-300/[.05] px-2 text-xs font-semibold text-rose-200 disabled:opacity-40"><XCircle className="h-3.5 w-3.5"/> Reject</button><button disabled={busy || notes.trim().length < 3 || !sourceId.trim() || !/^https?:\/\//i.test(sourceUrl.trim())} onClick={() => decide('approved')} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-emerald-300/20 bg-emerald-300/[.05] px-2 text-xs font-semibold text-emerald-200 disabled:opacity-40"><CheckCircle2 className="h-3.5 w-3.5"/> Approve source</button></div>
          </> : selectedCase.review_status === 'approved' ? <><div className="mt-4 rounded-xl border border-emerald-300/15 bg-emerald-300/[.04] p-3 text-xs text-emerald-100">Human approval recorded. This source is not yet promoted into the publishing validator.</div><button disabled={busy} onClick={() => void promote(selectedCase)} className="mt-3 min-h-10 w-full rounded-xl bg-emerald-300/10 px-3 text-xs font-semibold text-emerald-100 disabled:opacity-40">Promote approved evidence</button></> : <div className="mt-4 rounded-xl border border-white/[.07] p-3 text-xs text-slate-400">This case is {selectedCase.review_status}. It cannot be approved or promoted in its current state.</div>}
        </> : <div className="flex min-h-64 flex-col items-center justify-center text-center"><FileCheck2 className="h-8 w-8 text-slate-600"/><p className="mt-3 text-sm text-slate-300">Select a review case</p><p className="mt-1 text-xs text-slate-500">The review decision panel will show the evidence and available governed actions.</p></div>}
      </section>
    </div>}
    <footer className="text-[10px] leading-5 text-slate-600">Workspace-scoped via KCPG. Human reviewer identity and write permission are enforced by the backend. Approval and promotion are separate audited actions. Last refresh: {refreshedAt ? new Date(refreshedAt).toLocaleString() : 'not observed'}.</footer>
  </PageContainer>;
}
