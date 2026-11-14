import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, Search, Plus, X, Database, RefreshCw, ShieldCheck, GitBranch, AlertTriangle } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { LiveStatusDot } from '../../components/ui/LiveStatusDot';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { useStore } from '../../store/useStore';
import { api } from '../../lib/apiClient';
import { runGovernedCommand } from '../../lib/controlPlaneCommands';
import { ModuleTruthBar } from '../../components/system/ModuleTruthBar';
import { KNOWLEDGE_CONTRACT, KnowledgeRecord, knowledgeCanBeTreatedAsProven, normalizeKnowledgeRecord } from '../../contracts/knowledge';

function knowledgeSearchText(record: KnowledgeRecord): string {
  return [record.id, record.title, record.summary, record.contentType, record.dataClass, record.truth, record.workspaceId, record.version, record.supersedesId, record.staleAt, record.updatedAt, record.provenance.sourceId, record.provenance.sourceKind, record.provenance.authority, record.provenance.observedAt, record.provenance.evidenceFingerprint, ...record.provenance.evidenceRefs, ...record.provenance.provenanceRefs, ...record.conflictRefs].filter((value) => value != null).join(' ').toLowerCase();
}

function truthVariant(truth: KnowledgeRecord['truth']) {
  if (truth === 'OBSERVED') return 'success' as const;
  if (truth === 'DEGRADED' || truth === 'STALE' || truth === 'UNPROVEN') return 'warning' as const;
  if (truth === 'CONFLICTED') return 'error' as const;
  return 'secondary' as const;
}

export function KnowledgeBasePage() {
  const { showToast, workspaceId } = useStore();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [truthFilter, setTruthFilter] = useState('all');
  const [evidenceOnly, setEvidenceOnly] = useState(false);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [docType, setDocType] = useState('document');
  const [busy, setBusy] = useState(false);
  const { data, isLoading, isError, refetch } = useBackendQuery(['knowledge', 'live'], () => api.getKnowledge());
  // The canonical backend contract is { ok, documents, count, source }.
  // Preserve unknown/malformed envelopes as unavailable instead of rendering
  // them as a confirmed empty Knowledge Plane.
  const knowledgeCollection = Array.isArray(data) ? data
    : Array.isArray(data?.documents) ? data.documents
      : Array.isArray(data?.knowledge) ? data.knowledge
        : Array.isArray(data?.items) ? data.items
          : Array.isArray(data?.data?.documents) ? data.data.documents
            : Array.isArray(data?.data) ? data.data
              : null;
  const knowledgeResponseFailed = data?.ok === false || typeof data?.error === 'string';
  const knowledgeShapeValid = Array.isArray(knowledgeCollection)
    && knowledgeCollection.every((item) => item && typeof item === 'object' && !Array.isArray(item));
  const knowledgeAvailable = knowledgeShapeValid && !knowledgeResponseFailed;
  const knowledgeUnavailable = !knowledgeShapeValid && !knowledgeResponseFailed;
  const rawRows = knowledgeAvailable ? knowledgeCollection : [];
  const normalizedRows = useMemo(() => rawRows.map(normalizeKnowledgeRecord), [rawRows]);
  const rows = useMemo(() => normalizedRows.filter((r) => r.id !== 'UNKNOWN'), [normalizedRows]);
  const unidentifiableRecords = normalizedRows.length - rows.length;
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const matchesSearch = !q || knowledgeSearchText(r).includes(q);
      const matchesTruth = truthFilter === 'all' || r.truth === truthFilter;
      const matchesEvidence = !evidenceOnly || Boolean(r.provenance.evidenceRefs.length || r.provenance.evidenceFingerprint);
      return matchesSearch && matchesTruth && matchesEvidence;
    });
  }, [rows, search, truthFilter, evidenceOnly]);
  const observed = rows.filter((r) => r.truth === 'OBSERVED').length;
  const withEvidence = rows.filter((r) => r.provenance.evidenceRefs.length || r.provenance.evidenceFingerprint).length;
  const conflicts = rows.filter((r) => r.truth === 'CONFLICTED' || r.conflictRefs.length).length;

  const handleIndex = async () => {
    const body = content.trim();
    if (!body) { showToast('Document content is required'); return; }
    if (!workspaceId) { showToast('No workspace selected — cannot index knowledge'); return; }
    setBusy(true);
    try {
      const result = await runGovernedCommand('knowledge.create', { title: title.trim() || undefined, content: body, doc_type: docType || 'document', workspace_id: workspaceId });
      if (!result.ok) throw new Error(result.message);
      showToast('Document submitted through governed control plane'); setTitle(''); setContent(''); setOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['knowledge', 'live'] });
    } catch (err: any) { showToast(`FAILED index: ${err?.message || 'backend error'}`); }
    finally { setBusy(false); }
  };

  return <PageContainer><div className="elite-knowledge-page">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div><h1 className="text-xl md:text-2xl font-bold text-slate-100 flex items-center gap-2 font-mono"><BookOpen className="w-5 h-5 text-cyan-400" /> KNOWLEDGE PLANE <LiveStatusDot active={!isLoading && !isError && knowledgeAvailable} label="Knowledge backend responded successfully" /></h1><p className="text-xs text-slate-400 font-mono mt-1">Evidence-aware knowledge inventory · {KNOWLEDGE_CONTRACT} · projection-only</p></div>
      <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => void refetch()} leftIcon={<RefreshCw className="w-4 h-4" />}>Refresh</Button><Button onClick={() => setOpen(v => !v)} variant="primary" disabled={!workspaceId} icon={<Plus className="w-4 h-4" />}>Index Document</Button></div>
    </div>

    <ModuleTruthBar source="Knowledge Plane" detail="Knowledge records are backend projections with explicit truth, provenance and conflict posture. Indexing is a governed mutation and does not itself establish truth." />

    <Card variant="glass" className="p-4">
      <div className="flex flex-wrap items-center gap-2"><Badge variant="cyan">PROJECTION ONLY</Badge><Badge variant="outline">DOCUMENT ≠ TRUTH</Badge><Badge variant="outline">EVIDENCE ≠ FINAL STATE</Badge><span className="text-[11px] text-slate-500 font-mono">Authority remains backend read model / Action Kernel.</span></div>
    </Card>

    <BentoGrid className="mt-4 md:grid-cols-5 md:auto-rows-[115px]" aria-label="Knowledge inventory overview">
      {[['Records', knowledgeAvailable ? rows.length : '—'], ['Observed', knowledgeAvailable ? observed : '—'], ['Evidence-linked', knowledgeAvailable ? withEvidence : '—'], ['Conflicted', knowledgeAvailable ? conflicts : '—'], ['Workspace', workspaceId ? 'bound' : 'unknown']].map(([label,value]) => <BentoItem key={String(label)} span="stat"><Card className="h-full justify-center p-4"><span className="text-[11px] uppercase tracking-wider text-slate-500 font-mono">{label}</span><div className="mt-1 text-2xl font-bold text-slate-100 font-mono tabular-nums">{String(value)}</div></Card></BentoItem>)}
    </BentoGrid>

    {open && <Card variant="glass" className="p-4 space-y-3 font-mono text-xs"><div className="flex items-center justify-between border-b border-white/5 pb-2"><span className="text-slate-200 font-bold">Submit document through governed control plane</span><button type="button" onClick={() => setOpen(false)} aria-label="Close"><X className="w-4 h-4 text-slate-500" /></button></div><p className="text-slate-500">Submission is not proof of knowledge. The resulting record remains UNKNOWN/UNPROVEN until authoritative provenance and evidence are exposed.</p><label className="block text-slate-400">Title<input value={title} onChange={e=>setTitle(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200" placeholder="Product FAQ" aria-label="Knowledge document title" /></label><label className="block text-slate-400">Doc type<input value={docType} onChange={e=>setDocType(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200" placeholder="document" aria-label="Knowledge document type" /></label><label className="block text-slate-400">Content *<textarea value={content} onChange={e=>setContent(e.target.value)} className="mt-1 h-32 w-full resize-none rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-slate-200" placeholder="Paste knowledge content to index…" required aria-label="Knowledge document content" /></label><Button onClick={() => void handleIndex()} variant="primary" disabled={busy} className="w-full">{busy ? 'Submitting…' : 'Submit on backend'}</Button></Card>}

    <Card className="p-4">
      {unidentifiableRecords > 0 && <p role="status" className="mb-3 rounded-lg border border-amber-400/20 bg-amber-400/5 p-2 text-xs text-amber-200">{unidentifiableRecords} backend knowledge record(s) omitted because a stable record ID was missing. No synthetic IDs were generated.</p>}
      <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_170px_auto] sm:items-center"><div className="relative"><Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" /><input value={search} onChange={e=>setSearch(e.target.value)} className="w-full min-h-11 rounded-xl border border-white/10 bg-slate-950/70 pl-9 pr-3 py-2.5 text-sm text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" placeholder="Search knowledge, provenance, evidence…" aria-label="Search knowledge, provenance, and evidence" /></div><select value={truthFilter} onChange={e=>setTruthFilter(e.target.value)} aria-label="Filter knowledge truth state" className="min-h-11 rounded-xl border border-white/10 bg-slate-950/70 px-3 text-xs text-slate-200"><option value="all">All truth states</option><option value="OBSERVED">Observed</option><option value="UNPROVEN">Unproven</option><option value="DEGRADED">Degraded</option><option value="STALE">Stale</option><option value="CONFLICTED">Conflicted</option><option value="UNKNOWN">Unknown</option></select><div className="flex items-center justify-between gap-3"><label className="flex items-center gap-2 text-[10px] text-slate-400"><input type="checkbox" checked={evidenceOnly} onChange={e=>setEvidenceOnly(e.target.checked)} /> Evidence linked</label><Badge variant={(isError && !knowledgeAvailable) || knowledgeResponseFailed || knowledgeUnavailable ? 'error' : isError ? 'warning' : rows.length ? 'success' : 'secondary'}>{(isError && !knowledgeAvailable) || knowledgeResponseFailed ? 'BACKEND ERROR' : isLoading && !knowledgeAvailable ? 'LOADING' : knowledgeUnavailable ? 'RESPONSE UNKNOWN' : isError ? 'STALE SNAPSHOT' : `${filtered.length} / ${rows.length}`}</Badge></div></div>
      {isError && !knowledgeAvailable ? <AwaitingTelemetry error="Knowledge endpoint is unreachable and no last-good snapshot is available" /> : isLoading && !knowledgeAvailable ? <AwaitingTelemetry label="Loading evidence-aware knowledge inventory" /> : knowledgeResponseFailed ? <AwaitingTelemetry error={data?.error || data?.message || 'Knowledge backend reported an unsuccessful response'} /> : knowledgeUnavailable ? <AwaitingTelemetry label="Knowledge response shape unavailable" detail="The backend responded without a recognised document collection. This is not being reported as an empty knowledge base." /> : !filtered.length ? <AwaitingTelemetry label={rows.length ? 'No records match the current filters' : 'No authoritative knowledge records'} detail={rows.length ? 'Adjust the search, truth-state or evidence-linked filters to see matching records.' : 'The backend returned a valid, empty document collection. No simulated records are inserted.'} /> : <div>{isError && <div role="status" className="mb-3 rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200">Refresh failed. The last successful knowledge snapshot is retained and may be stale.</div>}<div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">{filtered.map((row)=> <div key={row.id} className="rounded-xl border border-white/5 bg-slate-950/45 p-3"><div className="flex items-start gap-3"><Database className="w-4 h-4 text-cyan-400 mt-0.5"/><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-sm text-slate-100 break-words">{row.title}</span><Badge variant={truthVariant(row.truth)} size="sm">{row.truth}</Badge>{row.provenance.evidenceRefs.length > 0 && <Badge variant="cyan" size="sm"><ShieldCheck className="w-3 h-3" /> EVIDENCE</Badge>}{row.conflictRefs.length > 0 && <Badge variant="error" size="sm"><AlertTriangle className="w-3 h-3" /> CONFLICT</Badge>}</div><div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-2 text-[11px] font-mono text-slate-500"><span>id <b className="text-slate-300 break-all">{row.id}</b></span><span>class <b className="text-slate-300">{row.dataClass}</b></span><span>source <b className="text-slate-300 break-all">{row.provenance.sourceId}</b></span><span>version <b className="text-slate-300">{row.version == null ? '—' : String(row.version)}</b></span></div><div className="mt-2 flex flex-wrap gap-2 text-[11px] font-mono text-slate-500"><span>observed <b className="text-slate-300">{row.provenance.observedAt ?? 'UNKNOWN'}</b></span><span>authority <b className="text-slate-300">{row.provenance.authority}</b></span><span>evidence refs <b className="text-slate-300">{row.provenance.evidenceRefs.length}</b></span><span>proven <b className="text-slate-300">{knowledgeCanBeTreatedAsProven(row) ? 'YES' : 'NO'}</b></span>{row.supersedesId && <span className="inline-flex items-center gap-1"><GitBranch className="w-3 h-3" /> supersedes <b className="text-slate-300 break-all">{row.supersedesId}</b></span>}</div></div></div></div>)}</div></div>}
    </Card>
  </div></PageContainer>;
}
