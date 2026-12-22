import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, CircleAlert, FlaskConical, RefreshCw, ShieldCheck } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { SystemTestingAdvisoryPanel } from '../../components/system/SystemTestingAdvisoryPanel';
import { useStore } from '../../store/useStore';
import { normalizeGatewaySession } from '../../lib/sessionContract';
import { getKCPGRestBase } from '../../lib/kcpgEndpoint';

type Snapshot = {
  health?: any;
  integrations?: any;
  catalog?: any;
  runs?: any;
  evidence?: any;
  diagnostics?: any;
  probes?: any;
  readiness?: any;
  schedules?: any;
  worker?: any;
  queuedRun?: any;
};
type LoadState = 'loading' | 'ready' | 'unavailable';

function humanizeTestName(value: unknown): string {
  return String(value ?? 'Unnamed test').replace(/[._:/-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b\w/g, (letter) => letter.toUpperCase());
}


function StatusPill({ status }: { status: string }) {
  const normalized = String(status || 'unknown').toLowerCase();
  const styles: Record<string, string> = {
    passed: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
    succeeded: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
    failed: 'border-rose-400/20 bg-rose-400/10 text-rose-300',
    dead_letter: 'border-rose-400/20 bg-rose-400/10 text-rose-300',
    running: 'border-cyan-400/20 bg-cyan-400/10 text-cyan-200',
    pending: 'border-amber-400/20 bg-amber-400/10 text-amber-200',
    retry_due: 'border-amber-400/20 bg-amber-400/10 text-amber-200',
    blocked: 'border-orange-400/20 bg-orange-400/10 text-orange-200',
    cancelled: 'border-white/10 bg-white/[0.04] text-slate-400',
    insufficient_evidence: 'border-orange-400/20 bg-orange-400/10 text-orange-200',
    not_tested: 'border-white/10 bg-white/[0.04] text-slate-400',
    uncertain: 'border-orange-400/20 bg-orange-400/10 text-orange-200',
  };
  return <span className={`inline-flex rounded-full border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${styles[normalized] || styles.not_tested}`}>{humanizeTestName(normalized)}</span>;
}

function runIdentifier(run: any): string {
  return String(run?.run_id || run?.run?.run_id || '');
}

function formatTimestamp(value: any): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

function safeJson(value: unknown): string {
  const scrub = (input: any): any => {
    if (Array.isArray(input)) return input.map(scrub);
    if (!input || typeof input !== 'object') return input;
    return Object.fromEntries(Object.entries(input).map(([key, child]) => [
      key,
      /secret|token|password|authorization|credential|private.?key/i.test(key) ? '[redacted]' : scrub(child),
    ]));
  };
  return JSON.stringify(scrub(value), null, 2);
}

function summarize(value: any): string {
  if (value === null || value === undefined) return 'No response recorded';
  if (typeof value === 'string') return value;
  if (typeof value.status === 'string') return value.status;
  if (typeof value.state === 'string') return value.state;
  return 'Response received';
}

function StatePill({ state }: { state: 'ready' | 'unavailable' | 'loading' | 'blocked' }) {
  const styles = {
    ready: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
    unavailable: 'border-amber-400/20 bg-amber-400/10 text-amber-300',
    loading: 'border-white/10 bg-white/[0.04] text-slate-400',
    blocked: 'border-rose-400/20 bg-rose-400/10 text-rose-300',
  };
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider ${styles[state]}`}>{state}</span>;
}

export function SystemTestingEnginePage() {
  const [snapshot, setSnapshot] = useState<Snapshot>({});
  const [states, setStates] = useState<Record<string, LoadState>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<'diagnostics' | 'probes' | 'run' | null>(null);
  const [lastRefresh, setLastRefresh] = useState<string | null>(null);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [selectedRunEvidence, setSelectedRunEvidence] = useState<any[]>([]);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const [bridgeBusy, setBridgeBusy] = useState(false);
  const [bridgeResult, setBridgeResult] = useState<{ status: 'passed' | 'failed'; checkedAt: string; protocol?: string; toolCount?: number; detail: string } | null>(null);

  const load = useCallback(async () => {
    const resources = [
      ['health', '/system-testing/health'],
      ['integrations', '/system-testing/integrations'],
      ['catalog', '/system-testing/catalog'],
      ['runs', '/system-testing/runs?limit=20'],
      ['evidence', '/system-testing/evidence?limit=20'],
      ['readiness', '/system-testing/readiness'],
      ['schedules', '/system-testing/schedules'],
      ['worker', '/system-testing/worker'],
    ] as const;
    setStates((current) => Object.fromEntries(resources.map(([key]) => [key, 'loading' as LoadState])));
    setErrors({});
    const results = await Promise.all(resources.map(async ([key, endpoint]) => {
      try {
        const value = await api.request(endpoint);
        setSnapshot((current) => ({ ...current, [key]: value }));
        setStates((current) => ({ ...current, [key]: 'ready' }));
        return { key, ok: true };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Request failed';
        setErrors((current) => ({ ...current, [key]: message }));
        setStates((current) => ({ ...current, [key]: 'unavailable' }));
        return { key, ok: false };
      }
    }));
    setLastRefresh(new Date().toISOString());
    return results;
  }, []);

  useEffect(() => { void load(); }, [load]);

  const runHistory = useMemo(
    () => (Array.isArray(snapshot.runs?.runs) ? snapshot.runs.runs : []),
    [snapshot.runs],
  );
  const selectedRun = useMemo(() => {
    const fromHistory = runHistory.find((run: any) => runIdentifier(run) === selectedRunId);
    if (fromHistory) return fromHistory;
    const queued = snapshot.queuedRun?.run || snapshot.queuedRun;
    if (selectedRunId && runIdentifier(queued) === selectedRunId) return queued;
    return runHistory[0] || queued || null;
  }, [runHistory, selectedRunId, snapshot.queuedRun]);
  const activeRunId = runIdentifier(selectedRun);

  const selectRun = useCallback(async (runId: string) => {
    setSelectedRunId(runId);
    setEvidenceError(null);
    try {
      const response = await api.request(`/system-testing/evidence?run_id=${encodeURIComponent(runId)}&limit=1000`);
      setSelectedRunEvidence(Array.isArray(response?.evidence) ? response.evidence : []);
    } catch (error) {
      setSelectedRunEvidence([]);
      setEvidenceError(error instanceof Error ? error.message : 'Could not load run evidence');
    }
  }, []);

  useEffect(() => {
    if (activeRunId && activeRunId !== selectedRunId) void selectRun(activeRunId);
  }, [activeRunId, selectedRunId, selectRun]);

  const testResults = useMemo(() => selectedRunEvidence
    .filter((record: any) => record?.event_type === 'test_result' && record?.payload?.test_id)
    .map((record: any) => ({ ...record.payload, evidence_id: record.evidence_id, record_hash: record.record_hash }))
    .reduce((latest: any[], result: any) => {
      const index = latest.findIndex((item) => item.test_id === result.test_id);
      if (index >= 0) latest[index] = result;
      else latest.push(result);
      return latest;
    }, []), [selectedRunEvidence]);
  const resultCounts = useMemo(() => testResults.reduce((counts: Record<string, number>, result: any) => {
    const key = String(result.status || 'unknown').toLowerCase();
    counts[key] = (counts[key] || 0) + 1;
    return counts;
  }, {}), [testResults]);
  const requestedTests = Array.isArray(selectedRun?.request?.test_ids)
    ? selectedRun.request.test_ids.length
    : (Array.isArray(snapshot.queuedRun?.selected_tests) && runIdentifier(snapshot.queuedRun) === activeRunId
      ? snapshot.queuedRun.selected_tests.length : 0);
  const completedTests = testResults.length;
  const progressPercent = requestedTests > 0 ? Math.min(100, Math.round((completedTests / requestedTests) * 100)) : 0;

  const runSafeAction = async (kind: 'diagnostics' | 'probes') => {
    setBusy(kind);
    try {
      const endpoint = kind === 'diagnostics'
        ? '/system-testing/diagnostics'
        : '/system-testing/integrations/probe';
      const result = await api.request(endpoint, { method: 'POST', body: JSON.stringify({}) });
      setSnapshot((current) => ({ ...current, [kind]: result }));
      setErrors((current) => {
        const next = { ...current };
        delete next[kind];
        return next;
      });
      await load();
    } catch (error) {
      setErrors((current) => ({
        ...current,
        [kind]: error instanceof Error ? error.message : 'Request failed',
      }));
    } finally {
      setBusy(null);
    }
  };

  const verifyMcpBridge = async () => {
    setBridgeBusy(true);
    setBridgeResult(null);
    try {
      // Refresh the authoritative session immediately before the check. The
      // bridge receives only the browser's existing secure session cookie.
      const session = normalizeGatewaySession(await api.getSession());
      const state = useStore.getState();
      const allowedRole = session.role === 'owner';
      const hasControlRead = session.scopes.includes('*') || session.scopes.includes('control.read');
      const precheckFailures: string[] = [];
      if (session.status !== 'active') precheckFailures.push(`session_not_active:${session.status}`);
      if (!allowedRole) precheckFailures.push(`owner_role_required:${session.role || 'missing'}`);
      if (!hasControlRead) precheckFailures.push('control_read_scope_missing');
      if (!session.workspaceId) precheckFailures.push('session_workspace_missing');
      else if (session.workspaceId !== state.workspaceId) precheckFailures.push('selected_workspace_mismatch');
      if (session.workspaceId === 'platform') precheckFailures.push('platform_workspace_not_allowed');
      if (precheckFailures.length) {
        throw new Error(`MCP verification blocked before Gateway request: ${precheckFailures.join(', ')}`);
      }

      const endpoint = getKCPGRestBase().replace(/\/+$/, '') + '/system-testing/mcp';
      const call = async (id: number, method: string, params?: Record<string, unknown>) => {
        const response = await fetch(endpoint, {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id, method, ...(params ? { params } : {}) }),
        });
        let payload: any = null;
        try { payload = await response.json(); } catch { /* contract error below */ }
        if (!response.ok || !payload || payload.jsonrpc !== '2.0' || payload.error) {
          const code = payload?.error?.code;
          const message = typeof payload?.error?.message === 'string' ? payload.error.message : '';
          throw new Error(message || (code ? 'MCP request rejected (' + code + ')' : 'Gateway returned HTTP ' + response.status));
        }
        return payload.result;
      };

      const initialized = await call(1, 'initialize', {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'kdo-command-center-verifier', version: '1.0.0' },
      });
      const listed = await call(2, 'tools/list');
      const tools = Array.isArray(listed?.tools) ? listed.tools : [];
      if (!tools.some((tool: any) => tool?.name === 'kdo_testing_health')) {
        throw new Error('The bridge responded, but the read-only KDO health tool was not advertised.');
      }
      const health = await call(3, 'tools/call', { name: 'kdo_testing_health', arguments: {} });
      if (health?.isError === true) throw new Error('The bridge connected, but the KDO health tool returned an error.');
      setBridgeResult({
        status: 'passed',
        checkedAt: new Date().toISOString(),
        protocol: String(initialized?.protocolVersion || 'negotiated'),
        toolCount: tools.length,
        detail: 'Initialize, read-only tool discovery and the KDO health tool all returned successfully.',
      });
    } catch (error) {
      setBridgeResult({ status: 'failed', checkedAt: new Date().toISOString(), detail: error instanceof Error ? error.message.slice(0, 240) : 'The read-only MCP verification failed.' });
    } finally {
      setBridgeBusy(false);
    }
  };

  const enqueueWholeKdoRun = async () => {
    setBusy('run');
    setErrors((current) => { const next = { ...current }; delete next.run; return next; });
    try {
      const result = await api.request('/system-testing/runs', {
        method: 'POST',
        body: JSON.stringify({ suite: 'whole_kdo', mode: 'read_only' }),
      });
      setSnapshot((current) => ({ ...current, queuedRun: result }));
      const newRunId = runIdentifier(result);
      if (newRunId) setSelectedRunId(newRunId);
      await load();
      if (newRunId) await selectRun(newRunId);
    } catch (error) {
      setErrors((current) => ({ ...current, run: error instanceof Error ? error.message : 'Run request failed' }));
    } finally {
      setBusy(null);
    }
  };

  const health = snapshot.health;
  const storage = health?.storage || snapshot.diagnostics?.checks?.find?.((item: any) => item.check === 'storage_posture')?.details;
  const counts = useMemo(() => ({
    runs: Array.isArray(snapshot.runs?.runs) ? snapshot.runs.runs.length : Number(snapshot.runs?.count || 0),
    evidence: Array.isArray(snapshot.evidence?.evidence) ? snapshot.evidence.evidence.length : Number(snapshot.evidence?.count || 0),
    integrations: Array.isArray(snapshot.integrations?.targets) ? snapshot.integrations.targets.length : Number(snapshot.integrations?.count || 0),
  }), [snapshot]);

  const cards = [
    { key: 'health', label: 'Engine health', value: summarize(health) },
    { key: 'integrations', label: 'Configured targets', value: states.integrations === 'ready' ? String(counts.integrations) : 'Not available' },
    { key: 'runs', label: 'Recorded runs', value: states.runs === 'ready' ? String(counts.runs) : 'Not available' },
    { key: 'evidence', label: 'Evidence records', value: states.evidence === 'ready' ? String(counts.evidence) : 'Not available' },
  ] as const;

  return <PageContainer>
    <div className="space-y-5">
      <header className="rounded-3xl border border-cyan-400/15 bg-gradient-to-br from-cyan-400/[0.08] via-transparent to-violet-400/[0.05] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.22em] text-cyan-300"><FlaskConical className="h-4 w-4" /> KDO / OPERATIONS / SYSTEM ASSURANCE</div>
            <h1 className="text-2xl font-semibold text-white sm:text-3xl">System Testing Engine</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Live operator console for the independent testing engine. It observes readiness, scheduler and worker state, run history and evidence. Operators can enqueue a bounded read-only whole-KDO run; execution remains with the durable backend worker.</p>
          </div>
          <button type="button" onClick={() => void load()} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-200 hover:bg-white/[0.08]"><RefreshCw className="h-3.5 w-3.5" /> Refresh status</button>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map((card) => <article key={card.key} className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
          <div className="text-[9px] font-mono uppercase tracking-[.16em] text-slate-500">{card.label}</div>
          <div className="mt-2 break-words text-lg font-semibold text-white">{card.value}</div>
          <div className="mt-2"><StatePill state={states[card.key] || 'loading'} /></div>
        </article>)}
      </section>

      <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.035] p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div className="min-w-0">
            <div className="text-[10px] font-mono uppercase tracking-[.18em] text-amber-300">Execution boundary</div>
            <p className="mt-1 text-xs leading-5 text-slate-400">Execution, recovery, cancellation and certification remain unavailable from this page. Whole-KDO requests are limited to read-only mode and require an authenticated operator with write scope. The backend enforces durable-storage readiness and worker admission; no arbitrary test IDs or target URLs are accepted.</p>
            <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-mono text-slate-500">
              <span>Storage: {storage?.mode || storage?.status || 'not yet verified'}</span>
              <span>Queue: {storage?.queue_execution_enabled === true ? 'enabled by backend' : 'not enabled / unknown'}</span>
              <span>Certification: {storage?.certification_enabled === true ? 'enabled by backend' : 'not enabled / unknown'}</span>
            </div>
          </div>
        </div>
      </section>

      <SystemTestingAdvisoryPanel />

      <section className="rounded-2xl border border-violet-400/20 bg-violet-400/[0.035] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white">Authenticated MCP bridge verification</div>
            <p className="mt-1 text-xs leading-5 text-slate-400">Uses this Command Center session to verify the KCPG-to-KDO bridge. The check is restricted to initialize, tools/list and the read-only KDO health tool. No credentials are displayed or stored, and no test is enqueued.</p>
            <div className="mt-2 text-[10px] font-mono text-slate-500">Requires an active owner session, control.read and the selected workspace.</div>
          </div>
          <button type="button" onClick={() => void verifyMcpBridge()} disabled={bridgeBusy} className="shrink-0 rounded-xl border border-violet-300/25 bg-violet-300/10 px-4 py-2.5 text-xs font-semibold text-violet-100 disabled:cursor-not-allowed disabled:opacity-50">{bridgeBusy ? 'Verifying…' : 'Verify MCP connection'}</button>
        </div>
        {bridgeResult && <div className={'mt-3 rounded-xl border p-3 ' + (bridgeResult.status === 'passed' ? 'border-emerald-400/20 bg-emerald-400/[0.04]' : 'border-amber-400/20 bg-amber-400/[0.04]')}>
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-200">Verification {bridgeResult.status === 'passed' ? 'passed' : 'not passed'}</span><span className="text-[10px] text-slate-500">{formatTimestamp(bridgeResult.checkedAt)}</span></div>
          <p className="mt-2 text-xs leading-5 text-slate-300">{bridgeResult.detail}</p>
          {bridgeResult.status === 'passed' && <div className="mt-2 flex flex-wrap gap-3 text-[10px] font-mono text-slate-400"><span>Protocol: {bridgeResult.protocol}</span><span>Read-only tools exposed: {bridgeResult.toolCount}</span></div>}
        </div>}
      </section>

      <section className="rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.035] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white">Whole-KDO system run</div>
            <p className="mt-1 text-xs leading-5 text-slate-400">Enqueues the complete registered suite in read-only mode. The in-process durable worker performs execution and persists run evidence. Operator role and control.write scope are required.</p>
            <div className="mt-2 text-[10px] font-mono text-slate-500">Readiness: {summarize(snapshot.readiness)} · Worker: {summarize(snapshot.worker)}</div>
          </div>
          <button type="button" onClick={() => void enqueueWholeKdoRun()} disabled={busy !== null} className="shrink-0 rounded-xl border border-cyan-300/25 bg-cyan-300/10 px-4 py-2.5 text-xs font-semibold text-cyan-100 disabled:cursor-not-allowed disabled:opacity-50">{busy === 'run' ? 'Enqueueing…' : 'Run Whole KDO'}</button>
        </div>
        {errors.run && <p className="mt-3 text-xs text-amber-300">{errors.run}</p>}
        {snapshot.queuedRun && <div className="mt-3 rounded-xl border border-cyan-300/15 bg-black/15 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-medium text-slate-200">Submission response</span><StatusPill status={snapshot.queuedRun?.run?.status || snapshot.queuedRun?.status || 'accepted'} /></div><div className="mt-2 text-[10px] text-slate-400">{runIdentifier(snapshot.queuedRun) ? 'Run reference recorded' : 'Run reference not returned'}</div>{runIdentifier(snapshot.queuedRun) && <details className="mt-1"><summary className="cursor-pointer text-[9px] text-slate-500">View technical reference</summary><code className="block break-all text-[9px] text-slate-400">{runIdentifier(snapshot.queuedRun)}</code></details>}<details className="mt-2"><summary className="cursor-pointer text-[10px] text-slate-500">Technical response</summary><pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words text-[10px] leading-5 text-slate-500">{safeJson(snapshot.queuedRun)}</pre></details></div>}
      </section>

      <section className="grid gap-3 xl:grid-cols-[1.1fr_.9fr]">
        <article className="rounded-2xl border border-cyan-400/15 bg-white/[0.025] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[.16em] text-cyan-300">Selected execution</div>
              <h2 className="mt-1 text-lg font-semibold text-white">Run monitor</h2>
            </div>
            {selectedRun ? <StatusPill status={selectedRun.status || selectedRun.run_status || 'unknown'} /> : <StatusPill status="not_tested" />}
          </div>
          {selectedRun ? <>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
              <div className="rounded-xl bg-black/20 p-3"><div className="text-[9px] uppercase text-slate-500">Run reference</div><div className="mt-1 text-slate-200">{activeRunId ? 'Recorded · technical reference available' : 'Not supplied'}</div><details className="mt-1"><summary className="cursor-pointer text-[9px] text-slate-500">View technical reference</summary><code className="mt-1 block break-all text-[9px] text-slate-400">{activeRunId}</code></details></div>
              <div className="rounded-xl bg-black/20 p-3"><div className="text-[9px] uppercase text-slate-500">Mode</div><div className="mt-1 text-slate-200">{selectedRun.mode || '—'}</div></div>
              <div className="rounded-xl bg-black/20 p-3"><div className="text-[9px] uppercase text-slate-500">Created</div><div className="mt-1 text-slate-200">{formatTimestamp(selectedRun.created_at)}</div></div>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300">Evidence-backed test progress</span>
              <span className="font-mono text-slate-400">{requestedTests ? `${completedTests} / ${requestedTests}` : `${completedTests} results`}</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-300 transition-all" style={{ width: requestedTests ? `${progressPercent}%` : '0%' }} /></div>
            <div className="mt-3 flex flex-wrap gap-2">
              {Object.entries(resultCounts).map(([status, count]) => <div key={status} className="flex items-center gap-2 rounded-lg bg-black/20 px-2.5 py-1.5"><StatusPill status={status} /><span className="text-xs tabular-nums text-slate-300">{String(count)}</span></div>)}
              {completedTests === 0 && <span className="text-xs text-slate-500">No per-test result evidence recorded yet.</span>}
            </div>
          </> : <p className="mt-4 text-xs text-slate-500">No run has been recorded in this workspace yet.</p>}
          {evidenceError && <p className="mt-3 text-xs text-amber-300">{evidenceError}</p>}
        </article>

        <article className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
          <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-semibold text-white">Recent run history</h2><span className="text-[10px] text-slate-500">{runHistory.length} recorded runs</span></div>
          <div className="mt-3 space-y-2">
            {runHistory.length ? runHistory.map((run: any) => {
              const id = runIdentifier(run);
              const selected = id === activeRunId;
              return <button key={id} type="button" onClick={() => void selectRun(id)} className={`w-full rounded-xl border p-3 text-left transition ${selected ? 'border-cyan-300/30 bg-cyan-300/[0.07]' : 'border-white/[0.07] bg-black/10 hover:bg-white/[0.04]'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[10px] text-slate-300">System test run · {formatTimestamp(run.created_at)}</span><StatusPill status={run.status || 'unknown'} /></div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-500"><span>{run.mode || 'mode unavailable'}</span><span>{formatTimestamp(run.created_at)}</span><span>Attempt {run.attempts ?? '—'} / {run.max_attempts ?? '—'}</span></div>
              </button>;
            }) : <p className="rounded-xl bg-black/10 p-3 text-xs text-slate-500">No run history returned by the backend.</p>}
          </div>
        </article>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm font-semibold text-white">Test-by-test evidence</h2><p className="mt-1 text-xs text-slate-500">Only persisted test_result evidence is counted. Queue state alone never implies a test passed.</p></div><span className="text-[10px] font-mono text-slate-500">{testResults.length} outcomes</span></div>
        {testResults.length ? <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-xs"><thead className="text-[9px] uppercase tracking-wider text-slate-500"><tr><th className="px-3 py-2">Test</th><th className="px-3 py-2">Category</th><th className="px-3 py-2">Outcome</th><th className="px-3 py-2">Duration</th><th className="px-3 py-2">Evidence</th></tr></thead><tbody>{testResults.map((result: any) => <tr key={result.test_id} className="border-t border-white/[.06]"><td className="px-3 py-3"><div className="font-medium text-slate-200">{humanizeTestName(result.test_id)}</div><div className="mt-1 text-[10px] text-slate-500">{result.detail || 'No detail recorded'}</div></td><td className="px-3 py-3 text-slate-400">{result.category || '—'}</td><td className="px-3 py-3"><StatusPill status={result.status || 'unknown'} /></td><td className="px-3 py-3 font-mono text-slate-400">{result.duration_ms != null ? `${result.duration_ms} ms` : '—'}</td><td className="px-3 py-3 text-slate-500">{result.evidence_id ? 'Evidence recorded' : 'Not supplied'}{result.evidence_id && <details className="mt-1"><summary className="cursor-pointer text-[9px]">Technical reference</summary><code className="block break-all text-[9px]">{result.evidence_id}</code></details>}</td></tr>)}</tbody></table></div> : <div className="mt-3 rounded-xl border border-dashed border-white/10 p-5 text-center text-xs text-slate-500">{selectedRun ? 'No test_result events have been persisted for this run yet. The run may still be pending or running.' : 'Select a run to inspect its evidence.'}</div>}
        <details className="mt-4 rounded-xl border border-white/[.07] bg-black/10 p-3"><summary className="cursor-pointer text-xs font-medium text-slate-400">Technical details (raw evidence)</summary><pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words text-[10px] leading-5 text-slate-500">{safeJson(selectedRunEvidence)}</pre></details>
      </section>

      <section className="grid gap-3 lg:grid-cols-2">
        <article className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white"><Activity className="h-4 w-4 text-cyan-300" /> Engine diagnostics</div>
          <p className="mt-2 text-xs leading-5 text-slate-500">Runs the engine's bounded local diagnostics. This is a read-only observation and does not execute the test queue.</p>
          <button type="button" onClick={() => void runSafeAction('diagnostics')} disabled={busy !== null} className="mt-4 rounded-xl border border-cyan-400/20 bg-cyan-400/[0.07] px-3 py-2 text-xs text-cyan-200 disabled:opacity-50">{busy === 'diagnostics' ? 'Checking…' : 'Run diagnostics'}</button>
          {errors.diagnostics && <p className="mt-3 text-xs text-amber-300">{errors.diagnostics}</p>}
          {snapshot.diagnostics && <details className="mt-3"><summary className="cursor-pointer text-xs text-slate-400">Technical details</summary><pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/[0.07] bg-black/20 p-3 text-[10px] leading-5 text-slate-400">{safeJson(snapshot.diagnostics)}</pre></details>}
        </article>
        <article className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white"><CheckCircle2 className="h-4 w-4 text-emerald-300" /> Subsystem integration probes</div>
          <p className="mt-2 text-xs leading-5 text-slate-500">Contacts only the backend-configured allowlisted HTTPS targets using bounded GET/HEAD requests. No user-provided target or arbitrary URL is accepted.</p>
          <button type="button" onClick={() => void runSafeAction('probes')} disabled={busy !== null} className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-2 text-xs text-emerald-200 disabled:opacity-50">{busy === 'probes' ? 'Probing…' : 'Probe configured subsystems'}</button>
          {errors.probes && <p className="mt-3 text-xs text-amber-300">{errors.probes}</p>}
          {snapshot.probes && <details className="mt-3"><summary className="cursor-pointer text-xs text-slate-400">Technical details</summary><pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/[0.07] bg-black/20 p-3 text-[10px] leading-5 text-slate-400">{safeJson(snapshot.probes)}</pre></details>}
        </article>
      </section>

      <section className="grid gap-3 lg:grid-cols-2">
        {(['health', 'readiness', 'worker', 'schedules', 'integrations', 'catalog', 'runs', 'evidence'] as const).map((key) => <article key={key} className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-[.14em] text-slate-300">{key}</h2>
            <StatePill state={states[key] || 'loading'} />
          </div>
          {errors[key] ? <div className="flex items-start gap-2 text-xs text-amber-300"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{errors[key]}</div> : <details><summary className="cursor-pointer text-xs text-slate-400">View technical details</summary><pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/[.07] bg-black/20 p-3 text-[10px] leading-5 text-slate-400">{safeJson(snapshot[key])}</pre></details>}
        </article>)}
      </section>
      <footer className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-600">
        <span>{lastRefresh ? `Last refreshed ${new Date(lastRefresh).toLocaleString()}` : 'No refresh completed'}</span>
        <span className="inline-flex items-center gap-1"><CircleAlert className="h-3 w-3" /> Unavailable is not a pass</span>
      </footer>
    </div>
  </PageContainer>;
}
