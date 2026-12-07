import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Activity, AlertTriangle, ArrowUpRight, CheckCircle2, Clock3, Code2, GitBranch, Loader2, Play, RefreshCw, ShieldCheck, TerminalSquare, XCircle } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { StructuredRecord } from '../../components/ui/StructuredRecord';
import { useStore } from '../../store/useStore';
import { normalizeGitHubRepoResponse, type GitHubRepoPayload } from '../GitHubConnector/repoContract';
import { DEFAULT_BASE_REF, DEFAULT_REPOSITORY_FULL_NAME, buildRepositoryBindingPayload, extractRepositoryBinding } from './repositoryBinding';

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
  if (/pending|await|review|unknown|degrad|unavailable|queued|running|progress/.test(state)) return 'border-amber-300/20 bg-amber-300/[.05] text-amber-100';
  return 'border-white/10 bg-white/[.03] text-slate-300';
};
function Panel({ title, eyebrow, children, action }: { title: string; eyebrow: string; children: ReactNode; action?: ReactNode }) {
  return <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#0b111b]/80">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.06] px-4 py-3 sm:px-5">
      <div><div className="font-mono text-[9px] uppercase tracking-[.18em] text-cyan-300/70">{eyebrow}</div><h2 className="mt-1 text-sm font-semibold text-slate-100">{title}</h2></div>{action}
    </div><div className="p-4 sm:p-5">{children}</div>
  </section>;
}
function Badge({ value }: { value: unknown }) { return <span className={`inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-[10px] font-mono uppercase tracking-wide ${stateTone(value)}`}>{asText(value, 'UNKNOWN')}</span>; }
function Metric({ label, value }: { label: string; value: unknown }) { return <div className="min-w-0 rounded-xl border border-white/[.07] bg-white/[.02] p-3"><div className="font-mono text-[9px] uppercase tracking-[.15em] text-slate-500">{label}</div><div className="mt-2 break-words text-sm font-semibold text-slate-200">{asText(value)}</div></div>; }

export function SoftwareEngineeringPage() {
  const workspaceId = useStore(s => s.workspaceId);
  const role = useStore(s => s.operatorRole);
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
  const [repositoryFullName, setRepositoryFullName] = useState(DEFAULT_REPOSITORY_FULL_NAME);
  const [baseRef, setBaseRef] = useState(DEFAULT_BASE_REF);
  const [bindingRepository, setBindingRepository] = useState(false);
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
  useEffect(() => {
    if (!selectedId) return;
    const timer = window.setInterval(() => { void load(true); void loadSelected(selectedId); }, 5000);
    return () => window.clearInterval(timer);
  }, [selectedId, load, loadSelected]);

  const submit = async () => {
    const cleanObjective = objective.trim();
    if (!cleanObjective) { setError('Describe the software task before submitting.'); return; }
    setSubmitting(true); setError(null); setNotice(null);
    try {
      const acceptance_criteria = criteriaText.split('\n').map(x => x.trim()).filter(Boolean);
      const result = await api.submitEngineeringTask({ objective: cleanObjective, acceptance_criteria, idempotency_key: `kdo-ui-${Date.now()}-${Math.random().toString(36).slice(2, 10)}` }) as AnyRecord;
      const createdId = String(result?.task_id ?? '');
      if (!createdId) throw new Error('Backend accepted no task identifier; the task was not added to the visible list.');
      setObjective(''); setCriteriaText(''); setSelectedId(createdId); setNotice(`Task submitted. Tracking ID: ${createdId}`);
      await load(false);
      setSelectedId(createdId);
      await loadSelected(createdId);
    } catch (e) { setError(e instanceof Error ? e.message : 'Task submission failed.'); }
    finally { setSubmitting(false); }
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

  const selectedTask = (tasks.find(t => taskId(t) === selectedId) || detail?.task || detail || {}) as Task;
  const id = taskId(selectedTask) || selectedId;
  const taskState = stateOf(selectedTask);
  const waitingApproval = /awaiting approval|pending approval|approval required|needs review|awaiting review|pending review/.test(taskState) || Boolean(selectedTask?.approval_required ?? detail?.approval_required);
  const agentCount = capabilities?.active_agents ?? capabilities?.agent_count ?? detail?.active_agents ?? 'Not reported';
  const canReview = /admin|owner|operator|engineer/i.test(String(role ?? ''));
  const taskEvents = useMemo(() => [...events].sort((a,b) => Number(a.sequence ?? a.sequence_no ?? 0) - Number(b.sequence ?? b.sequence_no ?? 0)), [events]);
  const providerConfigured = Boolean(capabilities && (capabilities.provider_configured ?? capabilities.runtime_connected ?? capabilities.available));
  const repositoryBinding = useMemo(() => extractRepositoryBinding(detail), [detail]);
  const repositoryBound = Boolean(repositoryBinding.repository_full_name || repositoryBinding.base_sha);
  const taskRevision = Number(detail?.revision ?? detail?.task?.revision ?? detail?.summary?.revision ?? selectedTask?.revision);
  const canBind = /admin|owner|operator/i.test(String(role ?? ''));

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

  const bindRepository = async () => {
    if (!id) { setBindValidationError('Select a persisted task before binding a repository.'); return; }
    const built = buildRepositoryBindingPayload({ repository_full_name: repositoryFullName, base_ref: baseRef, expected_revision: taskRevision });
    if (built.ok === false) { setBindValidationError(built.error); return; }
    setBindingRepository(true); setBindValidationError(null); setError(null); setNotice(null);
    try {
      const result = await api.bindEngineeringTaskRepository(id, built.payload) as AnyRecord;
      const pinnedSha = extractRepositoryBinding(result).base_sha;
      setNotice(pinnedSha
        ? `Repository bound. Pinned immutable base SHA: ${pinnedSha}`
        : 'Repository binding accepted. The response did not include a pinned base SHA; refresh authoritative task evidence before relying on this binding.');
      await load(true);
      await loadSelected(id);
    } catch (e) {
      setBindValidationError(e instanceof Error ? e.message : 'Repository binding was not accepted.');
    } finally { setBindingRepository(false); }
  };

  return <div className="mx-auto w-full max-w-[1600px] space-y-5 p-3 sm:p-5 lg:p-7">
    <header className="relative overflow-hidden rounded-3xl border border-cyan-300/15 bg-[radial-gradient(ellipse_at_top_right,rgba(6,182,212,.12),transparent_48%),linear-gradient(135deg,rgba(15,23,42,.98),rgba(5,10,19,.98))] p-5 sm:p-7">
      <div className="absolute right-5 top-5 hidden rounded-2xl border border-cyan-200/10 bg-black/20 p-3 sm:block"><Code2 className="h-7 w-7 text-cyan-200" /></div>
      <div className="font-mono text-[10px] uppercase tracking-[.2em] text-cyan-200/70">KDO / Engineering Vertical / 16.x</div>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4"><div className="max-w-3xl"><h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">AI Software Engineering</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Submit a build or repair objective, inspect actual task and agent evidence, review test outcomes, and make governed approval decisions. This console does not simulate runtime activity.</p></div><button type="button" onClick={() => { void load(true); if (selectedId) void loadSelected(selectedId); }} disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 text-xs font-medium text-slate-200 hover:bg-white/[.07] disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />Refresh evidence</button></div>
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4"><Metric label="Workspace" value={workspaceId || 'Not resolved'} /><Metric label="Engineering database" value={capabilities?.database_connected ? 'Connected' : capabilities ? 'Not connected' : 'Unavailable'} /><Metric label="Tracked tasks" value={tasks.length} /><Metric label="Active agents" value={capabilities ? agentCount : 'No telemetry'} /></div>
    </header>

    {error && <div role="alert" className="flex items-start gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/[.05] p-4 text-sm text-amber-100"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><div className="min-w-0"><div className="font-semibold">Engineering backend response</div><p className="mt-1 break-words text-xs leading-5 text-amber-100/80">{error}</p>{/engineering_runtime_not_connected|503|gateway|not found|404/i.test(error) && <p className="mt-2 text-xs leading-5 text-slate-400">The frontend uses the Control Plane gateway. The gateway must expose <code className="text-cyan-200">/engineering/console/*</code> and the backend must have its engineering provider wired. This view will not create demo tasks if either is missing.</p>}</div></div>}
    {notice && <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-300/15 bg-emerald-300/[.04] p-3 text-xs text-emerald-100"><CheckCircle2 className="h-4 w-4 shrink-0" />{notice}</div>}

    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(420px,.95fr)]">
      <div className="space-y-5">
        <Panel title="Create engineering task" eyebrow="TASK INTAKE">
          <label className="block text-xs font-medium text-slate-300" htmlFor="kdo-engineering-objective">What should KDO build or fix?</label>
          <textarea id="kdo-engineering-objective" value={objective} onChange={e => setObjective(e.target.value)} maxLength={12000} rows={5} placeholder="Describe the change, expected behavior, constraints, and relevant repository context…" className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/20 p-3 text-sm leading-6 text-slate-100 outline-none placeholder:text-slate-600 focus:border-cyan-300/40" />
          <div className="mt-4"><label className="block text-xs font-medium text-slate-300" htmlFor="kdo-engineering-criteria">Acceptance criteria <span className="font-normal text-slate-500">(one per line, optional)</span></label><textarea id="kdo-engineering-criteria" value={criteriaText} onChange={e => setCriteriaText(e.target.value)} maxLength={12000} rows={3} placeholder={'Tests pass\nNo regression to existing behavior\nDocument any remaining limitations'} className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/20 p-3 text-xs leading-5 text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-300/40" /></div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-2 text-[10px] leading-4 text-slate-500"><ShieldCheck className="h-4 w-4 shrink-0 text-cyan-200/70" />Execution and approval remain governed by backend policy.</div><button type="button" onClick={() => void submit()} disabled={submitting || !objective.trim()} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-cyan-200/25 bg-cyan-300/[.1] px-4 text-xs font-semibold text-cyan-100 hover:bg-cyan-300/[.16] disabled:cursor-not-allowed disabled:opacity-45"><Play className="h-3.5 w-3.5" />{submitting ? 'Submitting…' : 'Submit task'}</button></div>
        </Panel>
        <Panel title="Engineering task queue" eyebrow="PERSISTED TASKS" action={<span className="text-[10px] font-mono text-slate-500">{tasks.length} records</span>}>
          {loading && !tasks.length ? <div className="flex items-center gap-2 py-8 text-xs text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Reading workspace tasks…</div> : tasks.length ? <div className="space-y-2">{tasks.map(task => { const tid = taskId(task); const active = tid === selectedId; return <button key={tid} type="button" onClick={() => setSelectedId(tid)} className={`w-full rounded-xl border p-3 text-left transition ${active ? 'border-cyan-200/25 bg-cyan-300/[.06]' : 'border-white/[.07] bg-white/[.015] hover:bg-white/[.035]'}`}><div className="flex flex-wrap items-center justify-between gap-2"><span className="min-w-0 break-all font-mono text-[10px] text-slate-400">{tid || 'Task ID unavailable'}</span><Badge value={stateOf(task)} /></div><div className="mt-2 line-clamp-2 text-xs leading-5 text-slate-200">{asText(task.objective ?? task.title ?? task.summary, 'Objective not included in task list response')}</div><div className="mt-2 flex flex-wrap gap-3 text-[10px] text-slate-500"><span>Revision {asText(task.revision, '—')}</span><span>{asText(task.updated_at ?? task.created_at ?? task.updatedAt, 'Timestamp unavailable')}</span></div></button>; })}</div> : <div className="rounded-xl border border-dashed border-white/10 p-6 text-center"><GitBranch className="mx-auto h-5 w-5 text-slate-600" /><p className="mt-3 text-xs text-slate-400">No persisted engineering tasks were returned.</p><p className="mt-1 text-[10px] text-slate-600">This is not proof that the runtime is healthy; it may be an empty workspace or unavailable provider.</p></div>}
        </Panel>
      </div>

      <div className="space-y-5">
        <Panel title="Task inspector" eyebrow="AUTHORITATIVE DETAIL" action={id ? <Badge value={taskState} /> : undefined}>
          {detail ? <div className="space-y-4"><div><div className="font-mono text-[9px] uppercase tracking-[.15em] text-slate-500">Task identifier</div><div className="mt-1 break-all font-mono text-xs text-cyan-100">{asText(id)}</div></div><div className="rounded-xl border border-white/[.07] bg-black/15 p-3"><div className="font-mono text-[9px] uppercase tracking-[.15em] text-slate-500">Objective</div><p className="mt-2 whitespace-pre-wrap break-words text-xs leading-6 text-slate-200">{asText(selectedTask.objective ?? detail.objective ?? detail.summary?.objective)}</p></div><div className="grid grid-cols-2 gap-3"><Metric label="Revision" value={selectedTask.revision ?? detail.revision ?? detail.task?.revision} /><Metric label="Updated" value={selectedTask.updated_at ?? detail.updated_at ?? detail.updatedAt} /><Metric label="Verification" value={detail.verification?.status ?? detail.verification_status ?? selectedTask.verification_status} /><Metric label="Build / test" value={detail.test_status ?? detail.quality_gate?.status ?? selectedTask.test_status} /></div>
          <div className="rounded-xl border border-white/[.08] bg-black/15 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-slate-100">Repository binding</div>
                <p className="mt-1 text-[10px] leading-5 text-slate-400">Pin this task to a repository and optional base ref. Binding records immutable task evidence; it does not start a build, admit a job, or grant release authority.</p>
              </div>
              <Badge value={repositoryBound ? 'bound' : 'not bound'} />
            </div>
            {repositoryBound ? <div className="mt-3 space-y-2 rounded-xl border border-emerald-300/15 bg-emerald-300/[.03] p-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Metric label="Repository ref" value={repositoryBinding.repository_full_name ?? 'Not supplied'} />
                <Metric label="Base revision" value={repositoryBinding.base_revision ?? 'Not supplied'} />
                <Metric label="Base ref" value={repositoryBinding.base_ref ?? 'Not supplied'} />
              </div>
              <div className="rounded-lg border border-white/[.07] bg-black/20 p-2.5">
                <div className="font-mono text-[9px] uppercase tracking-[.15em] text-slate-500">Pinned immutable base SHA</div>
                <div className="mt-1 break-all font-mono text-[11px] leading-5 text-emerald-200">{repositoryBinding.base_sha || 'Not supplied by the binding response'}</div>
              </div>
              {!repositoryBinding.base_sha && <p className="text-[10px] leading-5 text-amber-100/80">The backend reported a bound repository without a recognized pinned base SHA. Refresh authoritative task evidence before relying on this binding.</p>}
            </div> : <p className="mt-3 rounded-lg border border-dashed border-white/10 bg-black/10 p-2.5 text-[10px] leading-5 text-slate-400">No repository is bound to this task. Select a connected repository or enter an explicit owner/name, then bind with the current task revision.</p>}
            <div className="mt-3 space-y-2">
              <div>
                <label htmlFor="kdo-engineering-repository-select" className="block text-[10px] font-medium text-slate-300">Connected repository inventory <span className="font-normal text-slate-500">(live records only)</span></label>
                <select id="kdo-engineering-repository-select" value={liveRepositories.some(repo => repo.full_name === repositoryFullName) ? repositoryFullName : ''} onChange={event => { const selected = liveRepositories.find(repo => repo.full_name === event.target.value); if (selected) { setRepositoryFullName(selected.full_name); if (selected.default_branch) setBaseRef(selected.default_branch); setBindValidationError(null); } }} disabled={bindingRepository || !liveRepositories.length} className="mt-1.5 h-9 w-full rounded-lg border border-white/10 bg-slate-950/70 px-2.5 text-xs text-slate-200 outline-none focus:border-cyan-300/40 disabled:opacity-50">
                  <option value="">{repositoryQuery.isLoading ? 'Loading connected repositories…' : liveRepositories.length ? 'Select a connected repository…' : 'No live repository inventory available'}</option>
                  {liveRepositories.map(repo => <option key={repo.id} value={repo.full_name}>{repo.full_name}{repo.private ? ' (private)' : ''}</option>)}
                </select>
                <p className="mt-1 text-[9px] leading-4 text-slate-500">{repositoryInventory.recordsAvailable ? `${liveRepositories.length} live repositories available. Selection only fills the fields below.` : 'Repository inventory is unavailable or unverified. Enter the repository explicitly below.'}</p>
              </div>
              <div>
                <label htmlFor="kdo-engineering-repository" className="block text-[10px] font-medium text-slate-300">Repository full name</label>
                <input id="kdo-engineering-repository" value={repositoryFullName} onChange={event => { setRepositoryFullName(event.target.value); setBindValidationError(null); }} maxLength={200} autoComplete="off" spellCheck={false} placeholder="owner/name" className="mt-1.5 h-9 w-full rounded-lg border border-white/10 bg-black/20 px-2.5 font-mono text-xs text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-300/40" />
              </div>
              <div>
                <label htmlFor="kdo-engineering-base-ref" className="block text-[10px] font-medium text-slate-300">Base ref <span className="font-normal text-slate-500">(optional; branch, tag, or commit)</span></label>
                <input id="kdo-engineering-base-ref" value={baseRef} onChange={event => { setBaseRef(event.target.value); setBindValidationError(null); }} maxLength={255} autoComplete="off" spellCheck={false} placeholder="main" className="mt-1.5 h-9 w-full rounded-lg border border-white/10 bg-black/20 px-2.5 font-mono text-xs text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-300/40" />
              </div>
              {bindValidationError && <div role="alert" className="rounded-lg border border-rose-300/20 bg-rose-300/[.05] p-2.5 text-[10px] leading-5 text-rose-100">{bindValidationError}</div>}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[9px] leading-4 text-slate-500">Expected task revision: <span className="font-mono text-slate-400">{Number.isInteger(taskRevision) ? taskRevision : 'unavailable'}</span>. The backend checks workspace operator authority, task revision, and repository policy. This action does not generate or approve a plan, admit a job, execute a build, merge, or deploy.</p>
                <button type="button" onClick={() => void bindRepository()} disabled={bindingRepository || !canBind || !repositoryFullName.trim()} className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-cyan-200/20 bg-cyan-300/[.08] px-3 text-xs text-cyan-100 disabled:opacity-40">{bindingRepository ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />Binding…</> : <><GitBranch className="h-3.5 w-3.5" />{repositoryBound ? 'Rebind repository' : 'Bind repository'}</>}</button>
              </div>
              {!canBind && <p className="text-[10px] text-slate-500">The current session role is not identified as a workspace operator. The backend remains the final authority.</p>}
            </div>
          </div>
          {detail && taskState === 'proposed' && !selectedTask?.evidence?.plan_review?.state && !detail?.evidence?.plan_review?.state && <div className="rounded-xl border border-cyan-200/15 bg-cyan-300/[.035] p-3"><div className="text-xs font-semibold text-cyan-100">Generate and review an engineering plan</div><p className="mt-1 text-[10px] leading-5 text-slate-400">The AI planner proposes steps through KDO’s configured LLM gateway. Its output is unverified model content: inspect and edit it before submitting. Generating a plan never starts code execution or grants release authority.</p><button type="button" onClick={() => void generatePlan()} disabled={generatingPlan || planBusy || !capabilities?.dynamic_agent_planning} className="mt-3 inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-violet-200/20 bg-violet-300/[.08] px-3 text-xs text-violet-100 disabled:opacity-40">{generatingPlan ? 'Generating proposal…' : 'Generate AI plan proposal'}</button>{!capabilities?.dynamic_agent_planning && <p className="mt-2 text-[10px] text-amber-100/80">AI planning is not configured on this backend instance.</p>}<label htmlFor="kdo-engineering-plan" className="mt-3 block text-[10px] font-medium text-slate-300">Plan steps (one per line; editable)</label><textarea id="kdo-engineering-plan" value={planText} onChange={e => setPlanText(e.target.value)} rows={4} maxLength={60000} placeholder={'Inspect the target repository and current architecture\nImplement the requested change in an isolated workspace\nRun relevant tests and independently verify the results'} className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/20 p-3 text-xs leading-5 text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-300/40" /><button type="button" onClick={() => void submitPlan()} disabled={planBusy || generatingPlan || !planText.trim()} className="mt-3 inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-cyan-200/20 bg-cyan-300/[.08] px-3 text-xs text-cyan-100 disabled:opacity-40">{planBusy ? 'Saving plan…' : 'Submit plan for independent review'}</button></div>}
          {waitingApproval && <div className="rounded-xl border border-amber-300/20 bg-amber-300/[.04] p-3"><div className="flex items-center gap-2 text-xs font-semibold text-amber-100"><ShieldCheck className="h-4 w-4" />Approval may be required</div><p className="mt-1 text-[10px] leading-5 text-slate-400">The backend checks operator permissions, task revision, policy, and reviewer independence. A visible button is not authority by itself.</p><div className="mt-3 flex gap-2"><button type="button" disabled={decisionBusy || !canReview} onClick={() => void decide('approve')} className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg border border-emerald-300/20 bg-emerald-300/[.06] px-3 text-xs text-emerald-100 disabled:opacity-40"><CheckCircle2 className="h-3.5 w-3.5" />Approve</button><button type="button" disabled={decisionBusy || !canReview} onClick={() => void decide('reject')} className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg border border-rose-300/20 bg-rose-300/[.05] px-3 text-xs text-rose-100 disabled:opacity-40"><XCircle className="h-3.5 w-3.5" />Reject</button></div>{!canReview && <p className="mt-2 text-[10px] text-slate-500">The current session role is not identified as an operator. The backend remains the final authority.</p>}</div>}
          <details className="rounded-xl border border-white/[.07] bg-black/15 p-3"><summary className="cursor-pointer text-xs text-slate-300">Structured task evidence</summary><div className="mt-3"><StructuredRecord value={detail}/></div></details></div> : <div className="py-8 text-center text-xs text-slate-500"><TerminalSquare className="mx-auto h-5 w-5 text-slate-600" /><p className="mt-3">Select a persisted task to inspect its details.</p></div>}
        </Panel>
        <Panel title="Execution and agent event stream" eyebrow="PERSISTED EVENT HISTORY" action={<span className="inline-flex items-center gap-1 text-[10px] text-slate-500"><Activity className="h-3 w-3" />5s refresh</span>}>
          {taskEvents.length ? <div className="max-h-[560px] space-y-2 overflow-auto pr-1">{taskEvents.map((event, index) => <article key={`${event.sequence ?? event.id ?? 'event'}-${index}`} className="rounded-xl border border-white/[.06] bg-white/[.02] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-mono text-[9px] uppercase tracking-wider text-cyan-200/80">{asText(event.event_type ?? event.type ?? event.kind, 'EVENT')}</span><span className="text-[9px] text-slate-600">{asText(event.created_at ?? event.timestamp ?? event.occurred_at, 'Time unavailable')}</span></div><p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-slate-300">{asText(event.summary ?? event.message ?? event.payload?.message ?? event.description, JSON.stringify(event.payload ?? event.data ?? {}))}</p>{event.agent_id || event.agent_name ? <div className="mt-2 text-[10px] text-slate-500">Agent: {asText(event.agent_name ?? event.payload?.agent_name ?? event.actor_id ?? event.agent_id)}</div> : null}</article>)}</div> : <div className="rounded-xl border border-dashed border-white/10 p-5 text-center"><Clock3 className="mx-auto h-5 w-5 text-slate-600" /><p className="mt-3 text-xs text-slate-400">No event records are currently available for this task.</p><p className="mt-1 text-[10px] text-slate-600">Events appear only when the backend provider returns persisted records.</p></div>}
        </Panel>
        <Panel title="Runtime integration truth" eyebrow="CONNECTION STATUS">
          <div className="space-y-3 text-xs"><div className="flex items-start justify-between gap-3"><span className="text-slate-400">Capabilities endpoint</span><Badge value={capabilities ? 'responding' : 'unavailable'} /></div><div className="flex items-start justify-between gap-3"><span className="text-slate-400">Provider configured</span><Badge value={providerConfigured ? 'reported configured' : 'not confirmed'} /></div><div className="flex items-start justify-between gap-3"><span className="text-slate-400">Workspace scope</span><span className="max-w-[60%] break-all text-right font-mono text-slate-300">{workspaceId || 'Missing'}</span></div><div className="flex items-start justify-between gap-3"><span className="text-slate-400">Dynamic agent planning</span><Badge value={capabilities?.dynamic_agent_planning ? 'connected' : 'not wired'} /></div><div className="flex items-start justify-between gap-3"><span className="text-slate-400">Sandbox execution</span><Badge value={capabilities?.sandbox_execution ? 'enabled' : 'disabled'} /></div><div className="flex items-start justify-between gap-3"><span className="text-slate-400">Task event transport</span><span className="text-right text-slate-300">HTTP polling, 5 seconds</span></div><p className="flex items-start gap-2 border-t border-white/[.06] pt-3 text-[10px] leading-5 text-slate-500"><ArrowUpRight className="mt-0.5 h-3 w-3 shrink-0" />A responding UI/API contract does not certify that dynamic agents, sandbox execution, PostgreSQL persistence, or the approval transaction are production-wired.</p></div>
        </Panel>
      </div>
    </div>
  </div>;
}
