import { useMemo, useState, useSyncExternalStore } from 'react';
import { Braces, Clipboard, Database, Search, Trash2, X } from 'lucide-react';
import '../../styles/backend-payload-explorer.css';
import { clearBackendPayloadRecords, getBackendPayloadRecords, subscribeBackendPayloads } from '../../lib/backendPayloadRegistry';
import { useStore } from '../../store/useStore';

type PayloadField = { path: string; type: string; detail?: string };

/** Derive a bounded field map from the sanitized response actually emitted by KCPG. */
function inspectPayloadShape(value: unknown, limit = 500): PayloadField[] {
  const fields: PayloadField[] = [];
  const visited = new WeakSet<object>();
  const walk = (node: unknown, path: string, depth: number) => {
    if (fields.length >= limit) return;
    if (node === null) { fields.push({ path: path || '$', type: 'null' }); return; }
    if (Array.isArray(node)) {
      fields.push({ path: path || '$', type: 'array', detail: `${node.length} item(s)` });
      if (node.length && depth < 8) {
        // Inspect a bounded sample of real array entries so heterogeneous records
        // do not disappear merely because their fields are absent from item zero.
        const sampleCount = Math.min(node.length, 10);
        for (let index = 0; index < sampleCount && fields.length < limit; index += 1) {
          walk(node[index], `${path || '$'}[${index}]`, depth + 1);
        }
        if (node.length > sampleCount && fields.length < limit) {
          fields.push({ path: `${path || '$'}[…]`, type: 'sampling', detail: `${node.length - sampleCount} additional item(s) not traversed` });
        }
      }
      return;
    }
    if (typeof node === 'object') {
      if (visited.has(node as object)) { fields.push({ path: path || '$', type: 'circular' }); return; }
      visited.add(node as object);
      const entries = Object.entries(node as Record<string, unknown>);
      fields.push({ path: path || '$', type: 'object', detail: `${entries.length} field(s)` });
      if (depth < 8) for (const [key, child] of entries) walk(child, path ? `${path}.${key}` : key, depth + 1);
      return;
    }
    fields.push({ path: path || '$', type: typeof node });
  };
  walk(value, '$', 0);
  if (fields.length >= limit) fields.push({ path: '…', type: 'limit', detail: `Field map limited to ${limit} entries` });
  return fields;
}

function statusTone(status: number): string {
  if (status >= 200 && status < 300) return 'border-emerald-400/20 text-emerald-300';
  if (status === 401 || status === 403) return 'border-amber-400/20 text-amber-300';
  return 'border-rose-400/20 text-rose-300';
}

export function BackendPayloadExplorer() {
  const records = useSyncExternalStore(subscribeBackendPayloads, getBackendPayloadRecords, getBackendPayloadRecords);
  const currentPageId = useStore((state) => state.currentPage);
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'formatted' | 'compact' | 'fields'>('fields');
  const [scope, setScope] = useState<'current' | 'all'>('current');
  const [copyState, setCopyState] = useState('');
  const scopedRecords = useMemo(() => scope === 'current' ? records.filter((record) => record.pageId === currentPageId) : records, [records, scope, currentPageId]);
  const filtered = useMemo(() => scopedRecords.filter((record) => `${record.endpoint} ${record.method} ${record.status} ${record.pageId || ''}`.toLowerCase().includes(query.toLowerCase())), [scopedRecords, query]);
  const selected = filtered.find((record) => record.id === selectedId) || filtered[0];
  const prettyPayload = useMemo(() => selected ? JSON.stringify(selected.payload, null, 2) : '', [selected]);
  const displayedPayload = useMemo(() => selected ? JSON.stringify(selected.payload, null, view === 'formatted' ? 2 : 0) : '', [selected, view]);
  const payloadFields = useMemo(() => selected ? inspectPayloadShape(selected.payload) : [], [selected]);

  const copyPayload = async () => {
    if (!prettyPayload) return;
    try {
      await navigator.clipboard.writeText(prettyPayload);
      setCopyState('Copied sanitized payload');
    } catch {
      setCopyState('Clipboard unavailable; select and copy the payload text');
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label="Open backend payload explorer" className="kdo-payload-launcher">
        <Database className="h-4 w-4" />
        <span>Backend payloads</span>
        <span className="kdo-payload-count">{records.length}</span>
      </button>
      {open && <section className="kdo-payload-explorer" aria-label="Backend response payload explorer">
        <header className="kdo-payload-header">
          <div className="min-w-0"><div className="flex items-center gap-2 text-sm font-semibold text-slate-100"><Braces className="h-4 w-4 text-cyan-300" />Backend Response Explorer</div><p className="mt-1 text-[11px] text-slate-400">Read-only, sanitized KCPG responses captured during this session. Filter by the page that initiated each request. No synthetic payloads.</p></div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close payload explorer" className="kdo-payload-icon-button"><X className="h-4 w-4" /></button>
        </header>
        <div className="kdo-payload-layout">
          <aside className="kdo-payload-list">
            <div className="kdo-payload-scope" role="group" aria-label="Payload page scope"><button type="button" aria-pressed={scope === 'current'} onClick={() => setScope('current')} className={scope === 'current' ? 'is-active' : ''}>Current page</button><button type="button" aria-pressed={scope === 'all'} onClick={() => setScope('all')} className={scope === 'all' ? 'is-active' : ''}>All pages</button></div>
            <label className="kdo-payload-search"><Search className="h-3.5 w-3.5 shrink-0" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter endpoint, page, status" aria-label="Filter backend payloads" /></label>
            <div className="kdo-payload-list-meta"><span>{filtered.length} responses · {scope === 'current' ? currentPageId : 'all pages'}</span><button type="button" onClick={clearBackendPayloadRecords} className="kdo-payload-text-button"><Trash2 className="h-3 w-3" /> Clear</button></div>
            {filtered.length === 0 ? <div className="kdo-payload-empty"><Database className="mx-auto mb-2 h-5 w-5 opacity-60" />{records.length === 0 ? 'No backend responses captured yet. Visit a page or refresh its data.' : scopedRecords.length === 0 && scope === 'current' ? `No backend responses captured for ${currentPageId} yet. Refresh this page data, or switch to All pages.` : 'No responses match this filter.'}</div> : filtered.map((record) => <button type="button" key={record.id} onClick={() => setSelectedId(record.id)} className={`kdo-payload-record ${selected?.id === record.id ? 'is-selected' : ''}`}>
              <div className="flex items-center justify-between gap-2"><span className={`rounded border px-1.5 py-0.5 text-[10px] ${statusTone(record.status)}`}>{record.status}</span><span className="text-[10px] text-slate-500">{new Date(record.capturedAt).toLocaleTimeString()}</span></div>
              <div className="mt-2 break-all text-xs text-slate-200">{record.endpoint}</div><div className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">{record.method} · {record.contentType}</div><div className="mt-1 text-[10px] text-cyan-300/70">Page: {record.pageId || 'unattributed'}</div>
            </button>)}
          </aside>
          <div className="kdo-payload-detail">
            {!selected ? <div className="kdo-payload-empty">Select a captured response to inspect its fields.</div> : <>
              <div className="kdo-payload-detail-toolbar"><div className="min-w-0"><div className="break-all text-xs font-semibold text-slate-100">{selected.endpoint}</div><div className="mt-1 text-[10px] text-slate-500">{selected.method} · HTTP {selected.status} · Page {selected.pageId || 'unattributed'} · {selected.byteLength.toLocaleString()} serialized characters{selected.truncated ? ' · truncated' : ''}{selected.correlationId ? ` · CID ${selected.correlationId}` : ''}</div></div><div className="flex shrink-0 flex-wrap gap-1"><button type="button" onClick={() => setView('formatted')} aria-pressed={view === 'formatted'} className={`kdo-payload-view-button ${view === 'formatted' ? 'is-active' : ''}`} >Raw JSON</button><button type="button" onClick={() => setView('compact')} aria-pressed={view === 'compact'} className={`kdo-payload-view-button ${view === 'compact' ? 'is-active' : ''}`}>Compact</button><button type="button" onClick={() => setView('fields')} aria-pressed={view === 'fields'} className={`kdo-payload-view-button ${view === 'fields' ? 'is-active' : ''}`}>Field map</button><button type="button" onClick={() => void copyPayload()} className="kdo-payload-icon-button" title="Copy sanitized payload"><Clipboard className="h-4 w-4" /></button></div></div>
              {copyState && <div role="status" className="px-3 py-2 text-[11px] text-cyan-200">{copyState}</div>}
              {view === 'fields' ? <div className="kdo-payload-fields" role="region" aria-label="Payload field map"><div className="kdo-payload-fields-meta">Derived from this response · {payloadFields.length} entries · values are not repeated in this view</div><div className="kdo-payload-field-row kdo-payload-field-heading"><span>Field path</span><span>Type / shape</span></div>{payloadFields.map((field, index) => <div className="kdo-payload-field-row" key={`${field.path}-${index}`}><code>{field.path}</code><span>{field.type}{field.detail ? ` · ${field.detail}` : ''}</span></div>)}{payloadFields.length === 0 && <div className="kdo-payload-empty">No response fields to inspect.</div>}</div> : <pre className="kdo-payload-json" tabIndex={0}>{displayedPayload || 'No response body was returned.'}</pre>}
              <div className="kdo-payload-footnote">Sensitive fields are redacted. Auth/session endpoints are excluded. Large payloads and deeply nested structures are bounded for browser safety; this explorer does not alter backend data.</div>
            </>}
          </div>
        </div>
      </section>}
    </>
  );
}
