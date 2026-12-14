import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, CircleAlert, FlaskConical, RefreshCw, ShieldCheck } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { api } from '../../lib/apiClient';
import { SystemTestingAdvisoryPanel } from '../../components/system/SystemTestingAdvisoryPanel';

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


function HumanSummary({ value }: { value: any }) {
  if (value == null) return <p className="text-xs text-slate-500">No records yet.</p>;
  if (Array.isArray(value)) return value.length ? <div className="space-y-2">{value.map((item, i) => <div key={item?.run_id || item?.evidence_id || item?.test_id || i} className="rounded-lg border border-white/10 bg-black/10 p-3"><HumanSummary value={item} /></div>)}</div> : <p className="text-xs text-slate-500">No records yet.</p>;
  if (typeof value !== 'object') return <span className="break-words text-xs text-slate-300">{String(value)}</span>;
  return <div className="grid gap-2 sm:grid-cols-2">{Object.entries(value).filter(([k]) => !/token|secret|password|authorization|credential|private.?key|idempotency_key|actor_id|tenant_id|workspace_id/i.test(k)).map(([k,v]) => <div key={k} className="min-w-0 rounded-lg bg-white/[0.025] p-2"><div className="text-[9px] uppercase tracking-widest text-slate-500">{k.replaceAll('_',' ')}</div><div className="mt-1">{k === 'status' ? <span className="text-xs font-semibold uppercase text-cyan-200">{String(v)}</span> : v == null ? <span className="text-xs text-slate-500">—</span> : typeof v === 'object' ? <div className="mt-1"><HumanSummary value={v} /></div> : <span className="break-words text-xs text-slate-200">{String(v)}</span>}</div></div>)}</div>;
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

  const enqueueWholeKdoRun = async () => {
    setBusy('run');
    setErrors((current) => { const next = { ...current }; delete next.run; return next; });
    try {
      const result = await api.request('/system-testing/runs', {
        method: 'POST',
        body: JSON.stringify({ suite: 'whole_kdo', mode: 'read_only' }),
      });
      setSnapshot((current) => ({ ...current, queuedRun: result }));
      await load();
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
        {snapshot.queuedRun && <pre className="mt-3 max-h-48 overflow-auto rounded-xl border border-white/[0.07] bg-black/20 p-3 text-[10px] leading-5 text-slate-300">{safeJson(snapshot.queuedRun)}</pre>}
      </section>

      <section className="grid gap-3 lg:grid-cols-2">
        <article className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white"><Activity className="h-4 w-4 text-cyan-300" /> Engine diagnostics</div>
          <p className="mt-2 text-xs leading-5 text-slate-500">Runs the engine's bounded local diagnostics. This is a read-only observation and does not execute the test queue.</p>
          <button type="button" onClick={() => void runSafeAction('diagnostics')} disabled={busy !== null} className="mt-4 rounded-xl border border-cyan-400/20 bg-cyan-400/[0.07] px-3 py-2 text-xs text-cyan-200 disabled:opacity-50">{busy === 'diagnostics' ? 'Checking…' : 'Run diagnostics'}</button>
          {errors.diagnostics && <p className="mt-3 text-xs text-amber-300">{errors.diagnostics}</p>}
          {snapshot.diagnostics && <pre className="mt-3 max-h-72 overflow-auto rounded-xl border border-white/[0.07] bg-black/20 p-3 text-[10px] leading-5 text-slate-400"><HumanSummary value={snapshot.diagnostics} /></pre>}
        </article>
        <article className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white"><CheckCircle2 className="h-4 w-4 text-emerald-300" /> Subsystem integration probes</div>
          <p className="mt-2 text-xs leading-5 text-slate-500">Contacts only the backend-configured allowlisted HTTPS targets using bounded GET/HEAD requests. No user-provided target or arbitrary URL is accepted.</p>
          <button type="button" onClick={() => void runSafeAction('probes')} disabled={busy !== null} className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-2 text-xs text-emerald-200 disabled:opacity-50">{busy === 'probes' ? 'Probing…' : 'Probe configured subsystems'}</button>
          {errors.probes && <p className="mt-3 text-xs text-amber-300">{errors.probes}</p>}
          {snapshot.probes && <pre className="mt-3 max-h-72 overflow-auto rounded-xl border border-white/[0.07] bg-black/20 p-3 text-[10px] leading-5 text-slate-400"><HumanSummary value={snapshot.probes} /></pre>}
        </article>
      </section>

      <section className="grid gap-3 lg:grid-cols-2">
        {(['health', 'readiness', 'worker', 'schedules', 'integrations', 'catalog', 'runs', 'evidence'] as const).map((key) => <article key={key} className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-[.14em] text-slate-300">{key}</h2>
            <StatePill state={states[key] || 'loading'} />
          </div>
          {errors[key] ? <div className="flex items-start gap-2 text-xs text-amber-300"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{errors[key]}</div> : <pre className="max-h-64 overflow-auto rounded-xl border border-white/[.07] bg-black/20 p-3 text-[10px] leading-5 text-slate-400"><HumanSummary value={snapshot[key]} /></pre>}
        </article>)}
      </section>
      <footer className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-600">
        <span>{lastRefresh ? `Last refreshed ${new Date(lastRefresh).toLocaleString()}` : 'No refresh completed'}</span>
        <span className="inline-flex items-center gap-1"><CircleAlert className="h-3 w-3" /> Unavailable is not a pass</span>
      </footer>
    </div>
  </PageContainer>;
}
