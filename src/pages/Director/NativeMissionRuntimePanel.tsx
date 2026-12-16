import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/apiClient';
import { describeActivityType, describeActor, describeFieldValue } from '../../lib/activityLanguage';
import { runGovernedCommand, type CommandRunResult } from '../../lib/controlPlaneCommands';
import { DynamicSwarmPanel } from './DynamicSwarmPanel';
import { useStore } from '../../store/useStore';

type Props = { tasks: any[] | null; tasksObserved: boolean; tasksError?: string | null; onRefresh: () => void; operatorRole?: string; onMissionChange?: (missionId: string) => void };
type TimelinePayload = {
  mission_id?: string;
  workspace_id?: string;
  mission_version?: number;
  mission_status?: string;
  task_assignments?: Record<string, any>;
  engine_progress?: Record<string, any>;
  task_reconciliations?: Record<string, any>;
  pending_questions?: Record<string, any>;
  evidence_refs?: Array<Record<string, any>>;
  unresolved_disagreements?: string[];
  budget?: Record<string, any>;
  events?: any[];
  agents?: Record<string, any>;
};

function unwrap(value: any): any { return value?.data ?? value; }
function idempotency(): string { return window.crypto.randomUUID(); }

export function NativeMissionRuntimePanel({ tasks, tasksObserved, tasksError = null, onRefresh, operatorRole = 'viewer', onMissionChange }: Props) {
  const workspaceId = useStore((state) => state.workspaceId);
  const canOperate = ['operator', 'admin', 'owner'].includes(String(operatorRole).toLowerCase());
  const credentialStatus = useStore((state) => state.credentialStatus);
  const setCurrentPage = useStore((state) => state.setCurrentPage);
  const [missionIndex, setMissionIndex] = useState<any[] | null>(null);
  const [missionIndexError, setMissionIndexError] = useState<string | null>(null);
  const [missionIndexLoading, setMissionIndexLoading] = useState(true);
  const [selectedMissionId, setSelectedMissionId] = useState('');
  const missionRows = useMemo(() => missionIndex ?? [], [missionIndex]);
  const selectedMission = missionRows.find((mission) => String(mission?.mission_id) === selectedMissionId) ?? missionRows[0] ?? null;
  const missionId = String(selectedMission?.mission_id ?? '');

  useEffect(() => { onMissionChange?.(missionId); }, [missionId, onMissionChange]);
  const missionTasks = useMemo(
    () => (tasks ?? []).filter((task) => typeof task?.mission_id === 'string' && task.mission_id === missionId),
    [tasks, missionId],
  );
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [timeline, setTimeline] = useState<TimelinePayload | null>(null);
  const [timelineError, setTimelineError] = useState<string | null>(null);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [finalizingAdvisory, setFinalizingAdvisory] = useState(false);
  const [finalizationReceipt, setFinalizationReceipt] = useState<any>(null);
  const [finalizationError, setFinalizationError] = useState<string | null>(null);
  const [busyCommand, setBusyCommand] = useState<string | null>(null);
  const [commandResult, setCommandResult] = useState<CommandRunResult | null>(null);
  const [question, setQuestion] = useState('');
  const [recipientEngine, setRecipientEngine] = useState('meta_engine');
  const [recoveryReason, setRecoveryReason] = useState('The prior execution outcome requires authoritative verification.');

  const selectedTask = missionTasks.find((task) => String(task.id) === selectedTaskId) ?? missionTasks[0] ?? null;
  const taskId = String(selectedTask?.id ?? '');
  const sourceCollaborationRunId = (Array.isArray(selectedTask?.sources) ? selectedTask.sources : [])
    .map((source: unknown) => String(source))
    .find((source: string) => source.startsWith('collaboration_run:'))
    ?.slice('collaboration_run:'.length) ?? null;
  const admissionEvent = (timeline?.events ?? []).find((event: any) => String(event?.event_type ?? '') === 'mission.admitted');
  const journalCollaborationRunId = String(admissionEvent?.payload?.source_collaboration_run_id ?? '').trim() || sourceCollaborationRunId;
  const journalCollaborationDigest = String(admissionEvent?.payload?.source_collaboration_provenance_sha256 ?? '').trim();
  const assignment = timeline?.task_assignments?.[taskId] ?? null;
  const progress = timeline?.engine_progress?.[taskId] ?? null;
  const reconciliation = timeline?.task_reconciliations?.[taskId] ?? null;
  const pendingQuestions = Object.entries(timeline?.pending_questions ?? {})
    .map(([messageId, value]) => ({ messageId, ...(value as any) }));
  const evidenceRefs = Array.isArray(timeline?.evidence_refs) ? timeline.evidence_refs : [];
  const unresolvedDisagreements = Array.isArray(timeline?.unresolved_disagreements) ? timeline.unresolved_disagreements : [];
  const disagreementEvents = (timeline?.events ?? []).filter((event: any) =>
    String(event?.event_type ?? '') === 'engine.disagreement.detected'
  );
  const taskStatus = String(selectedTask?.status ?? '').toLowerCase();
  const budget = timeline?.budget ?? {};
  const peerEngines = ['meta_engine', 'condition_engine', 'content_intelligence'].filter((engineId) => engineId !== String(assignment?.engine_id ?? ''));

  useEffect(() => {
    if (peerEngines.length && !peerEngines.includes(recipientEngine)) setRecipientEngine(peerEngines[0]);
  }, [assignment?.engine_id, recipientEngine]);

  useEffect(() => {
    let cancelled = false;
    if (credentialStatus !== 'active' || !workspaceId) {
      setMissionIndex(null);
      setMissionIndexLoading(false);
      setMissionIndexError(credentialStatus !== 'active'
        ? 'An active authenticated gateway session is required.'
        : 'No workspace is bound to the authenticated gateway session. Open Workspaces and activate a workspace to bind the session.');
      return () => { cancelled = true; };
    }
    setMissionIndexLoading(true);
    api.getDirectorMissions(100, 0).then((response: any) => {
      if (cancelled) return;
      const failure = response?.message ?? response?.error;
      if (response?.ok === false || Number(response?.status) >= 400 || failure) {
        throw new Error(String(failure ?? 'Mission index unavailable'));
      }
      const payload = unwrap(response);
      if (!payload || !Array.isArray(payload.missions)) throw new Error('Mission index response did not contain a missions list');
      setMissionIndex(payload.missions);
      setMissionIndexError(null);
      setSelectedMissionId((current) => current && payload.missions.some((item: any) => String(item?.mission_id) === current) ? current : String(payload.missions[0]?.mission_id ?? ''));
    }).catch((error) => {
      if (!cancelled) {
        setMissionIndex(null);
        setMissionIndexError(error instanceof Error ? error.message : 'Mission index unavailable');
      }
    }).finally(() => { if (!cancelled) setMissionIndexLoading(false); });
    return () => { cancelled = true; };
  }, [credentialStatus, workspaceId]);

  useEffect(() => {
    if (!selectedMissionId && missionRows.length) setSelectedMissionId(String(missionRows[0]?.mission_id ?? ''));
    else if (selectedMissionId && !missionRows.some((item) => String(item?.mission_id) === selectedMissionId)) {
      setSelectedMissionId(missionRows.length ? String(missionRows[0]?.mission_id ?? '') : '');
    }
  }, [missionRows, selectedMissionId]);

  useEffect(() => {
    if (!selectedTaskId && missionTasks.length) setSelectedTaskId(String(missionTasks[0].id));
    else if (selectedTaskId && !missionTasks.some((task) => String(task.id) === selectedTaskId)) {
      setSelectedTaskId(missionTasks.length ? String(missionTasks[0].id) : '');
    }
  }, [missionTasks, selectedTaskId]);

  const refreshTimeline = useCallback(async () => {
    if (!missionId) { setTimeline(null); setTimelineError(null); return; }
    setTimelineLoading(true);
    try {
      const response = await api.getDirectorMissionTimeline(missionId, 100);
      const failure = response?.message ?? response?.error;
      if (response?.ok === false || Number(response?.status) >= 400 || failure) {
        throw new Error(String(failure ?? response?.error ?? 'Mission timeline unavailable'));
      }
      const payload = unwrap(response);
      if (!payload || !Array.isArray(payload.events)) throw new Error('Mission timeline response did not contain an event list');
      setTimeline(payload);
      setTimelineError(null);
    } catch (error) {
      setTimelineError(error instanceof Error ? error.message : 'Mission timeline unavailable');
    } finally {
      setTimelineLoading(false);
    }
  }, [missionId]);

  const finalizeAdvisoryMission = useCallback(async () => {
    if (!missionId || !canOperate || finalizingAdvisory) return;
    setFinalizingAdvisory(true); setFinalizationError(null); setFinalizationReceipt(null);
    try {
      const response: any = await api.finalizeDirectorAdvisoryMission(missionId);
      const payload = unwrap(response);
      if (response?.ok === false || response?.error || (response?.message && !payload?.status)) throw new Error(String(response?.message ?? response?.error ?? 'Director did not confirm advisory finalization'));
      setFinalizationReceipt(payload);
      await Promise.all([refreshTimeline(), api.getDirectorMissions(100, 0).then((result: any) => { const data = unwrap(result); if (Array.isArray(data?.missions)) setMissionIndex(data.missions); }), Promise.resolve(onRefresh())]);
    } catch (error) { setFinalizationError(error instanceof Error ? error.message : 'Advisory mission finalization failed'); }
    finally { setFinalizingAdvisory(false); }
  }, [missionId, canOperate, finalizingAdvisory, refreshTimeline, onRefresh]);

  useEffect(() => { void refreshTimeline(); }, [refreshTimeline]);
  useEffect(() => {
    if (!missionId) return;
    const timer = window.setInterval(() => { void refreshTimeline(); }, 4000);
    return () => window.clearInterval(timer);
  }, [missionId, refreshTimeline]);

  const run = async (commandId: string, body: Record<string, unknown>): Promise<CommandRunResult> => {
    setBusyCommand(commandId);
    setCommandResult(null);
    try {
      const result = await runGovernedCommand(commandId, body);
      setCommandResult(result);
      if (result.ok) {
        await Promise.all([refreshTimeline(), Promise.resolve(onRefresh())]);
      }
      return result;
    } catch (error) {
      const failed: CommandRunResult = {
        ok: false,
        message: error instanceof Error ? error.message : 'Command failed before dispatch',
        lifecycle: 'failed',
        commandId,
        verification: 'not_supported',
      };
      setCommandResult(failed);
      return failed;
    } finally {
      setBusyCommand(null);
    }
  };

  const assign = () => {
    const operationId = idempotency();
    return run('director.mission.runtime.task.assign', {
      mission_id: missionId,
      task_id: taskId,
      engine_id: 'content_intelligence',
      capability: 'research.analyze',
      idempotency_key: operationId,
      correlation_id: operationId,
    });
  };

  const approve = () => run('director.task.approve', { task_id: taskId });

  const execute = () => {
    const objective = String(selectedTask?.description ?? selectedTask?.reason ?? 'Complete the approved mission task');
    const operationId = idempotency();
    return run('director.mission.runtime.task.execute', {
      mission_id: missionId,
      task_id: taskId,
      engine_id: String(assignment?.engine_id ?? 'content_intelligence'),
      objective,
      inputs: { topic: objective },
      idempotency_prefix: operationId,
      correlation_id: operationId,
      estimated_tokens: 1800,
      timeout_seconds: 75,
    });
  };

  const ask = () => {
    if (!question.trim()) return;
    const round = Math.min(Number(budget.rounds_used ?? 0) + 1, 3);
    return run('director.mission.runtime.engine.message', {
      mission_id: missionId,
      task_id: taskId,
      recipient_engine_id: recipientEngine,
      question: question.trim(),
      recipient_capability: recipientEngine === 'meta_engine' ? 'platform.health.snapshot' : 'research.analyze',
      context: String(selectedTask?.description ?? '').slice(0, 1000),
      recipient_inputs: {},
      message_id: idempotency(),
      idempotency_key: idempotency(),
      correlation_id: idempotency(),
      round_number: round,
    }).then((result) => { if (result.ok) setQuestion(''); });
  };

  const answer = (messageId: string) => run('director.mission.runtime.engine.message.answer', {
    mission_id: missionId,
    message_id: messageId,
    answer_message_id: idempotency(),
    idempotency_prefix: idempotency(),
    correlation_id: idempotency(),
  });

  const reviewRecovery = (decision: 'hold' | 'request_reconciliation') => {
    const operationId = idempotency();
    return run('director.mission.runtime.task.recovery.review', {
      mission_id: missionId,
      task_id: taskId,
      decision,
      reason: recoveryReason.trim(),
      idempotency_key: operationId,
      correlation_id: operationId,
    });
  };

  const reconcileAttempt = () => {
    const operationId = idempotency();
    return run('director.mission.runtime.task.reconcile', {
      mission_id: missionId,
      task_id: taskId,
      correlation_id: operationId,
    });
  };

  const events = [...(timeline?.events ?? [])].reverse().slice(0, 12);

  return (
    <section className="dx-mission-runtime rounded-2xl border border-cyan-500/20 bg-slate-950/70 p-3 sm:p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[.18em] text-cyan-300/70">Native orchestration runtime</div>
          <h3 className="mt-1 text-sm font-semibold text-slate-100">Mission execution & engine collaboration</h3>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">Real native engine adapters, durable mission events, and KCPG-governed task decisions. Collaboration remains advisory.</p>
        </div>
        <button onClick={() => void refreshTimeline()} disabled={!missionId || timelineLoading} className="rounded-lg border border-slate-700 px-3 py-2 text-[10px] text-slate-300 disabled:opacity-40">{timelineLoading ? 'Refreshing…' : 'Refresh timeline'}</button>
      </div>

      <div className="dx-mission-runtime__signal" aria-live="polite">
        <div><span>WORKSPACE MISSION INDEX</span><strong>{missionIndex === null ? 'UNAVAILABLE' : missionIndexLoading ? 'SYNCING' : `${missionRows.length} ADMITTED`}</strong></div>
        <div><span>SELECTED MISSION</span><strong>{missionId ? missionId.slice(0, 18) : 'NONE SELECTED'}</strong></div>
        <div><span>LINKED TASKS</span><strong>{tasksObserved && tasks !== null ? missionTasks.length : 'UNKNOWN'}</strong></div>
        <div><span>JOURNAL EVENTS</span><strong>{timeline?.events?.length ?? '—'}</strong></div>
        <div className={`dx-mission-runtime__sync ${timelineError || missionIndexError || tasksError ? 'is-warning' : timelineLoading || missionIndexLoading ? 'is-syncing' : 'is-ready'}`}><i/>{timelineError || missionIndexError || tasksError ? 'SOURCE ATTENTION' : timelineLoading || missionIndexLoading ? 'SYNCING' : 'LIVE OBSERVATION'}</div>
      </div>

      {missionId && String(selectedMission?.status ?? timeline?.mission_status ?? '').toLowerCase() === 'running' && canOperate && (
        <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[.04] p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0"><div className="text-xs font-semibold text-cyan-100">Advisory mission closure</div><p className="mt-1 text-[10px] leading-relaxed text-slate-400">Ask Director to validate terminal agents and pending handoffs, then close this advisory cycle for review. Tasks remain unapproved and publishing authority is not granted.</p></div>
            <button type="button" onClick={() => void finalizeAdvisoryMission()} disabled={finalizingAdvisory || !timeline || timelineLoading} className="shrink-0 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 text-[10px] font-semibold text-cyan-100 hover:bg-cyan-400/15 disabled:cursor-not-allowed disabled:opacity-40">{finalizingAdvisory ? 'Reconciling…' : 'Reconcile advisory mission'}</button>
          </div>
          {finalizationError && <div role="alert" className="mt-2 rounded-lg border border-rose-500/20 bg-rose-500/5 p-2 text-[10px] text-rose-200">{finalizationError}</div>}
          {finalizationReceipt && <div className="mt-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2 text-[10px] text-emerald-100">Director confirmed: {String(finalizationReceipt.status ?? 'status unknown')} · phase {String(finalizationReceipt.phase ?? 'unknown')} · authority {String(finalizationReceipt.authority ?? 'unknown')} · publishing authority {finalizationReceipt.publishing_authority_granted === false ? 'not granted' : 'not confirmed'}.</div>}
        </div>
      )}

      {missionIndexLoading ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-4 text-xs text-slate-400">Loading the authenticated workspace mission index…</div>
      ) : missionIndex === null ? (
        <div className="rounded-xl border border-dashed border-amber-700/40 p-4 text-xs text-amber-200">
          <div>Mission index unavailable: {missionIndexError ?? 'No authoritative response'}. The runtime will not infer missions from task labels.</div>
          <button type="button" onClick={() => setCurrentPage('workspaces')} className="mt-3 rounded-lg border border-cyan-300/30 bg-cyan-300/10 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-cyan-100">Open workspace selector</button>
        </div>
      ) : missionRows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-4 text-xs text-slate-400">The authenticated mission index returned no admitted missions for this workspace.</div>
      ) : !tasksObserved ? (
        <div className="space-y-3">
          <label className="block space-y-1"><span className="text-[10px] uppercase tracking-wider text-slate-500">Mission</span><select value={missionId} onChange={(event) => { setSelectedMissionId(event.target.value); setSelectedTaskId(''); }} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200">{missionRows.map((mission) => <option key={String(mission.mission_id)} value={String(mission.mission_id)}>{String(mission.mission_id)} · {String(mission.status ?? 'unknown')}</option>)}</select></label>
          <div className="rounded-xl border border-dashed border-slate-700 p-4 text-xs text-slate-400">{tasksError ? `Task feed unavailable: ${tasksError}` : 'Waiting for an authoritative workspace task-feed observation…'}</div>
        </div>
      ) : tasks === null ? (
        <div className="rounded-xl border border-dashed border-amber-700/40 p-4 text-xs text-amber-200">The task endpoint responded, but its collection shape was not recognised. No empty-task conclusion is inferred.</div>
      ) : missionTasks.length === 0 ? (
        <div className="space-y-3">
          <label className="block space-y-1"><span className="text-[10px] uppercase tracking-wider text-slate-500">Mission</span><select value={missionId} onChange={(event) => { setSelectedMissionId(event.target.value); setSelectedTaskId(''); }} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200">{missionRows.map((mission) => <option key={String(mission.mission_id)} value={String(mission.mission_id)}>{String(mission.mission_id)} · {String(mission.status ?? 'unknown')}</option>)}</select></label>
          <div className="grid grid-cols-2 gap-2"><div className="rounded-lg border border-white/10 bg-slate-900/60 p-3"><div className="text-[9px] uppercase text-slate-500">Mission state</div><div className="mt-1 text-xs font-semibold text-slate-100">{describeFieldValue('status', timeline?.mission_status ?? selectedMission?.status ?? 'unknown')}</div></div><div className="rounded-lg border border-white/10 bg-slate-900/60 p-3"><div className="text-[9px] uppercase text-slate-500">Mission version</div><div className="mt-1 text-xs font-semibold text-slate-100">{timeline?.mission_version ?? selectedMission?.version ?? 'UNKNOWN'}</div></div></div>
          {timelineError && <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-[11px] text-amber-200">{timelineError}</div>}
          <div className="rounded-xl border border-black/15 p-3"><div className="text-xs font-medium text-slate-100">Mission collaboration timeline</div><div className="mt-1 text-[9px] text-slate-500">{timeline?.events?.length ?? 0} recorded events · newest first</div>{(timeline?.events ?? []).length ? <ol className="mt-2 space-y-2">{[...(timeline?.events ?? [])].reverse().slice(0, 12).map((event: any, index: number) => <li key={String(event.event_id ?? event.sequence_number ?? index)} className="border-l border-cyan-500/30 pl-3"><div className="text-[10px] text-cyan-100">{String(event.event_type ?? 'event')}</div><div className="text-[9px] text-slate-500">#{String(event.sequence_number ?? '?')} · {String(event.actor_id ?? event.actor_type ?? 'Director')}</div></li>)}</ol> : <div className="mt-2 text-[10px] text-slate-500">No events were returned for this mission.</div>}</div>
          <DynamicSwarmPanel missionId={missionId} taskId="" taskLabel="Mission-level specialist activity" agents={timeline?.agents ?? {}} events={timeline?.events ?? []} missionBudget={timeline?.budget ?? {}} canOperate={false} onRefresh={refreshTimeline} />
          <div className="rounded-lg border border-dashed border-slate-700 p-3 text-[10px] text-slate-400">No task rows are currently linked to this admitted mission in the observed task feed. Mission state and event history remain available; task operations are not shown without a selected task.</div>
        </div>
      ) : (
        <>
          <label className="block space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-slate-500">Mission</span>
            <select value={missionId} onChange={(event) => { setSelectedMissionId(event.target.value); setSelectedTaskId(''); }} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200">
              {missionRows.map((mission) => <option key={String(mission.mission_id)} value={String(mission.mission_id)}>{String(mission.mission_id)} · {String(mission.status ?? 'unknown')}</option>)}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-slate-500">Mission task</span>
            <select value={taskId} onChange={(event) => setSelectedTaskId(event.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200">
              {missionTasks.map((task) => <option key={String(task.id)} value={String(task.id)}>{String(task.description ?? task.id)} · {String(task.status ?? 'unknown')} · {String(task.mission_id)}</option>)}
            </select>
          </label>

          {journalCollaborationRunId && <div className="rounded-lg border border-cyan-500/15 bg-cyan-500/5 px-3 py-2 text-[10px] text-cyan-100/80">Origin collaboration run: <span className="font-mono">{journalCollaborationRunId}</span>{admissionEvent?.payload?.source_collaboration_run_id ? <span className="ml-2 text-emerald-300">· mission journal</span> : <span className="ml-2 text-slate-500">· task metadata fallback</span>}{journalCollaborationDigest && <div className="mt-1 text-slate-400">Source fingerprint: <span className="font-mono text-cyan-200">{journalCollaborationDigest.slice(0, 20)}…</span><span className="ml-1 text-slate-500">· SHA-256 reference</span></div>}</div>}

          <div className="dx-mission-runtime__metrics grid grid-cols-2 gap-2 md:grid-cols-4">
            <div className="rounded-lg border border-white/10 bg-slate-900/60 p-3"><div className="text-[9px] uppercase text-slate-500">Mission state</div><div className="mt-1 text-xs font-semibold text-slate-100">{describeFieldValue('status', timeline?.mission_status ?? 'unknown')}</div></div>
            <div className="rounded-lg border border-white/10 bg-slate-900/60 p-3"><div className="text-[9px] uppercase text-slate-500">Mission version</div><div className="mt-1 text-xs font-semibold text-slate-100">{timeline?.mission_version ?? 'UNKNOWN'}</div></div>
            <div className="rounded-lg border border-white/10 bg-slate-900/60 p-3"><div className="text-[9px] uppercase text-slate-500">Task state</div><div className="mt-1 text-xs font-semibold text-slate-100">{describeFieldValue('status', taskStatus || 'unknown')}</div></div>
            <div className="rounded-lg border border-white/10 bg-slate-900/60 p-3"><div className="text-[9px] uppercase text-slate-500">Reasoning rounds</div><div className="mt-1 text-xs font-semibold text-slate-100">{budget.rounds_used ?? 0} / {budget.max_rounds ?? 3}</div></div>
          </div>

          {timelineError && <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-[11px] text-amber-200">{timelineError}</div>}

          <DynamicSwarmPanel missionId={missionId} taskId={taskId} taskLabel={String(selectedTask?.description ?? selectedTask?.reason ?? taskId)} agents={timeline?.agents ?? {}} events={timeline?.events ?? []} missionBudget={timeline?.budget ?? {}} canOperate={canOperate} onRefresh={refreshTimeline} />

          <div className="rounded-xl border border-white/10 bg-slate-900/45 p-3 space-y-3">
            <div>
              <div className="text-xs font-medium text-slate-100">Evidence & disagreement register</div>
              <div className="mt-1 text-[10px] text-slate-500">Engine-submitted evidence references and explicitly journaled disagreements. The panel does not invent consensus or infer a disagreement that the Director has not recorded.</div>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Evidence references · {evidenceRefs.length}</div>
                {evidenceRefs.length ? evidenceRefs.map((item, index) => (
                  <div key={String(item.ref ?? index)} className="rounded-lg border border-white/5 bg-black/15 p-2">
                    <div className="break-all text-[10px] text-cyan-100">{String(item.ref ?? 'Reference not supplied')}</div>
                    <div className="mt-1 text-[9px] text-slate-500">Source: {String(item.source_engine ?? 'unknown engine')} · Task: {String(item.task_id ?? 'unscoped')}</div>
                  </div>
                )) : <div className="rounded-lg border border-dashed border-slate-700 p-3 text-[10px] text-slate-500">No evidence references have been recorded for this mission.</div>}
              </div>
              <div className="space-y-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Unresolved disagreements · {unresolvedDisagreements.length}</div>
                {unresolvedDisagreements.length ? unresolvedDisagreements.map((disagreementId) => {
                  const event = disagreementEvents.find((item: any) => String(item?.payload?.disagreement_id ?? '') === String(disagreementId));
                  const attribution = event ? ('Recorded by ' + String(event.actor_id ?? event.actor_type ?? 'Director')) : 'Recorded disagreement details unavailable in this event window';
                  return <div key={String(disagreementId)} className="rounded-lg border border-amber-500/15 bg-amber-500/5 p-2">
                    <div className="break-all text-[10px] font-medium text-amber-100">{String(event?.payload?.summary ?? disagreementId)}</div>
                    <div className="mt-1 text-[9px] text-slate-500">Disagreement ID: {String(disagreementId)} · {attribution}</div>
                  </div>;
                }) : <div className="rounded-lg border border-dashed border-slate-700 p-3 text-[10px] text-slate-500">No unresolved disagreements are recorded in the current mission snapshot.</div>}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-slate-900/45 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><div className="text-xs font-medium text-slate-100">Task assignment</div><div className="mt-1 text-[10px] text-slate-500">Assignment does not approve execution.</div></div>
              <div className="text-[10px] text-cyan-200">{assignment?.engine_id ? `${assignment.engine_id} · ${assignment.capability}` : 'No engine assigned'}</div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => void assign()} disabled={!missionId || !timeline || !canOperate || !!assignment || !!busyCommand} className="rounded-lg border border-cyan-700/50 bg-cyan-950/30 px-3 py-2 text-[10px] text-cyan-100 disabled:opacity-40">{busyCommand === 'director.mission.runtime.task.assign' ? 'Assigning…' : 'Assign Content Intelligence'}</button>
              <button onClick={() => void approve()} disabled={!missionId || !canOperate || taskStatus !== 'approval_required' || !!busyCommand} className="rounded-lg border border-amber-700/50 bg-amber-950/20 px-3 py-2 text-[10px] text-amber-100 disabled:opacity-40">{busyCommand === 'director.task.approve' ? 'Approving…' : 'Approve task'}</button>
              <button onClick={() => void execute()} disabled={!missionId || !timeline || !canOperate || taskStatus !== 'approved' || !assignment || !!busyCommand} className="rounded-lg border border-emerald-700/50 bg-emerald-950/20 px-3 py-2 text-[10px] text-emerald-100 disabled:opacity-40">{busyCommand === 'director.mission.runtime.task.execute' ? 'Executing…' : 'Execute approved task'}</button>
            </div>
            {typeof progress === 'number' && <div className="mt-3 text-[10px] text-slate-400">Engine progress: {Math.round(progress)}% · {String(assignment?.engine_id ?? 'engine unknown')}</div>}
          </div>

          {['executing', 'failed', 'blocked'].includes(taskStatus) && (
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 space-y-3">
              <div>
                <div className="text-xs font-medium text-amber-100">Execution recovery review</div>
                <div className="mt-1 text-[10px] leading-relaxed text-slate-400">The previous attempt may have crossed an external side-effect boundary. Review decisions are journalled; inspection never replays the engine and cannot approve a retry.</div>
              </div>
              <label className="block space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-slate-500">Operator review reason</span>
                <textarea value={recoveryReason} onChange={(event) => setRecoveryReason(event.target.value)} maxLength={1000} rows={2} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200" />
              </label>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => void reviewRecovery('hold')} disabled={!canOperate || !recoveryReason.trim() || !!busyCommand} className="rounded-lg border border-amber-700/50 px-3 py-2 text-[10px] text-amber-100 disabled:opacity-40">{busyCommand === 'director.mission.runtime.task.recovery.review' ? 'Recording review…' : 'Record hold'}</button>
                <button onClick={() => void reviewRecovery('request_reconciliation')} disabled={!canOperate || !recoveryReason.trim() || !!busyCommand} className="rounded-lg border border-amber-700/50 bg-amber-950/20 px-3 py-2 text-[10px] text-amber-100 disabled:opacity-40">Request reconciliation</button>
                <button onClick={() => void reconcileAttempt()} disabled={!canOperate || !assignment || !!busyCommand} className="rounded-lg border border-cyan-700/50 bg-cyan-950/20 px-3 py-2 text-[10px] text-cyan-100 disabled:opacity-40">{busyCommand === 'director.mission.runtime.task.reconcile' ? 'Inspecting attempt…' : 'Inspect exact attempt'}</button>
              </div>
              <div className="rounded-lg border border-white/5 bg-black/15 p-2 text-[10px]">
                <div className="font-medium text-slate-300">Latest journalled reconciliation</div>
                {reconciliation ? (
                  <>
                    <div className="mt-1 text-amber-100">{describeFieldValue('status', reconciliation.status ?? 'unknown')} · {reconciliation.authoritative === true ? 'authoritative' : 'not authoritative'}</div>
                    <div className="mt-1 break-all text-slate-500">Attempt reference: {reconciliation.attempt_id ? 'recorded' : 'not supplied'} · Engine: {describeFieldValue('engine_id', reconciliation.engine_id ?? 'not supplied')}</div>
                    {reconciliation.evidence_ref && <div className="mt-1 break-all text-slate-500">Evidence: {String(reconciliation.evidence_ref)}</div>}
                    {reconciliation.summary && <div className="mt-1 text-slate-400">{String(reconciliation.summary)}</div>}
                  </>
                ) : <div className="mt-1 text-slate-500">No reconciliation observation has been journalled for this task.</div>}
              </div>
            </div>
          )}

          {assignment && (
            <div className="rounded-xl border border-white/10 bg-slate-900/45 p-3 space-y-2">
              <div className="text-xs font-medium text-slate-100">Engine-to-engine follow-up</div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <select value={recipientEngine} onChange={(event) => setRecipientEngine(event.target.value)} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200">
                  {peerEngines.map((engineId) => <option key={engineId} value={engineId}>{engineId === 'meta_engine' ? 'Meta Engine · platform health' : engineId === 'condition_engine' ? 'Condition Engine · brand health' : 'Content Intelligence · research'}</option>)}
                </select>
                <input value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={2000} placeholder="Ask the peer engine to challenge or clarify evidence…" className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200"/>
                <button onClick={() => void ask()} disabled={!timeline || !question.trim() || !canOperate || pendingQuestions.length > 0 || Number(budget.rounds_used ?? 0) >= Number(budget.max_rounds ?? 3) || !!busyCommand} className="rounded-lg border border-cyan-700/50 bg-cyan-950/30 px-3 py-2 text-[10px] text-cyan-100 disabled:opacity-40">{busyCommand === 'director.mission.runtime.engine.message' ? 'Sending…' : 'Ask engine'}</button>
              </div>
              {pendingQuestions.length > 0 && <div className="space-y-2">{pendingQuestions.map((item) => <div key={item.messageId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/15 bg-amber-500/5 p-2"><div className="text-[10px] text-slate-300">Pending response for task reference from {describeFieldValue('engine_id', item.to_engine)} · round {String(item.round ?? '?')}</div><button onClick={() => void answer(item.messageId)} disabled={!canOperate || !!busyCommand} className="rounded border border-amber-700/50 px-2 py-1 text-[9px] text-amber-100 disabled:opacity-40">{busyCommand === 'director.mission.runtime.engine.message.answer' ? 'Consulting…' : 'Request response'}</button></div>)}</div>}
            </div>
          )}

          <div className="rounded-xl border border-white/10 bg-black/15 p-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div><div className="text-xs font-medium text-slate-100">Mission collaboration timeline</div><div className="mt-1 text-[9px] text-slate-500">Durable journal events · newest first</div></div>
              <div className="text-[9px] tabular-nums text-slate-500">{timeline?.events?.length ?? 0} recorded events</div>
            </div>
            {events.length ? <ol className="relative ml-1 space-y-0 border-l border-cyan-500/20 pl-4">
              {events.map((event, index) => {
                const occurredAt = event.occurred_at ?? event.published_at ?? event.created_at ?? event.timestamp;
                const parsedAt = occurredAt ? new Date(occurredAt) : null;
                const timeLabel = parsedAt && !Number.isNaN(parsedAt.getTime()) ? parsedAt.toLocaleString() : 'Timestamp not supplied';
                const eventCode = String(event.event_type ?? 'event');
                const eventType = describeActivityType(eventCode);
                const actor = describeActor(event.actor_type, 'KDO system');
                const summary = String(event?.payload?.summary ?? event?.payload?.description ?? '').trim();
                return <li key={String(event.id ?? event.sequence_number ?? index)} className="relative border-b border-white/5 py-3 last:border-b-0">
                  <span className="absolute -left-[21px] top-4 h-2 w-2 rounded-full border border-cyan-300/60 bg-slate-950"/>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-cyan-100">{eventType}</div>
                      {summary && <div className="mt-1 break-words text-[10px] leading-relaxed text-slate-300">{summary}</div>}
                      <div className="mt-1 text-[9px] text-slate-500">Recorded by: {actor}</div>
                      <details className="mt-1"><summary className="cursor-pointer text-[9px] text-slate-600">Technical event code</summary><code className="mt-1 block break-all text-[9px] text-slate-500">{eventCode}</code></details>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-[9px] text-slate-400">#{String(event.sequence_number ?? '?')}</div>
                      <time className="mt-1 block text-[9px] text-slate-500">{timeLabel}</time>
                    </div>
                  </div>
                </li>;
              })}
            </ol> : <div className="rounded-lg border border-dashed border-slate-700 p-3 text-[10px] text-slate-500">No mission events returned yet. This is an observed empty journal response, not an inferred execution history.</div>}
          </div>
        </>
      )}

      {commandResult && <div className={`rounded-lg border p-3 text-[10px] ${commandResult.ok ? 'border-emerald-700/40 bg-emerald-950/20 text-emerald-100' : 'border-rose-700/40 bg-rose-950/20 text-rose-100'}`}>{describeFieldValue('status', commandResult.lifecycle)} · {commandResult.message}</div>}
      <div className="text-[9px] leading-relaxed text-slate-500">Mission collaboration is advisory. Only separately approved tasks can be executed. Publishing, financial, credential, destructive, and other external actions remain outside this runtime and require their own Action Kernel governance.</div>
    </section>
  );
}