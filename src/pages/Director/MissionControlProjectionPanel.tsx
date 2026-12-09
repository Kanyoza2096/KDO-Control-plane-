import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  ListChecks,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';

type AnyRecord = Record<string, any>;

function unwrap(value: any): any {
  return value?.data ?? value;
}

function asRecord(value: any): AnyRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function asList(value: any): any[] {
  return Array.isArray(value) ? value : [];
}

function asText(value: any, fallback = '—'): string {
  return typeof value === 'string' && value.trim() ? value : fallback;
}

function asNumber(value: any): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function missionRows(value: any): AnyRecord[] {
  const payload = unwrap(value);
  if (Array.isArray(payload)) return payload;
  const record = asRecord(payload);
  if (Array.isArray(record.missions)) return record.missions;
  if (Array.isArray(record.items)) return record.items;
  return [];
}

function statusTone(status: any): 'success' | 'warning' | 'error' | 'cyan' | 'default' {
  const value = String(status ?? '').toLowerCase();
  if (['completed', 'verified', 'healthy', 'available', 'observed', 'complete'].includes(value)) return 'success';
  if (['failed', 'blocked', 'unavailable', 'critical', 'attention', 'ineffective'].includes(value)) return 'error';
  if (['executing', 'running', 'started', 'waiting', 'approval_required', 'assigned', 'approved', 'degraded', 'recovering'].includes(value)) return 'warning';
  if (['unknown', 'unestablished', 'none', ''].includes(value)) return 'default';
  return 'cyan';
}

function Metric({ label, value, detail }: { label: string; value: string | number; detail?: string }) {
  return <div className="min-w-0 rounded-lg border border-white/[0.07] bg-slate-900/55 px-3 py-2.5">
    <div className="text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500">{label}</div>
    <div className="mt-1 break-words text-sm font-semibold text-slate-100">{value}</div>
    {detail && <div className="mt-1 text-[10px] text-slate-500">{detail}</div>}
  </div>;
}

function TextList({ title, items }: { title: string; items: any[] }) {
  if (!items.length) return null;
  return <div className="mt-3">
    <div className="text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500">{title}</div>
    <ul className="mt-1.5 space-y-1.5">
      {items.slice(0, 8).map((item, index) => <li key={index} className="flex gap-2 text-[11px] leading-relaxed text-slate-300"><CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-cyan-400/70"/><span className="min-w-0 break-words">{String(item)}</span></li>)}
    </ul>
  </div>;
}

function ProjectionCard({ title, subtitle, icon: Icon, badge, children }: {
  title: string;
  subtitle: string;
  icon: typeof Activity;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return <Card variant="bordered" className="min-w-0 p-4 md:p-5">
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
      <div className="flex min-w-0 items-start gap-2">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300"/>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-100">{title}</div>
          <div className="mt-0.5 text-[10px] leading-relaxed text-slate-500">{subtitle}</div>
        </div>
      </div>
      {badge}
    </div>
    <div className="mt-3 min-w-0">{children}</div>
  </Card>;
}

export function MissionControlProjectionPanel() {
  const missions = useBackendQuery(['director', 'mission-control', 'missions'], () => api.getDirectorMissions(100, 0));
  const rows = useMemo(() => missionRows(missions.data), [missions.data]);
  const [selectedMissionId, setSelectedMissionId] = useState('');

  useEffect(() => {
    if (!rows.length) {
      if (selectedMissionId) setSelectedMissionId('');
      return;
    }
    if (!selectedMissionId || !rows.some((row) => String(row.mission_id) === selectedMissionId)) {
      setSelectedMissionId(String(rows[0]?.mission_id ?? ''));
    }
  }, [rows, selectedMissionId]);

  const control = useBackendQuery(
    ['director', 'mission-control', selectedMissionId],
    () => api.getDirectorMissionControl(selectedMissionId),
    { enabled: Boolean(selectedMissionId) },
  );

  const rawProjection = unwrap(control.data);
  const hasProjection = Boolean(rawProjection && typeof rawProjection === 'object' && !Array.isArray(rawProjection));
  const projection = asRecord(rawProjection);
  const objective = asRecord(projection.objective);
  const taskGraph = asRecord(projection.task_graph);
  const consultations = asRecord(projection.consultations);
  const recommendation = asRecord(projection.recommendation);
  const recoveryHistory = asRecord(projection.recovery_history);
  const admission = asRecord(projection.admission);
  const health = asRecord(projection.health);
  const workspacePolicyAutoAdmitted = admission.admission_type === 'workspace_policy'
    && admission.decision === 'auto_admit'
    && admission.approval_mode === 'none'
    && admission.requires_human_approval === false;
  const admissionPathLabel = workspacePolicyAutoAdmitted
    ? 'POLICY AUTO-ADMITTED'
    : admission.admission_type === 'legacy_or_unclassified'
      ? 'LEGACY APPROVAL PATH'
      : 'UNKNOWN';
  const approvalModeLabel = workspacePolicyAutoAdmitted
    ? 'NONE'
    : asText(admission.approval_mode, 'UNKNOWN').toUpperCase().replaceAll('_', ' ');
  const planApprovalLabel = workspacePolicyAutoAdmitted
    ? 'NOT REQUIRED'
    : admission.strategic_plan_approval_required === true ? 'REQUIRED' : 'UNKNOWN';
  const missionAdmissionLabel = workspacePolicyAutoAdmitted
    ? 'NOT REQUIRED'
    : admission.mission_admission_approval_required === true ? 'REQUIRED' : 'UNKNOWN';
  const selectedMission = rows.find((row) => String(row.mission_id) === selectedMissionId) ?? null;
  const planReference = asText(
    projection.workspace_plan_id,
    asText(projection.plan_id, asText(selectedMission?.workspace_plan_id, asText(selectedMission?.plan_id, 'NOT RECORDED'))),
  );
  const nodes = asList(taskGraph.nodes);
  const edges = asList(taskGraph.edges);
  const engines = asList(consultations.engines);
  const recommendationItems = asList(recommendation.items);
  const recoveryEvents = asList(recoveryHistory.events);

  const refresh = () => {
    void missions.refetch();
    if (selectedMissionId) void control.refetch();
  };

  return <section className="space-y-3" aria-label="Mission Control projection">
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3 rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/[.07] via-slate-950 to-violet-500/[.05] p-4">
      <div className="min-w-0">
        <div className="text-[10px] font-bold uppercase tracking-[.2em] text-cyan-200/70">Mission Control projection</div>
        <h2 className="mt-1.5 text-lg font-semibold text-white sm:text-xl">Persisted mission state. Advisory recommendations. Governed admission.</h2>
        <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-400">One read-only projection from the workspace mission runtime. It never mutates state, dispatches work, retries a provider or grants execution authority.</p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Badge variant={control.isError ? 'warning' : 'cyan'} liveDot>{control.isError ? (hasProjection ? 'STALE PROJECTION' : 'UNAVAILABLE') : control.isFetching ? 'REFRESHING' : 'READ-ONLY'}</Badge>
        <button type="button" onClick={refresh} disabled={missions.isFetching || control.isFetching} className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-3 py-2 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/15 disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${missions.isFetching || control.isFetching ? 'animate-spin' : ''}`}/>Refresh projection</button>
      </div>
    </div>

    <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
      <label className="min-w-0 rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2.5 xl:col-span-2">
        <span className="text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500">Workspace mission</span>
        <select value={selectedMissionId} onChange={(event) => setSelectedMissionId(event.target.value)} disabled={!rows.length} className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-200 disabled:opacity-50">
          {!rows.length && <option value="">No missions returned</option>}
          {rows.map((mission) => <option key={String(mission.mission_id)} value={String(mission.mission_id)}>{String(mission.mission_id)} · {String(mission.status ?? 'unknown')} · v{String(mission.version ?? '—')}</option>)}
        </select>
      </label>
      <Metric label="Mission status" value={asText(projection.mission_status, asText(selectedMission?.status, 'UNKNOWN')).toUpperCase()} detail={`Phase ${asText(projection.mission_phase, asText(selectedMission?.phase, 'unknown'))}`} />
      <Metric label="Plan" value={planReference} detail={objective.status === 'available' ? (objective.plan_type === 'workspace_native' ? 'Workspace plan objective available' : 'Strategic plan objective available') : 'Objective unavailable'} />
    </div>

    {(missions.isError || control.isError) && (rows.length > 0 || hasProjection) && <div className="rounded-lg border border-amber-500/20 bg-amber-500/[.06] px-3 py-2 text-[10px] leading-relaxed text-amber-100/80">Refresh failed. Showing the last successful {hasProjection ? 'projection' : 'mission list'} and its original observation state.</div>}

    {missions.isError && !rows.length ? <AwaitingTelemetry error={missions.error?.message} label="Mission index unavailable"/> : missions.isLoading && !rows.length ? <AwaitingTelemetry label="Loading workspace missions"/> : !rows.length ? <AwaitingTelemetry label="No workspace missions returned" detail="The mission index responded without any workspace-scoped missions. This is not treated as an empty successful mission."/> : !selectedMissionId ? <AwaitingTelemetry label="No mission selected"/> : control.isError && !hasProjection ? <AwaitingTelemetry error={control.error?.message} label="Mission Control projection unavailable"/> : !hasProjection ? <AwaitingTelemetry label="Loading Mission Control projection"/> : <>
      <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2">
        <ProjectionCard title="Mission objective" subtitle="Persisted strategic or workspace-native plan context for this mission" icon={ListChecks} badge={<Badge variant={statusTone(objective.status)}>{asText(objective.status, 'UNKNOWN').toUpperCase()}</Badge>}>
          {objective.status === 'available' ? <>
            <p className="text-xs leading-relaxed text-slate-300">{asText(objective.description, 'No objective description supplied.')}</p>
            {objective.summary && <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{String(objective.summary)}</p>}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Metric label="Plan" value={asText(objective.plan_id)} />
              <Metric label="Revision" value={asNumber(objective.revision_version) ?? '—'} />
            </div>
            <TextList title="Success criteria" items={asList(objective.success_criteria)}/>
            <TextList title="Constraints" items={asList(objective.constraints)}/>
          </> : <p className="text-xs leading-relaxed text-slate-400">{asText(objective.reason, 'The approved plan objective is not available for this mission.')}</p>}
        </ProjectionCard>

        <ProjectionCard title="Governed admission boundary" subtitle="Admission policy, human approval and execution authority are separate facts" icon={ShieldCheck} badge={<Badge variant="cyan">NO EXECUTION AUTHORITY</Badge>}>
          <div className="grid grid-cols-2 gap-2">
            <Metric label="Admission path" value={admissionPathLabel} />
            <Metric label="Approval mode" value={approvalModeLabel} />
            <Metric label="Plan approval" value={planApprovalLabel} />
            <Metric label="Mission admission" value={missionAdmissionLabel} />
            <Metric label="Execution authority" value={projection.execution_authority_granted === false || admission.execution_authority_granted === false ? 'NONE' : 'UNKNOWN'} />
            <Metric label="External actions" value={admission.external_action_authority_granted === false ? 'NOT AUTHORISED' : 'UNKNOWN'} />
            <Metric label="Policy revision" value={asNumber(admission.policy_revision) ?? '—'} />
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
            {workspacePolicyAutoAdmitted
              ? 'The current workspace policy pre-authorised this routine research mission without human admission approval. Its tasks remain planned; execution authority and external-action authority are still not granted.'
              : admission.admission_type === 'legacy_or_unclassified'
                ? 'This mission is on the legacy approval-ledger path. Its separate approval requirements remain in force; admission does not itself grant external-action authority.'
                : 'Admission evidence is incomplete. Do not infer that human approvals are either required or satisfied.'}
          </p>
        </ProjectionCard>
      </div>

      <ProjectionCard title="Mission health" subtitle="Health, lifecycle and recovery state projected from persisted mission events" icon={Activity} badge={<Badge variant={statusTone(health.classification)}>{asText(health.classification, 'UNKNOWN').toUpperCase()}</Badge>}>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <Metric label="Status" value={asText(projection.mission_status, 'UNKNOWN').toUpperCase()} />
          <Metric label="Phase" value={asText(projection.mission_phase, 'unknown')} />
          <Metric label="Version" value={asNumber(projection.mission_version) ?? '—'} />
          <Metric label="Recovery" value={asText(asRecord(projection.recovery).partial_result?.classification, 'UNKNOWN').toUpperCase()} />
        </div>
        {asList(health.reason_codes).length > 0 && <TextList title="Health reason codes" items={asList(health.reason_codes)}/>}
      </ProjectionCard>

      <ProjectionCard title="Task graph" subtitle={`${asNumber(taskGraph.node_count) ?? nodes.length} nodes · ${asNumber(taskGraph.edge_count) ?? edges.length} dependencies`} icon={GitBranch} badge={<Badge variant={taskGraph.dependencies_available ? 'success' : 'warning'}>{taskGraph.dependencies_available ? 'DEPENDENCIES OBSERVED' : 'STATE ONLY'}</Badge>}>
        {nodes.length ? <div className="space-y-2">{nodes.slice(0, 8).map((node) => <div key={String(node.task_id)} className="rounded-lg border border-white/[0.07] bg-slate-900/55 p-3">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 break-words text-[11px] font-semibold text-slate-200">{String(node.task_id)}</span>
            <Badge variant={statusTone(node.status)}>{asText(node.status, 'UNKNOWN').toUpperCase()}</Badge>
          </div>
          {node.description && <p className="mt-1 text-[10px] leading-relaxed text-slate-500">{String(node.description)}</p>}
          <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
            <Metric label="Engine" value={asText(node.engine_id)} />
            <Metric label="Capability" value={asText(node.capability)} />
            <Metric label="Progress" value={`${asNumber(asRecord(node.progress).percent) ?? 0}%`} />
            <Metric label="Agents" value={asNumber(node.agent_count) ?? 0} />
          </div>
        </div>)}</div> : <p className="text-xs text-slate-500">No task nodes were reported for this mission.</p>}
        {edges.length > 0 && <div className="mt-3"><div className="text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500">Dependencies</div><div className="mt-1.5 flex flex-wrap gap-1.5">{edges.slice(0, 10).map((edge, index) => <span key={index} className="rounded-md border border-white/10 bg-slate-950/60 px-2 py-1 text-[10px] text-slate-400">{String(edge.prerequisite)} → {String(edge.dependent)}</span>)}</div></div>}
      </ProjectionCard>

      <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2">
        <ProjectionCard title="Consultations" subtitle={`${asNumber(consultations.engine_count) ?? engines.length} engines · ${asNumber(consultations.pending_handoff_count) ?? 0} pending handoffs`} icon={Workflow} badge={<Badge variant="cyan">ADVISORY</Badge>}>
          {engines.length ? <div className="space-y-2">{engines.slice(0, 8).map((engine) => <div key={String(engine.engine_id)} className="rounded-lg border border-white/[0.07] bg-slate-900/55 p-3">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2"><span className="min-w-0 break-words text-[11px] font-semibold text-slate-200">{String(engine.engine_id)}</span><Badge variant={statusTone(engine.status)}>{asText(engine.status, 'UNKNOWN').toUpperCase()}</Badge></div>
            <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-3">
              <Metric label="Tasks" value={asNumber(engine.task_count) ?? 0} />
              <Metric label="Agents" value={asNumber(engine.agent_count) ?? 0} />
              <Metric label="Contributions" value={asNumber(engine.contribution_count) ?? 0} />
              <Metric label="Open questions" value={asNumber(engine.pending_question_count) ?? 0} />
              <Metric label="Challenges" value={asNumber(engine.open_challenge_count) ?? 0} />
              <Metric label="Handoffs" value={asNumber(engine.pending_handoff_count) ?? 0} />
            </div>
            {engine.last_contribution_at && <div className="mt-2 text-[10px] text-slate-500">Last contribution · {String(engine.last_contribution_at)}</div>}
          </div>)}</div> : <p className="text-xs text-slate-500">No engine consultation activity was reported.</p>}
        </ProjectionCard>

        <ProjectionCard title="Advisory recommendation" subtitle={`${asNumber(recommendation.count) ?? recommendationItems.length} consolidated items`} icon={Sparkles} badge={<Badge variant={statusTone(recommendation.status)}>{asText(recommendation.status, 'UNKNOWN').toUpperCase()}</Badge>}>
          {recommendationItems.length ? <div className="space-y-2">{recommendationItems.slice(0, 6).map((item, index) => <div key={index} className="rounded-lg border border-white/[0.07] bg-slate-900/55 p-3"><p className="text-[11px] leading-relaxed text-slate-200">{String(item.recommendation)}</p><div className="mt-1.5 flex flex-wrap gap-2 text-[9px] uppercase tracking-wider text-slate-500">{item.task_id && <span>Task {String(item.task_id)}</span>}{item.engine_id && <span>Engine {String(item.engine_id)}</span>}{item.confidence != null && <span>Confidence {String(item.confidence)}</span>}</div></div>)}</div> : <p className="text-xs text-slate-500">No advisory recommendation has been recorded from agent contributions.</p>}
          <div className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/[.06] px-3 py-2 text-[10px] leading-relaxed text-amber-100/80">Admission required: {recommendation.admission_required === true ? 'yes' : 'unknown'}. Recommendation → strategic plan → mission admission are separate governed transitions.</div>
        </ProjectionCard>
      </div>

      <ProjectionCard title="Recovery history" subtitle={`${asNumber(recoveryHistory.count) ?? recoveryEvents.length} recovery-related timeline events`} icon={AlertTriangle} badge={<Badge variant={recoveryHistory.automatic_retry_permitted === false ? 'success' : 'warning'}>{recoveryHistory.automatic_retry_permitted === false ? 'NO AUTOMATIC RETRY' : 'RETRY UNKNOWN'}</Badge>}>
        {recoveryEvents.length ? <div className="space-y-2">{recoveryEvents.slice(-8).reverse().map((event, index) => <div key={String(event.event_id ?? index)} className="rounded-lg border border-white/[0.07] bg-slate-900/55 p-3">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2"><span className="min-w-0 break-words text-[11px] font-semibold text-slate-200">{String(event.event_type)}</span><Badge variant={statusTone(event.status)}>{asText(event.status, 'OBSERVED').toUpperCase()}</Badge></div>
          <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-slate-500">{event.task_id && <span>Task {String(event.task_id)}</span>}{event.classification && <span>Class {String(event.classification)}</span>}{event.occurred_at && <span>{String(event.occurred_at)}</span>}</div>
          {asList(event.reason_codes).length > 0 && <div className="mt-1.5 flex flex-wrap gap-1.5">{asList(event.reason_codes).map((reason, reasonIndex) => <span key={reasonIndex} className="rounded border border-amber-500/20 bg-amber-500/[.06] px-1.5 py-0.5 text-[9px] text-amber-100/80">{String(reason)}</span>)}</div>}
        </div>)}</div> : <p className="text-xs text-slate-500">No recovery-related events were returned in the mission timeline.</p>}
      </ProjectionCard>
    </>}
  </section>;
}
