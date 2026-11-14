import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronRight, Database, FileCode2, LoaderCircle, LockKeyhole, RefreshCw, ShieldAlert } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { BentoGrid, BentoItem } from '../../components/layout/BentoGrid';

type Migration = { filename: string; version: number; sha256: string; line_count: number; status: 'applied'|'pending'|'unknown'; applied_at?: string|null; is_next_pending: boolean };
type Inventory = { ok: boolean; schema: string; environment: string; tracking: string; migration_count: number; applied_count: number; pending_count: number; first_pending?: string|null; production_apply_enabled: boolean; database_error?: string; migrations: Migration[] };
type Preview = { filename: string; sha256: string; line_count: number; sql: string };
type Preflight = { ok: boolean; schema: string; environment: string; database_configured: boolean; database_reachable: boolean; tracker_initialized: boolean; database_name?: string; server_version_num?: number; repository_migration_count: number; applied_count: number; pending_count: number|null; untracked_database_entries: string[]; first_pending?: string|null; checks: {name:string; status:string; detail:string}[]; safe_to_apply: boolean };

function Status({ status }: { status: string }) {
  const style = status === 'applied' ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200' : status === 'pending' ? 'border-amber-400/25 bg-amber-400/10 text-amber-200' : 'border-slate-400/20 bg-slate-400/10 text-slate-300';
  return <span className={`rounded-full border px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider ${style}`}>{status}</span>;
}
function Stat({ label, value, detail }: { label: string; value: string|number; detail: string }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4"><div className="text-[10px] font-mono uppercase tracking-[.16em] text-slate-500">{label}</div><div className="mt-2 text-2xl font-semibold text-white">{value}</div><div className="mt-1 text-xs text-slate-500">{detail}</div></div>;
}

export function MigrationManager() {
  const [inventory, setInventory] = useState<Inventory|null>(null);
  const [preflight, setPreflight] = useState<Preflight|null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string|null>(null);
  const [preview, setPreview] = useState<Preview|null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [changeTicket, setChangeTicket] = useState('');
  const [applying, setApplying] = useState(false);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    const results = await Promise.allSettled([api.getPlatformMigrations(), api.getPlatformMigrationPreflight()]);
    const failures: string[] = [];
    if (results[0].status === 'fulfilled') {
      const next = results[0].value as Inventory;
      if (next?.ok === true && Array.isArray(next.migrations)) setInventory(next);
      else failures.push('Migration inventory returned an unverified response. The last successful inventory is retained.');
    } else {
      failures.push(results[0].reason instanceof Error ? results[0].reason.message : 'Migration inventory unavailable. The last successful inventory is retained.');
    }
    if (results[1].status === 'fulfilled') {
      const next = results[1].value as Preflight;
      if (next?.ok === true && typeof next.safe_to_apply === 'boolean') setPreflight(next);
      else {
        setPreflight(null);
        failures.push('Migration preflight returned an unverified response. Execution is blocked.');
      }
    } else {
      setPreflight(null);
      failures.push(results[1].reason instanceof Error ? results[1].reason.message : 'Migration preflight unavailable. Execution is blocked.');
    }
    if (failures.length) setError(failures.join(' '));
    setLoading(false);
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const openPreview = async (filename: string) => {
    setSelected(filename); setPreview(null); setConfirmation(''); setMessage(''); setPreviewLoading(true);
    try { setPreview(await api.previewPlatformMigration(filename) as Preview); }
    catch (e: any) { setError(e?.message || 'SQL preview unavailable'); }
    finally { setPreviewLoading(false); }
  };
  const apply = async () => {
    if (!canApply || !selected || !preview || confirmation !== `APPLY ${selected}`) return;
    setApplying(true); setMessage('Applying migration through the backend transaction…'); setError('');
    try {
      const result: any = await api.applyPlatformMigration(selected, confirmation, changeTicket);
      setMessage(result?.message || `Backend reported status: ${result?.status || 'unknown'}`);
      setConfirmation(''); await refresh();
    } catch (e: any) { setError(e?.message || 'Migration execution failed'); setMessage('No success is assumed. Check the backend response and database state before retrying.'); }
    finally { setApplying(false); }
  };
  const rows = useMemo(() => (inventory?.migrations || []).filter(m => !query.trim() || m.filename.toLowerCase().includes(query.trim().toLowerCase())), [inventory, query]);
  const production = inventory?.environment === 'production';
  const canApply = Boolean(!loading && !error && inventory?.ok === true && preflight?.ok === true && preflight.safe_to_apply && preflight.database_configured && preflight.database_reachable && preflight.tracker_initialized && inventory.tracking === 'database' && inventory.environment !== 'unknown' && (!production || inventory.production_apply_enabled));

  return <section className="space-y-4">
    <header className="rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-cyan-400/[.10] via-transparent to-violet-400/[.07] p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div><div className="mb-2 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.2em] text-cyan-200"><Database className="h-4 w-4"/> Phase 22 / Deployment preflight</div><h2 className="text-xl font-semibold text-white sm:text-2xl">Database & Migration Manager</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Read-only preflight checks database reachability, migration-tracker availability, repository alignment, and environment policy before guarded execution. Preview SQL and apply only the next pending migration through a platform-authorized backend transaction.</p></div>
        <button onClick={() => void refresh()} disabled={loading} className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs text-slate-200 disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading?'animate-spin':''}`}/> Refresh live status</button>
      </div>
      <BentoGrid className="mt-4" aria-label="Migration inventory summary"><BentoItem span="stat"><Stat label="Repository migrations" value={inventory?.migration_count ?? '—'} detail="numbered SQL files"/></BentoItem><BentoItem span="stat"><Stat label="Applied in tracker" value={inventory?.applied_count ?? '—'} detail="database records only"/></BentoItem><BentoItem span="stat"><Stat label="Pending" value={inventory?.pending_count ?? '—'} detail="source files not recorded as applied"/></BentoItem><BentoItem span="stat"><Stat label="Environment" value={inventory?.environment ?? 'loading'} detail={`tracking: ${inventory?.tracking ?? 'loading'}`}/></BentoItem></BentoGrid>
    </header>

    <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><h3 className="text-sm font-semibold text-white">Read-only deployment preflight</h3><p className="mt-1 text-xs text-slate-500">Checks live backend/database state without executing SQL or changing schema.</p></div><span className={`rounded-full border px-2.5 py-1 text-[10px] font-mono uppercase ${preflight?.safe_to_apply ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200' : 'border-amber-400/25 bg-amber-400/10 text-amber-100'}`}>{preflight?.safe_to_apply ? 'Preflight ready' : 'Preflight blocked / incomplete'}</span></div>
      {preflight && <><div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4"><Stat label="Database" value={preflight.database_reachable ? (preflight.database_name || 'reachable') : 'unreachable'} detail={preflight.database_configured ? 'server connection status' : 'URL not configured'}/><Stat label="PostgreSQL version" value={preflight.server_version_num ?? '—'} detail="server version number"/><Stat label="Tracker" value={preflight.tracker_initialized ? 'initialized' : 'unknown'} detail="public.schema_migrations"/><Stat label="Unmatched tracker rows" value={preflight.untracked_database_entries?.length ?? '—'} detail="database records absent from source"/></div><div className="mt-3 space-y-2">{preflight.checks.map(c => <div key={c.name} className="flex items-start gap-2 rounded-lg border border-white/[.07] p-2"><span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${c.status==='pass'?'bg-emerald-300':c.status==='blocked'?'bg-rose-300':'bg-slate-400'}`}/><div><div className="text-xs font-medium text-slate-200">{c.name.replaceAll('_',' ')}</div><p className="mt-0.5 text-[11px] leading-4 text-slate-500">{c.detail}</p></div></div>)}</div>{preflight.untracked_database_entries?.length>0 && <p className="mt-3 text-xs text-rose-200">Tracker/source mismatch detected. Reconcile these entries before applying any migration.</p>}</>}
      {!preflight && <p className="mt-3 text-xs text-slate-500">Preflight result not available. Execution must not be assumed safe.</p>}
    </section>

    <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[.04] p-4"><div className="flex items-start gap-3"><ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-200"/><div><div className="text-sm font-semibold text-amber-100">Privileged database change surface</div><p className="mt-1 text-xs leading-5 text-slate-300">Only platform principals can access this API. Execution is disabled when database tracking is unavailable or the environment is unknown. Production also requires an explicit server-side feature flag. A preview is read-only; applying a migration changes the database.</p></div></div></div>

    {error && <div role="alert" className="rounded-xl border border-rose-400/25 bg-rose-400/[.06] p-3 text-sm text-rose-200">{error}</div>}
    {message && <div role="status" className="rounded-xl border border-cyan-400/20 bg-cyan-400/[.04] p-3 text-sm text-cyan-100">{message}</div>}
    {inventory?.database_error && <div className="rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-xs text-amber-100">Database tracker could not be read: {inventory.database_error}. Migration status is unknown; execution remains disabled.</div>}

    <section className="rounded-2xl border border-white/10 bg-white/[.02] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="text-sm font-semibold text-white">Migration inventory</h3><p className="mt-1 text-xs text-slate-500">Sorted by repository filename, matching the backend migration pipeline.</p></div><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Filter migration filenames…" className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none focus:border-cyan-300/40 sm:max-w-xs"/></div>
      <div className="mt-3 space-y-2">{rows.map(m => <div key={m.filename} className="rounded-xl border border-white/[.08] bg-black/10 p-3"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><button onClick={() => void openPreview(m.filename)} className="flex min-w-0 items-center gap-2 text-left"><FileCode2 className="h-4 w-4 shrink-0 text-cyan-200"/><span className="break-all text-xs font-mono text-slate-200">{m.filename}</span>{m.is_next_pending && <span className="rounded-full border border-cyan-400/20 bg-cyan-400/[.06] px-2 py-1 text-[9px] text-cyan-200">NEXT</span>}</button><div className="flex shrink-0 items-center gap-2"><Status status={m.status}/><button onClick={() => void openPreview(m.filename)} aria-label={`Preview ${m.filename}`} className="rounded-lg border border-white/10 p-2 text-slate-300 hover:bg-white/[.05]"><ChevronRight className="h-4 w-4"/></button></div></div><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-500"><span>{m.line_count} lines</span><span>SHA-256 {m.sha256 ? `${m.sha256.slice(0,16)}…` : 'unavailable'}</span>{m.applied_at && <span>Applied {new Date(m.applied_at).toLocaleString()}</span>}</div></div>)}{rows.length===0 && <div className="p-6 text-center text-sm text-slate-500">No migrations match this filter.</div>}</div>
    </section>

    {(selected || previewLoading) && <section className="rounded-2xl border border-cyan-400/20 bg-cyan-400/[.025] p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex items-center gap-2 text-xs font-semibold text-cyan-100"><FileCode2 className="h-4 w-4"/> SQL preview & controlled execution</div><p className="mt-1 break-all text-xs font-mono text-slate-300">{selected}</p></div><button onClick={() => {setSelected(null);setPreview(null);setConfirmation('');}} className="self-start rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-300">Close preview</button></div>
      {previewLoading && <div className="flex items-center gap-2 py-6 text-sm text-slate-400"><LoaderCircle className="h-4 w-4 animate-spin"/>Loading source from backend…</div>}
      {preview && <><div className="mt-3 flex flex-wrap gap-3 text-[10px] text-slate-400"><span>{preview.line_count} lines</span><span className="break-all">SHA-256: {preview.sha256}</span></div><pre className="mt-3 max-h-80 overflow-auto rounded-xl border border-white/10 bg-black/30 p-3 text-[11px] leading-5 text-slate-300"><code>{preview.sql}</code></pre>
        {inventory?.migrations.find(m=>m.filename===selected)?.status==='applied' ? <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[.05] p-3 text-xs text-emerald-100"><CheckCircle2 className="h-4 w-4"/>This migration is already recorded as applied. The executor will not run it again.</div> : <div className="mt-4 space-y-3 rounded-xl border border-white/10 bg-black/10 p-3"><div className="flex items-start gap-2 text-xs text-slate-300"><LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-amber-200"/><span>Only the first pending migration can run. Execution is available only when database tracking is authoritative and the server environment permits it.</span></div><label className="block text-xs text-slate-400">Change / ticket reference (optional)<input value={changeTicket} onChange={e=>setChangeTicket(e.target.value)} maxLength={160} placeholder="e.g. CHG-2026-0042" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-white outline-none focus:border-cyan-300/40"/></label><label className="block text-xs text-slate-400">Type <span className="font-mono text-amber-100">APPLY {selected}</span> to confirm<input value={confirmation} onChange={e=>setConfirmation(e.target.value)} placeholder={`APPLY ${selected}`} className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-300/40"/></label><button onClick={() => void apply()} disabled={!canApply || !inventory?.migrations.find(m=>m.filename===selected)?.is_next_pending || confirmation!==`APPLY ${selected}` || applying || preview.sha256!==inventory?.migrations.find(m=>m.filename===selected)?.sha256} className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-400/25 bg-rose-400/[.08] px-4 py-2.5 text-xs font-semibold text-rose-100 disabled:cursor-not-allowed disabled:opacity-40">{applying ? <LoaderCircle className="h-4 w-4 animate-spin"/> : <AlertTriangle className="h-4 w-4"/>}{applying?'Applying migration…':'Apply this migration'}</button>{!canApply && <p className="text-[10px] leading-4 text-amber-200">Execution disabled: confirm platform authorization, database tracker, approved environment, and production policy.</p>}</div>}
      </>}
    </section>}
  </section>;
}
