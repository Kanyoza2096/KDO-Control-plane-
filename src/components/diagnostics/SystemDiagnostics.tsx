import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity, AlertTriangle, Check, CheckCircle2, ChevronDown, Clock3,
  Copy, ExternalLink, Globe, KeyRound, Network, RefreshCw, Search,
  Server, ShieldAlert, Trash2, Wifi, X, XCircle, Bug, Radio,
} from 'lucide-react';
import { apiClient, useStore, type HttpLog } from '../../store/useStore';
import { PAGE_REGISTRY } from '../../pages/registry';

 type DiagnosticCategory = 'network' | 'authentication' | 'client' | 'server' | 'timeout' | 'unknown';
 type DiagnosticSeverity = 'success' | 'info' | 'warning' | 'error' | 'critical';
 type ConnectionState = 'unknown' | 'healthy' | 'degraded' | 'offline';
 type NormalizedLog = HttpLog & {
  normalizedStatus: number | null;
  normalizedError: string;
  pathname: string;
  isFailed: boolean;
  isPending: boolean;
  category: DiagnosticCategory;
  severity: DiagnosticSeverity;
  timestampMs: number;
 };

function safePathname(url?: string | null): string {
  if (!url) return '';
  try { return /^https?:\/\//i.test(url) ? (new URL(url).pathname || '/') : url.split('?')[0]; }
  catch { return url.split('?')[0]; }
}
function safeTimestamp(value: unknown): number {
  if (!value) return 0;
  const parsed = new Date(String(value)).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}
function safeTime(value: unknown): string {
  const timestamp = safeTimestamp(value);
  if (!timestamp) return '--:--:--';
  try { return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
  catch { return '--:--:--'; }
}
function safeStatus(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) { const n = Number(value); if (Number.isFinite(n)) return n; }
  return null;
}
function classifyError(status: number | null, error: string): { category: DiagnosticCategory; severity: DiagnosticSeverity } {
  const value = error.toLowerCase();
  if (['failed to fetch', 'network error', 'network request failed', 'load failed', 'connection refused', 'err_connection', 'econnrefused', 'enotfound', 'offline'].some((term) => value.includes(term))) return { category: 'network', severity: 'critical' };
  if (value.includes('timeout') || value.includes('timed out') || value.includes('abort')) return { category: 'timeout', severity: 'warning' };
  if (status === 401 || status === 403) return { category: 'authentication', severity: status === 401 ? 'critical' : 'error' };
  if (status === 408 || status === 429) return { category: 'timeout', severity: 'warning' };
  if (status !== null && status >= 500) return { category: 'server', severity: 'critical' };
  if (status !== null && status >= 400) return { category: 'client', severity: 'error' };
  if (error) return { category: 'unknown', severity: 'warning' };
  return { category: 'unknown', severity: 'success' };
}
function normalizeLog(log: HttpLog): NormalizedLog {
  const normalizedStatus = safeStatus(log.status);
  const normalizedError = typeof log.error === 'string' ? log.error.trim() : String(log.error || '');
  const classification = classifyError(normalizedStatus, normalizedError);
  return {
    ...log,
    normalizedStatus,
    normalizedError,
    pathname: safePathname(log.url),
    isFailed: Boolean(normalizedError) || (normalizedStatus !== null && normalizedStatus >= 400),
    isPending: normalizedStatus === null && !normalizedError,
    category: classification.category,
    severity: classification.severity,
    timestampMs: safeTimestamp(log.timestamp),
  };
}
function categoryLabel(category: DiagnosticCategory): string {
  return ({ network: 'Network', authentication: 'Authentication', client: 'Client/API', server: 'Backend', timeout: 'Timeout', unknown: 'Unknown' })[category];
}
function statusLabel(status: number | null): string {
  if (status === null) return 'PENDING';
  if (status >= 200 && status < 300) return 'SUCCESS';
  if (status >= 300 && status < 400) return 'REDIRECT';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT FOUND';
  if (status === 408) return 'TIMEOUT';
  if (status === 429) return 'RATE LIMITED';
  if (status >= 500) return 'SERVER ERROR';
  if (status >= 400) return 'CLIENT ERROR';
  return 'UNKNOWN';
}
function categoryIcon(category: DiagnosticCategory) {
  return ({ network: Wifi, authentication: KeyRound, client: Bug, server: Server, timeout: Clock3, unknown: AlertTriangle })[category];
}

function StatusCard({ title, value, detail, state, Icon }: { title: string; value: string; detail: string; state: 'healthy' | 'warning' | 'error' | 'unknown'; Icon: React.ElementType }) {
  const colors = { healthy: 'text-emerald-400', warning: 'text-amber-400', error: 'text-red-400', unknown: 'text-zinc-400' };
  const dots = { healthy: 'bg-emerald-400', warning: 'bg-amber-400', error: 'bg-red-400', unknown: 'bg-zinc-500' };
  return <div className="rounded-xl border border-brand-border/30 bg-brand-surface/50 p-3">
    <div className="mb-2 flex items-center justify-between gap-2"><span className="text-[9px] font-bold uppercase tracking-wider text-brand-text-muted">{title}</span><Icon className={`h-3.5 w-3.5 ${colors[state]}`} /></div>
    <div className="flex items-center gap-2"><span className={`h-2 w-2 shrink-0 rounded-full ${dots[state]}`} /><span className={`truncate text-[10px] font-bold uppercase ${colors[state]}`}>{value}</span></div>
    <p className="mt-1 truncate text-[9px] text-brand-text-muted">{detail}</p>
  </div>;
}

/** Global, evidence-based frontend HTTP diagnostics. Metadata only; response bodies and credentials are never copied into the log. */
export default function SystemDiagnostics() {
  const { httpLogs, clearHttpLogs, updateHttpLog, restEndpoint, credentialStatus, currentPage, showToast } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'requests' | 'pages'>('requests');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [retryHealthy, setRetryHealthy] = useState<boolean | null>(null);
  const [lastRetryAt, setLastRetryAt] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const logs = useMemo(() => httpLogs.map(normalizeLog).sort((a, b) => b.timestampMs - a.timestampMs), [httpLogs]);
  const failed = useMemo(() => logs.filter((log) => log.isFailed), [logs]);
  const pending = useMemo(() => logs.filter((log) => log.isPending), [logs]);
  const lastError = failed[0] ?? null;
  const authErrors = failed.filter((log) => log.category === 'authentication');
  const networkErrors = failed.filter((log) => log.category === 'network');
  const serverErrors = failed.filter((log) => log.category === 'server');
  const timeoutErrors = failed.filter((log) => log.category === 'timeout');
  const connectionState = useMemo<ConnectionState>(() => {
    if (retryHealthy === true) return 'healthy';
    if (networkErrors.length) return 'offline';
    if (serverErrors.length || timeoutErrors.length) return 'degraded';
    if (logs.some((log) => !log.isFailed && !log.isPending)) return 'healthy';
    return 'unknown';
  }, [retryHealthy, networkErrors.length, serverErrors.length, timeoutErrors.length, logs]);
  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter((log) => [log.method, log.pathname, log.normalizedError, String(log.normalizedStatus ?? ''), log.page, categoryLabel(log.category)].filter(Boolean).join(' ').toLowerCase().includes(q));
  }, [logs, search]);
  const pageEvidence = useMemo(() => {
    type EvidenceEntry = { id: string; page: string; tier: string; level: string; contractStatus: string; legacy: boolean; observed: boolean; requests: number; failures: number; pending: number; endpoints: Set<string>; latestAt: number; latestStatus: number | null };
    const grouped = new Map<string, EvidenceEntry>();
    for (const definition of PAGE_REGISTRY) {
      grouped.set(definition.id, { id: definition.id, page: definition.label, tier: definition.tier, level: definition.level, contractStatus: definition.contractStatus, legacy: Boolean(definition.legacy), observed: false, requests: 0, failures: 0, pending: 0, endpoints: new Set<string>(), latestAt: 0, latestStatus: null });
    }
    for (const log of logs) {
      const rawPage = log.page?.trim() || '';
      const definition = PAGE_REGISTRY.find((item) => item.id === rawPage || item.label.toLowerCase() === rawPage.toLowerCase());
      const id = definition?.id || `unregistered:${rawPage || 'unknown'}`;
      const entry = grouped.get(id) ?? { id, page: definition?.label || rawPage || 'Unknown page attribution', tier: 'unknown', level: 'unknown', contractStatus: 'unclassified', legacy: false, observed: false, requests: 0, failures: 0, pending: 0, endpoints: new Set<string>(), latestAt: 0, latestStatus: null };
      entry.observed = true;
      entry.requests += 1;
      if (log.isFailed) entry.failures += 1;
      if (log.isPending) entry.pending += 1;
      if (log.pathname) entry.endpoints.add(log.pathname);
      if (log.timestampMs >= entry.latestAt) { entry.latestAt = log.timestampMs; entry.latestStatus = log.normalizedStatus; }
      grouped.set(id, entry);
    }
    return Array.from(grouped.values()).map((entry) => ({ ...entry, endpoints: Array.from(entry.endpoints).sort() })).sort((a, b) => Number(b.observed) - Number(a.observed) || b.failures - a.failures || b.latestAt - a.latestAt || a.page.localeCompare(b.page));
  }, [logs]);
  const observedPageCount = useMemo(() => pageEvidence.filter((entry) => entry.observed).length, [pageEvidence]);

  useEffect(() => {
    if (failed.length) setBannerDismissed(false);
  }, [failed.length]);
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setIsOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const retry = useCallback(async () => {
    if (retrying) return;
    setRetrying(true); setRetryHealthy(null);
    showToast('Testing the configured backend deep-health endpoint…');
    try {
      // This is a real, declared read-only health endpoint, not a simulated status.
      await apiClient.get('/health/deep', { timeout: 10000, retries: 0 });
      setRetryHealthy(true); setLastRetryAt(Date.now()); setBannerDismissed(false);
      showToast('Deep-health request completed successfully. This does not certify every endpoint.');
    } catch (error) {
      setRetryHealthy(false); setLastRetryAt(Date.now()); setBannerDismissed(false);
      showToast(`Backend probe failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally { setRetrying(false); }
  }, [retrying, showToast]);

  const copyReport = useCallback(async () => {
    const report = {
      endpoint: restEndpoint || null,
      currentPage,
      requestsObserved: logs.length,
      failures: failed.length,
      networkErrors: networkErrors.length,
      authenticationErrors: authErrors.length,
      serverErrors: serverErrors.length,
      timeoutErrors: timeoutErrors.length,
      credentialStatus,
      connectionState,
      lastFailure: lastError ? { method: lastError.method, status: lastError.normalizedStatus, path: lastError.pathname, error: lastError.normalizedError, category: lastError.category, timestamp: lastError.timestamp, page: lastError.page } : null,
      generatedAt: new Date().toISOString(),
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
      setCopied(true); showToast('Sanitized diagnostics report copied');
      window.setTimeout(() => setCopied(false), 1600);
    } catch { showToast('Unable to copy diagnostics report'); }
  }, [restEndpoint, currentPage, logs.length, failed.length, networkErrors.length, authErrors.length, serverErrors.length, timeoutErrors.length, credentialStatus, connectionState, lastError, showToast]);

  const primaryProblem = lastError ? {
    title: lastError.category === 'network' ? 'Network connection failed' : lastError.category === 'authentication' ? 'Authentication/authorization rejected' : lastError.category === 'server' ? 'Backend returned a server error' : lastError.category === 'timeout' ? 'Request timed out or was throttled' : 'API request failed',
    description: lastError.category === 'network' ? `The browser could not complete a request to ${restEndpoint || 'the configured backend'}.` : lastError.category === 'authentication' ? `The backend rejected a request to ${lastError.pathname || 'the requested endpoint'}.` : lastError.category === 'server' ? `The backend responded with HTTP ${lastError.normalizedStatus}; it was reachable for this request.` : lastError.category === 'timeout' ? 'The request timed out, was aborted, or was rate-limited.' : `The API returned ${statusLabel(lastError.normalizedStatus)}.`,
  } : null;

  return <div className="font-mono">
    <AnimatePresence initial={false}>
      {failed.length > 0 && !bannerDismissed && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="relative overflow-hidden border-b border-red-500/20 bg-red-500/[0.05] px-4 py-2.5 text-red-300 md:px-5">
        <div className="relative z-10 flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-2"><AlertTriangle className="h-4 w-4 shrink-0" /><div className="min-w-0 truncate text-[10px]"><strong className="uppercase">{primaryProblem?.title}:</strong> <span className="text-red-200/80">{lastError?.pathname || 'backend'}</span>{lastError?.normalizedStatus !== null && lastError?.normalizedStatus !== undefined ? ` · HTTP ${lastError.normalizedStatus}` : ''}</div></div><div className="flex shrink-0 items-center gap-2"><button type="button" onClick={() => setIsOpen(true)} className="rounded-lg border border-red-500/20 bg-red-500/10 px-2.5 py-1 text-[9px] font-bold uppercase hover:bg-red-500/20">Inspect ({failed.length})</button><button type="button" aria-label="Dismiss diagnostics banner" onClick={() => setBannerDismissed(true)} className="p-1 text-red-300/70 hover:text-red-200"><X className="h-3.5 w-3.5" /></button></div></div>
      </motion.div>}
    </AnimatePresence>

    <div className="fixed bottom-4 right-4 z-[90] flex items-center gap-2">
      {failed.length > 0 && bannerDismissed && <span className="rounded-full border border-red-500/30 bg-red-950/90 px-2.5 py-1.5 text-[9px] font-bold text-red-300">{failed.length} failure{failed.length === 1 ? '' : 's'}</span>}
      <button type="button" onClick={() => setIsOpen(true)} aria-label="Open system diagnostics" className="flex items-center gap-2 rounded-full border border-brand-border/60 bg-brand-surface/95 px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-brand-text shadow-xl backdrop-blur hover:border-brand-primary/50">
        {failed.length ? <AlertTriangle className="h-3.5 w-3.5 text-red-400" /> : <Activity className="h-3.5 w-3.5 text-brand-primary" />}
        Diagnostics <span className="rounded-full bg-brand-elevated px-1.5 py-0.5 text-[9px]">{logs.length}</span>
      </button>
    </div>

    <AnimatePresence>
      {isOpen && <>
        <motion.button type="button" aria-label="Close diagnostics backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsOpen(false)} className="fixed inset-0 z-[100] cursor-default bg-black/70 backdrop-blur-sm" />
        <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 240 }} role="dialog" aria-modal="true" aria-label="System diagnostics" className="fixed bottom-0 right-0 top-0 z-[101] flex w-full max-w-2xl flex-col overflow-hidden border-l border-brand-border/50 bg-brand-surface text-brand-text shadow-2xl">
          <header className="shrink-0 border-b border-brand-border/30 bg-brand-elevated/10">
            <div className="flex items-center justify-between gap-3 p-4 md:p-5"><div className="flex min-w-0 items-center gap-3"><div className="rounded-xl border border-brand-primary/20 bg-brand-primary/10 p-2.5"><Activity className="h-4 w-4 text-brand-primary" /></div><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="text-xs font-bold uppercase tracking-wider">System Diagnostics</h2><span className={`rounded-full px-2 py-0.5 text-[8px] font-bold uppercase ${connectionState === 'healthy' ? 'bg-emerald-500/10 text-emerald-400' : connectionState === 'offline' ? 'bg-red-500/10 text-red-400' : connectionState === 'degraded' ? 'bg-amber-500/10 text-amber-400' : 'bg-zinc-500/10 text-zinc-400'}`}>{connectionState === 'healthy' ? 'Observed reachable' : connectionState === 'offline' ? 'Network failures observed' : connectionState === 'degraded' ? 'Degraded signals' : 'Unknown'}</span></div><p className="mt-0.5 text-[9px] text-brand-text-muted">{logs.length} request records · current page: {currentPage || 'unknown'}{lastRetryAt ? ` · last probe ${safeTime(lastRetryAt)}` : ''}</p></div></div><button type="button" aria-label="Close diagnostics" onClick={() => setIsOpen(false)} className="rounded-lg p-1.5 text-brand-text-muted hover:bg-brand-elevated hover:text-white"><X className="h-4 w-4" /></button></div>
            <div className="flex items-center gap-2 border-t border-brand-border/20 px-4 py-2.5 md:px-5"><Globe className="h-3 w-3 shrink-0 text-brand-text-muted" /><span className="text-[9px] text-brand-text-muted">Gateway</span><code className="truncate rounded bg-brand-elevated/50 px-1.5 py-0.5 text-[9px] text-brand-primary">{restEndpoint || 'Not configured'}</code><button type="button" aria-label="Open configured backend" onClick={() => { try { if (restEndpoint) window.open(restEndpoint, '_blank', 'noopener,noreferrer'); } catch { showToast('Unable to open backend endpoint'); } }} disabled={!restEndpoint} className="ml-auto shrink-0 text-brand-text-muted hover:text-brand-primary disabled:opacity-30"><ExternalLink className="h-3 w-3" /></button></div>
          </header>
          <section className="grid shrink-0 grid-cols-2 gap-2 border-b border-brand-border/30 bg-brand-bg/30 p-3 sm:grid-cols-4 md:p-4">
            <StatusCard title="Network" value={connectionState === 'healthy' ? 'Observed' : connectionState === 'offline' ? 'Failure' : connectionState === 'degraded' ? 'Degraded' : 'Unknown'} detail={`${networkErrors.length} network errors`} Icon={Network} state={connectionState === 'healthy' ? 'healthy' : connectionState === 'offline' ? 'error' : connectionState === 'degraded' ? 'warning' : 'unknown'} />
            <StatusCard title="Credential session" value={credentialStatus || 'unknown'} detail="Gateway session state; no token exposed" Icon={KeyRound} state={credentialStatus === 'active' ? 'healthy' : credentialStatus === 'expired' || credentialStatus === 'revoked' ? 'error' : credentialStatus === 'disconnected' ? 'warning' : 'unknown'} />
            <StatusCard title="Backend responses" value={serverErrors.length ? '5xx errors' : timeoutErrors.length ? 'Slow/limited' : logs.some((log) => !log.isFailed && !log.isPending) ? 'Responses seen' : 'Unknown'} detail={`${serverErrors.length} server errors`} Icon={Server} state={serverErrors.length ? 'error' : timeoutErrors.length ? 'warning' : logs.some((log) => !log.isFailed && !log.isPending) ? 'healthy' : 'unknown'} />
            <StatusCard title="Failures" value={String(failed.length)} detail={`${pending.length} pending requests`} Icon={ShieldAlert} state={!failed.length ? 'healthy' : failed.length < 3 ? 'warning' : 'error'} />
          </section>
          {primaryProblem && <section className="shrink-0 border-b border-brand-border/30 bg-red-500/[0.025] px-4 py-3"><div className="flex items-start gap-2.5"><div className="mt-0.5 rounded-lg bg-red-500/10 p-1.5"><ShieldAlert className="h-3.5 w-3.5 text-red-400" /></div><div className="min-w-0 flex-1"><p className="text-[9px] font-bold uppercase tracking-wider text-red-400">Primary diagnostic · latest failure</p><p className="mt-1 text-[10px] font-semibold">{primaryProblem.title}</p><p className="mt-1 text-[9px] leading-relaxed text-brand-text-muted">{primaryProblem.description}</p>{lastError?.normalizedError && <p className="mt-2 break-words rounded-lg border border-red-500/10 bg-black/20 p-2 text-[9px] text-red-300">{lastError.normalizedError}</p>}</div></div></section>}
          {failed.length > 0 && <section className="shrink-0 border-b border-brand-border/30 px-4 py-3"><div className="mb-2 flex items-center gap-1.5"><AlertTriangle className="h-3 w-3 text-brand-primary" /><p className="text-[9px] font-bold uppercase tracking-wider text-brand-primary">Evidence-based troubleshooting</p></div><div className="space-y-1.5 text-[9px] leading-relaxed text-brand-text-muted">{networkErrors.length > 0 && <p><strong className="text-white">Network:</strong> inspect DNS, TLS, CORS, gateway availability, and the configured REST endpoint. A browser network error alone cannot identify which one failed.</p>}{authErrors.length > 0 && <p><strong className="text-white">Authentication:</strong> the gateway rejected one or more requests. Check session expiry, workspace scope, and route authorization; a 403 is not proof the credential is malformed.</p>}{serverErrors.length > 0 && <p><strong className="text-white">Backend:</strong> the server responded with a 5xx status. Inspect server-side logs and the correlation ID; this is not the same as being unreachable.</p>}{timeoutErrors.length > 0 && <p><strong className="text-white">Timeout/rate limit:</strong> inspect latency, upstream calls, retry policy, and rate-limit headers.</p>}</div></section>}
          <section className="flex shrink-0 flex-col gap-2 border-b border-brand-border/30 bg-brand-elevated/5 px-3 py-2.5 md:px-4">
            <div className="flex flex-wrap items-center gap-1.5"><button type="button" onClick={() => setView('requests')} aria-pressed={view === 'requests'} className={`rounded-lg border px-3 py-2 text-[9px] font-bold uppercase ${view === 'requests' ? 'border-brand-primary/40 bg-brand-primary/10 text-brand-primary' : 'border-brand-border/50 bg-brand-surface text-brand-text-muted'}`}>Request log</button><button type="button" onClick={() => setView('pages')} aria-pressed={view === 'pages'} className={`rounded-lg border px-3 py-2 text-[9px] font-bold uppercase ${view === 'pages' ? 'border-brand-primary/40 bg-brand-primary/10 text-brand-primary' : 'border-brand-border/50 bg-brand-surface text-brand-text-muted'}`}>Page coverage · {observedPageCount}/{PAGE_REGISTRY.length}</button></div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center"><div className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-brand-text-muted" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Filter method, path, page, error…" className="w-full rounded-lg border border-brand-border/40 bg-brand-surface/70 py-2 pl-8 pr-3 text-[10px] outline-none placeholder:text-brand-text-muted focus:border-brand-primary/40" /></div><div className="flex shrink-0 flex-wrap items-center gap-1.5"><button type="button" onClick={retry} disabled={retrying} className="flex items-center gap-1.5 rounded-lg border border-brand-border/50 bg-brand-surface px-3 py-2 text-[9px] font-bold uppercase text-brand-text-muted hover:text-white disabled:opacity-50"><RefreshCw className={`h-3 w-3 ${retrying ? 'animate-spin' : ''}`} />{retrying ? 'Probing' : 'Probe backend'}</button><button type="button" onClick={copyReport} className="flex items-center gap-1.5 rounded-lg border border-brand-border/50 bg-brand-surface px-3 py-2 text-[9px] font-bold uppercase text-brand-text-muted hover:text-white">{copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}{copied ? 'Copied' : 'Report'}</button><button type="button" onClick={() => { clearHttpLogs(); setSearch(''); setExpandedId(null); setRetryHealthy(null); setBannerDismissed(false); showToast('Frontend HTTP diagnostics cleared'); }} className="flex items-center gap-1.5 rounded-lg border border-brand-border/50 bg-brand-surface px-3 py-2 text-[9px] font-bold uppercase text-brand-text-muted hover:border-red-500/30 hover:text-red-400"><Trash2 className="h-3 w-3" />Clear</button></div></div>
          </section>
          <div className="flex shrink-0 items-center justify-between border-b border-brand-border/20 px-4 py-2 text-[8px] uppercase tracking-wider text-brand-text-muted"><span>{view === 'pages' ? `${observedPageCount}/${PAGE_REGISTRY.length} registered pages observed · ${logs.length} request records`  : `Showing ${filteredLogs.length}/${logs.length}${failed.length ? ` · ${failed.length} failed` : ''}${pending.length ? ` · ${pending.length} pending` : ''}`}</span>{retryHealthy === true && <span className="flex items-center gap-1 text-emerald-400"><CheckCircle2 className="h-3 w-3" />Deep-health probe passed</span>}{retryHealthy === false && <span className="flex items-center gap-1 text-red-400"><XCircle className="h-3 w-3" />Deep-health probe failed</span>}</div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {view === 'pages' ? (<div className="space-y-2">{pageEvidence.filter((entry) => !search.trim() || [entry.id, entry.page, entry.contractStatus, ...entry.endpoints].join(' ').toLowerCase().includes(search.trim().toLowerCase())).map((entry) => <section key={entry.id} className={`rounded-xl border p-3 ${entry.observed ? 'border-brand-border/30 bg-brand-surface/30' : 'border-dashed border-brand-border/40 bg-brand-surface/10'}`}><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><p className="break-words text-[10px] font-bold text-brand-text">{entry.page}</p><p className="mt-1 break-all text-[8px] text-brand-text-muted">{entry.id} · {entry.level}{entry.legacy ? ' · legacy navigation' : ''}</p></div><div className="flex flex-wrap gap-1.5 text-[8px]"><span className={`rounded px-2 py-1 ${entry.observed ? 'bg-sky-500/10 text-sky-300' : 'bg-zinc-500/10 text-zinc-400'}`}>{entry.observed ? 'OBSERVED' : 'NOT OBSERVED'}</span><span className="rounded bg-brand-elevated px-2 py-1">{entry.contractStatus}</span></div></div><div className="mt-2 flex flex-wrap gap-1.5 text-[8px]"><span className="rounded bg-brand-elevated px-2 py-1">{entry.requests} requests</span><span className={`rounded px-2 py-1 ${entry.failures ? 'bg-red-500/10 text-red-400' : 'bg-brand-elevated text-brand-text-muted'}`}>{entry.failures} failures</span>{entry.pending > 0 && <span className="rounded bg-amber-500/10 px-2 py-1 text-amber-300">{entry.pending} pending</span>}</div><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="text-[8px] text-brand-text-muted">{entry.observed ? `${entry.endpoints.length} endpoint paths · latest ${entry.latestAt ? new Date(entry.latestAt).toLocaleString() : 'unknown'} · status ${entry.latestStatus ?? 'pending/unknown'}` : 'No request recorded for this page in the current in-memory session.'}</span>{entry.observed && <button type="button" onClick={() => { setSearch(entry.id); setView('requests'); }} className="rounded-lg border border-brand-border/40 px-2.5 py-1.5 text-[8px] font-bold uppercase text-brand-primary hover:bg-brand-primary/5">Inspect requests</button>}</div>{entry.endpoints.length > 0 && <details className="mt-2"><summary className="cursor-pointer text-[8px] text-brand-text-muted">Observed endpoints</summary><ul className="mt-2 space-y-1">{entry.endpoints.map((endpoint) => <li key={endpoint} className="break-all rounded bg-black/15 px-2 py-1 text-[8px] text-brand-text-muted">{endpoint}</li>)}</ul></details>}</section>)}{pageEvidence.length === 0 && <p className="p-4 text-center text-[9px] text-brand-text-muted">No pages are registered in the current build inventory.</p>}<p className="px-1 py-2 text-[8px] text-brand-text-muted">Registry entries and contract labels describe declared frontend metadata. OBSERVED means at least one request was captured in this session; it does not certify payload completeness, endpoint correctness, or backend health. NOT OBSERVED is not a failure or success claim.</p></div>) : (filteredLogs.length === 0 ? <div className="flex min-h-48 flex-col items-center justify-center text-center"><Radio className="mb-2 h-5 w-5 text-brand-text-muted" /><p className="text-[10px] font-bold uppercase text-brand-text-muted">{logs.length ? 'No matching requests' : 'No HTTP requests captured yet'}</p><p className="mt-1 max-w-xs text-[9px] text-brand-text-muted">Use the Command Center normally to capture requests, or run the read-only backend probe above. No sample entries are generated.</p>{search && <button type="button" onClick={() => setSearch('')} className="mt-2 text-[9px] font-bold text-brand-primary hover:underline">Clear filter</button>}</div> : <div className="space-y-1.5">{filteredLogs.map((log, index) => {
              const expanded = expandedId === log.id;
              const Icon = categoryIcon(log.category);
              const key = log.id || `${log.timestamp}-${log.method}-${log.url}-${index}`;
              return <motion.div key={key} initial={false} className={`overflow-hidden rounded-xl border ${log.isFailed ? 'border-red-500/20 bg-red-500/[0.035]' : log.isPending ? 'border-amber-500/20 bg-amber-500/[0.035]' : 'border-brand-border/30 bg-brand-surface/30'}`}>
                <button type="button" aria-expanded={expanded} onClick={() => setExpandedId(expanded ? null : log.id)} className="w-full p-3 text-left hover:bg-brand-elevated/10"><div className="flex items-start justify-between gap-3"><div className="min-w-0 flex-1"><div className="mb-1.5 flex flex-wrap items-center gap-1.5"><span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[8px] font-bold text-sky-400">{log.method || 'HTTP'}</span><span className={`rounded px-1.5 py-0.5 text-[8px] font-bold ${log.isFailed ? 'bg-red-500/15 text-red-400' : log.isPending ? 'bg-amber-500/15 text-amber-400' : 'bg-emerald-500/15 text-emerald-400'}`}>{log.normalizedStatus ?? 'PENDING'}</span>{log.isFailed && <span className="flex items-center gap-1 rounded bg-brand-elevated/50 px-1.5 py-0.5 text-[7px] font-bold uppercase text-brand-text-muted"><Icon className="h-2.5 w-2.5" />{categoryLabel(log.category)}</span>}</div><p className="truncate text-[10px] font-medium">{log.pathname || 'Unknown endpoint'}</p><div className="mt-1 flex min-w-0 flex-wrap items-center gap-2 text-[8px] text-brand-text-muted"><span>{safeTime(log.timestamp)}</span><span>·</span><span>{log.page || 'unknown page'}</span>{typeof log.durationMs === 'number' && <><span>·</span><span>{log.durationMs} ms</span></>}</div></div><div className="flex shrink-0 items-center gap-2">{log.isFailed ? <XCircle className="h-3.5 w-3.5 text-red-400" /> : log.isPending ? <Clock3 className="h-3.5 w-3.5 animate-pulse text-amber-400" /> : <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}<ChevronDown className={`h-3.5 w-3.5 text-brand-text-muted transition-transform ${expanded ? 'rotate-180' : ''}`} /></div></div></button>
                <AnimatePresence initial={false}>{expanded && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="border-t border-brand-border/20"><div className="space-y-2.5 p-3"><div><p className="mb-1 text-[7px] font-bold uppercase tracking-wider text-brand-text-muted">Path (query string excluded)</p><code className="block break-all rounded-lg bg-black/20 p-2 text-[9px] text-brand-primary">{log.pathname || 'Unknown'}</code></div><div className="grid grid-cols-2 gap-2"><div className="rounded-lg border border-brand-border/20 bg-black/10 p-2"><p className="text-[7px] uppercase text-brand-text-muted">HTTP status</p><p className={`mt-1 text-[9px] font-bold ${log.isFailed ? 'text-red-400' : log.isPending ? 'text-amber-400' : 'text-emerald-400'}`}>{log.normalizedStatus ?? 'Pending'}</p></div><div className="rounded-lg border border-brand-border/20 bg-black/10 p-2"><p className="text-[7px] uppercase text-brand-text-muted">Classification</p><p className="mt-1 text-[9px] font-bold">{log.isFailed ? categoryLabel(log.category) : statusLabel(log.normalizedStatus)}</p></div><div className="rounded-lg border border-brand-border/20 bg-black/10 p-2"><p className="text-[7px] uppercase text-brand-text-muted">Duration</p><p className="mt-1 text-[9px] font-bold">{typeof log.durationMs === 'number' ? `${log.durationMs} ms` : 'Pending/unknown'}</p></div><div className="rounded-lg border border-brand-border/20 bg-black/10 p-2"><p className="text-[7px] uppercase text-brand-text-muted">Content type</p><p className="mt-1 break-all text-[9px] font-bold">{log.contentType || 'Unknown'}</p></div></div>{log.normalizedError && <div><p className="mb-1 text-[7px] font-bold uppercase tracking-wider text-red-400">Error</p><p className="break-words rounded-lg border border-red-500/10 bg-red-500/[0.035] p-2 text-[9px] leading-relaxed text-red-300">{log.normalizedError}</p></div>}{log.correlationId && <div><p className="mb-1 text-[7px] font-bold uppercase tracking-wider text-brand-text-muted">Correlation ID</p><code className="block break-all rounded-lg bg-black/20 p-2 text-[9px]">{log.correlationId}</code></div>}<div><p className="mb-1 text-[7px] font-bold uppercase tracking-wider text-brand-text-muted">Timestamp</p><code className="block break-all rounded-lg bg-black/20 p-2 text-[9px]">{log.timestamp || 'Unknown'}</code></div><p className="text-[8px] text-brand-text-muted">Response bodies, request bodies, cookies, and credentials are intentionally not stored in this diagnostic log.</p></div></motion.div>}</AnimatePresence>
              </motion.div>;
            })}</div>)}
          </div>
          <footer className="shrink-0 border-t border-brand-border/30 bg-brand-elevated/5 px-4 py-2.5"><div className="flex items-center justify-between gap-3 text-[8px] text-brand-text-muted"><div className="flex min-w-0 items-center gap-2"><Radio className="h-3 w-3 shrink-0" /><span className="truncate">Frontend request telemetry only; this does not replace backend logs or prove every endpoint is healthy.</span></div><button type="button" onClick={() => { setSearch(''); setExpandedId(null); }} className="shrink-0 text-brand-text-muted hover:text-white">Reset view</button></div></footer>
        </motion.aside>
      </>}
    </AnimatePresence>
  </div>;
}
