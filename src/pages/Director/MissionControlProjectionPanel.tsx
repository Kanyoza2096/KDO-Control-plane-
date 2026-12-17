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
  Users,
} from 'lucide-react';
import { api } from '../../lib/apiClient';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { describeMissionControlRefreshFailure } from '../../lib/missionControlFailure';
import { MissionControlRefreshNotice } from '../../components/mission/MissionControlRefreshNotice';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { describeActivityType, describeFieldValue } from '../../lib/activityLanguage';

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
  const [stagingDraft, setStagingDraft] = useState(false);
  const [draftHandoffError, setDraftHandoffError] = useState('');
  const [draftHandoffReceipt, setDraftHandoffReceipt] = useState<AnyRecord | null>(null);
  const [workforceDesign, setWorkforceDesign] = useState<AnyRecord | null>(null);
  const [workforcePreview, setWorkforcePreview] = useState<AnyRecord | null>(null);
  const [workforceBusy, setWorkforceBusy] = useState<'design' | 'preview' | null>(null);
  const [workforceError, setWorkforceError] = useState('');

  useEffect(() => {
    if (!rows.length) {
      if (selectedMissionId) setSelectedMissionId('');
      return;
    }
    if (!selectedMissionId || !rows.some((row) => String(row.mission_id) === selectedMissionId)) {
      setSelectedMissionId(String(rows[0]?.mission_id ?? ''));
    }
  }, [rows, selectedMissionId]);

  useEffect(() => {
    setDraftHandoffError('');
    setDraftHandoffReceipt(null);
    setWorkforceDesign(null);
    setWorkforcePreview(null);
    setWorkforceError('');
  }, [selectedMissionId]);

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
  const selectedMission = rows.find((row) => String(row.mission_id) === selectedMissionId) ?? null;
  const nodes = asList(taskGraph.nodes);
  const edges = asList(taskGraph.edges);
  const engines = asList(consultations.engines);
  const recommendationItems = asList(recommendation.items);
  const recoveryEvents = asList(recoveryHistory.events);
  const missionEvents = asList(projection.events);
  const agentRecords = asRecord(projection.agents);
  const specialistContributions = Object.entries(agentRecords)
    .map(([agentId, value]) => ({
      agentId,
      agent: asRecord(value),
      contribution: asRecord(asRecord(value).contribution),
    }))
    .filter(({ contribution }) => Object.keys(contribution).length > 0);
  const finalDecisionEvent = missionEvents
    .filter((event) => String(event?.event_type ?? '') === 'mission.partial' && String(event?.actor_type ?? '') === 'director' && typeof asRecord(event?.payload).reason === 'string')
    .sort((a, b) => Number(b?.sequence_number ?? 0) - Number(a?.sequence_number ?? 0))[0] ?? null;
  const finalDecision = asText(asRecord(finalDecisionEvent?.payload).reason, '');
  const missionEvidenceRefs = asList(projection.evidence_refs);
  const evidenceLabel = (value: any): string => {
    if (typeof value === 'string') return value;
    const item = asRecord(value);
    return asText(item.reference, asText(item.evidence_ref, asText(item.ref, asText(item.source_ref, asText(item.title, asText(item.summary, 'Evidence reference recorded'))))));
  };

  const refreshError = control.isError ? control.error : missions.isError ? missions.error : null;
  const projectionObservedAt = projection.observed_at ?? projection.observedAt ?? projection.generated_at ?? projection.generatedAt
    ?? (control.dataUpdatedAt ? new Date(control.dataUpdatedAt).toISOString() : null);
  const failureView = useMemo(() => describeMissionControlRefreshFailure({
    error: refreshError,
    missionCount: rows.length,
    hasProjection,
    observedAt: hasProjection
      ? projectionObservedAt
      : missions.dataUpdatedAt
        ? new Date(missions.dataUpdatedAt).toISOString()
        : null,
  }), [refreshError, rows.length, hasProjection, projectionObservedAt, missions.dataUpdatedAt]);

  const planValue = asText(projection.plan_id, asText(selectedMission?.plan_id, hasProjection ? 'NOT RECORDED' : 'UNREADABLE'));
  const objectiveDetail = objective.status === 'available'
    ? 'Approved plan objective available'
    : !hasProjection && failureView
      ? `${failureView.failure.headline} — objective not readable`
      : hasProjection ? 'Objective unavailable' : 'Projection not observed';
  const missionStatusDetail = hasProjection
    ? `Phase ${asText(projection.mission_phase, asText(selectedMission?.phase, 'unknown'))}`
    : failureView ? failureView.failure.headline : selectedMission ? 'From retained mission index' : 'Not observed';

  const hasCompletedTextDraft = specialistContributions.some(({ agent, contribution }) =>
    agent.engine_id === 'content_drafting'
    && agent.capability === 'content.draft_text'
    && String(agent.status ?? contribution.status).toLowerCase() === 'completed'
    && String(contribution.status ?? '').toLowerCase() === 'completed'
    && Boolean(String(contribution.summary ?? '').trim())
  );
  const canStageEditorialDraft = projection.mission_status === 'partial'
    && projection.mission_phase === 'review'
    && projection.execution_authority_granted === false
    && hasCompletedTextDraft;

  const stageEditorialDraft = async () => {
    if (!selectedMissionId || !canStageEditorialDraft || stagingDraft) return;
    setStagingDraft(true);
    setDraftHandoffError('');
    try {
      const receipt = unwrap(await api.stageDirectorMissionEditorialDraft(selectedMissionId));
      setDraftHandoffReceipt(asRecord(receipt));
      await control.refetch();
    } catch (error: any) {
      setDraftHandoffError(error?.message || 'The draft could not be staged. No publishing action was attempted.');
    } finally {
      setStagingDraft(false);
    }
  };

  const workforceBody = () => ({
    task_ids: nodes.map((node) => String(node.task_id ?? '')).filter(Boolean),
    objective: asText(objective.description, ''),
    success_criteria: asList(objective.success_criteria).map(String),
    constraints: asList(objective.constraints).map(String),
  });

  const runWorkforceAssessment = async (kind: 'design' | 'preview') => {
    if (!selectedMissionId || workforceBusy) return;
    setWorkforceBusy(kind);
    setWorkforceError('');
    try {
      const result = kind === 'design'
        ? await api.designDirectorMissionWorkforce(selectedMissionId, workforceBody())
        : await api.previewDirectorMissionWorkforce(selectedMissionId, workforceBody());
      const value = asRecord(unwrap(result));
      if (kind === 'design') {
        setWorkforceDesign(value);
        setWorkforcePreview(null);
      } else {
        setWorkforcePreview(value);
      }
    } catch (error: any) {
      setWorkforceError(error?.message || `Workforce ${kind} could not be completed. No agents were spawned.`);
    } finally {
      setWorkforceBusy(null);
    }
  };

  const workforceRoles = (value: AnyRecord | null) => {
    if (!value) return [];
    for (const key of ['roles', 'role_designs', 'assignments', 'proposed_roles', 'workforce', 'validated_roles']) {
      if (Array.isArray(value[key])) return value[key];
    }
    return [];
  };
  const workforceGaps = (value: AnyRecord | null) => {
    if (!value) return [];
    for (const key of ['proposed_gaps', 'capability_gaps', 'deferred_roles', 'gaps', 'blocked_roles']) {
      if (Array.isArray(value[key])) return value[key];
    }
    return [];
  };
  const workforceStatus = (value: AnyRecord | null) =>
    value ? asText(value.status, asText(value.decision, asText(value.classification, value.accepted === true ? 'ASSESSMENT RECORDED' : 'RESULT RETURNED'))) : '';
  const workforceList = (value: AnyRecord | null, keys: string[]) => {
    if (!value) return [];
    for (const key of keys) if (Array.isArray(value[key])) return value[key];
    return [];
  };
  const workforceLabel = (item: any) => {
    const record = asRecord(item);
    return asText(record.name, asText(record.capability, asText(record.role_name, asText(record.role_id, asText(record.reason, 'Requirement')))));
  };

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
        <Badge variant={failureView ? 'warning' : 'cyan'} liveDot>{failureView ? failureView.badge : control.isFetching || missions.isFetching ? 'REFRESHING' : 'READ-ONLY'}</Badge>
        <button type="button" onClick={refresh} disabled={missions.isFetching || control.isFetching} className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-3 py-2 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/15 disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${missions.isFetching || control.isFetching ? 'animate-spin' : ''}`}/>Refresh projection</button>
      </div>
    </div>

    <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
      <label className="min-w-0 rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2.5 xl:col-span-2">
        <span className="text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500">Workspace mission</span>
        <select value={selectedMissionId} onChange={(event) => setSelectedMissionId(event.target.value)} disabled={!rows.length} className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-200 disabled:opacity-50">
          {!rows.length && <option value="">No missions returned</option>}
          {rows.map((mission) => <option key={String(mission.mission_id)} value={String(mission.mission_id)}>Mission · {describeFieldValue('status', mission.status ?? 'unknown')} · v{String(mission.version ?? '—')}</option>)}
        </select>
      </label>
      <Metric label="Mission status" value={describeFieldValue('status', asText(projection.mission_status, asText(selectedMission?.status, 'unknown')))} detail={missionStatusDetail} />
      <Metric label="Plan" value={planValue} detail={objectiveDetail} />
    </div>

    {failureView && <MissionControlRefreshNotice view={failureView} />}

    {missions.isError && !rows.length ? <AwaitingTelemetry error={missions.error} label="Mission index unavailable"/> : missions.isLoading && !rows.length ? <AwaitingTelemetry label="Loading workspace missions"/> : !rows.length ? <AwaitingTelemetry label="No workspace missions returned" detail="The mission index responded without any workspace-scoped missions. This is not treated as an empty successful mission."/> : !selectedMissionId ? <AwaitingTelemetry label="No mission selected"/> : control.isError && !hasProjection ? <AwaitingTelemetry error={control.error} label="Mission Control projection unavailable"/> : !hasProjection ? <AwaitingTelemetry label="Loading Mission Control projection"/> : <>
      <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2">
        <ProjectionCard title="Mission objective" subtitle="Approved strategic-plan context for this mission" icon={ListChecks} badge={<Badge variant={statusTone(objective.status)}>{describeFieldValue('status', asText(objective.status, 'unknown'))}</Badge>}>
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

        <ProjectionCard title="Governed admission boundary" subtitle="A recommendation is not a mission admission" icon={ShieldCheck} badge={<Badge variant="cyan">NO EXECUTION AUTHORITY</Badge>}>
          <div className="grid grid-cols-2 gap-2">
            <Metric label="Recommendation" value={admission.recommendation_is_not_admission === true ? 'ADVISORY ONLY' : 'UNKNOWN'} />
            <Metric label="Plan approval" value={admission.strategic_plan_approval_required === true ? 'SEPARATE' : 'UNKNOWN'} />
            <Metric label="Mission admission" value={admission.mission_admission_approval_required === true ? 'SEPARATE' : 'UNKNOWN'} />
            <Metric label="Execution authority" value={projection.execution_authority_granted === false ? 'NONE' : 'UNKNOWN'} />
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">Recommendations flow to a strategic plan, then to mission admission, as separate governed actions. The projection never auto-admits or auto-executes.</p>
        </ProjectionCard>
      </div>

      <ProjectionCard title="Mission health" subtitle="Health, lifecycle and recovery state projected from persisted mission events" icon={Activity} badge={<Badge variant={statusTone(health.classification)}>{describeFieldValue('status', asText(health.classification, 'unknown'))}</Badge>}>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <Metric label="Status" value={describeFieldValue('status', asText(projection.mission_status, 'unknown'))} />
          <Metric label="Phase" value={asText(projection.mission_phase, 'unknown')} />
          <Metric label="Version" value={asNumber(projection.mission_version) ?? '—'} />
          <Metric label="Recovery" value={describeFieldValue('status', asText(asRecord(projection.recovery).partial_result?.classification, 'unknown'))} />
        </div>
        {asList(health.reason_codes).length > 0 && <TextList title="Health reason codes" items={asList(health.reason_codes)}/>}
        {asList(health.reason_codes).includes('canonical_task_status_unrecognized') && <p className="mt-3 rounded-md border border-amber-500/15 bg-amber-500/[.04] px-3 py-2 text-[10px] leading-relaxed text-amber-100/75">The backend could not classify one or more persisted canonical task statuses. Task progress is therefore shown as not reported; this view will not infer completion from specialist contributions alone.</p>}
      </ProjectionCard>

      <ProjectionCard title="Adaptive workforce" subtitle="Read-only capability design and bounded runtime preview. No agent dispatch or authority change." icon={Users} badge={<Badge variant="cyan">ADVISORY ONLY</Badge>}>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void runWorkforceAssessment('design')} disabled={Boolean(workforceBusy) || !nodes.length} className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 text-[10px] font-semibold text-cyan-100 hover:bg-cyan-400/15 disabled:opacity-50">{workforceBusy === 'design' ? 'Designing…' : 'Design workforce'}</button>
          <button type="button" onClick={() => void runWorkforceAssessment('preview')} disabled={Boolean(workforceBusy) || !nodes.length} className="rounded-lg border border-violet-400/30 bg-violet-400/10 px-3 py-2 text-[10px] font-semibold text-violet-100 hover:bg-violet-400/15 disabled:opacity-50">{workforceBusy === 'preview' ? 'Previewing…' : 'Preview runtime'}</button>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-slate-500">Design identifies required expertise from this mission. Preview checks registered workforce capacity and constraints. Neither action spawns agents.</p>
        {workforceError && <p role="alert" className="mt-2 text-[10px] text-rose-200">{workforceError}</p>}
        {[['Design result', workforceDesign], ['Runtime preview', workforcePreview]].map(([label, result]: any) => result && <div key={label} className="mt-3 rounded-lg border border-white/[.07] bg-slate-900/55 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[11px] font-semibold text-slate-200">{label}</span><Badge variant={statusTone(workforceStatus(result))}>{workforceStatus(result)}</Badge></div>
          {asText(result.headline, '') && <p className="mt-2 text-[11px] leading-relaxed text-slate-200">{String(result.headline)}</p>}
          {asText(result.objective, '') && <p className="mt-2 text-[10px] text-slate-400">{String(result.objective)}</p>}
          <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-3">
            {[
              ['required capabilities', result.required_capabilities?.length],
              ['proposed roles', result.role_count ?? workforceRoles(result).length],
              ['deferred roles', result.deferred_role_count],
              ['validated roles', result.validated_role_count],
              ['blocked roles', result.blocked_role_count ?? (Array.isArray(result.blocked_roles) ? result.blocked_roles.length : undefined)],
              ['remaining budget · tokens', result.budget_remaining_tokens],
              ['estimated budget · tokens', result.estimated_tokens],
              ['runtime allowed', result.allowed],
              ['confidence', result.confidence],
              ['advisory only', result.advisory_only ?? (result.authority === 'advisory_only' ? true : undefined)],
              ['execution authority granted', result.execution_authority_granted],
            ].filter(([, value]) => value !== undefined && value !== null).map(([key, value]) => <Metric key={String(key)} label={String(key)} value={String(value)}/>)}
          </div>
          {workforceList(result, ['required_capabilities']).length > 0 && <div className="mt-3"><div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Required capabilities</div><ul className="mt-1 space-y-1">{workforceList(result, ['required_capabilities']).slice(0, 16).map((item: any, index: number) => <li key={index} className="text-[10px] text-slate-300">{workforceLabel(item)}</li>)}</ul></div>}
          {workforceRoles(result).length > 0 && <div className="mt-3"><div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">{label === 'Runtime preview' ? 'Validated specialist roles' : 'Proposed specialist roles'}</div><ul className="mt-1 space-y-2">{workforceRoles(result).slice(0, 12).map((role: any, index: number) => <li key={index} className="rounded-md border border-white/[.06] bg-slate-950/40 px-2 py-2 text-[10px] text-slate-300"><div className="font-semibold text-slate-200">{workforceLabel(role)}</div>{asText(asRecord(role).engine_id, '') && <div className="mt-0.5 text-slate-500">Engine · {String(asRecord(role).engine_id)}</div>}{asText(asRecord(role).capability, '') && <div className="mt-0.5 text-slate-400">Capability · {String(asRecord(role).capability)}</div>}{asList(asRecord(role).responsibilities).length > 0 && <div className="mt-1 text-slate-500">{asList(asRecord(role).responsibilities).slice(0, 3).join(' · ')}</div>}</li>)}</ul></div>}
          {workforceGaps(result).length > 0 && <div className="mt-3"><div className="text-[9px] font-semibold uppercase tracking-wider text-amber-200/70">{label === 'Runtime preview' ? 'Blocked roles / validation failures' : 'Capability gaps / deferred roles'}</div><ul className="mt-1 space-y-2">{workforceGaps(result).slice(0, 12).map((gap: any, index: number) => <li key={index} className="rounded-md border border-amber-500/10 bg-amber-500/[.035] px-2 py-2 text-[10px] text-amber-100/80"><div>{workforceLabel(gap)}</div>{asList(asRecord(gap).reason_codes).length > 0 && <div className="mt-0.5 text-amber-200/60">{asList(asRecord(gap).reason_codes).join(' · ')}</div>}{asList(asRecord(gap).failed_checks).length > 0 && <div className="mt-0.5 text-amber-200/60">Failed checks · {asList(asRecord(gap).failed_checks).join(', ')}</div>}</li>)}</ul></div>}
          {workforceList(result, ['capability_requirements']).length > 0 && <div className="mt-3"><div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Inferred capability requirements</div><ul className="mt-1 space-y-1">{workforceList(result, ['capability_requirements']).slice(0, 16).map((item: any, index: number) => <li key={index} className="text-[10px] text-slate-300">{workforceLabel(item)}{asText(asRecord(item).necessity, '') ? ` · ${String(asRecord(item).necessity)}` : ''}{asList(asRecord(item).task_ids).length > 0 ? ` · tasks ${asList(asRecord(item).task_ids).join(', ')}` : ''}</li>)}</ul></div>}
          {Object.keys(asRecord(asRecord(result.understanding).inference)).length > 0 && <div className="mt-3"><div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Inference diagnostics</div><div className="mt-1 grid grid-cols-2 gap-2 md:grid-cols-3"><Metric label="Provider" value={asText(asRecord(asRecord(result.understanding).inference).provider, 'not reported')}/><Metric label="Model" value={asText(asRecord(asRecord(result.understanding).inference).model, 'not reported')}/><Metric label="Model inference used" value={asRecord(asRecord(result.understanding).inference).used === true ? 'YES' : 'NO'}/></div>{asList(asRecord(result.understanding).reason_codes).length > 0 && <div className="mt-1 text-[9px] leading-relaxed text-amber-100/70">Understanding: {asList(asRecord(result.understanding).reason_codes).join(' · ')}</div>}</div>}
          {workforceList(result, ['reason_codes']).length > 0 && <div className="mt-3"><div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Assessment reasons</div><div className="mt-1 flex flex-wrap gap-1.5">{workforceList(result, ['reason_codes']).map((reason: any, index: number) => <span key={index} className="rounded border border-white/10 px-2 py-1 text-[9px] text-slate-400">{String(reason)}</span>)}</div></div>}
          <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-3">
            {['inference_provider', 'inference_model', 'inference', 'catalogue_fingerprint', 'design_id', 'authority', 'execution_authority_granted', 'execution_started'].filter((key) => result[key] !== undefined && result[key] !== null).map((key) => <Metric key={key} label={key.replace(/_/g, ' ')} value={typeof result[key] === 'object' ? JSON.stringify(result[key]) : String(result[key])}/>)}
          </div>
          {workforceRoles(result).length === 0 && workforceGaps(result).length === 0 && !result.headline && !result.reason_codes?.length && <p className="mt-2 text-[10px] text-amber-100/70">The service returned an assessment envelope but no role or gap detail. This is displayed as incomplete evidence, not as a successful workforce match.</p>}
        </div>)}
        <div className="mt-3 rounded-md border border-amber-500/15 bg-amber-500/[.04] px-3 py-2 text-[10px] leading-relaxed text-amber-100/75">Spawn remains a separate human-authorised action and is intentionally not available in this read-only assessment panel.</div>
      </ProjectionCard>

      <ProjectionCard title="Task graph" subtitle={`${asNumber(taskGraph.node_count) ?? nodes.length} nodes · ${asNumber(taskGraph.edge_count) ?? edges.length} dependencies`} icon={GitBranch} badge={<Badge variant={taskGraph.dependencies_available ? 'success' : 'warning'}>{taskGraph.dependencies_available ? 'DEPENDENCIES OBSERVED' : 'STATE ONLY'}</Badge>}>
        {nodes.length ? <div className="space-y-2">{nodes.slice(0, 8).map((node) => <div key={String(node.task_id)} className="rounded-lg border border-white/[0.07] bg-slate-900/55 p-3">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 break-words text-[11px] font-semibold text-slate-200">Task reference recorded</span><details className="mt-1"><summary className="cursor-pointer text-[9px] text-slate-500">Technical task reference</summary><code className="break-all text-[9px] text-slate-500">{String(node.task_id)}</code></details>
            <Badge variant={statusTone(node.status)}>{describeFieldValue('status', asText(node.status, 'NOT REPORTED'))}</Badge>
          </div>
          {node.description && <p className="mt-1 text-[10px] leading-relaxed text-slate-500">{String(node.description)}</p>}
          <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
            <Metric label="Engine" value={describeFieldValue('engine_id', node.engine_id)} />
            <Metric label="Capability" value={asText(node.capability)} />
            <Metric label="Progress" value={`${asNumber(asRecord(node.progress).percent) === null ? 'NOT REPORTED' : `${asNumber(asRecord(node.progress).percent)}%`}`} />
            <Metric label="Agents" value={asNumber(node.agent_count) ?? 0} />
          </div>
        </div>)}</div> : <p className="text-xs text-slate-500">No task nodes were reported for this mission.</p>}
        {edges.length > 0 && <div className="mt-3"><div className="text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500">Dependencies</div><div className="mt-1.5 flex flex-wrap gap-1.5">{edges.slice(0, 10).map((edge, index) => <span key={index} className="rounded-md border border-white/10 bg-slate-950/60 px-2 py-1 text-[10px] text-slate-400">{String(edge.prerequisite)} → {String(edge.dependent)}</span>)}</div></div>}
      </ProjectionCard>

      <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2">
        <ProjectionCard title="Consultations" subtitle={`${asNumber(consultations.engine_count) ?? engines.length} engines · ${asNumber(consultations.pending_handoff_count) ?? 0} pending handoffs`} icon={Workflow} badge={<Badge variant="cyan">ADVISORY</Badge>}>
          {engines.length ? <div className="space-y-2">{engines.slice(0, 8).map((engine) => <div key={String(engine.engine_id).replace(/[_-]+/g, ' ')} className="rounded-lg border border-white/[0.07] bg-slate-900/55 p-3">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2"><span className="min-w-0 break-words text-[11px] font-semibold text-slate-200">{describeFieldValue('engine_id', engine.engine_id)}</span><Badge variant={statusTone(engine.status)}>{describeFieldValue('status', asText(engine.status, 'unknown'))}</Badge></div>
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

        <ProjectionCard title="Advisory recommendation" subtitle={`${asNumber(recommendation.count) ?? recommendationItems.length} consolidated items`} icon={Sparkles} badge={<Badge variant={statusTone(recommendation.status)}>{describeFieldValue('status', asText(recommendation.status, 'unknown'))}</Badge>}>
          {recommendationItems.length ? <div className="space-y-2">{recommendationItems.slice(0, 6).map((item, index) => <div key={index} className="rounded-lg border border-white/[0.07] bg-slate-900/55 p-3"><p className="text-[11px] leading-relaxed text-slate-200">{String(item.recommendation)}</p><div className="mt-1.5 flex flex-wrap gap-2 text-[9px] uppercase tracking-wider text-slate-500">{item.task_id && <details><summary className="cursor-pointer">Task reference</summary><code>{String(item.task_id)}</code></details>}{item.engine_id && <span>Engine {describeFieldValue('engine_id', item.engine_id)}</span>}{item.confidence != null && <span>Confidence {String(item.confidence)}</span>}</div></div>)}</div> : <p className="text-xs text-slate-500">No advisory recommendation has been recorded from agent contributions.</p>}
          <div className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/[.06] px-3 py-2 text-[10px] leading-relaxed text-amber-100/80">Admission required: {recommendation.admission_required === true ? 'yes' : 'unknown'}. Recommendation → strategic plan → mission admission are separate governed transitions.</div>
        </ProjectionCard>
      </div>

      <ProjectionCard title="Director advisory decision & evidence" subtitle="The persisted conclusion, specialist findings and traceable evidence behind this mission" icon={ShieldCheck} badge={<Badge variant={finalDecision ? 'warning' : 'default'}>{finalDecision ? 'ADVISORY DECISION RECORDED' : 'DECISION NOT RECORDED'}</Badge>}>
        {finalDecision ? <div className="rounded-lg border border-cyan-500/15 bg-cyan-500/[.045] p-3">
          <div className="text-[9px] font-semibold uppercase tracking-[.13em] text-cyan-200/70">Director's final advisory decision</div>
          <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-200">{finalDecision}</p>
          <div className="mt-2 flex flex-wrap gap-2 text-[9px] text-slate-500">
            <span>Persisted event · {asText(finalDecisionEvent?.event_id, 'ID not supplied')}</span>
            {finalDecisionEvent?.sequence_number != null && <span>Sequence {String(finalDecisionEvent.sequence_number)}</span>}
            {finalDecisionEvent?.created_at && <span>{String(finalDecisionEvent.created_at)}</span>}
          </div>
        </div> : <p className="rounded-lg border border-white/[.07] bg-slate-900/40 p-3 text-xs leading-relaxed text-slate-400">No final advisory decision event was returned. The interface will not infer a conclusion from the mission status.</p>}
        {specialistContributions.length ? <div className="mt-3 space-y-2">
          <div className="text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500">Specialist findings</div>
          {specialistContributions.slice(0, 8).map(({ agentId, agent, contribution }) => <div key={agentId} className="rounded-lg border border-white/[.07] bg-slate-900/55 p-3">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
              <span className="min-w-0 break-words text-[11px] font-semibold text-slate-200">{asText(agent.role, describeFieldValue('engine_id', asText(agent.engine_id, agentId)))}</span>
              <Badge variant={statusTone(contribution.status ?? agent.status)}>{describeFieldValue('status', asText(contribution.status, asText(agent.status, 'unknown')))}</Badge>
            </div>
            {contribution.summary && <p className="mt-2 text-[11px] leading-relaxed text-slate-300">{String(contribution.summary)}</p>}
            <TextList title="Findings" items={asList(contribution.findings)}/>
            <TextList title="Recommended next steps" items={asList(contribution.recommendations)}/>
            <TextList title="Limitations" items={asList(contribution.limitations)}/>
            <div className="mt-2 flex flex-wrap gap-2 text-[9px] text-slate-500">
              {contribution.confidence != null && <span>Confidence · {String(contribution.confidence)}</span>}
              {contribution.recorded_at && <span>Recorded · {String(contribution.recorded_at)}</span>}
              {agent.engine_id && <span>Engine · {describeFieldValue('engine_id', agent.engine_id)}</span>}
            </div>
            {asList(contribution.evidence).length > 0 && <div className="mt-3">
              <div className="text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500">Evidence</div>
              <ul className="mt-1.5 space-y-1">{asList(contribution.evidence).slice(0, 8).map((item, index) => <li key={index} className="break-all rounded-md border border-white/[.06] bg-slate-950/55 px-2 py-1.5 font-mono text-[10px] text-cyan-100/80">{evidenceLabel(item)}</li>)}</ul>
            </div>}
          </div>)}
        </div> : <p className="mt-3 text-xs text-slate-500">No persisted specialist contribution records were returned.</p>}
        {missionEvidenceRefs.length > 0 && <div className="mt-3">
          <div className="text-[9px] font-semibold uppercase tracking-[.13em] text-slate-500">Mission evidence register · {missionEvidenceRefs.length}</div>
          <ul className="mt-1.5 space-y-1">{missionEvidenceRefs.slice(0, 12).map((item, index) => <li key={index} className="break-all rounded-md border border-white/[.06] bg-slate-950/55 px-2 py-1.5 font-mono text-[10px] text-cyan-100/80">{evidenceLabel(item)}</li>)}</ul>
        </div>}
        {canStageEditorialDraft && <div className="mt-3 rounded-lg border border-cyan-500/20 bg-cyan-500/[.045] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-cyan-100">Editorial handoff</div>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-400">Move this completed text contribution into the workspace Posts drafts inbox. This creates a reviewable draft only.</p>
            </div>
            <button type="button" onClick={() => void stageEditorialDraft()} disabled={stagingDraft} className="shrink-0 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 text-[10px] font-semibold text-cyan-100 hover:bg-cyan-400/15 disabled:cursor-not-allowed disabled:opacity-50">{stagingDraft ? 'Staging draft…' : 'Stage for editorial review'}</button>
          </div>
          {draftHandoffError && <p role="alert" className="mt-2 text-[10px] text-rose-200">{draftHandoffError}</p>}
          {draftHandoffReceipt?.draft_id && <div className="mt-2 rounded-md border border-emerald-500/20 bg-emerald-500/[.05] p-2 text-[10px] text-emerald-100">
            Draft staged · {String(draftHandoffReceipt.draft_id)} · <a href="/posts" className="underline underline-offset-2">Open Posts</a>
            <div className="mt-1 text-emerald-100/70">Editorial review pending. No task approval, publish authorization, scheduling or publication was created.</div>
          </div>}
        </div>}
        <div className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/[.05] px-3 py-2 text-[10px] leading-relaxed text-amber-100/80">Advisory only. This conclusion and its evidence do not approve pending tasks, grant execution authority or authorize remediation.</div>
      </ProjectionCard>

      <ProjectionCard title="Recovery history" subtitle={`${asNumber(recoveryHistory.count) ?? recoveryEvents.length} recovery-related timeline events`} icon={AlertTriangle} badge={<Badge variant={recoveryHistory.automatic_retry_permitted === false ? 'success' : 'warning'}>{recoveryHistory.automatic_retry_permitted === false ? 'NO AUTOMATIC RETRY' : 'RETRY UNKNOWN'}</Badge>}>
        {recoveryEvents.length ? <div className="space-y-2">{recoveryEvents.slice(-8).reverse().map((event, index) => <div key={String(event.event_id ?? index)} className="rounded-lg border border-white/[0.07] bg-slate-900/55 p-3">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2"><span className="min-w-0 break-words text-[11px] font-semibold text-slate-200">{describeActivityType(event.event_type)}</span><Badge variant={statusTone(event.status)}>{describeFieldValue('status', asText(event.status, 'observed'))}</Badge></div>
          <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-slate-500">{event.task_id && <details><summary className="cursor-pointer">Task reference</summary><code>{String(event.task_id)}</code></details>}{event.classification && <span>Class {String(event.classification)}</span>}{event.occurred_at && <span>{String(event.occurred_at)}</span>}</div>
          {asList(event.reason_codes).length > 0 && <div className="mt-1.5 flex flex-wrap gap-1.5">{asList(event.reason_codes).map((reason, reasonIndex) => <span key={reasonIndex} className="rounded border border-amber-500/20 bg-amber-500/[.06] px-1.5 py-0.5 text-[9px] text-amber-100/80">{String(reason).replace(/[_-]+/g, ' ')}</span>)}</div>}
        </div>)}</div> : <p className="text-xs text-slate-500">No recovery-related events were returned in the mission timeline.</p>}
      </ProjectionCard>
    </>}
  </section>;
}
