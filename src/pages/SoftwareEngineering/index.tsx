import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Activity, AlertTriangle, ArrowUpRight, CheckCircle2, ChevronDown, ChevronUp, Clock3, Code2, GitBranch, Loader2, Play, RefreshCw, Settings2, ShieldCheck, Sparkles, TerminalSquare, XCircle } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { StructuredRecord } from '../../components/ui/StructuredRecord';
import { useStore } from '../../store/useStore';
import { normalizeGitHubRepoResponse, type GitHubRepoPayload } from '../GitHubConnector/repoContract';
import { DEFAULT_BASE_REF, DEFAULT_REPOSITORY_FULL_NAME, extractRepositoryBinding } from './repositoryBinding';
import { ENGINEERING_REPOSITORY_BINDING_BLOCKED_MESSAGE, ENGINEERING_REPOSITORY_BINDING_DEPENDENCY, ENGINEERING_REPOSITORY_BINDING_GATEWAY_READY } from '../../lib/engineeringGatewayContract';
import { normalizeActivityEvents, outcomeFacts, repositoryPinLabel, type WorkspaceTone } from './workspaceModel';

type AnyRecord = Record<string, any>;
type Task = AnyRecord & { task_id?: string; id?: string; objective?: string; status?: string; state?: string; revision?: number };
type EventRecord = AnyRecord & { sequence?: number; sequence_no?: number; event_type?: string; type?: string; message?: string; summary?: string; created_at?: string; timestamp?: string; payload?: AnyRecord };

const asText = (value: unknown, fallback = 'Not reported') => value === undefined || value === null || value === '' ? fallback : String(value);
const taskId = (task: Task) => String(task.task_id ?? task.id ?? '');
const stateOf = (task: Task) => String(task.status ?? task.state ?? 'unknown').toLowerCase().replaceAll('_', ' ');
const stateTone = (value: unknown) => {
  const state = String(value ?? '').toLowerCase();
  if (/complete|verified|approved|success/.test(state)) return 'border-emerald-400/20 bg-emerald-400/[.06] text-emerald-200';
  if (/fail|reject|blocked|error|quarantin/.test(state)) return 'border-rose-400/20 bg-rose-400/[.06] text-rose-200';
  if (/pending|await|review|unknown|degrad|unavailable|queued|running|progress|required/.test(state)) return 'border-amber-300/20 bg-amber-300/[.05] text-amber-100';
  return 'border-white/10 bg-white/[.03] text-slate-300';
};
const toneText: Record<WorkspaceTone, string> = { success: 'text-emerald-200', warning: 'text-amber-100', danger: 'text-rose-200', neutral: 'text-slate-300' };
const toneDot: Record<WorkspaceTone, string> = { success: 'bg-emerald-300', warning: 'bg-amber-300', danger: 'bg-rose-300', neutral: 'bg-slate-500' };

function Panel({ title, eyebrow, children, action }: { title: string; eyebrow: string; children: ReactNode; action?: ReactNode }) {
  return <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#0b111b]/80">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.06] px-4 py-3 sm:px-5">
      <div><div className="font-mono text-[9px] uppercase tracking-[.18em] text-cyan-300/70">{eyebrow}</div><h2 className="mt-1 text-sm font-semibold text-slate-100">{title}</h2></div>{action}
    </div><div className="p-4 sm:p-5">{children}</div>
  </section>;
}
function Badge({ value }: { value: unknown }) { return <span className={`inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-[10px] font-mono uppercase tracking-wide ${stateTone(value)}`}>{asText(value, 'UNKNOWN')}</span>; }
function Metric({ label, value }: { label: string; value: unknown }) { return <div className="min-w-0 rounded-xl border border-white/[.07] bg-white/[.02] p-3"><div className="font-mono text-[9px] uppercase tracking-[.15em] text-slate-500">{label}</div><div className="mt-2 break-words text-sm font-semibold text-slate-200">{asText(value)}</div></div>; }
function EmptyState({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
  return <div className="rounded-xl border border-dashed border-white/10 p-5 text-center"><div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[.03] text-slate-500">{icon}</div><p className="mt-3 text-xs text-slate-400">{title}</p><p className="mt-1 text-[10px] leading-5 text-slate-600">{detail}</p></div>;
}

export function SoftwareEngineeringPage() {
  const workspaceId = useStore(s => s.workspaceId);
  const role = useStore(s => s.operatorRole);
  const setCurrentPage = useStore(s => s.setCurrentPage);
  const [capabilities, setCapabilities] = useState<AnyRecord | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const selectedIdRef = useRef('');
  useEffect(() => { selectedIdRef.current = selectedId; }, [selectedId]);
  const [detail, setDetail] = useState<AnyRecord | null>(null);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [objective, setObjective] = useState('');
  const [criteriaText, setCriteriaText] = useState('');
  const [planText, setPlanText] = useState('');
  const [planBusy, setPlanBusy] = useState(false);
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [repositoryFullName, setRepositoryFullName] = useState(DEFAULT_REPOSITORY_FULL_NAME);
  const [baseRef, setBaseRef] = useState(DEFAULT_BASE_REF);
  const [bindValidationError, setBindValidationError] = useState<string | null>(null);
  const initializedBindingFor = useRef('');
  const repositoryQuery = useBackendQuery<GitHubRepoPayload>(['engineering', 'repositories'], () => api.getRepos(), { refetchInterval: 60_000 });
  const repositoryInventory = useMemo(() => normalizeGitHubRepoResponse(repositoryQuery.data), [repositoryQuery.data]);
  const liveRepositories = repositoryInventory.recordsAvailable && !repositoryInventory.responseFailed ? repositoryInventory.repositories : [];

  const load = useCallback(async (preserveSelection = true) => {
    setLoading(true); setError(null);
    try {
      const [capResult, taskResult] = await Promise.all([
        api.getEngineeringCapabilities() as Promise<AnyRecord>,
        api.getEngineeringTasks(50) as Promise<AnyRecord>,
      ]);
      const nextTasks = Array.isArray(taskResult?.tasks) ? taskResult.tasks : [];
      setCapabilities(capResult); setTasks(nextTasks);
      const previousId = selectedIdRef.current;
      const current = preserveSelection && previousId && nextTasks.some(t => taskId(t) === previousId) ? previousId : taskId(nextTasks[0] || {});
      setSelectedId(current);
      if (!current) { setDetail(null); setEvents([]); }
    } catch (e) {
      setCapabilities(null); setTasks([]);
      setError(e instanceof Error ? e.message : 'Engineering runtime could not be reached through the Control Plane gateway.');
    } finally { setLoading(false); }
  }, []);

  const loadSelected = useCallback(async (id: string) => {
    if (!id) { setDetail(null); setEvents([]); return; }
    try {
      const [task, eventResult] = await Promise.all([
        api.getEngineeringTask(id) as Promise<AnyRecord>,
        api.getEngineeringTaskEvents(id, 0, 200) as Promise<AnyRecord>,
      ]);
      setDetail(task);
      setEvents(Array.isArray(eventResult?.events) ? eventResult.events : []);
    } catch (e) {
      setDetail(null); setEvents([]);
      setError(e instanceof Error ? e.message : 'Selected engineering task detail is unavailable.');
    }
  }, []);

  useEffect(() => { void load(false); }, [load]);
  useEffect(() => { if (selectedId) void loadSelected(selectedId); }, [selectedId, loadSelected]);
  useEffect(() => { setShowAdvanced(false); }, [selectedId]);
  useEffect(() => {
    if (!selectedId) return;
    const timer = window.setInterval(() => { void load(true); void loadSelected(selectedId); }, 5000);
    return () => window.clearInterval(timer);
  }, [selectedId, load, loadSelected]);

  const selectedTask = (tasks.find(t => taskId(t) === selectedId) || detail?.task || detail || {}) as Task;
  const id = taskId(selectedTask) || selectedId;
  const taskState = stateOf(selectedTask);
  const waitingApproval = /awaiting approval|pending approval|approval required|needs review|awaiting review|pending review/.test(taskState) || Boolean(selectedTask?.approval_required ?? detail?.approval_required);
  const agentCount = capabilities?.active_agents ?? capabilities?.agent_count ?? detail?.active_agents ?? 'Not reported';
  const canReview = /admin|owner|operator|engineer/i.test(String(role ?? ''));
  const canBind = /admin|owner|operator/i.test(String(role ?? ''));
  const repositoryBindingReady = ENGINEERING_REPOSITORY_BINDING_GATEWAY_READY;
  const taskEvents = useMemo(() => [...events].sort((a,b) => Number(a.sequence ?? a.sequence_no ?? 0) - Number(b.sequence ?? b.sequence_no ?? 0)), [events]);
  const providerConfigured = Boolean(capabilities && (capabilities.provider_configured ?? capabilities.runtime_connected ?? capabilities.available));
  const repositoryBinding = useMemo(() => extractRepositoryBinding(detail), [detail]);
  const repositoryBound = Boolean(repositoryBinding.repository_full_name || repositoryBinding.base_sha);
  const taskRevision = Number(detail?.revision ?? detail?.task?.revision ?? detail?.summary?.revision ?? selectedTask?.revision);
  const activityEntries = useMemo(() => normalizeActivityEvents([...taskEvents].reverse(), 5), [taskEvents]);
  const outcomes = useMemo(() => outcomeFacts(detail), [detail]);
  const pinnedLabel = repositoryPinLabel(repositoryBinding);
  const lastActivity = activityEntries[0]?.timestamp ?? selectedTask.updated_at ?? selectedTask.created_at ?? 'No activity reported';
  const outcomeValue = outcomes.length ? outcomes.map(fact => `${fact.label}: ${fact.value}`).join(' · ') : 'No outcome evidence reported yet';

  useEffect(() => {
    if (!id || !detail) return;
    const detailId = taskId((detail?.task ?? detail) as Task || {});
    if (detailId && detailId !== id) return;
    if (initializedBindingFor.current === id) return;
    initializedBindingFor.current = id;
    const current = extractRepositoryBinding(detail);
    setRepositoryFullName(current.repository_full_name || DEFAULT_REPOSITORY_FULL_NAME);
    setBaseRef(current.base_ref || DEFAULT_BASE_REF);
    setBindValidationError(null);
  }, [id, detail]);

  const startEngineering = async () => {
    const cleanObjective = objective.trim();
    if (!cleanObjective) { setStartError('Describe what KDO should engineer before starting.'); return; }

    setSubmitting(true); setError(null); setNotice(null); setStartError(null); setBindValidationError(null);
    let createdId = '';
    try {
      const acceptance_criteria = criteriaText.split('\n').map(x => x.trim()).filter(Boolean);
      const result = await api.submitEngineeringTask({ objective: cleanObjective, acceptance_criteria, idempotency_key: `kdo-ui-${Date.now()}-${Math.random().toString(36).slice(2, 10)}` }) as AnyRecord;
      createdId = String(result?.task_id ?? '');
      if (!createdId) throw new Error('Backend accepted no task identifier; no task was created.');

      setSelectedId(createdId);
      await load(false);
      setSelectedId(createdId);
      setObjective(''); setCriteriaText('');
      setNotice(repositoryBindingReady
        ? `Task ${createdId} created. Repository binding is available through the Control Plane gateway.`
        : `Task ${createdId} created. Repository binding is paused until the Control Plane gateway exposes the route; this task cannot be admitted yet.`);
      await load(true);
      await loadSelected(createdId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Engineering task could not be started.');
      if (createdId) {
        setNotice(`Task ${createdId} was created, but the latest detail could not be refreshed. Use Refresh evidence.`);
        await load(true);
        await loadSelected(createdId);
      }
    } finally { setSubmitting(false); }
  };

  const generatePlan = async () => {
    const currentId = taskId((detail?.task ?? detail) as Task || {});
    if (!currentId) { setError('Select a persisted task before requesting an AI plan.'); return; }
    setGeneratingPlan(true); setError(null); setNotice(null);
    try {
      const result = await api.generateEngineeringPlan(currentId) as AnyRecord;
      const steps = Array.isArray(result?.steps) ? result.steps.filter((x: unknown) => typeof x === 'string') : [];
      if (steps.length < 3) throw new Error('Planner returned no valid plan proposal. No plan was saved or executed.');
      setPlanText(steps.join('\n'));
      setNotice(`AI plan proposal generated (${steps.length} steps). Review it, then submit it for independent approval.`);
    } catch (e) { setError(e instanceof Error ? e.message : 'AI planning is unavailable. No execution was started.'); }
    finally { setGeneratingPlan(false); }
  };

  const submitPlan = async () => {
    const currentId = taskId((detail?.task ?? detail) as Task || {});
    const steps = planText.split('\n').map(x => x.trim()).filter(Boolean);
    if (!currentId) { setError('Select a persisted task before submitting a plan.'); return; }
    if (!steps.length) { setError('Enter at least one plan step.'); return; }
    setPlanBusy(true); setError(null); setNotice(null);
    try {
      await api.submitEngineeringPlan(currentId, steps);
      setPlanText(''); setNotice('Plan persisted. A different authorized operator must review it.');
      await load(true); await loadSelected(currentId);
    } catch (e) { setError(e instanceof Error ? e.message : 'Plan submission failed.'); }
    finally { setPlanBusy(false); }
  };

  const decide = async (decision: 'approve' | 'reject') => {
    const currentId = taskId((detail?.task ?? detail) as Task || {});
    const revision = Number(detail?.revision ?? detail?.task?.revision ?? detail?.summary?.revision ?? selectedTask?.revision);
    if (!currentId || !Number.isInteger(revision) || revision < 1) { setError('The selected task has no valid current revision. Refresh task evidence before deciding.'); return; }
    setDecisionBusy(true); setError(null); setNotice(null);
    try {
      await api.decideEngineeringTask(currentId, decision, revision);
      setNotice(`Decision recorded: ${decision}.`);
      await load(true); await loadSelected(currentId);
    } catch (e) { setError(e instanceof Error ? e.message : 'Decision was not accepted.'); }
    finally { setDecisionBusy(false); }
  };

  const bindRepository = async () => {
    if (!id) { setBindValidationError('Select a persisted task before binding a repository.'); return; }
    if (!repositoryBindingReady) { setBindValidationError(ENGINEERING_REPOSITORY_BINDING_BLOCKED_MESSAGE); return; }
    setBindValidationError(ENGINEERING_REPOSITORY_BINDING_DEPENDENCY);
  };

  const focusProjectSelection = () => {
    const field = document.getElementById('kdo-engineering-repository');
    field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    field?.focus();
  };

  return <div className="mx-auto w-full max-w-[1800px] space-y-5 p-3 sm:p-5 lg:p-7">
    <header className="relative overflow-hidden rounded-3xl border border-cyan-300/15 bg-[radial-gradient(ellipse_at_top_right,rgba(6,182,212,.14),transparent_48%),linear-gradient(135deg,rgba(15,23,42,.98),rgba(5,10,19,.98))] p-5 sm:p-7">
      <div className="absolute right-5 top-5 hidden rounded-2xl border border-cyan-200/10 bg-black/20 p-3 sm:block"><Code2 className="h-7 w-7 text-cyan-200" /></div>
      <div className="font-mono text-[10px] uppercase tracking-[.2em] text-cyan-200/70">KDO / Engineering Workbench / Operator Console</div>
      <div className="mt-3 max-w-4xl">
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Engineering workbench</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Plan and inspect engineering work in one place. Task creation, repository binding, execution admission and governed approval remain distinct transitions.</p>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Metric label="Workspace" value={workspaceId || 'Not resolved'} />
        <Metric label="Engineering backend" value={capabilities ? (providerConfigured ? 'Connected' : 'Degraded') : 'Unavailable'} />
        <Metric label="Repositories" value={repositoryInventory.recordsAvailable ? `${liveRepositories.length} live` : 'Unavailable'} />
        <Metric label="Binding route" value={repositoryBindingReady ? 'Available' : 'Gateway pending'} />
        <Metric label="Tracked tasks" value={tasks.length} />
      </div>
      <button type="button" onClick={() => { void load(true); if (selectedId) void loadSelected(selectedId); }} disabled={loading} className="mt-4 inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[.04] px-3 text-xs text-slate-200 hover:bg-white/[.07] disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />Refresh evidence</button>
    </header>

    {!repositoryBindingReady && <div role="status" className="flex items-start gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/[.05] p-4 text-sm text-amber-100"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /><div className="min-w-0"><div className="font-semibold">Repository binding gateway dependency</div><p className="mt-1 break-words text-xs leading-5 text-amber-100/80">{ENGINEERING_REPOSITORY_BINDING_DEPENDENCY}</p><p className="mt-2 text-[10px] leading-5 text-slate-400">This frontend will not call the backend directly or bypass KCPG. The binding controls are visible but disabled until the gateway route contract is implemented. Existing tasks remain readable.</p></div></div>}

    {error && <div role="alert" className="flex items-start gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/[.05] p-4 text-sm text-amber-100"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><div className="min-w-0"><div className="font-semibold">Engineering backend response</div><p className="mt-1 break-words text-xs leading-5 text-amber-100/80">{error}</p>{/engineering_runtime_not_connected|503|gateway|not found|404/i.test(error) && <p className="mt-2 text-xs leading-5 text-slate-400">The frontend uses the Control Plane gateway. The gateway must expose <code className="text-cyan-200">/engineering/console/*</code> and the backend must have its engineering provider wired. This view will not create demo tasks if either is missing.</p>}</div></div>}
    {notice && <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-300/15 bg-emerald-300/[.04] p-3 text-xs text-emerald-100"><CheckCircle2 className="h-4 w-4 shrink-0" />{notice}</div>}

    <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(230px,.72fr)_minmax(0,1.75fr)_minmax(260px,.83fr)] 2xl:gap-5">
      <aside className="min-w-0 xl:sticky xl:top-4">
        <Panel title="Task queue" eyebrow="PERSISTED WORK" action={<span className="text-[10px] font-mono text-slate-500">{tasks.length} records</span>}>
          {loading && !tasks.length ? <div className="flex items-center gap-2 py-8 text-xs text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Reading workspace tasks…</div> : tasks.length ? <div className="max-h-[620px] space-y-2 overflow-auto pr-1">{tasks.map(task => { const tid = taskId(task); const active = tid === selectedId; return <button key={tid} type="button" onClick={() => setSelectedId(tid)} className={`w-full rounded-xl border p-3 text-left transition ${active ? 'border-cyan-200/25 bg-cyan-300/[.06]' : 'border-white/[.07] bg-white/[.015] hover:bg-white/[.035]'}`}><div className="flex flex-wrap items-center justify-between gap-2"><span className="min-w-0 break-all font-mono text-[10px] text-slate-400">{tid || 'Task ID unavailable'}</span><Badge value={stateOf(task)} /></div><div className="mt-2 line-clamp-2 text-xs leading-5 text-slate-200">{asText(task.objective ?? task.title ?? task.summary, 'Objective not included in task list response')}</div><div className="mt-2 flex flex-wrap gap-3 text-[10px] text-slate-500"><span>Revision {asText(task.revision, '—')}</span><span>{asText(task.updated_at ?? task.created_at ?? task.updatedAt, 'Timestamp unavailable')}</span></div></button>; })}</div> : <EmptyState icon={<GitBranch className="h-4 w-4" />} title="No persisted engineering tasks were returned." detail="This is not proof that the runtime is healthy; it may be an empty workspace or unavailable provider." />}
        </Panel>
      </aside>
      <main className="min-w-0 space-y-5" aria-label="Engineering work area">
    <Panel title="What should KDO engineer?" eyebrow="OBJECTIVE COMPOSER" action={<span className="inline-flex items-center gap-1 text-[10px] text-cyan-200/80"><Sparkles className="h-3 w-3" />Natural language</span>}>
      <label className="sr-only" htmlFor="kdo-engineering-objective">Engineering objective</label>
      <textarea id="kdo-engineering-objective" value={objective} onChange={event => { setObjective(event.target.value); setStartError(null); }} maxLength={12000} rows={5} placeholder="Example: Fix the calculator history bug, add regression tests, and explain the root cause." className="w-full resize-y rounded-2xl border border-white/10 bg-black/25 p-4 text-base leading-7 text-slate-100 outline-none placeholder:text-slate-600 focus:border-cyan-300/40" />
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div>
          <label htmlFor="kdo-engineering-repository-select" className="block text-xs font-medium text-slate-300">Project / repository <span className="font-normal text-slate-500">(live inventory only)</span></label>
          <select id="kdo-engineering-repository-select" value={liveRepositories.some(repo => repo.full_name === repositoryFullName) ? repositoryFullName : ''} onChange={event => { const selected = liveRepositories.find(repo => repo.full_name === event.target.value); if (selected) { setRepositoryFullName(selected.full_name); if (selected.default_branch) setBaseRef(selected.default_branch); setStartError(null); } }} disabled={submitting || !repositoryBindingReady || !liveRepositories.length} className="mt-2 h-10 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 text-xs text-slate-200 outline-none focus:border-cyan-300/40 disabled:opacity-50">
            <option value="">{repositoryQuery.isLoading ? 'Loading connected repositories…' : liveRepositories.length ? 'Select a connected repository…' : 'No live repository inventory available'}</option>
            {liveRepositories.map(repo => <option key={repo.id} value={repo.full_name}>{repo.full_name}{repo.private ? ' (private)' : ''}</option>)}
          </select>
          <label htmlFor="kdo-engineering-repository" className="mt-3 block text-[10px] font-medium text-slate-400">Repository full name</label>
          <input id="kdo-engineering-repository" value={repositoryFullName} onChange={event => { setRepositoryFullName(event.target.value); setStartError(null); setBindValidationError(null); }} disabled={submitting || !repositoryBindingReady} maxLength={200} autoComplete="off" spellCheck={false} placeholder="owner/name" className="mt-1.5 h-9 w-full rounded-lg border border-white/10 bg-black/20 px-2.5 font-mono text-xs text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-300/40" />
          <p className="mt-1 text-[9px] leading-4 text-slate-500">{!repositoryBindingReady ? 'Repository binding is paused until the Control Plane gateway route exists. ' : ''}{repositoryInventory.recordsAvailable ? `${liveRepositories.length} live repositories available. Selecting one only fills these fields.` : 'Repository inventory is unavailable or unverified. Enter the repository explicitly or open the GitHub connector.'}</p>
        </div>
        <div>
          <label htmlFor="kdo-engineering-base-ref" className="block text-xs font-medium text-slate-300">Base branch or commit <span className="font-normal text-slate-500">(optional)</span></label>
          <input id="kdo-engineering-base-ref" value={baseRef} onChange={event => { setBaseRef(event.target.value); setStartError(null); setBindValidationError(null); }} disabled={submitting || !repositoryBindingReady} maxLength={255} autoComplete="off" spellCheck={false} placeholder="main" className="mt-2 h-10 w-full rounded-xl border border-white/10 bg-black/20 px-3 font-mono text-xs text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-300/40" />
          <p className="mt-1 text-[9px] leading-4 text-slate-500">{repositoryBindingReady ? 'KDO pins the resolved commit to an immutable SHA before the task can be admitted.' : 'The base ref is captured here for the future gateway binding contract. No binding request is sent while the route is missing.'}</p>
          <button type="button" onClick={() => setCurrentPage('github')} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[.03] px-3 py-2 text-[10px] text-slate-300 hover:bg-white/[.06]"><GitBranch className="h-3.5 w-3.5" />Open GitHub connector</button>
        </div>
      </div>
      <details className="mt-4 rounded-xl border border-white/[.07] bg-black/15 p-3">
        <summary className="cursor-pointer text-xs text-slate-300">Acceptance criteria <span className="text-slate-500">(optional, one per line)</span></summary>
        <textarea id="kdo-engineering-criteria" value={criteriaText} onChange={event => setCriteriaText(event.target.value)} disabled={submitting} maxLength={12000} rows={3} placeholder={'Tests pass\nNo regression to existing behavior\nDocument any remaining limitations'} className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/20 p-3 text-xs leading-5 text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-300/40" />
      </details>
      {startError && <div role="alert" className="mt-4 rounded-xl border border-rose-300/20 bg-rose-300/[.05] p-3 text-xs leading-5 text-rose-100">{startError}</div>}
      <div className="mt-4 flex flex-col gap-3 border-t border-white/[.06] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-2xl text-[10px] leading-5 text-slate-500">Start Engineering creates the task only. Repository binding is paused until the Control Plane gateway exposes the route; no task can be admitted until binding, admission, and approval are satisfied. This action does not execute code, generate or approve a plan, merge, or deploy.</p>
        <button type="button" onClick={() => void startEngineering()} disabled={submitting || !objective.trim()} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-cyan-200/25 bg-cyan-300/[.12] px-5 text-sm font-semibold text-cyan-100 hover:bg-cyan-300/[.18] disabled:cursor-not-allowed disabled:opacity-45">{submitting ? <><Loader2 className="h-4 w-4 animate-spin" />Starting…</> : <><Play className="h-4 w-4" />Start Engineering</>}</button>
      </div>
      {!canBind && <p className="mt-2 text-[10px] text-slate-500">Repository binding is operator-only once the gateway route exists. The backend remains the final authority.</p>}
    </Panel>
        <Panel title="Selected engineering task" eyebrow="MISSION DETAIL" action={id ? <Badge value={taskState} /> : undefined}>
          {detail ? <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0"><div className="font-mono text-[9px] uppercase tracking-[.15em] text-slate-500">Task identifier</div><div className="mt-1 break-all font-mono text-xs text-cyan-100">{asText(id)}</div><h2 className="mt-3 whitespace-pre-wrap break-words text-lg font-semibold leading-7 text-slate-100">{asText(selectedTask.objective ?? detail.objective ?? detail.summary?.objective)}</h2></div>
              <button type="button" onClick={() => setShowAdvanced(value => !value)} className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[.03] px-3 text-xs text-slate-300 hover:bg-white/[.06]">{showAdvanced ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}{showAdvanced ? 'Hide Advanced / Governance' : 'Advanced / Governance'}</button>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Metric label="Status" value={taskState} />
              <Metric label="Project" value={pinnedLabel} />
              <Metric label="Last activity" value={lastActivity} />
              <Metric label="Outcome" value={outcomeValue} />
            </div>
            {!repositoryBound && <div className="rounded-xl border border-amber-300/20 bg-amber-300/[.04] p-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-100"><ShieldCheck className="h-4 w-4" />Repository binding required</div>
              <p className="mt-1 text-[10px] leading-5 text-slate-400">This task cannot be admitted until a repository is pinned. Current selection: <span className="font-mono text-slate-300">{repositoryFullName || 'none'}</span>{baseRef ? <> on <span className="font-mono text-slate-300">{baseRef}</span></> : null}.</p>
              {!repositoryBindingReady && <p className="mt-2 rounded-lg border border-amber-200/15 bg-black/15 p-2 text-[10px] leading-5 text-amber-100/80">Binding is paused until KCPG-Gateway exposes the Control Plane route. No direct backend call is made and this task remains unbound.</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => void bindRepository()} disabled={!repositoryBindingReady || !canBind || !repositoryFullName.trim()} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-amber-200/20 bg-amber-300/[.08] px-3 text-xs text-amber-100 disabled:opacity-40"><GitBranch className="h-3.5 w-3.5" />Bind selected repository</button>
                {repositoryBindingReady && <button type="button" onClick={focusProjectSelection} className="inline-flex h-9 items-center justify-center rounded-lg border border-white/10 bg-white/[.03] px-3 text-xs text-slate-300 hover:bg-white/[.06]">Change project</button>}
              </div>
              {bindValidationError && <div role="alert" className="mt-2 rounded-lg border border-rose-300/20 bg-rose-300/[.05] p-2.5 text-[10px] leading-5 text-rose-100">{bindValidationError}</div>}
              <p className="mt-2 text-[9px] leading-4 text-slate-500">Expected task revision: <span className="font-mono text-slate-400">{Number.isInteger(taskRevision) ? taskRevision : 'unavailable'}</span>. The backend checks workspace operator authority and task revision.</p>
            </div>}
            {repositoryBound && <div className="rounded-xl border border-emerald-300/15 bg-emerald-300/[.03] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2"><div className="text-xs font-semibold text-emerald-100">Repository pinned</div><Badge value="bound" /></div>
              <p className="mt-1 break-words text-xs text-slate-300">{pinnedLabel}</p>
              <p className="mt-1 text-[10px] text-slate-500">Immutable SHA and revision details are available in Advanced / Governance.</p>
            </div>}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-semibold text-slate-200">Live activity</h3><span className="inline-flex items-center gap-1 text-[10px] text-slate-500"><Activity className="h-3 w-3" />5s refresh</span></div>
              {activityEntries.length ? <ol className="mt-3 space-y-2">{activityEntries.map(entry => <li key={entry.key} className="rounded-xl border border-white/[.06] bg-white/[.02] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="inline-flex items-center gap-2 font-mono text-[9px] uppercase tracking-wider text-slate-300"><span className={`h-1.5 w-1.5 rounded-full ${toneDot[entry.tone]}`} />{entry.label}</span><span className="text-[9px] text-slate-600">{entry.timestamp ?? 'Time unavailable'}</span></div><p className={`mt-2 whitespace-pre-wrap break-words text-xs leading-5 ${toneText[entry.tone]}`}>{entry.message}</p></li>)}</ol> : <div className="mt-3"><EmptyState icon={<Clock3 className="h-4 w-4" />} title="No execution events yet." detail="The task is not running until repository binding, backend admission, and governed approval are satisfied. This view will not invent activity." /></div>}
            </div>
            {outcomes.length > 0 && <div className="flex flex-wrap gap-2">{outcomes.map(fact => <span key={fact.label} className={`inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[.03] px-2.5 py-1 text-[10px] ${toneText[fact.tone]}`}><span className="text-slate-500">{fact.label}</span>{fact.value}</span>)}</div>}
            {showAdvanced && <div className="space-y-4 border-t border-white/[.08] pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200"><Settings2 className="h-4 w-4 text-cyan-200/80" />Advanced / Governance</div>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Metric label="Task revision" value={selectedTask.revision ?? detail.revision ?? detail.task?.revision} />
                <Metric label="Repository ref" value={repositoryBinding.repository_full_name ?? 'Not supplied'} />
                <Metric label="Base ref" value={repositoryBinding.base_ref ?? 'Not supplied'} />
                <Metric label="Base revision" value={repositoryBinding.base_revision ?? 'Not supplied'} />
              </div>
              <div className="rounded-xl border border-white/[.07] bg-black/20 p-3">
                <div className="font-mono text-[9px] uppercase tracking-[.15em] text-slate-500">Pinned immutable base SHA</div>
                <div className="mt-1 break-all font-mono text-[11px] leading-5 text-emerald-200">{repositoryBinding.base_sha || 'Not supplied by the binding response'}</div>
                {!repositoryBinding.base_sha && <p className="mt-2 text-[10px] leading-5 text-amber-100/80">The backend reported a bound repository without a recognized pinned base SHA. Refresh authoritative task evidence before relying on this binding.</p>}
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                <div className="rounded-xl border border-white/[.07] bg-black/15 p-3">
                  <div className="text-xs font-semibold text-slate-200">Runtime / sandbox truth</div>
                  <div className="mt-3 space-y-2 text-[10px] text-slate-400">
                    <div className="flex items-center justify-between gap-2"><span>Provider configured</span><Badge value={providerConfigured ? 'reported configured' : 'not confirmed'} /></div>
                    <div className="flex items-center justify-between gap-2"><span>Dynamic agent planning</span><Badge value={capabilities?.dynamic_agent_planning ? 'connected' : 'not wired'} /></div>
                    <div className="flex items-center justify-between gap-2"><span>Sandbox execution</span><Badge value={capabilities?.sandbox_execution ? 'enabled' : 'disabled'} /></div>
                    <div className="flex items-center justify-between gap-2"><span>Active agents</span><span className="font-mono text-slate-300">{asText(agentCount)}</span></div>
                    <div className="flex items-center justify-between gap-2"><span>Repository binding gateway</span><Badge value={repositoryBindingReady ? 'available' : 'not exposed'} /></div>
                    <div className="flex items-center justify-between gap-2"><span>Event transport</span><span className="text-slate-300">HTTP polling, 5 seconds</span></div>
                  </div>
                </div>
                <div className="rounded-xl border border-white/[.07] bg-black/15 p-3">
                  <div className="text-xs font-semibold text-slate-200">Governed approval</div>
                  {waitingApproval ? <><p className="mt-2 text-[10px] leading-5 text-slate-400">The backend checks operator permissions, task revision, policy, and reviewer independence. A visible button is not authority by itself.</p><div className="mt-3 flex gap-2"><button type="button" disabled={decisionBusy || !canReview} onClick={() => void decide('approve')} className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg border border-emerald-300/20 bg-emerald-300/[.06] px-3 text-xs text-emerald-100 disabled:opacity-40"><CheckCircle2 className="h-3.5 w-3.5" />Approve</button><button type="button" disabled={decisionBusy || !canReview} onClick={() => void decide('reject')} className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg border border-rose-300/20 bg-rose-300/[.05] px-3 text-xs text-rose-100 disabled:opacity-40"><XCircle className="h-3.5 w-3.5" />Reject</button></div>{!canReview && <p className="mt-2 text-[10px] text-slate-500">The current session role is not identified as an operator. The backend remains the final authority.</p>}</> : <p className="mt-2 text-[10px] leading-5 text-slate-500">No approval control is shown because the backend has not reported a review state. Merge and deploy remain separate governed actions.</p>}
                </div>
              </div>
              {detail && taskState === 'proposed' && !selectedTask?.evidence?.plan_review?.state && !detail?.evidence?.plan_review?.state && <div className="rounded-xl border border-cyan-200/15 bg-cyan-300/[.035] p-3"><div className="text-xs font-semibold text-cyan-100">Plan proposal (advanced, manual)</div><p className="mt-1 text-[10px] leading-5 text-slate-400">The AI planner proposes steps through KDO’s configured LLM gateway. Its output is unverified model content: inspect and edit it before submitting. Generating a plan never starts code execution or grants release authority.</p><button type="button" onClick={() => void generatePlan()} disabled={generatingPlan || planBusy || !capabilities?.dynamic_agent_planning} className="mt-3 inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-violet-200/20 bg-violet-300/[.08] px-3 text-xs text-violet-100 disabled:opacity-40">{generatingPlan ? 'Generating proposal…' : 'Generate AI plan proposal'}</button>{!capabilities?.dynamic_agent_planning && <p className="mt-2 text-[10px] text-amber-100/80">AI planning is not configured on this backend instance.</p>}<label htmlFor="kdo-engineering-plan" className="mt-3 block text-[10px] font-medium text-slate-300">Plan steps (one per line; editable)</label><textarea id="kdo-engineering-plan" value={planText} onChange={e => setPlanText(e.target.value)} rows={4} maxLength={60000} placeholder={'Inspect the target repository and current architecture\nImplement the requested change in an isolated workspace\nRun relevant tests and independently verify the results'} className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/20 p-3 text-xs leading-5 text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-300/40" /><button type="button" onClick={() => void submitPlan()} disabled={planBusy || generatingPlan || !planText.trim()} className="mt-3 inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-cyan-200/20 bg-cyan-300/[.08] px-3 text-xs text-cyan-100 disabled:opacity-40">{planBusy ? 'Saving plan…' : 'Submit plan for independent review'}</button></div>}
              <details className="rounded-xl border border-white/[.07] bg-black/15 p-3"><summary className="cursor-pointer text-xs text-slate-300">Raw activity events ({taskEvents.length})</summary><div className="mt-3 max-h-[420px] space-y-2 overflow-auto pr-1">{taskEvents.length ? taskEvents.map((event, index) => <article key={`${event.sequence ?? event.id ?? 'event'}-${index}`} className="rounded-xl border border-white/[.06] bg-white/[.02] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-mono text-[9px] uppercase tracking-wider text-cyan-200/80">{asText(event.event_type ?? event.type ?? event.kind, 'EVENT')}</span><span className="text-[9px] text-slate-600">{asText(event.created_at ?? event.timestamp ?? event.occurred_at, 'Time unavailable')}</span></div><p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-slate-300">{asText(event.summary ?? event.message ?? event.payload?.message ?? event.description, JSON.stringify(event.payload ?? event.data ?? {}))}</p>{event.agent_id || event.agent_name ? <div className="mt-2 text-[10px] text-slate-500">Agent: {asText(event.agent_name ?? event.payload?.agent_name ?? event.actor_id ?? event.agent_id)}</div> : null}</article>) : <p className="text-xs text-slate-500">No raw events returned by the backend.</p>}</div></details>
              <details className="rounded-xl border border-white/[.07] bg-black/15 p-3"><summary className="cursor-pointer text-xs text-slate-300">Structured task evidence</summary><div className="mt-3"><StructuredRecord value={detail}/></div></details>
            </div>}
          </div> : <EmptyState icon={<TerminalSquare className="h-4 w-4" />} title="No task selected." detail="Describe an objective above and choose Start Engineering, or select a persisted task from the queue." />}
        </Panel>

      </main>
      <aside className="min-w-0 xl:sticky xl:top-4">
        <Panel title="Selected task" eyebrow="EVIDENCE INSPECTOR" action={id ? <Badge value={taskState} /> : undefined}>
          <div className="space-y-3 text-[10px]">
            <div>
              <div className="font-mono uppercase tracking-[.14em] text-slate-500">Task identifier</div>
              <div className="mt-1 break-all font-mono text-[10px] text-cyan-100">{id || 'No task selected'}</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-white/[.07] bg-white/[.02] p-2">
                <div className="text-slate-500">Revision</div>
                <div className="mt-1 font-mono text-slate-200">{Number.isInteger(taskRevision) ? taskRevision : 'UNKNOWN'}</div>
              </div>
              <div className="rounded-lg border border-white/[.07] bg-white/[.02] p-2">
                <div className="text-slate-500">Active agents</div>
                <div className="mt-1 font-mono text-slate-200">{asText(agentCount)}</div>
              </div>
              <div className="rounded-lg border border-white/[.07] bg-white/[.02] p-2">
                <div className="text-slate-500">Repository</div>
                <div className="mt-1 break-words text-slate-200">{repositoryBound ? pinnedLabel : 'Not bound'}</div>
              </div>
              <div className="rounded-lg border border-white/[.07] bg-white/[.02] p-2">
                <div className="text-slate-500">Approval</div>
                <div className="mt-1 text-slate-200">{waitingApproval ? 'Review required' : 'Not reported as pending'}</div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-white/[.07] pt-3">
              <span className="text-slate-400">Last observed activity</span>
              <span className="max-w-[60%] text-right text-slate-300">{lastActivity}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-400">Repository binding gateway</span>
              <Badge value={repositoryBindingReady ? 'available' : 'not exposed'} />
            </div>
            {waitingApproval && <p className="rounded-lg border border-amber-300/15 bg-amber-300/[.04] p-2 leading-5 text-amber-100/80">The backend reports a pending review state. Approval decisions remain governed by backend role, revision, policy and reviewer-independence checks in Advanced / Governance.</p>}
            {!repositoryBindingReady && <p className="rounded-lg border border-amber-300/15 bg-amber-300/[.04] p-2 leading-5 text-amber-100/80">Repository pinning is unavailable through the current Control Plane gateway. No execution admission is implied.</p>}
          </div>
        </Panel>
        <Panel title="Runtime & authority" eyebrow="INSPECTOR">
          <div className="space-y-2 text-[10px]">
            <div className="flex items-start justify-between gap-3"><span className="text-slate-400">Task creation</span><Badge value={capabilities ? 'API wired' : 'unavailable'} /></div>
            <div className="flex items-start justify-between gap-3"><span className="text-slate-400">Repository pinning</span><Badge value={repositoryBindingReady ? (canBind ? 'operator action' : 'requires operator') : 'blocked: gateway route missing'} /></div>
            <div className="flex items-start justify-between gap-3"><span className="text-slate-400">Live task activity</span><span className="text-right text-slate-300">HTTP polling, 5 seconds</span></div>
            <div className="flex items-start justify-between gap-3"><span className="text-slate-400">Admission / execution</span><span className="max-w-[60%] text-right text-slate-400">Not exposed by this view; backend policy remains authoritative</span></div>
            <div className="flex items-start justify-between gap-3"><span className="text-slate-400">Merge / deploy</span><span className="max-w-[60%] text-right text-slate-400">Not exposed by this view; separate governed action required</span></div>
            <div className="flex items-start justify-between gap-3"><span className="text-slate-400">Workspace scope</span><span className="max-w-[60%] break-all text-right font-mono text-slate-300">{workspaceId || 'Missing'}</span></div>
            <p className="flex items-start gap-2 border-t border-white/[.06] pt-3 text-[10px] leading-5 text-slate-500"><ArrowUpRight className="mt-0.5 h-3 w-3 shrink-0" />A responding UI/API contract does not certify live dynamic agent execution, a secured sandbox, PostgreSQL durability, or production readiness.</p>
          </div>
        </Panel>
      </aside>
    </div>
  </div>;
}
