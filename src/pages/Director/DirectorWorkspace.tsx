import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { api } from '../../lib/apiClient';
import { buildMissionContext } from '../../lib/missionContext';
import { describeActivityType, describeFieldValue } from '../../lib/activityLanguage';
import { DirectorMissionContextView } from '../../components/mission/DirectorMissionContextView';
import { useStore } from '../../store/useStore';
import { runGovernedCommand, type CommandRunResult } from '../../lib/controlPlaneCommands';
import { PageContainer } from '../../components/layout/PageContainer';
import { DirectorHeader } from './DirectorHeader';
import { DirectorStructuredData } from './DirectorStructuredData';
import { ModuleTruthBar } from '../../components/system/ModuleTruthBar';
import { OperationalActivityIndicator } from '../../components/ui/OperationalActivityIndicator';
import { NativeMissionRuntimePanel } from './NativeMissionRuntimePanel';
import { MissionControlProjectionPanel } from './MissionControlProjectionPanel';
import { PlatformIncidentInvestigationPanel } from './PlatformIncidentInvestigationPanel';
import { SwarmMissionControlPanel } from './SwarmMissionControlPanel';
import { PersistentSupervisionPanel } from './PersistentSupervisionPanel';
import { PublishingOperationsPanel } from './PublishingOperationsPanel';
import { DirectorCognitionPanel } from './DirectorCognitionPanel';
import { WorkspaceAdmissionPolicyPanel } from './WorkspaceAdmissionPolicyPanel';
import { SystemTestingAdvisoryPanel } from '../../components/system/SystemTestingAdvisoryPanel';
import { Activity, AlertTriangle, BrainCircuit, CircleHelp, GitBranch, ListChecks, Loader2, Megaphone, Play, RefreshCw, ShieldAlert, Sparkles, Square, Workflow } from 'lucide-react';

type FeedState = { value: any; error: string | null; observed: boolean; observedAt?: number | null; attemptedAt?: number | null };
type Feeds = { platformAuthority: FeedState; meta: FeedState; decisions: FeedState; alerts: FeedState; tasks: FeedState; capabilities: FeedState; initiatives: FeedState; recovery: FeedState; learningFailures: FeedState; learningContexts: FeedState; diagnostics: FeedState; missionGraph: FeedState; decisionContext: FeedState; signals: FeedState; commandTransactions: FeedState; authorityGuardian: FeedState; strategicPlans: FeedState; situation: FeedState; missions: FeedState };
type Tab = 'overview' | 'context' | 'cognition' | 'engineering' | 'publishing' | 'tasks' | 'swarm' | 'decisions' | 'plans' | 'capabilities' | 'learning' | 'collaboration' | 'diagnostics' | 'supervision';
const EMPTY_FEED: FeedState = { value: null, error: null, observed: false };
const EMPTY_FEEDS: Feeds = { platformAuthority: EMPTY_FEED, meta: EMPTY_FEED, decisions: EMPTY_FEED, alerts: EMPTY_FEED, tasks: EMPTY_FEED, capabilities: EMPTY_FEED, initiatives: EMPTY_FEED, recovery: EMPTY_FEED, learningFailures: EMPTY_FEED, learningContexts: EMPTY_FEED, diagnostics: EMPTY_FEED, missionGraph: EMPTY_FEED, decisionContext: EMPTY_FEED, signals: EMPTY_FEED, commandTransactions: EMPTY_FEED, authorityGuardian: EMPTY_FEED, strategicPlans: EMPTY_FEED, situation: EMPTY_FEED, missions: EMPTY_FEED };
const SAMPLE_STRATEGIC_PLAN = `# Strategic Plan: Establish a Reliable Engineering Swarm

## 1. Strategic Objective
Establish a reliable, observable and governance-compliant AI Software Engineering capability within KDO. The Engineering Worker and Swarm Runtime should coordinate engineering tasks while preserving human oversight and controlled execution.

## 2. Desired Outcomes
- Engineering tasks have persistent identities and traceable lifecycle states.
- Agent assignments, handoffs and results are observable.
- Engineering outputs include test and validation evidence.
- Failures, retries and resource usage are reported accurately.
- Consequential actions remain behind KDO governance.

## 3. Success Criteria
- Submitted tasks receive persistent identities and lifecycle states.
- Worker execution produces auditable task records.
- Agent assignments and handoffs are traceable.
- Completed tasks include verifiable test evidence.
- Failed or uncertain tasks are never reported as successful.
- Protected branches and deployments require separate authorization.
- Runtime health and resource consumption are measurable.

## 4. Workstreams
- Engineering Worker: verify registration, capability discovery, task submission and result reporting.
- Swarm Runtime: validate agent coordination, handoffs, timeout handling and recovery.
- Governance: verify operator attribution, authorization checks and audit trails.
- Observability: expose task status, failures, retries and resource consumption.

## 5. Constraints and Guardrails
- Keep Engineering Worker and Swarm Runtime disabled until separately authorized.
- Do not enable adaptive or enforce authority modes as part of this plan.
- Do not unpause brands or resume publishing.
- Do not modify protected branches, deploy or execute consequential operations without authorization.
- Treat missing evidence as unknown, not as success.

## 6. Dependencies
- Engineering Worker implementation and capability registration.
- Swarm Runtime implementation and persistent task records.
- KDO governance and authorization services.
- Available AI providers and operational telemetry.

## 7. Risks and Mitigations
- Provider instability: support controlled fallback and explicit failure reporting.
- Incomplete evidence: require verifiable evidence before completion claims.
- Resource exhaustion: apply budgets, limits and monitoring.
- Coordination failures: preserve traceable handoffs and recovery outcomes.

## 8. Governance Boundary
- Initial status: PROPOSED — NOT ADMITTED.
- Fresh read-only verification is required before admission.
- Mission admission, runtime activation and consequential execution are separate governed transitions.
- This plan does not itself authorize execution.`;
const TABS: { id: Tab; label: string; icon: typeof Activity }[] = [
  { id: 'overview', label: 'Mission Control', icon: Activity },
  { id: 'context', label: 'Mission context', icon: GitBranch },
  { id: 'cognition', label: 'Cognition & OODA', icon: BrainCircuit },
  { id: 'engineering', label: 'Engineering awareness', icon: GitBranch },
  { id: 'publishing', label: 'Publishing operations', icon: Megaphone },
  { id: 'collaboration', label: 'Collaboration', icon: Workflow },
  { id: 'decisions', label: 'Evidence & recommendation', icon: GitBranch },
  { id: 'plans', label: 'Strategy & admission', icon: ListChecks },
  { id: 'tasks', label: 'Mission runtime', icon: Play },
  { id: 'swarm', label: 'Swarm operations', icon: Workflow },
];
const SUPPORT_TABS: { id: Tab; label: string; icon: typeof Activity }[] = [
  { id: 'capabilities', label: 'Capabilities', icon: ListChecks },
  { id: 'learning', label: 'Learning', icon: BrainCircuit },
  { id: 'diagnostics', label: 'Diagnostics', icon: ShieldAlert },
  { id: 'supervision', label: 'Persistent supervision', icon: Activity },
];

function unwrap(value: any): any { return value?.data ?? value; }
function responseError(value: any): string | null {
  const payload = value?.data ?? value;
  if (value?.ok === false || payload?.ok === false) {
    return label(value?.message ?? payload?.message ?? value?.error ?? payload?.error, 'Backend reported an unsuccessful response');
  }
  if (typeof value?.error === 'string' || typeof payload?.error === 'string') {
    return value?.error ?? payload.error;
  }
  return null;
}
function rows(value: any, keys: string[]): any[] | null {
  const payload = unwrap(value);
  if (Array.isArray(payload)) return payload;
  for (const key of keys) {
    const candidate = payload?.[key] ?? payload?.data?.[key];
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === 'object') return Object.entries(candidate).map(([id, item]) => item && typeof item === 'object' ? { id, ...item } : { id, value: item });
  }
  return null;
}
function stamp(value: any): number | null {
  const raw = value?.executed_at ?? value?.completed_at ?? value?.timestamp ?? value?.created_at ?? value?.createdAt ?? value?.observed_at ?? value?.detected_at ?? value?.updated_at ?? value?.updatedAt ?? value?.generated_at;
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const parsed = typeof raw === 'number' ? (raw < 100000000000 ? raw * 1000 : raw) : Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : null;
}
function feedCondition(feed: FeedState): 'STALE' | 'UNAVAILABLE' | 'OBSERVED' | 'UNKNOWN' {
  if (feed.error) return feed.observed ? 'STALE' : 'UNAVAILABLE';
  return feed.observed ? 'OBSERVED' : 'UNKNOWN';
}
function feedConditionClass(feed: FeedState): string {
  const condition = feedCondition(feed);
  return condition === 'STALE' ? 'is-stale' : condition === 'UNAVAILABLE' ? 'is-warning' : condition === 'OBSERVED' ? 'is-observed' : 'is-unknown';
}
function feedFreshness(feed: FeedState): string {
  const lastGood = feed.observedAt ? `Last good read · ${new Date(feed.observedAt).toLocaleString()}` : 'No successful read yet';
  const lastAttempt = feed.attemptedAt ? `Last attempt · ${new Date(feed.attemptedAt).toLocaleString()}` : 'No read attempt yet';
  return `${lastGood} · ${lastAttempt}`;
}
function FeedSource({ label: sourceLabel, route, feed }: { label: string; route: string; feed: FeedState }) {
  return <span className={`dx-situation-source ${feedConditionClass(feed)}`}><strong>{sourceLabel}</strong><small>{route}</small><small>{feedCondition(feed)} · {feedFreshness(feed)}</small>{feed.error && <small className="dx-situation-source__error">{feed.error}</small>}</span>;
}
function label(value: any, fallback = 'Unlabelled record'): string {
  if (typeof value === 'string' && value.trim()) return value;
  return fallback;
}

function parseStrategicPlanDraft(raw: string): { successCriteria: string[]; constraints: string[] } {
  const sections: Array<{ heading: string; body: string[] }> = [];
  let active: { heading: string; body: string[] } | null = null;
  for (const line of raw.split(/\r?\n/)) {
    const heading = line.match(/^#{1,6}\s+(.+)$/);
    if (heading) {
      if (active) sections.push(active);
      active = { heading: heading[1].replace(/^\d+[.)]\s*/, '').trim(), body: [] };
    } else if (active) {
      active.body.push(line);
    }
  }
  if (active) sections.push(active);
  const entries = (body: string[]) => body
    .map((line) => line.trim().replace(/^[-*+]\s+/, '').replace(/^\d+[.)]\s+/, '').trim())
    .filter(Boolean);
  const criteriaSection = sections.find((section) => /success criteria/i.test(section.heading));
  const successCriteria = criteriaSection ? entries(criteriaSection.body).slice(0, 20) : [];
  const constraintSections = sections.filter((section) => /constraints?|guardrails?|dependencies|risks?|governance boundary/i.test(section.heading));
  const constraints = constraintSections.flatMap((section) => entries(section.body).map((entry) => section.heading + ': ' + entry)).slice(0, 20);
  return { successCriteria, constraints };
}
function extractStrategicPlan(value: any): any | null {
  const queue: any[] = [value];
  const seen = new Set<any>();
  const preferredKeys = ['strategic_plan', 'strategicPlan', 'plan', 'proposal', 'result', 'data', 'outcome', 'payload'];
  for (let depth = 0; queue.length && depth < 80; depth += 1) {
    const current = queue.shift();
    if (!current || typeof current !== 'object' || seen.has(current)) continue;
    seen.add(current);
    if (typeof current.plan_id === 'string' || (current.objective && Array.isArray(current.steps))) return current;
    for (const key of preferredKeys) {
      const nested = current[key];
      if (nested && typeof nested === 'object') queue.push(nested);
    }
  }
  return null;
}
function StrategicPlanContent({ plan }: { plan: any }) {
  const objective = plan?.objective ?? {};
  const steps = Array.isArray(plan?.steps) ? plan.steps : [];
  const criteria = Array.isArray(objective?.success_criteria) ? objective.success_criteria : Array.isArray(plan?.success_criteria) ? plan.success_criteria : [];
  const title = objective?.title ?? plan?.title ?? plan?.summary;
  const description = objective?.description ?? plan?.description;
  return <div className="space-y-3">
    {title && <h3 className="text-sm font-semibold text-white">{String(title)}</h3>}
    {plan?.summary && <p className="text-xs leading-relaxed text-slate-300">{String(plan.summary)}</p>}
    {description && <div><div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-200/70">Objective</div><p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-300">{String(description)}</p></div>}
    {criteria.length > 0 && <div><div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-200/70">Success criteria</div><ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-slate-300">{criteria.map((item: any, index: number) => <li key={index}>{String(item)}</li>)}</ul></div>}
    {Array.isArray(objective?.constraints) && objective.constraints.length > 0 && <div><div className="text-[9px] font-semibold uppercase tracking-wider text-amber-200/70">Constraints and guardrails</div><ul className="mt-1 list-disc space-y-1 pl-4 text-[11px] text-slate-300">{objective.constraints.map((item: any, index: number) => <li key={index}>{String(item)}</li>)}</ul></div>}
    <div><div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-200/70">Proposed steps · {steps.length}</div>{steps.length ? <div className="mt-2 space-y-2">{steps.map((step: any, index: number) => <div key={String(step?.step_id ?? index)} className="rounded-lg border border-white/10 bg-black/15 p-3"><div className="text-xs font-medium text-slate-100">{String(step?.objective ?? step?.title ?? step?.step_id ?? 'Proposed step ' + (index + 1))}</div>{step?.rationale && <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{String(step.rationale)}</p>}<div className="mt-2 flex flex-wrap gap-2 text-[9px] text-slate-500"><span>{String(step?.sector ?? 'Sector not supplied')}</span><span>{String(step?.capability ?? 'Capability not supplied')}</span><span>Depends on: {Array.isArray(step?.depends_on) && step.depends_on.length ? step.depends_on.join(', ') : 'None reported'}</span></div>{step?.verification_method && <p className="mt-1 text-[10px] text-slate-400">Verification: {String(step.verification_method)}</p>}</div>)}</div> : <div className="text-[11px] text-slate-500">The returned plan contains no structured steps.</div>}</div>
    {plan?.plan_id && <div className="font-mono text-[10px] text-slate-500">Plan ID: {String(plan.plan_id)}</div>}
  </div>;
}

function dependencies(value: any): string[] {
  const raw = value?.dependencies ?? value?.depends_on ?? value?.prerequisites;
  return Array.isArray(raw) ? raw.map((item) => typeof item === 'string' ? item : String(item?.name ?? item?.id ?? 'Unlabelled dependency')) : [];
}
function posture(value: any): string {
  const raw = String(value ?? '').toLowerCase();
  if (['healthy', 'nominal', 'ok', 'running', 'ready'].includes(raw)) return 'HEALTHY';
  if (['degraded', 'warning', 'partial'].includes(raw)) return 'DEGRADED';
  if (['critical', 'failed', 'down', 'blocked', 'offline'].includes(raw)) return 'CRITICAL';
  if (['idle', 'stopped'].includes(raw)) return describeFieldValue('status', raw);
  return 'UNKNOWN';
}
function tone(status: string): string {
  if (status === 'HEALTHY' || status === 'READY' || status === 'VERIFIED') return 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10';
  if (status === 'DEGRADED' || status === 'PENDING' || status === 'IDLE') return 'text-amber-200 border-amber-500/30 bg-amber-500/10';
  if (status === 'CRITICAL' || status === 'FAILED' || status === 'BLOCKED') return 'text-rose-300 border-rose-500/30 bg-rose-500/10';
  return 'text-slate-300 border-slate-700 bg-slate-800/50';
}
function Panel({ title, eyebrow, children, action }: { title: string; eyebrow?: string; children: ReactNode; action?: ReactNode }) {
  return <section className="min-w-0 w-full max-w-full rounded-2xl border [&>*]:min-w-0 border-white/10 bg-slate-950/65 p-3 sm:p-4 md:p-5 shadow-[0_16px_50px_rgba(0,0,0,.16)]">
    <div className="mb-4 flex min-w-0 flex-wrap items-start justify-between gap-3"><div className="min-w-0">{eyebrow && <div className="text-[10px] font-semibold uppercase tracking-[.18em] text-cyan-300/70">{eyebrow}</div>}<h2 className="mt-1 break-words text-sm font-semibold text-slate-100">{title}</h2></div>{action}</div>{children}
  </section>;
}

function SupervisorEvidencePanel({ evidence, reconciliation, discovery }: { evidence: any; reconciliation?: any; discovery?: any }) {
  const observations = Array.isArray(evidence?.observations) ? evidence.observations : [];
  const rejected = Array.isArray(evidence?.rejected) ? evidence.rejected : [];
  const comparisons = Array.isArray(reconciliation?.comparisons) ? reconciliation.comparisons : [];
  const evidenceStatus = describeFieldValue('status', evidence?.status ?? 'unavailable');
  const reconciliationStatus = describeFieldValue('status', reconciliation?.status ?? 'unavailable');
  const counts = reconciliation?.counts ?? {};
  const coverage = reconciliation?.coverage ?? {};
  const discoveryEntries = discovery?.entries ?? {};
  const statusTone = evidenceStatus === 'COMPLETE' ? 'HEALTHY' : evidenceStatus === 'PARTIAL' ? 'DEGRADED' : ['INCONSISTENT', 'INVALID_SOURCE'].includes(evidenceStatus) ? 'CRITICAL' : 'UNKNOWN';
  const reconciliationTone = reconciliationStatus === 'AGREEMENT' ? 'HEALTHY' : reconciliationStatus === 'DISAGREEMENT' ? 'CRITICAL' : reconciliationStatus === 'PARTIAL' ? 'DEGRADED' : 'UNKNOWN';
  return <Panel title="Supervisor observation evidence" eyebrow="Meta Engine · authoritative contract">
    <div className="grid min-w-0 grid-cols-1 min-[420px]:grid-cols-2 gap-2 xl:grid-cols-4">
      <Metric title="Contract" value={String(evidence?.contract ?? 'UNKNOWN').replace('meta_engine.', '')} detail="Versioned observation schema"/>
      <Metric title="Evidence status" value={evidenceStatus} detail={String(evidence?.integrity_status ?? 'integrity unknown').replace(/_/g, ' ')} status={statusTone}/>
      <Metric title="Reported system state" value={describeFieldValue('status', evidence?.reported_system_status ?? 'unknown')} detail="Meta Engine's own summary"/>
      <Metric title="Accepted / rejected" value={`${evidence?.accepted_count ?? 'UNKNOWN'} / ${evidence?.rejected_count ?? 'UNKNOWN'}`} detail={`${evidence?.source_count ?? 'UNKNOWN'} source observations`}/>
    </div>
    <div className="mt-3 flex flex-wrap gap-2 text-[9px] text-slate-500">
      <span>Source: {String(evidence?.source ?? 'UNKNOWN')}</span>
      <span>Freshness window: {typeof evidence?.freshness_seconds === 'number' ? `${Math.round(evidence.freshness_seconds / 60)} min` : 'UNKNOWN'}</span>
      <span>Generated: {evidence?.generated_at ? new Date(evidence.generated_at).toLocaleString() : 'UNKNOWN'}</span>
      <span className="rounded-full border border-cyan-500/20 px-2 py-1 text-cyan-200">SUPERVISOR REPORTED</span>
    </div>
    <div className="mt-3 rounded-xl border border-white/10 bg-slate-900/45 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-200/80">Director cross-check</div>
        <span className={`rounded-full border px-2 py-1 text-[9px] ${tone(reconciliationTone)}`}>{reconciliationStatus}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px]">
        <span className="text-slate-300"><strong className="text-white">{String(counts.compared ?? '—')}</strong> compared</span>
        <span className="text-emerald-300"><strong>{String(counts.agreements ?? '—')}</strong> agreements</span>
        <span className="text-rose-300"><strong>{String(counts.disagreements ?? '—')}</strong> disagreements</span>
        <span className="text-amber-200"><strong>{String(counts.unmatched ?? '—')}</strong> unmatched</span>
        <span className="text-slate-400"><strong>{String(counts.unknown ?? '—')}</strong> unknown</span>
        {Number(counts.ambiguous ?? 0) > 0 && <span className="text-amber-200"><strong>{String(counts.ambiguous)}</strong> ambiguous</span>}
      </div>
      <div className="mt-2 text-[9px] leading-relaxed text-slate-500">Exact identity matching. Agreement is not independent verification; disagreements remain unresolved until evidence supports a conclusion.</div>
    </div>
    <details className="mt-3 rounded-xl border border-white/10 bg-slate-950/35">
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-3 py-3 text-[10px] font-semibold text-cyan-100">
        <span>Engine-level evidence</span>
        <span className="text-[9px] font-normal text-slate-500">{observations.length} observations · {comparisons.length} comparisons{rejected.length ? ` · ${rejected.length} rejected` : ''}</span>
      </summary>
      <div className="space-y-3 border-t border-white/5 p-3">
        {comparisons.length > 0 && <div className="space-y-1">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Per-engine reconciliation</div>
          {comparisons.map((item: any, index: number) => {
            const result = describeFieldValue('outcome', item.result ?? 'unknown');
            const resultTone = result === 'AGREEMENT' ? 'HEALTHY' : result === 'DISAGREEMENT' ? 'CRITICAL' : 'UNKNOWN';
            return <div key={String(item.service_id ?? index)} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/5 bg-black/15 px-3 py-2 text-[10px]">
              <span className="text-slate-200">{String(item.service_id ?? 'Unknown source')}</span>
              <span className="text-slate-500">Meta: {String(item.supervisor_status ?? 'unknown')} · Director: {String(item.director_status ?? 'unmatched')}</span>
              <span className={`rounded-full border px-2 py-1 ${tone(resultTone)}`}>{result}</span>
            </div>;
          })}
        </div>}
        {observations.length ? <div className="space-y-2">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Meta Engine observations</div>
          {observations.map((item: any, index: number) => <div key={String(item.service_id ?? index)} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/5 bg-slate-900/55 px-3 py-2">
            <div className="min-w-0"><div className="text-xs font-medium text-slate-100">{String(item.service_id ?? 'Unknown service')}</div><div className="mt-1 text-[9px] text-slate-500">Observed {item.observed_at ? new Date(item.observed_at).toLocaleString() : 'time unavailable'} · age {typeof item.age_seconds === 'number' ? `${Math.round(item.age_seconds)}s` : 'unknown'} · version {String(item.source_version ?? 'not supplied')}</div></div>
            <span className={`rounded-full border px-2 py-1 text-[9px] ${tone(posture(item.status))}`}>{describeFieldValue('status', item.status ?? 'unknown')}</span>
          </div>)}
        </div> : <Empty title="No accepted observations" detail="The contract did not supply accepted engine observations. Missing evidence is not interpreted as healthy."/>}
        {rejected.length > 0 && <div className="rounded-lg border border-amber-500/15 bg-amber-500/[.04] p-3">
          <div className="text-[10px] font-semibold text-amber-100">Rejected evidence · {rejected.length}</div>
          <div className="mt-2 space-y-1">{rejected.map((item: any, index: number) => <div key={index} className="text-[9px] text-amber-100/70">{String(item.service_id ?? 'Unidentified source')} · {String(item.reason ?? 'rejected')}</div>)}</div>
        </div>}
      </div>
    </details>
    <div className="mt-3 border-t border-white/5 pt-3 text-[10px] leading-relaxed text-slate-500">{String(evidence?.policy?.interpretation ?? 'Supervisor-reported evidence is unavailable or has not been verified.')} This evidence grants no execution authority.</div>
  </Panel>;
}


function CollaborationExchangeTopology({ consultations }: { consultations: any[] }) {
  const outbound = consultations.flatMap((item) =>
    (Array.isArray(item?.follow_up_questions) ? item.follow_up_questions : []).map((exchange: any, index: number) => ({
      id: `out-${String(item?.engine ?? 'engine')}-${index}`,
      from: String(item?.engine ?? 'Unknown engine'),
      to: String(exchange?.to_engine ?? 'Peer not identified'),
      status: String(exchange?.status ?? 'unknown'),
      question: exchange?.question,
      answer: exchange?.answer,
      direction: 'Outbound follow-up',
    })),
  );
  const inbound = consultations.flatMap((item) =>
    (Array.isArray(item?.follow_up_responses) ? item.follow_up_responses : []).map((exchange: any, index: number) => ({
      id: `in-${String(item?.engine ?? 'engine')}-${index}`,
      from: String(exchange?.from_engine ?? 'Peer not identified'),
      to: String(item?.engine ?? 'Unknown engine'),
      status: String(exchange?.status ?? 'unknown'),
      question: exchange?.question,
      answer: exchange?.answer,
      direction: 'Inbound peer request',
    })),
  );
  const exchanges = [...outbound, ...inbound];
  return <Panel title="Engine-to-engine exchange topology" eyebrow="Directed collaboration · persisted follow-up records">
    <div className="mb-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
      <Metric title="Outbound follow-ups" value={String(outbound.length)} detail="Questions sent to peer engines"/>
      <Metric title="Inbound peer requests" value={String(inbound.length)} detail="Questions received by consulting engines"/>
    </div>
    {exchanges.length ? <div className="space-y-2">
      {exchanges.map((exchange) => <details key={exchange.id} className="rounded-xl border border-white/10 bg-slate-900/45 p-3">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
          <span className="min-w-0 text-xs font-semibold text-slate-100">{exchange.from.replace(/_/g, ' ')} <span className="px-1 text-cyan-300">→</span> {exchange.to.replace(/_/g, ' ')}</span>
          <span className={`rounded-full border px-2 py-1 text-[9px] ${tone(exchange.status.toUpperCase() === 'COMPLETED' ? 'HEALTHY' : exchange.status.toUpperCase() === 'FAILED' || exchange.status.toUpperCase() === 'UNAVAILABLE' ? 'DEGRADED' : 'UNKNOWN')}`}>{describeFieldValue('status', exchange.status)}</span>
        </summary>
        <div className="mt-2 text-[9px] uppercase tracking-wider text-slate-500">{exchange.direction}</div>
        <div className="mt-2 text-[10px] leading-relaxed text-slate-200">{label(exchange.question, 'Question text not supplied')}</div>
        <div className="mt-2 border-l border-cyan-500/25 pl-3 text-[10px] leading-relaxed text-slate-400">{label(exchange.answer, 'No persisted peer answer supplied')}</div>
      </details>)}
    </div> : <Empty title="No directed follow-up records" detail="This run contains no persisted outbound questions or inbound peer responses. The absence of records is not interpreted as successful collaboration."/>}
    <div className="mt-3 text-[9px] leading-relaxed text-slate-500">Edges are rendered only from persisted follow-up question and response records. They do not imply that every engine communicated directly, nor that an unanswered request was resolved.</div>
  </Panel>;
}

function ComparisonEvidenceBreakdown({ comparison }: { comparison: any }) {
  const groups = [
    { key: 'agreements', label: 'Agreements', tone: 'HEALTHY' },
    { key: 'disagreements', label: 'Disagreements', tone: 'CRITICAL' },
    { key: 'conflicts', label: 'Conflicts', tone: 'CRITICAL' },
    { key: 'unknowns', label: 'Unknowns', tone: 'UNKNOWN' },
    { key: 'unmatched', label: 'Unmatched evidence', tone: 'DEGRADED' },
  ];
  const observed = groups.filter(({ key }) => Array.isArray(comparison?.[key]));
  if (!observed.length) return <div className="mt-3 rounded-lg border border-white/5 bg-black/15 p-3 text-[10px] leading-relaxed text-slate-500">The comparison response does not expose itemised agreement, disagreement, conflict, unknown or unmatched collections. Its complete source payload is retained below; no category counts are inferred.</div>;
  return <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
    {observed.map(({ key, label: title, tone: status }) => (
      <div key={key} className="rounded-lg border border-white/10 bg-slate-950/45 p-3">
        <div className="flex items-center justify-between gap-2"><span className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">{title}</span><span className={`rounded-full border px-2 py-0.5 text-[9px] ${tone(status)}`}>{comparison[key].length} reported</span></div>
        {comparison[key].length ? <div className="mt-2 space-y-2">{comparison[key].slice(0, 6).map((item: any, index: number) => <details key={String(item?.id ?? item?.claim_id ?? item?.engine ?? index)} className="rounded-md border border-white/5 bg-black/15 p-2"><summary className="cursor-pointer text-[10px] text-slate-200">{label(item?.claim ?? item?.statement ?? item?.finding ?? item?.title ?? item?.engine ?? item?.id, `${title} item ${index + 1}`)}</summary><div className="mt-2 break-words text-[10px] text-slate-400"><DirectorStructuredData value={item}/></div></details>)}</div> : <div className="mt-2 text-[10px] text-slate-500">No items in this reported collection.</div>}
        {comparison[key].length > 6 && <div className="mt-2 text-[9px] text-slate-500">Showing 6 of {comparison[key].length}; full payload remains available below.</div>}
      </div>
    ))}
  </div>;
}

function Metric({ title, value, detail, status }: { title: string; value: string; detail: string; status?: string }) {
  return <div className="min-w-0 rounded-xl border border-white/10 bg-slate-900/70 p-3 sm:p-4"><div className="text-[10px] uppercase tracking-[.15em] text-slate-500">{title}</div><div className="mt-2 flex min-w-0 flex-wrap items-baseline gap-2"><div className="break-words text-xl font-semibold tracking-tight text-white sm:text-2xl">{value}</div>{status && <span className={`rounded-full border px-2 py-0.5 text-[9px] font-semibold ${tone(status)}`}>{status}</span>}</div><div className="mt-1 text-[11px] text-slate-500">{detail}</div></div>;
}
function Empty({ title, detail }: { title: string; detail: string }) {
  return <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/35 px-4 py-7 text-center"><CircleHelp className="mx-auto h-5 w-5 text-slate-500"/><div className="mt-2 text-xs font-medium text-slate-300">{title}</div><div className="mt-1 text-[11px] text-slate-500">{detail}</div></div>;
}
function FeedError({ name, error }: { name: string; error: string }) {
  return <div role="status" className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3 text-xs text-rose-200">
    <div>{name} unavailable: {error}</div>
    <div className="mt-1 text-[10px] text-rose-200/70">Any previously observed snapshot is retained for context, but must be treated as stale until this source refreshes successfully.</div>
  </div>;
}
function RecordList({ items, empty, render }: { items: any[] | null; empty: string; render: (item: any, index: number) => ReactNode }) {
  if (items === null) return <Empty title="Evidence unavailable" detail="The source has not returned a recognised collection. No zero count is inferred."/>;
  if (!items.length) return <Empty title="No records reported" detail={empty}/>;
  return <div className="space-y-2">{items.map((item, index) => <div key={String(item?.id ?? item?.decision_id ?? item?.plan_id ?? index)}>{render(item, index)}</div>)}</div>;
}

export function DirectorWorkspace() {
  const [tab, setTab] = useState<Tab>('overview');
  const [feeds, setFeeds] = useState<Feeds>(EMPTY_FEEDS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<number | null>(null);
  const [selectedCapability, setSelectedCapability] = useState<string | null>(null);
  const [selectedWorkspaceMissionId, setSelectedWorkspaceMissionId] = useState('');
  const [command, setCommand] = useState<CommandRunResult | null>(null);
  const [commandBusy, setCommandBusy] = useState(false);
  const [planBuilderOpen, setPlanBuilderOpen] = useState(false);
  const [planPasteText, setPlanPasteText] = useState('');
  const [planPasteStatus, setPlanPasteStatus] = useState<string | null>(null);
  const [planPrompt, setPlanPrompt] = useState('');
  const [planSuccessCriteria, setPlanSuccessCriteria] = useState('');
  const [planConstraints, setPlanConstraints] = useState('');
  const [planSourceCollaborationRunId, setPlanSourceCollaborationRunId] = useState<string | null>(null);
  const [planRevisionTarget, setPlanRevisionTarget] = useState<{
    planId: string;
    expectedSourceContextFingerprint: string;
    expectedRevision: number;
    idempotencyKey: string;
  } | null>(null);
  const [planSubmitBusy, setPlanSubmitBusy] = useState(false);
  const [planSubmitError, setPlanSubmitError] = useState<string | null>(null);
  const [createdPlanResult, setCreatedPlanResult] = useState<{ transactionId?: string; plan: any | null; message: string } | null>(null);
  const operatorRole = useStore((state) => state.operatorRole);
  const canReconcileCollaboration = ["owner", "admin", "operator", "superuser"].includes(String(operatorRole ?? "").toLowerCase());
  const directorPlanHandoff = useStore((state) => state.directorPlanHandoff);
  const setDirectorPlanHandoff = useStore((state) => state.setDirectorPlanHandoff);
  const [guardianConfirm, setGuardianConfirm] = useState<'lock' | 'unlock' | null>(null);
  const [guardianReason, setGuardianReason] = useState('');
  const [guardianBusy, setGuardianBusy] = useState(false);
  const [guardianMessage, setGuardianMessage] = useState<string | null>(null);
  const [capabilityHistory, setCapabilityHistory] = useState<{ value: any; error: string | null; loading: boolean }>({ value: null, error: null, loading: false });
  const [planVerification, setPlanVerification] = useState<{ planId: string | null; value: any; error: string | null; loading: boolean }>({ planId: null, value: null, error: null, loading: false });
  const [missionBrandIds, setMissionBrandIds] = useState<Record<string, Record<string, string>>>({});
  const [missionStageStates, setMissionStageStates] = useState<Record<string, { busy: boolean; message: string | null; error: string | null }>>({});
  const [collaborationRuns, setCollaborationRuns] = useState<any[] | null>(null);
  const [collaborationRunsLoading, setCollaborationRunsLoading] = useState(false);
  const [collaborationRunsError, setCollaborationRunsError] = useState<string | null>(null);
  const [selectedCollaborationRun, setSelectedCollaborationRun] = useState<any | null>(null);
  const [selectedCollaborationLoading, setSelectedCollaborationLoading] = useState(false);
  const [collaborationRecoveryAssessment, setCollaborationRecoveryAssessment] = useState<{ runId: string | null; value: any; error: string | null; loading: boolean }>({ runId: null, value: null, error: null, loading: false });
  const [collaborationReconciliationState, setCollaborationReconciliationState] = useState<{ runId: string | null; busy: boolean; message: string | null; error: string | null }>({ runId: null, busy: false, message: null, error: null });
  const [engineeringAwareness, setEngineeringAwareness] = useState<any | null>(null);
  const [engineeringAwarenessLoading, setEngineeringAwarenessLoading] = useState(false);
  const [engineeringAwarenessError, setEngineeringAwarenessError] = useState<string | null>(null);
  const latestCollaborationRun = useMemo(() => [...(collaborationRuns ?? [])].sort((a: any, b: any) => Date.parse(String(b?.created_at ?? '')) - Date.parse(String(a?.created_at ?? '')))[0] ?? null, [collaborationRuns]);

  const missionContext = useMemo(() => buildMissionContext({
    situation: feeds.situation.value,
    situationLoading: loading && !feeds.situation.observed,
    situationError: feeds.situation.error,
    directorTasks: feeds.tasks.value,
    directorTasksLoading: loading && !feeds.tasks.observed,
    directorTasksError: feeds.tasks.error,
    missions: feeds.missions.value,
    missionsLoading: loading && !feeds.missions.observed,
    missionsError: feeds.missions.error,
    missionGraph: feeds.missionGraph.value,
    missionGraphLoading: loading && !feeds.missionGraph.observed,
    missionGraphError: feeds.missionGraph.error,
  }), [feeds, loading]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    const requests: [keyof Feeds, () => Promise<any>][] = [
      ['meta', api.getDirectorMetaStatus],
      ['decisions', () => api.getDirectorDecisions(50)],
      ['alerts', () => api.getDirectorAlerts(50)],
      ['tasks', api.getDirectorTasks],
      ['situation', () => api.getCommandCenterSituation()],
      ['missions', () => api.getDirectorMissions(100, 0)],
      ['capabilities', api.getDirectorCapabilities],
      ['initiatives', api.getDirectorInitiatives],
      ['strategicPlans', api.getDirectorStrategicPlans],
      ['recovery', api.getDirectorRecoveryPlans],
      ['learningFailures', () => api.getDirectorLearningFailures(50)],
      ['learningContexts', api.getDirectorLearningContexts],
      ['diagnostics', api.getDirectorDiagnostics],
      ['missionGraph', api.getDirectorMissionGraph],
      ['decisionContext', api.getDirectorDecisionContext],
      ['signals', () => api.getDirectorSignals(50)],
      ['commandTransactions', () => api.getRecentCommandTransactions(50)],
      ['authorityGuardian', api.getCommandAuthorityGuardian],
      ['platformAuthority', api.getPlatformAuthorityCheck],
    ];
    const results = await Promise.all(requests.map(async ([key, load]) => {
      const attemptedAt = Date.now();
      try {
        const value = await load();
        const responseFailure = responseError(value);
        return [key, responseFailure
          ? { value: null, error: responseFailure, observed: false, attemptedAt, observedAt: null }
          : { value, error: null, observed: true, attemptedAt, observedAt: Date.now() }] as const;
      } catch (error) {
        return [key, { value: null, error: error instanceof Error ? error.message : 'Request failed', observed: false, attemptedAt, observedAt: null }] as const;
      }
    }));
    setFeeds((current) => {
      const nextFeeds = { ...current };
      for (const [key, nextFeed] of results) {
        // Failed refreshes must not erase the last successful evidence snapshot.
        // Keep the previous value and last-success timestamp while marking this read failed;
        // the source status distinguishes retained stale evidence from no successful read.
        nextFeeds[key] = nextFeed.observed
          ? nextFeed
          : { ...nextFeed, value: current[key].value, observed: current[key].observed, observedAt: current[key].observedAt };
      }
      return nextFeeds;
    });
    setLastRefresh(Date.now());
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const refreshCollaborationRuns = useCallback(async () => {
    setCollaborationRunsLoading(true);
    setCollaborationRunsError(null);
    try {
      const result = await runGovernedCommand('director.collaboration.read');
      const failure = responseError(result);
      if (failure) throw new Error(failure);
      const nextRuns = rows(result, ['collaboration_runs']) ?? [];
      setCollaborationRuns(nextRuns);
      setSelectedCollaborationRun((current: any) => current ? (nextRuns.find((item: any) => String(item.id) === String(current.id)) ?? current) : current);
    } catch (error) {
      setCollaborationRunsError(error instanceof Error ? error.message : 'Collaboration history unavailable');
    } finally {
      setCollaborationRunsLoading(false);
    }
  }, []);

  const refreshEngineeringAwareness = useCallback(async () => {
    setEngineeringAwarenessLoading(true);
    setEngineeringAwarenessError(null);
    try {
      const result = await runGovernedCommand('director.engineering_awareness.read');
      const failure = responseError(result);
      if (failure) throw new Error(failure);
      const payload = unwrap(result);
      setEngineeringAwareness(payload?.data ?? payload);
    } catch (error) {
      setEngineeringAwarenessError(error instanceof Error ? error.message : 'Engineering evidence unavailable');
    } finally {
      setEngineeringAwarenessLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'engineering') void refreshEngineeringAwareness();
  }, [tab, refreshEngineeringAwareness]);

  const openCollaborationRun = async (runId: string) => {
    if (!runId) return;
    // The read endpoint returns the bounded workspace list, including each
    // run's consultations and synthesis. Selecting a row is local and
    // read-only; it must not dispatch the operator-level ai.chat command.
    setSelectedCollaborationLoading(true);
    setCollaborationRunsError(null);
    try {
      const run = (collaborationRuns ?? []).find((item) => String(item?.id) === runId);
      if (!run) throw new Error('This collaboration record is no longer in the loaded workspace snapshot. Refresh the list.');
      setSelectedCollaborationRun(run);
    } catch (error) {
      setCollaborationRunsError(error instanceof Error ? error.message : 'Unable to load collaboration run');
    } finally {
      setSelectedCollaborationLoading(false);
    }
  };

  const assessCollaborationRecovery = useCallback(async (runId: string) => {
    if (!runId) return;
    setCollaborationRecoveryAssessment({ runId, value: null, error: null, loading: true });
    try {
      const result = await runGovernedCommand('ai.chat', {
        message: 'Assess persisted Director collaboration recovery. Do not dispatch or replay provider work.',
        context: { operation: 'collaboration_assess', engine: 'director', collaboration_id: runId },
      });
      const failure = responseError(result);
      if (failure) throw new Error(failure);
      const payload = unwrap(result);
      const assessment = payload?.recovery_assessment ?? payload?.data?.recovery_assessment ?? null;
      if (!assessment) throw new Error('The backend did not return an authoritative recovery assessment.');
      setCollaborationRecoveryAssessment({ runId, value: assessment, error: null, loading: false });
    } catch (error) {
      setCollaborationRecoveryAssessment({
        runId,
        value: null,
        error: error instanceof Error ? error.message : 'Recovery assessment unavailable',
        loading: false,
      });
    }
  }, []);

  const reconcileSelectedCollaboration = async () => {
    const runId = String(selectedCollaborationRun?.id ?? '').trim();
    if (!runId || !canReconcileCollaboration) return;
    setCollaborationReconciliationState({ runId, busy: true, message: null, error: null });
    try {
      const result = await runGovernedCommand('ai.chat', {
        message: 'Finalize only the already-persisted Director collaboration result. Never replay provider requests.',
        context: { operation: 'collaboration_reconcile', engine: 'director', collaboration_id: runId },
      });
      const failure = responseError(result);
      if (failure) throw new Error(failure);
      const payload = unwrap(result);
      const outcome = payload?.reconciliation ?? payload?.data?.reconciliation ?? null;
      if (!outcome) throw new Error('The backend did not return a reconciliation receipt.');
      const message = outcome.reconciled
        ? 'Persisted result finalized as ' + String(outcome.status ?? 'terminal') + '. No provider request was replayed.'
        : outcome.idempotent
          ? 'This run was already finalized as ' + String(outcome.status ?? 'terminal') + '.'
          : 'Recovery held: ' + String(outcome.recovery_assessment?.classification ?? 'outcome unknown') + '. No provider request was replayed.';
      setCollaborationReconciliationState({ runId, busy: false, message, error: null });
      const terminalAssessment = outcome.reconciled || outcome.idempotent
        ? {
            classification: outcome.status === 'completed' ? 'terminal_completed' : 'terminal_partial',
            recovery_action: 'none',
            reason_code: 'authoritative_terminal_receipt',
          }
        : outcome.recovery_assessment ?? null;
      if (terminalAssessment) {
        setCollaborationRecoveryAssessment({ runId, value: terminalAssessment, error: null, loading: false });
      }
      await refreshCollaborationRuns();
    } catch (error) {
      setCollaborationReconciliationState({
        runId,
        busy: false,
        message: null,
        error: error instanceof Error ? error.message : 'Collaboration reconciliation failed',
      });
    }
  };

  useEffect(() => {
    const runId = String(selectedCollaborationRun?.id ?? '').trim();
    if (!runId || !canReconcileCollaboration) {
      setCollaborationRecoveryAssessment({ runId: null, value: null, error: null, loading: false });
      return;
    }
    void assessCollaborationRecovery(runId);
  }, [
    selectedCollaborationRun?.id,
    selectedCollaborationRun?.status,
    canReconcileCollaboration,
    assessCollaborationRecovery,
  ]);

  useEffect(() => {
    if (tab === 'collaboration' || tab === 'overview') void refreshCollaborationRuns();
  }, [tab, refreshCollaborationRuns]);

  useEffect(() => {
    if (tab !== 'collaboration' || !(collaborationRuns ?? []).some((run: any) => run.status === 'running')) return;
    const timer = window.setInterval(() => { void refreshCollaborationRuns(); }, 2500);
    return () => window.clearInterval(timer);
  }, [tab, collaborationRuns, refreshCollaborationRuns]);


  useEffect(() => {
    if (!directorPlanHandoff?.instruction) return;
    setPlanPrompt(directorPlanHandoff.instruction);
    setPlanSourceCollaborationRunId(directorPlanHandoff.sourceCollaborationRunId ?? null);
    setPlanSubmitError(null);
    setPlanBuilderOpen(true);
    setTab('plans');
    setDirectorPlanHandoff(null);
  }, [directorPlanHandoff, setDirectorPlanHandoff]);


  useEffect(() => {
    let cancelled = false;
    if (!selectedCapability) { setCapabilityHistory({ value: null, error: null, loading: false }); return; }
    setCapabilityHistory({ value: null, error: null, loading: true });
    api.getDirectorCapabilityLearning(selectedCapability).then((value) => {
      if (!cancelled) {
        const failure = responseError(value);
        setCapabilityHistory({ value: failure ? null : value, error: failure, loading: false });
      }
    }).catch((error) => {
      if (!cancelled) setCapabilityHistory({ value: null, error: error instanceof Error ? error.message : 'Capability learning detail unavailable', loading: false });
    });
    return () => { cancelled = true; };
  }, [selectedCapability]);

  const capabilityRows = useMemo(() => rows(feeds.capabilities.value, ['capabilities', 'items']), [feeds.capabilities.value]);
  const capabilityGroups = useMemo(() => {
    const groups: Record<string, any[]> = {};
    (capabilityRows ?? []).forEach((item: any) => {
      const rawName = String(item?.name ?? item?.id ?? 'Unnamed capability');
      const normalized = rawName.replace(/^goal-driven:\s*/i, '').toLowerCase();
      const category = /^goal-driven:/i.test(rawName) ? 'Strategic objectives'
        : /security|privacy|access|auth|governance/.test(normalized) ? 'Security & governance'
        : /health|diagnostic|monitor|observab|recovery/.test(normalized) ? 'Platform health & reliability'
        : /content|publish|social|brand|marketing/.test(normalized) ? 'Content & brand operations'
        : /business|growth|sales|client|commitment/.test(normalized) ? 'Business operations'
        : 'Other capabilities';
      (groups[category] ??= []).push(item);
    });
    return groups;
  }, [capabilityRows]);
  const capabilitySummary = unwrap(feeds.capabilities.value)?.summary ?? null;
  const decisionRows = useMemo(() => rows(feeds.decisions.value, ['decisions', 'items', 'results']), [feeds.decisions.value]);
  const alertRows = useMemo(() => rows(feeds.alerts.value, ['alerts', 'items']), [feeds.alerts.value]);
  const taskRows = useMemo(() => rows(feeds.tasks.value, ['tasks', 'items', 'results']), [feeds.tasks.value]);
  const activeTaskRows = useMemo(() => (taskRows ?? []).filter((item) => ['planned', 'approval', 'approval_required', 'awaiting_approval', 'pending_approval', 'approved', 'approved_pending_execution', 'executing'].includes(String(item?.status ?? '').toLowerCase())), [taskRows]);
  const reviewTaskRows = useMemo(() => (taskRows ?? []).filter((item) => ['flagged', 'failed', 'ineffective', 'blocked'].includes(String(item?.status ?? '').toLowerCase())), [taskRows]);
  const closedTaskRows = useMemo(() => (taskRows ?? []).filter((item) => ['completed', 'verified', 'cancelled', 'skipped'].includes(String(item?.status ?? '').toLowerCase())), [taskRows]);
  const initiativeRows = useMemo(() => rows(feeds.initiatives.value, ['initiatives', 'plans', 'items']), [feeds.initiatives.value]);
  const strategicPlanRows = useMemo(() => rows(feeds.strategicPlans.value, ['plans', 'items']), [feeds.strategicPlans.value]);
  const recoveryRows = useMemo(() => rows(feeds.recovery.value, ['recovery_plans', 'recoveryPlans', 'plans', 'items']), [feeds.recovery.value]);
  const learningRows = useMemo(() => rows(feeds.learningFailures.value, ['failures', 'items', 'events']), [feeds.learningFailures.value]);
  const learningContextRows = useMemo(() => rows(feeds.learningContexts.value, ['contexts', 'items']), [feeds.learningContexts.value]);
  const signalRows = useMemo(() => rows(feeds.signals.value, ['signals', 'items']), [feeds.signals.value]);
  const commandTransactionRows = useMemo(() => rows(feeds.commandTransactions.value, ['transactions', 'items']), [feeds.commandTransactions.value]);
  const authorityGuardian = unwrap(feeds.authorityGuardian.value)?.guardian ?? null;
  const platformAuthority = unwrap(feeds.platformAuthority.value);
  const canViewPlatformIncidentInvestigations = platformAuthority?.authorized === true
    && String(platformAuthority?.principal_type ?? '').toLowerCase() === 'human'
    && String(platformAuthority?.platform_role ?? '').toLowerCase() === 'super_admin';
  const guardianLocked = typeof authorityGuardian?.locked === 'boolean' ? authorityGuardian.locked : null;
  const missionGraph = unwrap(feeds.missionGraph.value);
  const missionNodes = Array.isArray(missionGraph?.nodes) ? missionGraph.nodes : null;
  const missionEdges = Array.isArray(missionGraph?.edges) ? missionGraph.edges : null;
  const decisionContext = unwrap(feeds.decisionContext.value);
  const supervisorEvidence = decisionContext?.supervisor_observation_evidence;
  const meta = unwrap(feeds.meta.value);
  const metaStatus = meta?.status && typeof meta.status === 'object' ? meta.status : meta;
  const systemStatus = posture(metaStatus?.overall ?? metaStatus?.status);
  const sourceObservedAt = stamp(metaStatus);
  const readyCount = capabilityRows?.filter((item) => item?.ready === true).length ?? null;
  const disabledCount = capabilityRows?.filter((item) => item?.enabled === false).length ?? null;
  const blockedCount = capabilityRows?.filter((item) => item?.blocked === true || String(item?.status ?? '').toLowerCase() === 'blocked').length ?? null;
  const activeAlerts = alertRows?.filter((item) => !['resolved', 'closed', 'dismissed'].includes(String(item?.status ?? '').toLowerCase())) ?? null;
  const rootCause = unwrap(feeds.diagnostics.value)?.root_cause ?? unwrap(feeds.diagnostics.value)?.rootCause ?? null;

  const attention = useMemo(() => {
    const items: { id: string; title: string; detail: string; severity: string }[] = [];
    (activeAlerts ?? []).forEach((item, index) => items.push({
      id: String(item?.id ?? index), title: label(item?.title ?? item?.message ?? item?.name, 'Director alert'),
      detail: [item?.severity ?? item?.level, item?.status].filter(Boolean).join(' · ') || 'Alert record returned',
      severity: String(item?.severity ?? item?.level ?? 'attention').toLowerCase(),
    }));
    if (rootCause) items.unshift({ id: 'root-cause', title: 'Active root cause reported', detail: typeof rootCause === 'string' ? rootCause : 'Structured diagnostic detail available', severity: 'critical' });
    return items;
  }, [activeAlerts, rootCause]);

  const timeline = useMemo(() => [
    ...(decisionRows ?? []).map((item, index) => ({ id: `decision-${item?.id ?? index}`, kind: 'Decision', title: label(item?.title ?? item?.decision_text ?? item?.decision ?? item?.action, 'Decision record'), detail: item?.outcome ?? item?.status ?? 'Outcome not supplied', at: stamp(item) })),
    ...(alertRows ?? []).map((item, index) => ({ id: `alert-${item?.id ?? index}`, kind: 'Alert', title: label(item?.title ?? item?.message, 'Alert record'), detail: item?.severity ?? item?.level ?? 'Severity not supplied', at: stamp(item) })),
    ...(taskRows ?? []).map((item, index) => ({ id: `task-${item?.id ?? index}`, kind: 'Director task', title: label(item?.description ?? item?.capability ?? item?.id, 'Director task'), detail: [item?.status ?? 'Status not supplied', item?.capability, item?.result?.status ?? item?.verification?.outcome, item?.error ? `Issue: ${item.error}` : null].filter(Boolean).join(' · '), at: stamp(item) })), 
    ...(signalRows ?? []).map((item, index) => ({ id: `signal-${item?.id ?? index}`, kind: 'Signal', title: label(item?.title ?? item?.name ?? item?.signal_type ?? item?.type, 'Director signal'), detail: item?.severity ?? item?.status ?? item?.outcome ?? 'Signal detail not supplied', at: stamp(item) })),
    ...(commandTransactionRows ?? []).map((item, index) => ({ id: `command-${item?.transactionId ?? item?.transaction_id ?? index}`, kind: 'Command transaction', title: label(item?.commandId ?? item?.command_id, 'Governed command'), detail: [item?.phase ?? 'Phase not supplied', item?.verification?.outcome ?? 'Verification not supplied', item?.actorId ? `Actor ${item.actorId}` : null].filter(Boolean).join(' · '), at: stamp(item) })), 
  ].filter((item) => item.at !== null).sort((a, b) => (b.at ?? 0) - (a.at ?? 0)).slice(0, 12), [decisionRows, alertRows, taskRows, signalRows, commandTransactionRows]);

  const verifyStrategicPlan = async (planId: string) => {
    setPlanVerification({ planId, value: null, error: null, loading: true });
    try {
      const value = await api.getDirectorStrategicPlanVerification(planId);
      const failure = responseError(value);
      setPlanVerification({ planId, value: failure ? null : unwrap(value), error: failure, loading: false });
    } catch (error) {
      setPlanVerification({ planId, value: null, error: error instanceof Error ? error.message : 'Plan verification request failed', loading: false });
    }
  };

  const stageStrategicMission = async (plan: any, steps: any[]) => {
    const planId = String(plan?.plan_id ?? '');
    if (!planId) return;
    if (!['operator', 'admin', 'owner'].includes(String(operatorRole ?? '').toLowerCase())) {
      setMissionStageStates((current) => ({ ...current, [planId]: { busy: false, message: null, error: 'Operator role or higher is required.' } }));
      return;
    }
    const verification = planVerification.planId === planId ? planVerification.value : null;
    if (verification?.verdict !== 'verified_for_governance_review') {
      setMissionStageStates((current) => ({ ...current, [planId]: { busy: false, message: null, error: 'Verify this plan against current evidence before staging.' } }));
      return;
    }
    const inputs = missionBrandIds[planId] ?? {};
    const step_parameters: Record<string, Record<string, string>> = {};
    for (const step of steps) {
      const capability = capabilityRows?.find((item) => item?.name === step?.capability);
      if (capability?.mission_staging_ready !== true || capability?.mission_staging_mode !== 'read_only_review' || capability?.target_param !== 'brand_id') {
        setMissionStageStates((current) => ({ ...current, [planId]: { busy: false, message: null, error: `Step ${String(step?.step_id ?? '')} is not eligible for read-only workspace staging.` } }));
        return;
      }
      const brandId = String(inputs[String(step?.step_id ?? '')] ?? '').trim();
      if (!brandId) {
        setMissionStageStates((current) => ({ ...current, [planId]: { busy: false, message: null, error: `Enter the workspace brand ID for step ${String(step?.step_id ?? '')}.` } }));
        return;
      }
      step_parameters[String(step.step_id)] = { brand_id: brandId };
    }
    setMissionStageStates((current) => ({ ...current, [planId]: { busy: true, message: null, error: null } }));
    try {
      const result = await runGovernedCommand('director.mission.stage', {
        plan_id: planId,
        idempotency_key: globalThis.crypto?.randomUUID?.() ?? `director-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        step_parameters,
      });
      if (!result.ok) throw new Error(result.message || 'Mission staging was not confirmed.');
      setMissionStageStates((current) => ({ ...current, [planId]: { busy: false, message: result.message || 'Mission staged for approval.', error: null } }));
      await refresh();
    } catch (error) {
      setMissionStageStates((current) => ({ ...current, [planId]: { busy: false, message: null, error: error instanceof Error ? error.message : 'Mission staging failed.' } }));
    }
  };
  const runGuardianControl = async () => {
    if (!guardianConfirm) return;
    const action = guardianConfirm;
    if (action === 'lock' && guardianReason.trim().length < 8) {
      setGuardianMessage('Provide a clear lock reason of at least 8 characters.');
      return;
    }
    setGuardianBusy(true);
    setGuardianMessage(null);
    try {
      const result = action === 'lock'
        ? await api.lockCommandAuthorityGuardian(guardianReason.trim())
        : await api.unlockCommandAuthorityGuardian();
      const confirmed = result?.guardian ?? result?.data?.guardian;
      const expectedLocked = action === 'lock';
      if (!confirmed || confirmed.locked !== expectedLocked) throw new Error('KCPG did not return the requested Guardian state; refresh and verify before relying on it.');
      setFeeds((current) => ({ ...current, authorityGuardian: { value: result, error: null, observed: true } }));
      setGuardianMessage(expectedLocked ? 'KCPG confirmed the global Guardian lock.' : 'KCPG confirmed the global Guardian unlock.');
      setGuardianConfirm(null);
      setGuardianReason('');
      await refresh();
    } catch (error) {
      setGuardianMessage(error instanceof Error ? error.message : 'Guardian authority request failed.');
    } finally {
      setGuardianBusy(false);
    }
  };

  const run = async (commandId: string) => {
    setCommandBusy(true); setCommand(null);
    try {
      const result = await runGovernedCommand(commandId);
      setCommand(result);
      if (result.lifecycle === 'completed' || result.lifecycle === 'acknowledged' || result.lifecycle === 'uncertain') await refresh();
    } catch (error) {
      setCommand({ ok: false, message: error instanceof Error ? error.message : 'Command could not be prepared', lifecycle: 'failed', commandId, verification: 'not_supported' });
    } finally { setCommandBusy(false); }
  };

  const applyPastedPlan = (raw: string) => {
    const instruction = raw.trim();
    if (!instruction) {
      setPlanPasteStatus('Paste a plan first, or load the example.');
      return;
    }
    const parsed = parseStrategicPlanDraft(instruction);
    setPlanPrompt(instruction);
    setPlanSuccessCriteria(parsed.successCriteria.join('\n'));
    setPlanConstraints(parsed.constraints.join('\n'));
    setPlanSourceCollaborationRunId(null);
    setPlanSubmitError(null);
    setPlanBuilderOpen(true);
    setTab('plans');
    setPlanPasteStatus(`Draft fields filled · ${parsed.successCriteria.length} success criteria · ${parsed.constraints.length} constraints/dependency/risk/governance items. Review the fields before generating the proposal.`);
  };

  const beginStrategicPlanRevision = (plan: any) => {
    const planId = String(plan?.plan_id ?? '').trim();
    const fingerprint = String(plan?.source_context_fingerprint ?? '').trim();
    const revisable = plan?.status === 'proposed'
      && plan?.authority === 'none'
      && plan?.advisory_only === true
      && plan?.execution_started === false
      && plan?.tasks_created === false;
    if (!planId || !/^[a-f0-9]{64}$/.test(fingerprint) || !revisable) {
      setPlanSubmitError('This proposal is not eligible for revision. It may have changed, been admitted, or lack a current context fingerprint.');
      setPlanBuilderOpen(true);
      setTab('plans');
      return;
    }
    const description = String(plan?.objective?.description ?? '').trim();
    if (!description) {
      setPlanSubmitError('The original operator plan text is unavailable; the proposal was not modified.');
      setPlanBuilderOpen(true);
      setTab('plans');
      return;
    }
    const nonce = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setPlanRevisionTarget({
      planId,
      expectedSourceContextFingerprint: fingerprint,
      expectedRevision: Number.isInteger(Number(plan?.revision_version)) ? Number(plan.revision_version) : 0,
      idempotencyKey: `rev-${nonce}`,
    });
    setPlanPasteText(description);
    applyPastedPlan(description);
    setPlanPasteStatus('Existing proposal loaded for revision. Review the extracted criteria and guardrails, then rebuild this same proposal ID. This action does not stage a mission or execute tasks.');
    setPlanSubmitError(null);
    setTab('plans');
  };

  const submitStrategicPlan = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    const instruction = planPrompt.trim();
    if (!instruction) {
      setPlanSubmitError('Describe what you want the Director to accomplish.');
      return;
    }
    // Keep the familiar single-prompt experience while adapting it to the
    // existing structured planning contract. The full instruction is preserved
    // verbatim for the planner; this title is only a concise display label.
    const firstThought = (instruction.split(/[.!?\n]/).map((part) => part.trim()).find(Boolean) || instruction).replace(/^#{1,6}\s*/, '').replace(/^strategic plan:\s*/i, '');
    const title = (firstThought.length > 120 ? `${firstThought.slice(0, 117).trimEnd()}…` : firstThought);
    const suppliedCriteria = planSuccessCriteria.split('\n').map((item) => item.trim()).filter(Boolean).slice(0, 20);
    const success_criteria = suppliedCriteria.length
      ? suppliedCriteria
      : ['Address the complete operator objective with evidence-grounded steps and verifiable outcomes.'];
    const constraints = planConstraints.split('\n').map((item) => item.trim()).filter(Boolean).slice(0, 20);
    setPlanSubmitBusy(true);
    setPlanSubmitError(null);
    setCommand(null);
    try {
      if (planRevisionTarget) {
        const revised = await api.reviseDirectorStrategicPlan(planRevisionTarget.planId, {
          success_criteria,
          constraints,
          expected_source_context_fingerprint: planRevisionTarget.expectedSourceContextFingerprint,
          expected_revision: planRevisionTarget.expectedRevision,
          idempotency_key: planRevisionTarget.idempotencyKey,
          reason: 'Correct the persisted success criteria and guardrails, then rebuild the proposal against fresh bounded Director context.',
        });
        setCreatedPlanResult({
          plan: revised,
          message: 'Existing proposal revised in place. The plan remains advisory-only and unadmitted.',
        });
        setPlanRevisionTarget(null);
        setPlanSourceCollaborationRunId(null);
        setPlanPrompt('');
        setPlanSuccessCriteria('');
        setPlanConstraints('');
        setPlanPasteText('');
        setPlanPasteStatus(null);
        setPlanBuilderOpen(false);
        setTab('plans');
        await refresh();
        return;
      }
      const result = await runGovernedCommand('director.strategic_plan.create', {
        title,
        description: instruction,
        success_criteria,
        constraints,
        ...(planSourceCollaborationRunId ? { source_collaboration_run_id: planSourceCollaborationRunId } : {}),
      });
      setCommand(result);
      if (!result.ok || !['completed', 'acknowledged'].includes(result.lifecycle)) {
        throw new Error(result.message || 'The governed plan request was not confirmed.');
      }
      setCreatedPlanResult({
        transactionId: result.transactionId,
        plan: extractStrategicPlan(result.data),
        message: result.message,
      });
      setPlanSourceCollaborationRunId(null);
      setPlanPrompt('');
      setPlanSuccessCriteria('');
      setPlanConstraints('');
      setPlanPasteText('');
      setPlanPasteStatus(null);
      setPlanBuilderOpen(false);
      setTab('plans');
      await refresh();
    } catch (error) {
      setPlanSubmitError(error instanceof Error ? error.message : 'Strategic plan creation failed.');
    } finally {
      setPlanSubmitBusy(false);
    }
  };

  const draftPlanFromCollaboration = (run: any) => {
    const recommendation = run?.evidence_summary?.recommendation;
    if (!recommendation || recommendation.status !== 'available') return;
    const actions = Array.isArray(recommendation.priority_actions) ? recommendation.priority_actions : [];
    const instruction = [
      `Operator objective: ${String(run.objective ?? '').slice(0, 3000)}`,
      `Director recommendation: ${String(recommendation.recommendation ?? '')}`,
      'Prioritized review actions:',
      ...actions.map((item: any, index: number) => `${index + 1}. ${item.action} | Rationale: ${item.rationale} | Suggested engine: ${item.suggested_engine} | Evidence: ${(item.evidence_refs ?? []).join(', ') || 'Not supplied'} | Success signal: ${item.success_signal}`),
      `Supporting engines: ${(recommendation.supporting_engines ?? []).join(', ') || 'Not supplied'}`,
      `Proposed success criteria: ${(recommendation.success_criteria ?? []).join('; ') || 'Define measurable criteria from current evidence.'}`,
      `Risks: ${(recommendation.risks ?? []).join('; ') || 'No additional risks supplied.'}`,
      `Unresolved questions: ${(recommendation.unresolved_questions ?? []).join('; ') || 'None supplied.'}`,
      `Constraints: ${(recommendation.constraints ?? []).join('; ') || 'No additional constraints supplied.'}`,
      'Governance boundary: create an advisory strategic plan only. Do not execute actions or stage a mission automatically. Require fresh plan verification and a separate operator-governed mission admission.'
    ].join('\n');
    setPlanPrompt(instruction);
    setPlanSuccessCriteria((Array.isArray(recommendation.success_criteria) ? recommendation.success_criteria : []).join('\n'));
    setPlanConstraints((Array.isArray(recommendation.constraints) ? recommendation.constraints : []).join('\n'));
    setPlanSourceCollaborationRunId(String(run.id ?? '') || null);
    setPlanSubmitError(null);
    setPlanBuilderOpen(true);
    setTab('plans');
  };

  const sourceErrors = Object.entries(feeds).filter(([, feed]) => feed.error);
  const observedTime = lastRefresh ? new Date(lastRefresh).toLocaleTimeString() : 'Not yet observed';

  return <PageContainer>
    <div className="elite-specialist-page min-w-0 w-full max-w-full space-y-5 overflow-x-clip">
      <DirectorHeader posture={systemStatus.toLowerCase() as any} version={metaStatus?.version ?? null} uptimeHours={typeof metaStatus?.uptime_hours === 'number' ? metaStatus.uptime_hours : null} observedAt={sourceObservedAt} />
      <ModuleTruthBar source="Director backend evidence" detail="Executive posture, decisions, alerts, plans, capabilities and learning are read from dedicated Director endpoints. Missing or malformed collections remain unknown." />
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-3 sm:px-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-slate-400"><span className={`h-2 w-2 rounded-full ${sourceErrors.length ? 'bg-amber-400' : loading ? 'bg-slate-500' : 'bg-emerald-400'}`}/>{sourceErrors.length ? `${sourceErrors.length} evidence source reads degraded` : loading ? 'Collecting authoritative evidence' : 'Evidence collection complete'}<span className="text-slate-600">·</span>Last queried {observedTime}</div>
        <OperationalActivityIndicator active={refreshing} available={sourceErrors.length === 0} label="Director evidence collection" activeLabel="COLLECTING" idleLabel="OBSERVED"/><button onClick={() => void refresh()} disabled={refreshing} className="inline-flex w-full items-center justify-center gap-2 rounded-lg sm:w-auto border border-cyan-500/25 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/15 disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}/>Refresh evidence</button>
      </div>
      <div className="space-y-2">
        <nav aria-label="Director v2 lifecycle" className="grid min-w-0 grid-cols-2 gap-1 rounded-xl border border-cyan-500/15 bg-slate-950/70 p-1.5 sm:grid-cols-3 xl:grid-cols-6">
          {TABS.map(({ id, label: title, icon: Icon }) => <button key={id} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined} className={`flex min-w-0 items-start gap-2 rounded-lg px-2 py-2.5 text-left text-[11px] font-medium leading-tight transition sm:px-3 sm:text-xs ${tab === id ? 'bg-cyan-400/15 text-cyan-100 shadow-inner' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}><Icon className="mt-0.5 h-3.5 w-3.5 shrink-0"/><span className="min-w-0 whitespace-normal break-words">{title}</span></button>)}
        </nav>
        <div className="flex flex-wrap items-center gap-2 px-1" aria-label="Supporting Director workspaces">
          <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-600">Supporting workspaces</span>
          {SUPPORT_TABS.map(({ id, label: title }) => <button key={id} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined} className={`rounded-md border px-2.5 py-1 text-[10px] transition ${tab === id ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-100' : 'border-white/10 text-slate-500 hover:bg-white/5 hover:text-slate-200'}`}>{title}</button>)}
        </div>
      </div>

      {tab === 'overview' && <>
        <section className="dx-command-deck" aria-label="Director executive command overview">
          <div className="dx-command-deck__top">
            <div>
              <div className="dx-command-deck__eyebrow">EXECUTIVE SNAPSHOT <span>·</span> WORKSPACE SCOPE</div>
              <h2>Command overview</h2>
              <p>Source-backed operating picture assembled from the latest Director workspace responses. Each feed reports its own freshness state.</p>
            </div>
            <div className="dx-command-deck__status"><i className={sourceErrors.length ? 'is-warning' : loading ? 'is-pending' : 'is-ready'}/><span>{sourceErrors.length ? 'PARTIAL EVIDENCE' : loading ? 'OBSERVING' : 'FEEDS RESPONDED'}</span></div>
          </div>
          <div className="dx-command-deck__metrics">
            <button type="button" onClick={() => setTab('engineering')} className="dx-command-metric">
              <span>DIRECTOR POSTURE</span><strong>{systemStatus}</strong><small>Meta status observation</small>
            </button>
            <button type="button" onClick={() => setTab('collaboration')} className="dx-command-metric">
              <span>COLLABORATION RUNS</span><strong>{collaborationRuns === null ? '—' : collaborationRuns.length}</strong><small>Advisory workspace records</small>
            </button>
            <button type="button" onClick={() => setTab('plans')} className="dx-command-metric">
              <span>STRATEGIC PROPOSALS</span><strong>{strategicPlanRows === null ? '—' : strategicPlanRows.length}</strong><small>Separate from mission admission</small>
            </button>
            <button type="button" onClick={() => setTab('tasks')} className="dx-command-metric">
              <span>MISSION GRAPH NODES</span><strong>{missionNodes === null ? '—' : missionNodes.length}</strong><small>{missionEdges === null ? 'Dependencies unknown' : missionEdges.length + ' dependencies observed'}</small>
            </button>
          </div>
          <div className="dx-command-deck__footer">
            <div><span className="dx-command-deck__attention-dot"/><strong>{attention.length}</strong> attention items <span className="dx-command-deck__muted">· {sourceErrors.length} source reads degraded · queried {observedTime}</span></div>
            <div className="dx-command-deck__actions">
              <button type="button" onClick={() => setTab('collaboration')}>Open collaboration <span>↗</span></button>
              <button type="button" onClick={() => setTab('plans')}>Review strategy <span>↗</span></button>
              <button type="button" onClick={() => setTab('context')}>Mission context <span>↗</span></button>
              <button type="button" onClick={() => setTab('tasks')}>Mission operations <span>↗</span></button>
            </div>
          </div>
        </section>
        <MissionControlProjectionPanel />
        {canViewPlatformIncidentInvestigations && <PlatformIncidentInvestigationPanel authorized={canViewPlatformIncidentInvestigations} />}
        <section className="dx-situation-board" aria-label="Director organisational situation board">
          <div className="dx-situation-board__heading">
            <div>
              <div className="dx-command-deck__eyebrow">ORGANISATIONAL SITUATION <span>·</span> EVIDENCE & OPERATIONS</div>
              <h2>What is happening. What is known. What needs attention.</h2>
              <p>A working picture assembled from timestamped Director records and the current decision-context response.</p>
            </div>
            <span className="dx-situation-board__scope">SOURCE-BOUND VIEW</span>
          </div>

          <div className="dx-situation-board__grid">
            <article className="dx-situation-card dx-situation-card--evidence">
              <div className="dx-situation-card__title">
                <span className="dx-situation-card__index">01</span>
                <div><h3>Evidence position</h3><p>Facts, inferences, unknowns and conflicts</p></div>
                <span className={`dx-situation-card__state ${feedConditionClass(feeds.decisionContext)}`}>
                  {feedCondition(feeds.decisionContext)}
                </span>
              </div>
              <div className="dx-situation-card__sources"><FeedSource label="Decision context" route="GET /director/decision-context?max_age_seconds=300" feed={feeds.decisionContext}/></div>
              <div className="dx-situation-card__evidence-grid">
                {[
                  ['FACTS', decisionContext && Array.isArray(decisionContext.facts) ? decisionContext.facts.length : null],
                  ['INFERENCES', decisionContext && Array.isArray(decisionContext.inferences) ? decisionContext.inferences.length : null],
                  ['UNKNOWNS', decisionContext && Array.isArray(decisionContext.unknowns) ? decisionContext.unknowns.length : null],
                  ['CONFLICTS', decisionContext && Array.isArray(decisionContext.conflicts) ? decisionContext.conflicts.length : null],
                ].map(([name, value]) => <div key={String(name)}><span>{String(name)}</span><strong>{value === null ? '—' : String(value)}</strong></div>)}
              </div>
              {feeds.decisionContext.error && <div className="dx-situation-card__notice">{feeds.decisionContext.error}</div>}
              {Array.isArray(decisionContext?.conflicts) && decisionContext.conflicts.length > 0
                ? <div className="dx-situation-card__signal is-conflict"><span>CONFLICT REQUIRES REVIEW</span><strong>{label(decisionContext.conflicts[0]?.kind ?? decisionContext.conflicts[0]?.observer, 'Conflicting evidence reported')}</strong><small>Open Evidence & recommendation to inspect the source records.</small></div>
                : Array.isArray(decisionContext?.unknowns) && decisionContext.unknowns.length > 0
                  ? <div className="dx-situation-card__signal is-unknown"><span>UNRESOLVED INFORMATION</span><strong>{label(decisionContext.unknowns[0]?.kind ?? decisionContext.unknowns[0]?.observer, 'Unknown evidence remains')}</strong><small>Unobserved information is not treated as a negative finding.</small></div>
                  : decisionContext && Array.isArray(decisionContext.conflicts) && Array.isArray(decisionContext.unknowns)
                    ? <div className="dx-situation-card__signal is-clear"><span>CONTEXT RECONCILIATION</span><strong>No conflicts or unknowns reported in this response</strong><small>This describes only the returned decision-context snapshot.</small></div>
                    : <div className="dx-situation-card__signal is-unknown"><span>WAITING FOR SOURCE EVIDENCE</span><strong>Decision context not yet established</strong><small>Counts remain unknown until the backend supplies structured collections.</small></div>}
              <button type="button" onClick={() => setTab('decisions')} className="dx-situation-card__link">Inspect decision evidence <span>→</span></button>
            </article>

            <article className="dx-situation-card dx-situation-card--work">
              <div className="dx-situation-card__title">
                <span className="dx-situation-card__index">02</span>
                <div><h3>Mission situation</h3><p>Open work, review queue and completed outcomes</p></div>
                <span className={`dx-situation-card__state ${feedConditionClass(feeds.tasks)}`}>
                  {feedCondition(feeds.tasks)}
                </span>
              </div>
              <div className="dx-situation-card__sources"><FeedSource label="Director tasks" route="api.getDirectorTasks · gateway /director/tasks · BFF fallback /director/tasks" feed={feeds.tasks}/><FeedSource label="Mission graph" route="GET /director/missions/graph" feed={feeds.missionGraph}/></div>
              <div className="dx-situation-card__work-grid">
                <div><span>ACTIVE / OPEN</span><strong>{taskRows === null ? '—' : String(activeTaskRows.length)}</strong><small>Planned, pending approval or executing</small></div>
                <div><span>NEEDS REVIEW</span><strong>{taskRows === null ? '—' : String(reviewTaskRows.length)}</strong><small>Flagged, failed, ineffective or blocked</small></div>
                <div><span>CLOSED RECORDS</span><strong>{taskRows === null ? '—' : String(closedTaskRows.length)}</strong><small>Completed, verified, cancelled or skipped</small></div>
              </div>
              <div className="dx-situation-card__queue">
                <div><span>Explicit approval queue</span><strong>{taskRows === null ? 'UNKNOWN' : String(taskRows.filter((item) => ['approval', 'approval_required', 'awaiting_approval', 'pending_approval'].includes(String(item?.status ?? '').toLowerCase())).length)}</strong></div>
                <div><span>Mission graph</span><strong>{missionNodes === null ? 'UNKNOWN' : String(missionNodes.length) + ' nodes'}</strong></div>
              </div>
              {feeds.tasks.error && <div className="dx-situation-card__notice">{feeds.tasks.error}</div>}
              <button type="button" onClick={() => setTab('tasks')} className="dx-situation-card__link">Open mission runtime <span>→</span></button>
            </article>

            <article className="dx-situation-card dx-situation-card--activity">
              <div className="dx-situation-card__title">
                <span className="dx-situation-card__index">03</span>
                <div><h3>Recent operational signals</h3><p>Latest timestamped decisions, alerts and task events</p></div>
                <span className="dx-situation-card__count">SHOWING {Math.min(timeline.length, 5)} / {timeline.length}</span>
              </div>
              <div className="dx-situation-card__sources dx-situation-card__sources--activity">
                <FeedSource label="Decisions" route="GET /director/decisions?limit=50" feed={feeds.decisions}/>
                <FeedSource label="Alerts" route="GET /director/alerts?limit=50" feed={feeds.alerts}/>
                <FeedSource label="Tasks" route="api.getDirectorTasks · gateway /director/tasks · BFF fallback /director/tasks" feed={feeds.tasks}/>
                <FeedSource label="Signals" route="GET /director/signals?limit=50" feed={feeds.signals}/>
                <FeedSource label="Command transactions" route="GET /commands/transactions/recent?limit=50" feed={feeds.commandTransactions}/>
              </div>
              {timeline.length > 0 ? <div className="dx-situation-timeline">
                {timeline.slice(0, 5).map((item) => <div className="dx-situation-timeline__item" key={item.id}>
                  <span className={`dx-situation-timeline__marker is-${item.kind.toLowerCase().replace(/[^a-z]+/g, '-')}`}/>
                  <div><div className="dx-situation-timeline__meta"><span>{item.kind}</span><time>{item.at ? new Date(item.at).toLocaleTimeString() : 'Time unknown'}</time></div><strong>{item.title}</strong><small>{String(item.detail ?? 'No additional detail reported')}</small></div>
                </div>)}
              </div> : <div className="dx-situation-card__empty">
                <span>NO TIMESTAMPED ACTIVITY</span>
                <strong>{sourceErrors.length ? 'Some source reads are degraded' : 'No timestamped records were returned'}</strong>
                <small>Missing timestamps and unavailable feeds are not converted into fabricated activity.</small>
              </div>}
              <button type="button" onClick={() => setTab('decisions')} className="dx-situation-card__link">Review decision and event records <span>→</span></button>
            </article>
          </div>
          <div className="dx-situation-board__foot">
            <span><span className="dx-situation-board__foot-dot"/>EVIDENCE BOUNDARY</span>
            <p>Each source reports its own last successful browser-observed read. A failed refresh retains the last good value as STALE and shows the error; unavailable, missing or un-timestamped information is never promoted into a verified fact.</p>
          </div>
        </section>

        <Panel title="Lifecycle handoff" eyebrow="Advisory collaboration → governed strategy → mission runtime">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="rounded-lg border border-white/10 bg-slate-900/55 p-3">
              <div className="text-[9px] uppercase tracking-wider text-slate-500">Collaboration runs</div>
              <div className="mt-1 text-lg font-semibold text-slate-100">{collaborationRuns === null ? 'UNKNOWN' : collaborationRuns.length}</div>
              <div className="mt-1 text-[9px] text-slate-500">{collaborationRunsLoading ? 'Refreshing workspace history…' : collaborationRunsError ? 'Last read unavailable' : 'Read-only advisory records'}</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-slate-900/55 p-3">
              <div className="text-[9px] uppercase tracking-wider text-slate-500">Strategic proposals</div>
              <div className="mt-1 text-lg font-semibold text-slate-100">{strategicPlanRows === null ? 'UNKNOWN' : strategicPlanRows.length}</div>
              <div className="mt-1 text-[9px] text-slate-500">Proposals do not admit missions</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-slate-900/55 p-3">
              <div className="text-[9px] uppercase tracking-wider text-slate-500">Mission graph</div>
              <div className="mt-1 text-lg font-semibold text-slate-100">{missionNodes === null ? 'UNKNOWN' : missionNodes.length}</div>
              <div className="mt-1 text-[9px] text-slate-500">{missionEdges === null ? 'Dependency data unavailable' : `${missionEdges.length} dependencies observed`}</div>
            </div>
          </div>
          {collaborationRunsError && <FeedError name="Collaboration history" error={collaborationRunsError}/>}
          {latestCollaborationRun ? <div className="mt-3 rounded-lg border border-cyan-500/15 bg-cyan-500/[.035] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0"><div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-200/80">Latest advisory collaboration</div><div className="mt-1 line-clamp-2 text-xs text-slate-200">{label(latestCollaborationRun?.objective, 'Objective not supplied')}</div></div>
              <span className={`rounded-full border px-2 py-1 text-[9px] ${tone(String(latestCollaborationRun?.status ?? 'UNKNOWN').toUpperCase() === 'COMPLETED' ? 'HEALTHY' : String(latestCollaborationRun?.status ?? 'UNKNOWN').toUpperCase() === 'PARTIAL' ? 'DEGRADED' : 'UNKNOWN')}`}>{describeFieldValue('status', latestCollaborationRun?.status ?? 'unknown')}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[9px] text-slate-500">
              <span>{Array.isArray(latestCollaborationRun?.consultations) ? latestCollaborationRun.consultations.length : 'UNKNOWN'} consultations</span>
              <span>·</span><span>{latestCollaborationRun?.created_at ? new Date(latestCollaborationRun.created_at).toLocaleString() : 'Timestamp unavailable'}</span>
              <button onClick={() => { setSelectedCollaborationRun(latestCollaborationRun); setTab('collaboration'); }} className="ml-auto rounded-md border border-cyan-500/20 px-2 py-1 text-cyan-100 hover:bg-cyan-500/10">Open collaboration evidence</button>
            </div>
          </div> : !collaborationRunsLoading && collaborationRuns !== null ? <div className="mt-3 text-[10px] text-slate-500">No collaboration runs are currently reported. Start an advisory session from Intelligence and Collaboration.</div> : null}
          <div className="mt-3 text-[9px] leading-relaxed text-slate-500">Collaboration and recommendations are advisory only. Strategic-plan verification is separate from mission admission. Task approval and execution remain separately governed.</div>
        </Panel>
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 xl:grid-cols-4">
          <Metric title="Director posture" value={systemStatus} detail="Derived from explicit meta status only" status={systemStatus}/>
          <Metric title="Capabilities ready" value={readyCount === null ? 'UNKNOWN' : String(readyCount)} detail={capabilityRows === null ? 'Registry not observed' : `of ${capabilityRows.length} returned capability records`}/>
          <Metric title="Attention required" value={activeAlerts === null ? 'UNKNOWN' : String(attention.length)} detail="Open alert records and reported root cause"/>
          <Metric title="Disabled capabilities" value={disabledCount === null ? 'UNKNOWN' : String(disabledCount)} detail={blockedCount === null ? 'Blocked count not reported' : `${blockedCount} explicitly blocked`}/>
        </div>
        <SupervisorEvidencePanel evidence={supervisorEvidence} reconciliation={decisionContext?.supervisor_evidence_reconciliation} discovery={decisionContext?.observer_discovery}/>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.1fr_.9fr]">
          <Panel title="Attention required" eyebrow="Operator priorities" action={<span className={`rounded-full border px-2 py-1 text-[9px] ${tone(attention.length ? 'DEGRADED' : alertRows === null ? 'UNKNOWN' : 'HEALTHY')}`}>{alertRows === null ? 'UNKNOWN' : `${attention.length} observed`}</span>}>
            {feeds.alerts.error ? <FeedError name="Alerts" error={feeds.alerts.error}/> : attention.length ? <div className="space-y-2">{attention.slice(0, 8).map((item) => <div key={item.id} className="flex gap-3 rounded-xl border border-amber-500/15 bg-amber-500/5 p-3"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"/><div className="min-w-0"><div className="text-xs font-medium text-slate-100">{item.title}</div><div className="mt-1 break-words text-[11px] text-slate-400">{item.detail}</div></div><span className="ml-auto h-fit rounded-full border border-amber-500/20 px-2 py-0.5 text-[9px] uppercase text-amber-200">{item.severity}</span></div>)}</div> : alertRows === null ? <Empty title="Attention state unknown" detail="Alerts or diagnostics have not supplied a recognised record collection."/> : <Empty title="No open alerts reported" detail="This is not a global health assertion; it reflects only the observed alert feed."/>}
          </Panel>
          <Panel title="Director controls" eyebrow="Governed runtime commands">
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
              <button disabled={commandBusy} onClick={() => void run('director.observe')} className="rounded-xl border border-cyan-500/25 bg-cyan-500/10 p-3 text-left text-xs text-cyan-100 hover:bg-cyan-500/15 disabled:opacity-50"><Activity className="mb-2 h-4 w-4"/>Observe now<span className="mt-1 block text-[10px] text-cyan-100/60">Request an observation cycle</span></button>
              <button disabled={commandBusy || planSubmitBusy} onClick={() => { setTab('plans'); setPlanBuilderOpen(true); setPlanSubmitError(null); }} className="rounded-xl border border-violet-500/25 bg-violet-500/10 p-3 text-left text-xs text-violet-100 hover:bg-violet-500/15 disabled:opacity-50"><Sparkles className="mb-2 h-4 w-4"/>Open Strategy Studio<span className="mt-1 block text-[10px] text-violet-100/60">Build from evidence, success criteria and guardrails</span></button>
              <button disabled={commandBusy} onClick={() => void run('director.start')} className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-left text-xs text-emerald-100 hover:bg-emerald-500/15 disabled:opacity-50"><Play className="mb-2 h-4 w-4"/>Start Director<span className="mt-1 block text-[10px] text-emerald-100/60">Owner-authorised command</span></button>
              <button disabled={commandBusy} onClick={() => void run('director.stop')} className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-left text-xs text-rose-100 hover:bg-rose-500/15 disabled:opacity-50"><Square className="mb-2 h-4 w-4"/>Stop Director<span className="mt-1 block text-[10px] text-rose-100/60">Owner-authorised command</span></button>
            </div>
            {commandBusy && <div className="mt-3 flex items-center gap-2 text-xs text-slate-400"><Loader2 className="h-3.5 w-3.5 animate-spin"/>Command lifecycle in progress…</div>}
            {command && <div role="status" className={`mt-3 rounded-xl border p-3 text-xs ${tone(command.lifecycle === 'completed' && command.verification === 'verified' ? 'VERIFIED' : command.lifecycle.toUpperCase())}`}><div className="font-semibold uppercase">{describeFieldValue('status', command.lifecycle)} · verification {describeFieldValue('status', command.verification ?? 'not reported')}</div><div className="mt-1 break-words">{command.message}</div>{command.transactionId && <details className="mt-1"><summary className="cursor-pointer text-[9px] opacity-70">Technical transaction reference</summary><code className="break-all text-[10px] opacity-70">{command.transactionId}</code></details>}</div>}
            <div className="mt-3 text-[10px] leading-relaxed text-slate-500">Commands require a live KCPG registration, active workspace session, matching role and scopes, and confirmation for consequential actions. Acknowledgement is not completion.</div>
          </Panel>
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel title="Platform authority" eyebrow="Canonical identity · read-only verification">
            {feeds.platformAuthority.error ? <FeedError name="Platform authority" error={feeds.platformAuthority.error}/> : platformAuthority == null ? <Empty title="Authority not observed" detail="The authenticated KCPG session has not returned a platform authority result."/> : <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Metric title="Authorization" value={platformAuthority.authorized === true ? 'VERIFIED' : platformAuthority.authorized === false ? 'NOT GRANTED' : 'UNKNOWN'} detail="Current authenticated Gateway session" status={platformAuthority.authorized === true ? 'VERIFIED' : platformAuthority.authorized === false ? 'BLOCKED' : 'UNKNOWN'}/>
                <Metric title="Principal" value={describeFieldValue('principal_type', platformAuthority.principal_type ?? 'unknown')} detail="Canonical identity class"/>
                <Metric title="Platform role" value={describeFieldValue('platform_role', platformAuthority.platform_role ?? 'none')} detail="Server-resolved platform grant"/>
              </div>
              <div className="rounded-lg border border-white/5 bg-black/15 p-3 text-[10px] text-slate-400">Grant source: {platformAuthority.grant_source ?? 'UNKNOWN'} · Authority type: {platformAuthority.authority_type ?? 'NONE'} · Read-only: {platformAuthority.read_only === true ? 'YES' : 'UNKNOWN'}</div>
            </div>}
            <div className="mt-3 border-t border-white/5 pt-3 text-[10px] leading-relaxed text-slate-500">This confirms the identity grant carried by the current session. It does not bypass command-specific scopes, risk checks, approvals, Guardian fencing or workspace evidence requirements.</div>
          </Panel>
          <Panel title="Global Guardian authority gate" eyebrow="KCPG server-side actuation control">
          {feeds.authorityGuardian.error ? <FeedError name="Guardian authority" error={feeds.authorityGuardian.error}/> : <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Metric title="Global lock" value={guardianLocked === null ? 'UNKNOWN' : guardianLocked ? 'LOCKED' : 'UNLOCKED'} detail="KCPG authoritative state" status={guardianLocked === null ? 'UNKNOWN' : guardianLocked ? 'CRITICAL' : 'HEALTHY'}/>
              <Metric title="Generation" value={Number.isInteger(authorityGuardian?.generation) ? String(authorityGuardian.generation) : 'UNKNOWN'} detail="Lease-fencing generation"/>
              <Metric title="Changed at" value={authorityGuardian?.changedAt ? new Date(authorityGuardian.changedAt).toLocaleString() : 'UNKNOWN'} detail={authorityGuardian?.changedBy ? `Actor ${authorityGuardian.changedBy}` : 'Actor not reported'}/>
            </div>
            {authorityGuardian?.reason && <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-100">Reason: {String(authorityGuardian.reason)}</div>}
            {operatorRole === 'owner' ? <div className="flex flex-wrap gap-2">
              {guardianLocked === true ? <button disabled={guardianBusy} onClick={() => { setGuardianMessage(null); setGuardianConfirm('unlock'); }} className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-100 disabled:opacity-50">Request Guardian unlock</button> : <button disabled={guardianBusy || guardianLocked !== false} onClick={() => { setGuardianMessage(null); setGuardianConfirm('lock'); }} className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-100 disabled:opacity-50">Engage global Guardian lock</button>}
            </div> : <div className="text-[10px] text-slate-500">Owner role required to change the global Guardian authority state. KCPG enforces this server-side.</div>}
            {guardianConfirm && <div role="alertdialog" aria-modal="true" className="rounded-xl border border-amber-500/25 bg-slate-900 p-3">
              <div className="text-xs font-semibold text-slate-100">{guardianConfirm === 'lock' ? 'Confirm global Guardian lock' : 'Confirm global Guardian unlock'}</div>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-400">{guardianConfirm === 'lock' ? 'This affects actuation across the KCPG gateway, not just this workspace.' : 'Unlocking restores eligibility for governed actuation subject to the normal authorization and lease checks.'}</p>
              {guardianConfirm === 'lock' && <input value={guardianReason} onChange={(event) => setGuardianReason(event.target.value)} maxLength={240} placeholder="Reason for emergency lock" className="mt-3 w-full rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-xs text-slate-100 outline-none focus:border-cyan-400/40"/>}
              <div className="mt-3 flex flex-wrap gap-2"><button disabled={guardianBusy || (guardianConfirm === 'lock' && guardianReason.trim().length < 8)} onClick={() => void runGuardianControl()} className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-100 disabled:opacity-40">{guardianBusy ? 'Applying…' : guardianConfirm === 'lock' ? 'Confirm lock' : 'Confirm unlock'}</button><button disabled={guardianBusy} onClick={() => setGuardianConfirm(null)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Cancel</button></div>
            </div>}
            {guardianMessage && <div role="status" className="rounded-lg border border-white/10 bg-black/20 p-3 text-[10px] text-slate-300">{guardianMessage}</div>}
          </div>}
          <div className="mt-3 border-t border-white/5 pt-3 text-[10px] leading-relaxed text-slate-500">Important boundary: the current KCPG lock denies non-low-risk actuation and fences outstanding autonomy leases. Low-risk mutations may still pass, and work already dispatched is not automatically rolled back or cancelled. This is not a full system shutdown. Source: KCPG authority/guardian.</div>
        </Panel>
        <Panel title="Recent operational evidence" eyebrow="Tasks · signals · decisions · alerts · governed commands">
            {timeline.length ? <div className="space-y-3">{timeline.slice(0, 8).map((item) => <div key={item.id} className="flex gap-3"><div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-cyan-300"/><div className="min-w-0 flex-1 border-b border-white/5 pb-3"><div className="flex flex-wrap justify-between gap-2"><span className="text-xs font-medium text-slate-200">{item.title}</span><span className="text-[10px] text-slate-500">{new Date(item.at!).toLocaleString()}</span></div><div className="mt-1 text-[10px] text-slate-500">{item.kind} · {String(item.detail)}</div></div></div>)}</div> : <Empty title="Timeline unavailable" detail="No timestamped task, signal, decision, alert or governed command records were returned. These source types are not represented as Director cycle history."/>}
            <div className="mt-3 border-t border-white/5 pt-3 text-[10px] leading-relaxed text-slate-500">Task entries are Director task-lifecycle evidence, not scheduler-cycle records. Command entries are recent KCPG transaction records with bounded retention. A durable Director cycle archive is not exposed by the current API.</div>
          </Panel>
          <Panel title="Executive signal" eyebrow="Backend summary">
            {feeds.meta.error ? <FeedError name="Meta status" error={feeds.meta.error}/> : <div className="space-y-3 text-xs text-slate-300">
              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2"><div className="rounded-lg bg-slate-900 p-3"><div className="text-[10px] text-slate-500">Engine count</div><div className="mt-1 text-lg text-white">{typeof metaStatus?.engine_count === 'number' ? metaStatus.engine_count : 'UNKNOWN'}</div></div><div className="rounded-lg bg-slate-900 p-3"><div className="text-[10px] text-slate-500">Uptime</div><div className="mt-1 text-lg text-white">{typeof metaStatus?.uptime_hours === 'number' ? `${metaStatus.uptime_hours.toFixed(1)}h` : 'UNKNOWN'}</div></div></div>
              <div className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-white/5 bg-black/20 p-3 text-[10px] text-slate-400"><DirectorStructuredData value={metaStatus}/></div>
            </div>}
          </Panel>
        </div>
      </>}

      {tab === 'swarm' && <div className="space-y-4"><div className="rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/[.08] via-slate-950 to-cyan-500/[.06] p-4"><div className="text-[10px] font-bold uppercase tracking-[.2em] text-violet-200/70">Director · specialist orchestration</div><h2 className="mt-2 text-xl font-semibold text-white">Swarm operations</h2><p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">Inspect persisted specialist agents, lifecycle events, advisory findings and resource usage. Agent activity is shown only when recorded by the mission runtime.</p></div><NativeMissionRuntimePanel tasks={taskRows} tasksObserved={feeds.tasks.observed} tasksError={feeds.tasks.error} onRefresh={refresh} operatorRole={operatorRole} onMissionChange={setSelectedWorkspaceMissionId} />{selectedWorkspaceMissionId && <SwarmMissionControlPanel missionId={selectedWorkspaceMissionId} />}</div>}

      {tab === 'tasks' && <div className="space-y-4">
      <section className="dx-runtime-deck" aria-label="Mission operations overview">
        <div className="dx-runtime-deck__head"><div><div className="dx-command-deck__eyebrow">MISSION OPERATIONS <span>·</span> WORKSPACE RUNTIME</div><h3>Execution control surface</h3><p>Inspect admitted missions, task dependencies and governed runtime state. No task is retried automatically.</p></div><span>GOVERNED OPERATIONS</span></div>
        <div className="dx-runtime-deck__metrics">
          <div><span>MISSION GRAPH</span><strong>{missionNodes === null ? '—' : missionNodes.length}</strong><small>Tasks represented in graph</small></div>
          <div><span>ACTIVE / AWAITING</span><strong>{taskRows === null ? '—' : activeTaskRows.length}</strong><small>Planned, approval or executing</small></div>
          <div><span>REQUIRES REVIEW</span><strong>{taskRows === null ? '—' : reviewTaskRows.length}</strong><small>Flagged, failed or blocked</small></div>
          <div><span>DEPENDENCIES</span><strong>{missionEdges === null ? '—' : missionEdges.length}</strong><small>Backend-reported relationships</small></div>
        </div>
        <div className="dx-runtime-deck__footer"><span><i/> Assignment, approval and execution remain separate lifecycle states.</span><span>{feeds.tasks.error ? 'TASK FEED UNAVAILABLE' : feeds.tasks.observed ? 'TASK FEED OBSERVED' : 'TASK FEED NOT YET OBSERVED'}</span></div>
      </section>
      <Panel title="Mission dependency graph" eyebrow="Director task graph · current source snapshot">
        {feeds.missionGraph.error ? <FeedError name="Mission graph" error={feeds.missionGraph.error}/> : missionNodes === null || missionEdges === null ? <Empty title="Mission graph unavailable" detail="The backend has not returned recognised nodes and edges. No dependency structure is inferred."/> : <div className="space-y-3">
          <div className="flex flex-wrap gap-3 text-[10px] text-slate-500"><span>Graph version: {missionGraph?.version ?? 'UNKNOWN'}</span><span>Storage scope: {missionGraph?.storage_scope ?? 'UNKNOWN'}</span><span>{missionNodes.length} tasks · {missionEdges.length} dependencies</span></div>
          {missionNodes.length ? <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">{missionNodes.map((node: any, index: number) => {
            const prerequisites = missionEdges.filter((edge: any) => edge.dependent === node.task_id);
            const dependents = missionEdges.filter((edge: any) => edge.prerequisite === node.task_id);
            return <div key={String(node.task_id ?? index)} className="rounded-xl border border-white/10 bg-slate-900/55 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2"><div className="text-xs font-semibold text-slate-100">{label(node.description ?? node.capability, 'Task ' + (index + 1))}</div><span className={`rounded-full border px-2 py-1 text-[9px] ${tone(posture(node.status))}`}>{posture(node.status)}</span></div>
              <div className="mt-1 text-[9px] text-slate-500">{node.capability ?? 'Capability not supplied'}</div>{node.task_id && <details className="mt-1"><summary className="cursor-pointer text-[9px] text-slate-500">Technical task reference</summary><code className="break-all text-[9px] text-slate-500">{node.task_id}</code></details>}
              <div className="mt-3 grid grid-cols-1 min-[420px]:grid-cols-2 gap-2"><div className="rounded-lg bg-black/15 p-2"><div className="text-[9px] text-slate-500">Prerequisites</div><div className="mt-1 text-xs text-slate-200">{prerequisites.length}</div></div><div className="rounded-lg bg-black/15 p-2"><div className="text-[9px] text-slate-500">Downstream tasks</div><div className="mt-1 text-xs text-slate-200">{dependents.length}</div></div></div>
              {prerequisites.length > 0 && <div className="mt-2"><div className="text-[9px] uppercase tracking-wider text-slate-500">Depends on</div><div className="mt-1 flex flex-wrap gap-1">{prerequisites.map((edge: any, edgeIndex: number) => <span key={String(edge.prerequisite ?? edgeIndex)} className={`rounded-md border px-2 py-1 text-[9px] ${edge.resolved === true ? 'border-emerald-500/20 text-emerald-200' : edge.resolved === false ? 'border-rose-500/20 text-rose-200' : 'border-slate-700 text-slate-300'}`}>{edge.prerequisite ?? 'Unknown prerequisite'} · {edge.resolved === true ? 'resolved' : edge.resolved === false ? 'missing' : 'unknown'}</span>)}</div></div>}
              <div className="mt-2 text-[9px] text-slate-500">Priority {typeof node.mission_priority === 'number' ? node.mission_priority : 'UNKNOWN'} · Impact {typeof node.impact_score === 'number' ? node.impact_score : 'UNKNOWN'} · Recovery policy {node.recovery_policy ?? 'UNKNOWN'}</div>
            </div>;
          })}</div> : <Empty title="No mission tasks reported" detail="The Director returned an explicitly empty task graph."/>}
          {missionEdges.some((edge: any) => edge.resolved === false) && <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 text-[10px] text-rose-200">One or more prerequisite references are unresolved in the returned task graph.</div>}
        </div>}
      </Panel>
        <NativeMissionRuntimePanel tasks={taskRows} tasksObserved={feeds.tasks.observed} tasksError={feeds.tasks.error} onRefresh={refresh} operatorRole={operatorRole} />
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2 md:grid-cols-4">
          {[['Returned tasks', taskRows?.length ?? 'UNKNOWN'], ['Active / awaiting', activeTaskRows.length], ['Needs review', reviewTaskRows.length], ['Closed history', closedTaskRows.length]].map(([name, value]) => <div key={String(name)} className="rounded-xl border border-white/10 bg-slate-900/55 p-3"><div className="text-[9px] uppercase tracking-wider text-slate-500">{name}</div><div className="mt-1 text-lg font-semibold text-white">{value}</div></div>)}
        </div>
        <div className="rounded-xl border border-cyan-500/15 bg-cyan-500/[.04] p-3 text-[10px] leading-relaxed text-slate-400">Tasks are grouped by backend-reported lifecycle state. Repeated observations of the same condition reuse an existing task identity. Failed or ambiguous work requires review; this page never retries tasks automatically.</div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel title="Active & awaiting approval" eyebrow="Current Director work">
            {feeds.tasks.error ? <FeedError name="Tasks" error={feeds.tasks.error}/> : <RecordList items={activeTaskRows} empty="No active or awaiting tasks were returned." render={(item, index) => <details key={String(item?.id ?? index)} className="rounded-xl border border-white/10 bg-slate-900/55 p-3"><summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2"><div className="min-w-0"><div className="break-words text-xs font-medium text-slate-100">{label(item?.description ?? item?.capability ?? item?.id, 'Director task')}</div><div className="mt-1 break-all text-[9px] text-slate-500">{item?.capability ?? 'Capability not supplied'} · {item?.id ?? 'Task ID unavailable'}</div></div><span className={'rounded-full border px-2 py-1 text-[9px] ' + tone(posture(item?.status))}>{posture(item?.status)}</span></summary><div className="mt-3 space-y-2 border-t border-white/5 pt-3 text-[10px] text-slate-400"><div>{item?.reason ?? 'Rationale not supplied'}</div><div>Created: {item?.created_at ?? 'Timestamp not supplied'}</div>{item?.evidence_observed_at && <div>Evidence observed: {item.evidence_observed_at}</div>}{item?.condition_fingerprint && <div className="text-cyan-200/70">Condition identity tracked · duplicate suppression enabled</div>}{item?.error && <div className="text-amber-200">{item.error}</div>}<DirectorStructuredData value={item?.result ?? {}}/></div></details>}/>}
          </Panel>
          <Panel title="Requires review" eyebrow="Failed, flagged or ineffective">
            {feeds.tasks.error ? <FeedError name="Tasks" error={feeds.tasks.error}/> : <RecordList items={reviewTaskRows} empty="No tasks currently require review." render={(item, index) => <details key={String(item?.id ?? index)} className="rounded-xl border border-amber-500/15 bg-slate-900/55 p-3"><summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2"><div className="min-w-0"><div className="break-words text-xs font-medium text-slate-100">{label(item?.description ?? item?.capability ?? item?.id, 'Director task')}</div><div className="mt-1 text-[9px] text-slate-500">{item?.capability ?? 'Capability not supplied'} · {item?.id ?? 'Task ID unavailable'}</div></div><span className={'rounded-full border px-2 py-1 text-[9px] ' + tone(posture(item?.status))}>{posture(item?.status)}</span></summary><div className="mt-3 space-y-2 border-t border-white/5 pt-3 text-[10px] text-slate-400"><div>{item?.reason ?? 'Rationale not supplied'}</div>{item?.error && <div className="text-amber-200">{item.error}</div>}<div>Review the recovery assessment before considering another attempt.</div><DirectorStructuredData value={item?.result ?? {}}/></div></details>}/>}
          </Panel>
        </div>
        <Panel title="Completed & closed history" eyebrow="Terminal task records">
          {feeds.tasks.error ? <FeedError name="Tasks" error={feeds.tasks.error}/> : <RecordList items={closedTaskRows} empty="No completed or closed tasks were returned." render={(item, index) => <details key={String(item?.id ?? index)} className="rounded-xl border border-white/10 bg-slate-900/40 p-3"><summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2"><span className="text-xs text-slate-200">{label(item?.description ?? item?.capability ?? item?.id, 'Director task')}</span><span className={'rounded-full border px-2 py-1 text-[9px] ' + tone(posture(item?.status))}>{posture(item?.status)}</span></summary><div className="mt-2 text-[10px] text-slate-500">{item?.capability ?? 'Capability not supplied'} · {item?.created_at ?? 'Timestamp not supplied'}</div><div className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words text-[10px] text-slate-400"><DirectorStructuredData value={item?.result ?? item}/></div></details>}/>}
        </Panel>
      </div>}
      {tab === 'decisions' && <Panel title="Decision ledger" eyebrow="Authoritative Director decisions">
        {feeds.decisions.error ? <FeedError name="Decisions" error={feeds.decisions.error}/> : <RecordList items={decisionRows} empty="The decision endpoint returned an empty collection." render={(item, index) => <details className="rounded-xl border border-white/10 bg-slate-900/55 p-3"><summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2"><div><div className="text-xs font-medium text-slate-100">{label(item?.title ?? item?.decision_text ?? item?.decision ?? item?.action, `Decision ${index + 1}`)}</div><div className="mt-1 text-[10px] text-slate-500">{item?.created_at ?? item?.timestamp ?? 'Timestamp not supplied'} · {item?.actor ?? item?.source ?? 'Actor not supplied'}{item?.reason ? ` · ${item.reason}` : ''}</div></div><span className={`rounded-full border px-2 py-1 text-[9px] ${tone(posture(item?.outcome ?? item?.status))}`}>{posture(item?.outcome ?? item?.status)}</span></summary><div className="mt-3 space-y-2 border-t border-white/5 pt-3">{(item?.llm_output ?? item?.generated_output ?? item?.proposal) != null && <div><div className="text-[9px] font-semibold uppercase tracking-wider text-violet-200/70">Generated proposal</div><div className="mt-1 whitespace-pre-wrap break-words text-[10px] text-slate-400"><DirectorStructuredData value={item?.llm_output ?? item?.generated_output ?? item?.proposal}/></div></div>}{(item?.director_validated_decision ?? item?.validated_decision ?? item?.final_decision) != null && <div><div className="text-[9px] font-semibold uppercase tracking-wider text-emerald-200/70">Director-validated decision</div><div className="mt-1 whitespace-pre-wrap break-words text-[10px] text-slate-400"><DirectorStructuredData value={item?.director_validated_decision ?? item?.validated_decision ?? item?.final_decision}/></div></div>}{(item?.evidence ?? item?.sources ?? item?.context) != null && <div><div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-200/70">Decision evidence</div><div className="mt-1 whitespace-pre-wrap break-words text-[10px] text-slate-400"><DirectorStructuredData value={item?.evidence ?? item?.sources ?? item?.context}/></div></div>}<div className="max-h-64 overflow-auto whitespace-pre-wrap break-words text-[10px] text-slate-500"><DirectorStructuredData value={item}/></div></div></details>}/>}
      </Panel>}

      {tab === 'decisions' && <SystemTestingAdvisoryPanel compact />}
      {tab === 'decisions' && <Panel title="Decision context" eyebrow="Source facts · inferences · unknowns · conflicts">
        {feeds.decisionContext.error ? <FeedError name="Decision context" error={feeds.decisionContext.error}/> : decisionContext == null ? <Empty title="Decision context unavailable" detail="The backend has not returned a decision-context record."/> : <div className="space-y-3">
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2 md:grid-cols-4">{['facts', 'inferences', 'unknowns', 'conflicts'].map((key) => <div key={key} className="rounded-lg border border-white/5 bg-slate-900/60 p-3"><div className="text-[9px] uppercase tracking-wider text-slate-500">{key}</div><div className="mt-1 text-lg font-semibold text-white">{Array.isArray(decisionContext[key]) ? decisionContext[key].length : 'UNKNOWN'}</div></div>)}</div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">{['facts', 'inferences', 'unknowns', 'conflicts'].map((key) => <div key={key} className="rounded-xl border border-white/10 bg-slate-900/45 p-3"><div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-cyan-200/70">{key}</div>{Array.isArray(decisionContext[key]) && decisionContext[key].length ? <div className="space-y-2">{decisionContext[key].slice(0, 8).map((item: any, index: number) => <details key={String(item?.observer ?? item?.kind ?? index)} className="rounded-lg border border-white/5 bg-black/15 p-2"><summary className="cursor-pointer text-[11px] text-slate-200">{label(item?.kind ?? item?.observer, key + ' record ' + (index + 1))}</summary><div className="mt-2 whitespace-pre-wrap break-words text-[10px] text-slate-400"><DirectorStructuredData value={item}/></div></details>)}</div> : <div className="text-[10px] text-slate-500">{Array.isArray(decisionContext[key]) ? 'No records reported' : 'UNKNOWN — collection not supplied'}</div>}</div>)}</div>
          <div className="rounded-lg border border-white/5 bg-black/15 p-3 text-[10px] text-slate-500">Evidence policy: <DirectorStructuredData value={decisionContext.evidence_policy ?? 'Not supplied'}/></div>
          <div className="rounded-xl border border-cyan-500/15 bg-cyan-500/[.035] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-200/80">Capability discovery candidates</div><div className="mt-1 text-[10px] text-slate-500">Unknown capability requests from fresh, healthy, contract-declared engine signals</div></div><span className="rounded-full border border-cyan-500/20 px-2 py-1 text-[9px] text-cyan-200">{Array.isArray(decisionContext.engine_signals?.capability_candidates) ? decisionContext.engine_signals.capability_candidates.length : 'UNKNOWN'} candidates</span></div>
            {Array.isArray(decisionContext.engine_signals?.capability_candidates) && decisionContext.engine_signals.capability_candidates.length ? <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">{decisionContext.engine_signals.capability_candidates.map((candidate: any, index: number) => <div key={String(candidate?.name ?? index)} className="rounded-lg border border-white/10 bg-slate-950/40 p-3"><div className="break-all text-xs font-medium text-slate-100">{candidate?.name ?? 'Unnamed candidate'}</div><div className="mt-1 text-[9px] text-slate-500">{candidate?.observation_count ?? 'UNKNOWN'} observations · {Array.isArray(candidate?.observers) ? candidate.observers.join(', ') : 'Observer not supplied'}</div>{Array.isArray(candidate?.descriptions) && candidate.descriptions.map((description: string, descriptionIndex: number) => <div key={descriptionIndex} className="mt-2 text-[10px] text-slate-400">{description}</div>)}<div className="mt-2 flex flex-wrap gap-1"><span className="rounded-md border border-amber-500/20 px-2 py-1 text-[9px] text-amber-200">Not registered</span><span className="rounded-md border border-slate-700 px-2 py-1 text-[9px] text-slate-400">Not executable</span></div></div>)}</div> : <div className="mt-3 text-[10px] text-slate-500">{Array.isArray(decisionContext.engine_signals?.capability_candidates) ? 'No unknown capabilities proposed by eligible observers.' : 'Capability discovery is not supplied by this backend response.'}</div>}
            <div className="mt-3 text-[9px] leading-relaxed text-slate-500">Discovery is advisory only. Candidates are not automatically registered, enabled, or executable; each requires human review, implementation, governance, and verification contracts.</div>
          </div>
        </div>}
      </Panel>}

      {tab === 'plans' && <>
        <section className="relative overflow-hidden rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/[.10] via-slate-950 to-cyan-500/[.07] p-4 sm:p-5" aria-label="Director strategic planning studio">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-[9px] font-bold uppercase tracking-[.2em] text-violet-200/75"><span>DIRECTOR COGNITIVE WORKSPACE</span><span className="text-slate-600">/</span><span>STRATEGY STUDIO</span><span className="rounded-full border border-amber-400/25 bg-amber-400/[.06] px-2 py-1 text-amber-100">ADVISORY ONLY</span></div>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-white sm:text-2xl">Strategy, evidence and governed admission</h2>
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-300">Convert an operator objective or a completed Director recommendation into a validated strategic proposal. Inspect its source snapshot, evidence lineage, capability readiness and dependency structure before requesting independent verification. Admission remains a separate operator-governed transition.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { setPlanBuilderOpen(true); setPlanSubmitError(null); }} className="inline-flex items-center gap-2 rounded-xl border border-violet-300/30 bg-violet-400/15 px-4 py-2.5 text-xs font-semibold text-violet-100 hover:bg-violet-400/20"><Sparkles className="h-3.5 w-3.5"/>Create strategic plan</button>
              <button type="button" onClick={() => void refresh()} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/50 px-3 py-2.5 text-xs text-slate-300 hover:bg-white/5 disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}/>Refresh records</button>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 xl:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-slate-950/45 p-3"><div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Persisted proposals</div><div className="mt-1 text-2xl font-semibold tabular-nums text-white">{strategicPlanRows === null ? '—' : strategicPlanRows.length}</div><div className="mt-1 text-[9px] text-slate-500">Strategic-plan records returned</div></div>
            <div className="rounded-xl border border-white/10 bg-slate-950/45 p-3"><div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Proposed steps</div><div className="mt-1 text-2xl font-semibold tabular-nums text-white">{strategicPlanRows === null ? '—' : strategicPlanRows.reduce((count, plan) => count + (Array.isArray(plan?.steps) ? plan.steps.length : 0), 0)}</div><div className="mt-1 text-[9px] text-slate-500">From returned plan structures</div></div>
            <div className="rounded-xl border border-white/10 bg-slate-950/45 p-3"><div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Evidence references</div><div className="mt-1 text-2xl font-semibold tabular-nums text-white">{strategicPlanRows === null ? '—' : strategicPlanRows.reduce((count, plan) => count + (Array.isArray(plan?.steps) ? plan.steps.reduce((stepCount: number, step: any) => stepCount + (Array.isArray(step?.evidence_refs) ? step.evidence_refs.length : 0), 0) : 0), 0)}</div><div className="mt-1 text-[9px] text-slate-500">Step-level source references</div></div>
            <div className="rounded-xl border border-white/10 bg-slate-950/45 p-3"><div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Plan feed</div><div className="mt-1 text-xl font-semibold text-white">{feedCondition(feeds.strategicPlans)}</div><div className="mt-1 text-[9px] text-slate-500">{feeds.strategicPlans.observedAt ? new Date(feeds.strategicPlans.observedAt).toLocaleString() : 'No successful read yet'}</div></div>
          </div>
          <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3 sm:flex-row sm:flex-wrap">
            <FeedSource label="Strategic plans" route="GET /director/strategic-plans?limit=50" feed={feeds.strategicPlans}/>
            <FeedSource label="Decision context" route="GET /director/decision-context?max_age_seconds=300" feed={feeds.decisionContext}/>
          </div>
        </section>

        <WorkspaceAdmissionPolicyPanel />

        <section className="rounded-2xl border border-white/10 bg-slate-950/55 p-3 sm:p-4" aria-label="Governed planning lifecycle">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="text-[9px] font-bold uppercase tracking-[.18em] text-cyan-200/70">LIFECYCLE CONTROL</div><h3 className="mt-1 text-sm font-semibold text-white">Each transition has its own evidence and authority boundary</h3></div><span className="rounded-full border border-amber-400/20 px-2 py-1 text-[9px] text-amber-100">NO IMPLICIT AUTHORITY</span></div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-6">
            {[
              ['01','COLLABORATE','Engine consultation','Advisory findings and dissent'],
              ['02','SYNTHESIZE','Recommendation','Evidence-linked priority actions'],
              ['03','PROPOSE','Strategic plan','Structured objective and task sequence'],
              ['04','VERIFY','Fresh evidence review','Deterministic checks; no execution'],
              ['05','ADMIT','Governed mission','Separate operator command and receipt'],
              ['06','AUTHORIZE','Approve then execute','Distinct approval and runtime gates'],
            ].map(([number, stage, title, detail], index) => <div key={stage} className={`rounded-xl border p-3 ${index === 2 ? 'border-violet-300/25 bg-violet-400/[.07]' : 'border-white/10 bg-black/15'}`}><div className="flex items-center justify-between"><span className="font-mono text-[9px] text-slate-500">{number}</span>{index === 2 && <span className="text-[8px] font-bold text-violet-200">THIS WORKSPACE</span>}</div><div className="mt-2 text-[8px] font-bold tracking-[.16em] text-cyan-200/65">{stage}</div><div className="mt-1 text-[11px] font-semibold text-slate-100">{title}</div><div className="mt-1 text-[9px] leading-relaxed text-slate-500">{detail}</div></div>)}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-white/5 pt-3 text-[9px] font-semibold tracking-wide text-slate-500"><span>PLAN ≠ ADMISSION</span><span>ADMISSION ≠ APPROVAL</span><span>APPROVAL ≠ EXECUTION</span></div>
        </section>

        <Panel title="Strategic plan composer" eyebrow="Structured planning request · operator intent" action={<span className="rounded-full border border-amber-400/20 bg-amber-400/[.04] px-2 py-1 text-[9px] font-semibold text-amber-100">PROPOSAL ONLY</span>}>
          <div className="mb-4 rounded-xl border border-violet-400/20 bg-violet-500/[.045] p-3 sm:p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div><div className="text-[10px] font-bold uppercase tracking-[.16em] text-violet-200/80">PASTE-AND-FILL · QUICK START</div><p className="mt-1 text-xs leading-relaxed text-slate-300">Paste a complete strategic plan below, then fill the structured fields. The example loads a draft into the form; it does not create a plan, admit a mission or execute work.</p></div>
              <button type="button" onClick={() => { setPlanPasteText(SAMPLE_STRATEGIC_PLAN); applyPastedPlan(SAMPLE_STRATEGIC_PLAN); }} className="shrink-0 rounded-lg border border-violet-300/30 bg-violet-400/15 px-3 py-2 text-[10px] font-semibold text-violet-100 hover:bg-violet-400/20">Load example into fields</button>
            </div>
            <label className="mt-3 block text-[10px] font-medium text-slate-300">Complete plan text <span className="font-normal text-slate-500">· up to 4,000 characters</span><textarea value={planPasteText} onChange={(event) => { setPlanPasteText(event.target.value); setPlanPasteStatus(null); }} maxLength={4000} rows={7} aria-label="Paste a complete strategic plan" placeholder={"# Strategic Plan: Your objective\n\n## 1. Strategic Objective\nDescribe the outcome and current situation.\n\n## 2. Success Criteria\n- Define a measurable result.\n- Define the evidence that will prove it.\n\n## 3. Constraints and Guardrails\n- Record limits and authorization boundaries."} className="mt-1 w-full resize-y rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-xs leading-relaxed text-slate-200 outline-none placeholder:text-slate-600 focus:border-violet-400/50"/></label>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => applyPastedPlan(planPasteText)} disabled={!planPasteText.trim()} className="rounded-lg border border-cyan-300/25 bg-cyan-400/10 px-3 py-2 text-[10px] font-semibold text-cyan-100 hover:bg-cyan-400/15 disabled:cursor-not-allowed disabled:opacity-40">Fill planning fields</button>
              <button type="button" onClick={() => { setPlanPasteText(''); setPlanPasteStatus(null); }} disabled={!planPasteText} className="rounded-lg border border-white/10 px-3 py-2 text-[10px] text-slate-400 hover:bg-white/5 disabled:opacity-40">Clear pasted text</button>
              <span className="text-[9px] text-slate-500">{planPasteText.length}/4,000 characters</span>
            </div>
            {planPasteStatus && <div role="status" className="mt-2 rounded-lg border border-cyan-500/15 bg-cyan-500/[.04] px-3 py-2 text-[10px] leading-relaxed text-cyan-100/80">{planPasteStatus}</div>}
            <p className="mt-2 text-[9px] leading-relaxed text-slate-500">The parser recognises a “Success Criteria” heading and sections titled “Constraints”, “Guardrails”, “Dependencies”, “Risks” or “Governance Boundary”. All pasted text is retained in the strategic objective/context field for Director review.</p>
          </div>
          {planRevisionTarget && <div className="rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-[10px] leading-relaxed text-amber-100/85">
            <div className="font-semibold">IN-PLACE PROPOSAL REVISION · {planRevisionTarget.planId}</div>
            The existing plan ID is preserved. A fresh Director proposal will be generated only if the current fingerprint still matches and no mission admission exists. Platform Super Admin authority is required. No task admission or execution occurs here.
          </div>}
          {planBuilderOpen ? <form onSubmit={(event) => void submitStrategicPlan(event)} className="space-y-3">
            <div className="rounded-xl border border-cyan-500/15 bg-cyan-500/[.035] p-3"><div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-100/80">Planning contract</div><p className="mt-1 text-[10px] leading-relaxed text-slate-400">The Director receives the objective, success criteria and constraints alongside its bounded strategic context. It must return a validated proposal with known capabilities, dependency structure and verifiable outcomes. Creating a plan does not admit a mission or execute work.</p>{planSourceCollaborationRunId && <div className="mt-2 rounded-lg border border-cyan-500/20 bg-cyan-500/[.04] px-3 py-2 text-[9px] text-cyan-100/80">Collaboration run attached · <span className="font-mono">{planSourceCollaborationRunId}</span><div className="mt-1 text-slate-500">The backend rechecks run completion, workspace ownership and evidence provenance before accepting the source link.</div></div>}</div>
            <label className="block text-[10px] font-medium text-slate-300">Strategic objective and complete plan context<textarea required maxLength={4000} rows={6} value={planPrompt} onChange={(event) => setPlanPrompt(event.target.value)} aria-label="Describe the strategic objective for the Director" placeholder="Describe the outcome, current situation, operating priorities and boundaries. Explain what should be improved and what evidence would demonstrate success. Do not authorize production changes here." className="mt-1 w-full resize-y rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm leading-relaxed text-white outline-none placeholder:text-slate-500 focus:border-violet-400/50"/></label>
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              <label className="block text-[10px] font-medium text-slate-300">Success criteria <span className="font-normal text-slate-500">· one per line</span><textarea maxLength={3000} rows={4} value={planSuccessCriteria} onChange={(event) => setPlanSuccessCriteria(event.target.value)} placeholder="Define observable outcomes and how each will be measured." className="mt-1 w-full resize-y rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-xs leading-relaxed text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-400/40"/></label>
              <label className="block text-[10px] font-medium text-slate-300">Constraints and guardrails <span className="font-normal text-slate-500">· one per line</span><textarea maxLength={3000} rows={4} value={planConstraints} onChange={(event) => setPlanConstraints(event.target.value)} placeholder="Record budget, policy, timing, data and execution boundaries." className="mt-1 w-full resize-y rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-xs leading-relaxed text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-400/40"/></label>
            </div>
            {planSubmitError && <div role="alert" className="rounded-lg border border-rose-500/25 bg-rose-500/5 p-3 text-[10px] text-rose-200">{planSubmitError}</div>}
            <div className="flex flex-col gap-2 border-t border-white/5 pt-3 sm:flex-row sm:items-center sm:justify-between"><span className="text-[9px] text-slate-500">Authenticated operator · KCPG governed command · advisory only</span><div className="flex flex-wrap gap-2"><button type="button" onClick={() => { setPlanBuilderOpen(false); setPlanRevisionTarget(null); setPlanSubmitError(null); }} disabled={planSubmitBusy} className="rounded-lg border border-white/10 px-3 py-2 text-[10px] text-slate-300 hover:bg-white/5 disabled:opacity-50">Close composer</button><button type="submit" disabled={planSubmitBusy || commandBusy || !planPrompt.trim()} className="inline-flex items-center gap-2 rounded-lg border border-violet-300/30 bg-violet-400/15 px-4 py-2 text-[10px] font-semibold text-violet-100 hover:bg-violet-400/20 disabled:opacity-50">{planSubmitBusy && <Loader2 className="h-3 w-3 animate-spin"/>}{planSubmitBusy ? (planRevisionTarget ? 'Rebuilding saved proposal…' : 'Generating validated proposal…') : (planRevisionTarget ? 'Rebuild existing proposal' : 'Generate strategic proposal')}</button></div></div>
          </form> : <div className="flex flex-col gap-3 rounded-xl border border-dashed border-white/10 bg-black/10 p-4 sm:flex-row sm:items-center sm:justify-between"><div><div className="text-xs font-semibold text-slate-100">Start with an organisational objective</div><p className="mt-1 max-w-2xl text-[10px] leading-relaxed text-slate-500">Create a proposal directly or open this composer from a completed collaboration recommendation. Submitted criteria and constraints become part of the persisted plan contract.</p></div><button type="button" onClick={() => { setPlanBuilderOpen(true); setPlanSubmitError(null); }} className="shrink-0 rounded-lg border border-violet-300/25 bg-violet-400/10 px-3 py-2 text-[10px] font-semibold text-violet-100 hover:bg-violet-400/15">Open plan composer</button></div>}
        </Panel>

        {createdPlanResult && <Panel title="Latest plan-generation receipt" eyebrow="Governed command result · advisory output">
          {createdPlanResult.plan ? <StrategicPlanContent plan={createdPlanResult.plan}/> : <div className="space-y-2"><div className="text-xs leading-relaxed text-slate-300">The command response was accepted, but did not include the proposal body. The persisted plan feed remains the authoritative retrieval source; this receipt is not treated as proof that a complete plan body was returned.</div><div className="text-[10px] text-slate-500">{createdPlanResult.message}</div>{createdPlanResult.transactionId && <div className="font-mono text-[10px] text-slate-500">Transaction · {createdPlanResult.transactionId}</div>}</div>}
        </Panel>}

        <Panel title="Persisted strategic proposals" eyebrow="Validated plan records · bounded context and provenance">
          {feeds.strategicPlans.error ? <FeedError name="Strategic plans" error={feeds.strategicPlans.error}/> : <RecordList items={strategicPlanRows} empty="No persisted strategic plans were returned. Create a proposal above; missing or unavailable plan data is not interpreted as evidence of no organisational objectives." render={(plan, index) => {
            const objective = plan?.objective ?? {};
            const steps = Array.isArray(plan?.steps) ? plan.steps : [];
            const criteria = Array.isArray(objective?.success_criteria) ? objective.success_criteria : [];
            const constraints = Array.isArray(objective?.constraints) ? objective.constraints : [];
            const provenance = objective?.source_collaboration_provenance ?? {};
            const planStatus = describeFieldValue('status', plan?.status ?? 'unknown');
            const planId = String(plan?.plan_id ?? '');
            const planFingerprint = String(plan?.source_context_fingerprint ?? '');
            const revisable = plan?.status === 'proposed'
              && plan?.authority === 'none'
              && plan?.advisory_only === true
              && plan?.execution_started === false
              && plan?.tasks_created === false
              && /^[a-f0-9]{64}$/.test(planFingerprint);
            const canRequestPlanRevision = platformAuthority?.authorized === true
              && String(platformAuthority?.principal_type ?? '').toLowerCase() === 'human'
              && String(platformAuthority?.platform_role ?? '').toLowerCase() === 'super_admin';
            const evidenceReferenceCount = steps.reduce((count: number, step: any) => count + (Array.isArray(step?.evidence_refs) ? step.evidence_refs.length : 0), 0);
            const stageable = steps.length > 0 && steps.every((step: any) => {
              const capability = capabilityRows?.find((item) => item?.name === step?.capability);
              return capability?.mission_staging_ready === true && capability?.mission_staging_mode === 'read_only_review' && capability?.target_param === 'brand_id';
            });
            const inputs = missionBrandIds[planId] ?? {};
            const stageState = missionStageStates[planId];
            const verified = planVerification.planId === planId && planVerification.value?.verdict === 'verified_for_governance_review';
            const hasInputs = steps.every((step: any) => Boolean(String(inputs[String(step?.step_id ?? '')] ?? '').trim()));
            return <details className="overflow-hidden rounded-xl border border-white/10 bg-slate-900/45">
              <summary className="cursor-pointer list-none p-3 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="min-w-0 text-xs font-semibold text-slate-100">{label(objective?.title ?? plan?.summary ?? planId, 'Strategic plan ' + (index + 1))}</span><span className={'rounded-full border px-2 py-1 text-[9px] ' + tone(planStatus)}>{planStatus}</span></div>
                <div className="mt-2 text-[10px] leading-relaxed text-slate-400">{label(plan?.summary, 'Plan summary not supplied')}</div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-lg border border-white/5 bg-black/15 p-2"><div className="text-[8px] uppercase tracking-wider text-slate-500">Steps</div><div className="mt-1 text-sm font-semibold text-slate-100">{steps.length}</div></div>
                  <div className="rounded-lg border border-white/5 bg-black/15 p-2"><div className="text-[8px] uppercase tracking-wider text-slate-500">Dependencies</div><div className="mt-1 text-sm font-semibold text-slate-100">{Number.isFinite(Number(plan?.dependency_edge_count)) ? Number(plan.dependency_edge_count) : 'UNKNOWN'}</div></div>
                  <div className="rounded-lg border border-white/5 bg-black/15 p-2"><div className="text-[8px] uppercase tracking-wider text-slate-500">Evidence links</div><div className="mt-1 text-sm font-semibold text-slate-100">{evidenceReferenceCount}</div></div>
                  <div className="rounded-lg border border-white/5 bg-black/15 p-2"><div className="text-[8px] uppercase tracking-wider text-slate-500">Admission binding</div><div className="mt-1 text-[10px] font-semibold text-slate-100">{stageable ? 'ELIGIBLE CANDIDATE' : 'NOT ELIGIBLE'}</div></div>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-[8px] text-slate-500"><span>{plan?.schema_version ?? 'Schema not supplied'}</span><span>Revision v{Number.isInteger(Number(plan?.revision_version)) ? Number(plan.revision_version) : 0}</span><span>{planId || 'Plan ID unavailable'}</span><span>Context captured {plan?.source_context_generated_at ? new Date(plan.source_context_generated_at).toLocaleString() : 'time unknown'}</span></div>
              </summary>
              <div className="space-y-4 border-t border-white/8 p-3 sm:p-4">
                <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1.15fr_.85fr]">
                  <div className="rounded-xl border border-white/10 bg-black/15 p-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-200/70">Objective and outcome contract</div>
                    <div className="mt-2 text-xs font-semibold text-slate-100">{label(objective?.title, 'Objective title not supplied')}</div>
                    <p className="mt-1 whitespace-pre-wrap text-[10px] leading-relaxed text-slate-400">{label(objective?.description, 'Objective description not supplied')}</p>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div><div className="text-[8px] font-semibold uppercase tracking-wider text-slate-500">Success criteria · {criteria.length}</div>{criteria.length ? <ul className="mt-1 list-disc space-y-1 pl-4 text-[9px] text-slate-300">{criteria.map((criterion: any, i: number) => <li key={i}>{String(criterion)}</li>)}</ul> : <div className="mt-1 text-[9px] text-slate-500">No criteria returned</div>}</div>
                      <div><div className="text-[8px] font-semibold uppercase tracking-wider text-slate-500">Constraints · {constraints.length}</div>{constraints.length ? <ul className="mt-1 list-disc space-y-1 pl-4 text-[9px] text-slate-300">{constraints.map((constraint: any, i: number) => <li key={i}>{String(constraint)}</li>)}</ul> : <div className="mt-1 text-[9px] text-slate-500">No constraints returned</div>}</div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/15 p-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-200/70">Bounded cognition context snapshot</div>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div><div className="text-[8px] text-slate-500">Context schema</div><div className="mt-1 break-all text-[10px] text-slate-200">{plan?.source_context_schema_version ?? 'UNKNOWN'}</div></div>
                      <div><div className="text-[8px] text-slate-500">Captured at</div><div className="mt-1 text-[10px] text-slate-200">{plan?.source_context_generated_at ? new Date(plan.source_context_generated_at).toLocaleString() : 'UNKNOWN'}</div></div>
                      <div className="sm:col-span-2"><div className="text-[8px] text-slate-500">Context fingerprint</div><div className="mt-1 break-all font-mono text-[9px] text-slate-400">{plan?.source_context_fingerprint ?? 'Not supplied'}</div></div>
                    </div>
                    <div className="mt-3 border-t border-white/5 pt-3 text-[9px] leading-relaxed text-slate-500">This is the bounded input snapshot used for the proposal. It is not a live cognition-authority readout and does not prove the source state remains current. Use fresh verification below before considering admission.</div>
                    <div className="mt-3 text-[8px] font-semibold uppercase tracking-wider text-cyan-200/70">Authority and side effects</div>
                    <div className="mt-1 flex flex-wrap gap-1"><span className="rounded-md border border-amber-400/20 px-2 py-1 text-[8px] text-amber-100">Authority · {describeFieldValue('authority', plan?.authority ?? 'none')}</span><span className="rounded-md border border-white/10 px-2 py-1 text-[8px] text-slate-400">Execution started · {describeFieldValue('execution_started', plan?.execution_started ?? 'unknown')}</span><span className="rounded-md border border-white/10 px-2 py-1 text-[8px] text-slate-400">Tasks created · {describeFieldValue('tasks_created', plan?.tasks_created ?? 'unknown')}</span><span className="rounded-md border border-white/10 px-2 py-1 text-[8px] text-slate-400">Governance required · {describeFieldValue('governance_required_before_execution', plan?.governance_required_before_execution ?? 'unknown')}</span></div>
                  </div>
                </div>
                {(objective?.source_collaboration_run_id || provenance?.run_id) && <div className="rounded-xl border border-cyan-400/15 bg-cyan-400/[.035] p-3">
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-100/80">Collaboration provenance</div>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <div><div className="text-[8px] text-slate-500">Run identity</div><div className="mt-1 text-[9px] text-slate-200">Run reference recorded</div><details className="mt-1"><summary className="cursor-pointer text-[9px] text-slate-500">Technical run reference</summary><code className="block break-all text-[9px] text-slate-400">{objective?.source_collaboration_run_id ?? provenance?.run_id ?? 'Not supplied'}</code></details></div>
                    <div><div className="text-[8px] text-slate-500">Workspace identity</div><div className="mt-1 text-[9px] text-slate-200">{provenance?.workspace_id ? 'Workspace reference recorded' : 'Not supplied'}</div>{provenance?.workspace_id && <details className="mt-1"><summary className="cursor-pointer text-[9px] text-slate-500">Technical workspace reference</summary><code className="break-all text-[9px] text-slate-400">{provenance.workspace_id}</code></details>}</div>
                    <div><div className="text-[8px] text-slate-500">Evidence digest</div><div className="mt-1 text-[9px] text-slate-200">{provenance?.sha256 ? 'Digest recorded' : 'Not supplied'}</div>{provenance?.sha256 && <details className="mt-1"><summary className="cursor-pointer text-[9px] text-slate-500">View digest</summary><code className="block break-all text-[9px] text-slate-400">{provenance.sha256}</code></details>}</div>
                  </div>
                  <div className="mt-2 text-[8px] text-slate-500">Provenance is shown as persisted; the backend validates the source against the active workspace.</div>
                </div>}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2"><div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-200/70">Proposed sequence · {steps.length} structured steps</div><span className="text-[8px] text-slate-500">Plan schema · {plan?.schema_version ?? 'unknown'}</span></div>
                  {steps.length ? <div className="mt-2 space-y-2">{steps.map((step: any, stepIndex: number) => <article key={String(step?.step_id ?? stepIndex)} className="rounded-xl border border-white/10 bg-slate-950/45 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-2"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-violet-400/20 bg-violet-400/[.07] font-mono text-[9px] text-violet-100">{String(stepIndex + 1).padStart(2, '0')}</span><div className="min-w-0"><div className="text-xs font-semibold text-slate-100">{label(step?.objective, 'Step objective not supplied')}</div><div className="mt-0.5 text-[8px] text-slate-500">{step?.step_id ?? 'Step ID unavailable'} · {step?.sector ?? 'Sector unknown'} · {step?.capability ?? 'Capability unknown'}</div></div></div><span className="rounded-full border border-white/10 px-2 py-1 text-[8px] text-slate-400">{step?.capability_readiness?.disposition ?? 'READINESS UNKNOWN'}</span></div>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div><div className="text-[8px] uppercase tracking-wider text-slate-500">Target</div><div className="mt-1 text-[10px] text-slate-300">{step?.target ?? 'Not supplied'}</div></div>
                      <div><div className="text-[8px] uppercase tracking-wider text-slate-500">Verification method</div><div className="mt-1 text-[10px] text-slate-300">{step?.verification_method ?? 'Not supplied'}</div></div>
                      <div><div className="text-[8px] uppercase tracking-wider text-slate-500">Rationale</div><div className="mt-1 text-[10px] leading-relaxed text-slate-400">{step?.rationale ?? 'Not supplied'}</div></div>
                      <div><div className="text-[8px] uppercase tracking-wider text-slate-500">Dependencies</div><div className="mt-1 text-[10px] text-slate-300">{Array.isArray(step?.depends_on) && step.depends_on.length ? step.depends_on.join(', ') : 'None reported'}</div></div>
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <div><div className="text-[8px] uppercase tracking-wider text-slate-500">Acceptance criteria</div><div className="mt-1 text-[9px] text-slate-300">{Array.isArray(step?.acceptance_criteria) && step.acceptance_criteria.length ? step.acceptance_criteria.join(' · ') : 'Not supplied'}</div></div>
                      <div><div className="text-[8px] uppercase tracking-wider text-slate-500">Deliverables</div><div className="mt-1 text-[9px] text-slate-300">{Array.isArray(step?.deliverables) && step.deliverables.length ? step.deliverables.join(' · ') : 'Not supplied'}</div></div>
                      <div><div className="text-[8px] uppercase tracking-wider text-slate-500">Evidence and criteria references</div><div className="mt-1 break-words text-[9px] text-slate-300">{[...(Array.isArray(step?.evidence_refs) ? step.evidence_refs : []), ...(Array.isArray(step?.criterion_refs) ? step.criterion_refs : [])].length ? [...(Array.isArray(step?.evidence_refs) ? step.evidence_refs : []), ...(Array.isArray(step?.criterion_refs) ? step.criterion_refs : [])].join(' · ') : 'No references returned'}</div></div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 border-t border-white/5 pt-2 text-[8px] text-slate-500"><span>Authority · {String(step?.authority ?? 'none').toUpperCase()}</span><span>Capability enabled · {String(step?.capability_readiness?.enabled ?? 'UNKNOWN')}</span><span>Handler bound · {String(step?.capability_readiness?.handler_bound ?? 'UNKNOWN')}</span></div>
                  </article>)}</div> : <Empty title="No structured steps returned" detail="This stored proposal has no recognized step sequence and cannot be staged from this record."/>}
                </div>
                {Array.isArray(plan?.limitations) && plan.limitations.length > 0 && <div className="rounded-xl border border-white/10 bg-black/15 p-3"><div className="text-[8px] font-semibold uppercase tracking-wider text-slate-500">Recorded plan limitations</div><ul className="mt-2 list-disc space-y-1 pl-4 text-[9px] text-slate-400">{plan.limitations.map((item: any, i: number) => <li key={i}>{String(item)}</li>)}</ul></div>}
                <div className="rounded-xl border border-amber-400/15 bg-amber-400/[.035] p-3 text-[9px] leading-relaxed text-amber-100/80">A strategic plan is a proposal, not an approved decision or executable task graph. Capability readiness is descriptive and grants no permission. Consequential steps require separate governance and Action Kernel admission.</div>
                <div className="flex flex-wrap items-center gap-2">
                  <button onClick={() => void verifyStrategicPlan(planId)} disabled={!planId || planVerification.loading} className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-3 py-2 text-[10px] font-semibold text-cyan-100 hover:bg-cyan-400/15 disabled:opacity-50"><ShieldAlert className="h-3 w-3"/>{planVerification.loading && planVerification.planId === planId ? 'Verifying snapshot…' : 'Verify against fresh evidence'}</button>
                  {canRequestPlanRevision && <button type="button" onClick={() => beginStrategicPlanRevision(plan)} disabled={!revisable || planSubmitBusy} title="Platform Super Admin only · rebuild this proposal without admission or execution" className="inline-flex items-center gap-2 rounded-lg border border-amber-300/25 bg-amber-400/[.06] px-3 py-2 text-[10px] font-semibold text-amber-100 hover:bg-amber-400/10 disabled:cursor-not-allowed disabled:opacity-40">Refine saved proposal</button>}
                  <span className="text-[8px] text-slate-500">Independent GET verification · bounded freshness window · read-only</span>
                </div>
                {planVerification.planId === planId && (planVerification.error ? <FeedError name="Plan verification" error={planVerification.error}/> : planVerification.value && <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-200/80">Independent verification receipt</div><div className="mt-1 text-[8px] text-slate-500">{planVerification.value.verified_at ? new Date(planVerification.value.verified_at).toLocaleString() : 'Verification time not returned'}</div></div><span className={'rounded-full border px-2 py-1 text-[9px] ' + tone(String(planVerification.value.verdict ?? 'UNKNOWN').toUpperCase())}>{String(planVerification.value.verdict ?? 'UNKNOWN').toUpperCase()}</span></div>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">{Object.entries(planVerification.value.checks ?? {}).map(([name, status]) => <div key={name} className="rounded-lg border border-white/5 bg-slate-900/50 p-2"><div className="text-[8px] uppercase tracking-wider text-slate-500">{name.replace(/_/g, ' ')}</div><div className="mt-1 text-[10px] text-slate-200">{String(status)}</div></div>)}</div>
                  {Array.isArray(planVerification.value.errors) && planVerification.value.errors.length > 0 && <div className="mt-2 text-[9px] text-rose-200">Errors · {planVerification.value.errors.join(' · ')}</div>}
                  {Array.isArray(planVerification.value.warnings) && planVerification.value.warnings.length > 0 && <div className="mt-2 text-[9px] text-amber-200">Warnings · {planVerification.value.warnings.join(' · ')}</div>}
                  {Array.isArray(planVerification.value.capabilities_not_ready) && planVerification.value.capabilities_not_ready.length > 0 && <div className="mt-2 text-[9px] text-amber-200">Capabilities not ready · {planVerification.value.capabilities_not_ready.join(', ')}</div>}
                  <div className="mt-3 border-t border-white/5 pt-2 text-[8px] text-slate-500">Execution permitted · {String(planVerification.value.execution_permitted ?? false)} <span className="px-1">·</span> Task creation permitted · {String(planVerification.value.task_creation_permitted ?? false)} <span className="px-1">·</span> Governance required · {String(planVerification.value.governance_required ?? true)}</div>
                </div>)}
                <div className="space-y-3 rounded-xl border border-cyan-400/15 bg-cyan-400/[.035] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-100/80">Governed mission admission</div><div className="mt-1 text-[9px] text-slate-400">The current frontend admission contract accepts only confirmed read-only review bindings. Every admitted task still requires explicit approval.</div></div><span className="rounded-full border border-slate-700 bg-slate-900/70 px-2 py-1 text-[8px] text-slate-300">{stageable ? 'ELIGIBLE CONTRACTS' : 'NOT ELIGIBLE'}</span></div>
                  {stageable ? <div className="grid grid-cols-1 gap-2 md:grid-cols-2">{steps.map((step: any) => <label key={String(step.step_id)} className="block rounded-lg border border-white/5 bg-black/15 p-2"><span className="text-[8px] text-slate-400">{step.objective ?? step.step_id} · Existing workspace brand ID</span><input value={String(inputs[String(step.step_id)] ?? '')} onChange={(event) => setMissionBrandIds((current) => ({ ...current, [planId]: { ...(current[planId] ?? {}), [String(step.step_id)]: event.target.value } }))} placeholder="Enter an existing brand ID" className="mt-1 w-full rounded-md border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400/50"/></label>)}</div> : <div className="text-[9px] text-slate-500">At least one step lacks a confirmed read-only-review mission-staging binding with the required workspace parameter. No binding is inferred or substituted.</div>}
                  <div className="flex flex-wrap items-center gap-2"><button onClick={() => void stageStrategicMission(plan, steps)} disabled={!stageable || !verified || !hasInputs || stageState?.busy || !['operator', 'admin', 'owner'].includes(String(operatorRole ?? '').toLowerCase())} className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 text-[10px] font-semibold text-cyan-100 hover:bg-cyan-400/15 disabled:cursor-not-allowed disabled:opacity-40"><ListChecks className="h-3 w-3"/>{stageState?.busy ? 'Requesting admission…' : 'Request governed mission admission'}</button><span className="text-[8px] text-slate-500">Fresh verification + operator role + required workspace values</span></div>
                  {stageState?.error && <div role="alert" className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-2 text-[9px] text-rose-200">{stageState.error}</div>}
                  {stageState?.message && <div role="status" className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2 text-[9px] text-emerald-200">{stageState.message}</div>}
                </div>
              </div>
            </details>;
          }}/> }
        </Panel>

        <details className="rounded-2xl border border-white/10 bg-slate-950/45">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3"><div><div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Supporting intelligence</div><div className="mt-1 text-xs font-semibold text-slate-200">Initiatives and recovery plans</div></div><span className="text-[9px] text-slate-500">SECONDARY RECORDS</span></summary>
          <div className="grid grid-cols-1 gap-3 border-t border-white/5 p-3 xl:grid-cols-2">
            <Panel title="Strategic initiatives" eyebrow="Director initiatives">{feeds.initiatives.error ? <FeedError name="Initiatives" error={feeds.initiatives.error}/> : <RecordList items={initiativeRows} empty="No initiatives were returned." render={(item, index) => <details className="rounded-xl border border-white/10 bg-slate-900/55 p-3"><summary className="cursor-pointer list-none"><div className="flex justify-between gap-2"><span className="text-xs font-medium text-slate-100">{label(item?.title ?? item?.name ?? item?.id, 'Initiative ' + (index + 1))}</span><span className="text-[10px] text-slate-400">{posture(item?.status ?? item?.state)}</span></div><div className="mt-1 text-[10px] text-slate-500">{item?.objective ?? item?.description ?? 'Objective not supplied'}</div></summary><div className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words border-t border-white/5 pt-3 text-[10px] text-slate-400"><DirectorStructuredData value={item}/></div></details>}/> }</Panel>
            <Panel title="Recovery plans" eyebrow="Diagnostics recovery feed">{feeds.recovery.error ? <FeedError name="Recovery plans" error={feeds.recovery.error}/> : <RecordList items={recoveryRows} empty="No recovery plans were returned." render={(item, index) => <details className="rounded-xl border border-white/10 bg-slate-900/55 p-3"><summary className="cursor-pointer list-none"><div className="flex justify-between gap-2"><span className="text-xs font-medium text-slate-100">{label(item?.title ?? item?.name ?? item?.id, 'Recovery plan ' + (index + 1))}</span><span className="text-[10px] text-slate-400">{posture(item?.status ?? item?.state)}</span></div><div className="mt-1 text-[10px] text-slate-500">{item?.reason ?? item?.description ?? 'Recovery rationale not supplied'}</div></summary><div className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words border-t border-white/5 pt-3 text-[10px] text-slate-400"><DirectorStructuredData value={item}/></div></details>}/> }</Panel>
          </div>
        </details>
      </>}

      {tab === 'capabilities' && <Panel title="Capability registry" eyebrow="Readiness and authority">
        {capabilitySummary && <div className="mb-4 grid grid-cols-1 min-[420px]:grid-cols-2 gap-2 md:grid-cols-4">{[["Catalogued", capabilitySummary.total], ["Ready", capabilitySummary.ready], ["Runtime bound", capabilitySummary.runtime_bound], ["Dependencies verified", capabilitySummary.runtime_dependencies_verified]].map(([name, value]) => <div key={String(name)} className="rounded-lg border border-white/5 bg-slate-900/60 p-3"><div className="text-[9px] uppercase tracking-wider text-slate-500">{name}</div><div className="mt-1 text-lg font-semibold text-white">{typeof value === "number" ? value : "UNKNOWN"}</div></div>)}</div>}
        {capabilitySummary && <div className="mb-3 rounded-lg border border-amber-500/15 bg-amber-500/5 p-3 text-[10px] text-amber-100/80">Readiness scope: {capabilitySummary.readiness_scope ?? "not supplied"}. End-to-end runtime verified: {capabilitySummary.end_to_end_runtime_verified === true ? "YES" : capabilitySummary.end_to_end_runtime_verified === false ? "NO" : "UNKNOWN"}. A ready capability is not an execution authorisation.</div>}
        {feeds.capabilities.error ? <FeedError name="Capabilities" error={feeds.capabilities.error}/> : capabilityRows === null ? <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4 text-xs text-slate-400">Capability registry has not been observed yet. No readiness claims are being inferred.</div> : capabilityRows.length === 0 ? <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4 text-xs text-slate-400">The backend returned no capability records.</div> : <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><div className="text-[10px] text-slate-400">{capabilityRows.length} registered capabilities · grouped by operational domain</div><div className="text-[9px] text-slate-500">Registry records are not mission tasks or execution authorisations.</div></div>
          {Object.entries(capabilityGroups).map(([group, items]) => <section key={group} className="overflow-hidden rounded-xl border border-white/10 bg-slate-950/35">
            <div className="flex items-center justify-between gap-3 border-b border-white/5 px-3 py-3"><div className="text-xs font-semibold text-slate-100">{group}</div><span className="rounded-full border border-white/10 px-2 py-1 text-[9px] text-slate-400">{items.length} capabilities</span></div>
            <div className="divide-y divide-white/5">{items.map((item: any, index: number) => {
              const id = String(item?.id ?? item?.name ?? group + '-' + index);
              const rawName = String(item?.name ?? item?.id ?? 'Unnamed capability');
              const displayName = rawName.replace(/^goal-driven:\s*/i, '');
              const readiness = item?.ready === true ? 'READY' : item?.ready === false ? 'NOT READY' : 'READINESS NOT REPORTED';
              const enabled = item?.enabled === true ? 'Enabled' : item?.enabled === false ? 'Disabled' : 'Enablement not reported';
              const authority = item?.authority ?? item?.effective_authority;
              return <div key={id} className="px-3 py-2.5">
                <button onClick={() => setSelectedCapability(selectedCapability === id ? null : id)} className="flex w-full flex-wrap items-center justify-between gap-2 text-left">
                  <div className="min-w-0"><div className="text-xs font-medium text-slate-100">{displayName}</div><div className="mt-1 text-[9px] text-slate-500">{enabled}{authority ? ' · ' + String(authority) : ''}</div></div>
                  <span className={`rounded-full border px-2 py-1 text-[9px] ${tone(readiness)}`}>{readiness}</span>
                </button>
                {selectedCapability === id && <div className="mt-3 space-y-2 border-t border-white/5 pt-3"><div className="text-[9px] text-slate-400">Source record · readiness details</div><div className="max-h-48 overflow-auto whitespace-pre-wrap break-words text-[10px] text-slate-400"><DirectorStructuredData value={item}/></div><div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-200/70">Capability learning evidence</div>{capabilityHistory.loading ? <div className="text-[10px] text-slate-500">Loading learning evidence…</div> : capabilityHistory.error ? <FeedError name="Capability learning" error={capabilityHistory.error}/> : capabilityHistory.value == null ? <div className="text-[10px] text-slate-500">No capability learning detail observed.</div> : <div className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-black/20 p-2 text-[10px] text-slate-400"><DirectorStructuredData value={unwrap(capabilityHistory.value)}/></div>}</div>}
              </div>;
            })}</div>
          </section>)}
        </div>}
      </Panel>}

      {tab === 'learning' && <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title="Learning failures" eyebrow="Failure investigation">
          {feeds.learningFailures.error ? <FeedError name="Learning failures" error={feeds.learningFailures.error}/> : <RecordList items={learningRows} empty="No learning failure records were returned." render={(item, index) => <details className="rounded-xl border border-white/10 bg-slate-900/55 p-3"><summary className="cursor-pointer list-none"><div className="text-xs font-medium text-slate-100">{label(item?.capability ?? item?.name ?? item?.error ?? item?.id, `Learning failure ${index + 1}`)}</div><div className="mt-1 text-[10px] text-slate-500">{item?.created_at ?? item?.timestamp ?? 'Timestamp not supplied'}</div></summary><div className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words border-t border-white/5 pt-3 text-[10px] text-slate-400"><DirectorStructuredData value={item}/></div></details>}/>}
        </Panel>
        <Panel title="Learning context" eyebrow="Observed context records">
          {feeds.learningContexts.error ? <FeedError name="Learning contexts" error={feeds.learningContexts.error}/> : <RecordList items={learningContextRows} empty="No learning contexts were returned." render={(item, index) => <details className="rounded-xl border border-white/10 bg-slate-900/55 p-3"><summary className="cursor-pointer list-none"><div className="flex items-center justify-between gap-2"><span className="text-xs text-slate-100">{label(item?.name ?? item?.id, 'Context ' + (index + 1))}</span><span className="text-[10px] text-slate-400">{item?.verdict ?? 'Verdict not supplied'}</span></div></summary><div className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words border-t border-white/5 pt-3 text-[10px] text-slate-400"><DirectorStructuredData value={item}/></div></details>}/>}
          <button onClick={() => void refresh()} disabled={refreshing} className="mt-3 rounded-lg border border-white/10 px-3 py-2 text-[11px] text-slate-300 hover:bg-white/5">Refresh learning evidence</button>
        </Panel>
      </div>}

      {tab === 'diagnostics' && <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title="Diagnostics source" eyebrow="Director diagnostic response">
          {feeds.diagnostics.error ? <FeedError name="Diagnostics" error={feeds.diagnostics.error}/> : <div className="max-h-[32rem] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-black/25 p-3 text-[10px] text-slate-300"><DirectorStructuredData value={unwrap(feeds.diagnostics.value)}/></div>}
        </Panel>
        <Panel title="Diagnostic coverage" eyebrow="Evidence availability">
          <div className="space-y-2">{Object.entries(feeds).map(([key, feed]) => { const condition = feedCondition(feed); const statusTone = condition === 'OBSERVED' ? 'HEALTHY' : condition === 'STALE' ? 'DEGRADED' : condition === 'UNAVAILABLE' ? 'CRITICAL' : 'UNKNOWN'; return <div key={key} className="flex items-center justify-between gap-3 rounded-lg border border-white/5 bg-slate-900/50 px-3 py-2"><span className="text-xs text-slate-300">{key.replace(/[A-Z]/g, (m) => ` ${m.toLowerCase()}`)}</span><span className={`rounded-full border px-2 py-0.5 text-[9px] ${tone(statusTone)}`}>{condition}</span></div>; })}</div>
          <div className="mt-3 text-[10px] leading-relaxed text-slate-500">A responding endpoint confirms transport and payload availability only. It does not independently establish subsystem health or execution readiness.</div>
        </Panel>
      </div>}
      {tab === 'context' && (
        <div className="space-y-4">
          <DirectorMissionContextView context={missionContext} />
        </div>
      )}
      {tab === 'cognition' && <DirectorCognitionPanel platformAuthority={platformAuthority}/>}
      {tab === 'engineering' && <div className="space-y-4">
        <Panel title="Engineering change intelligence" eyebrow="Source evidence · append-only history" action={<button onClick={() => void refreshEngineeringAwareness()} disabled={engineeringAwarenessLoading} className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-3 py-2 text-[10px] font-semibold text-cyan-100 disabled:opacity-50"><RefreshCw className={`h-3 w-3 ${engineeringAwarenessLoading ? 'animate-spin' : ''}`}/>Refresh evidence</button>}>
          <p className="mb-3 text-[10px] leading-relaxed text-slate-400">Director discovers merged engineering changes from connected KDO repositories and correlates them with Render deployment records where the exact commit is available. A merge proves source-control integration; a live deployment is not operational acceptance.</p>
          {engineeringAwarenessError && <FeedError name="Engineering awareness" error={engineeringAwarenessError}/>}
          {engineeringAwarenessLoading && <div className="flex items-center gap-2 py-3 text-xs text-slate-400"><Loader2 className="h-3.5 w-3.5 animate-spin"/>Consulting GitHub and Render evidence…</div>}
          {!engineeringAwarenessLoading && engineeringAwareness && <>
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2 xl:grid-cols-4">
              <Metric title="Repositories available" value={String(engineeringAwareness?.summary?.repositories_available ?? 'UNKNOWN')} detail={`${engineeringAwareness?.summary?.repositories_configured ?? 0} configured repositories`}/>
              <Metric title="Merged changes" value={String(engineeringAwareness?.summary?.merged_changes ?? 'UNKNOWN')} detail={`Last ${engineeringAwareness?.lookback_days ?? 30} days`}/>
              <Metric title="Deployed changes" value={String(engineeringAwareness?.summary?.deployed_changes ?? 'UNKNOWN')} detail="Exact commit match · Render live"/>
              <Metric title="Operationally verified" value={String(engineeringAwareness?.summary?.operationally_verified_changes ?? 'UNKNOWN')} detail="Separate runtime acceptance required" status="UNVERIFIED"/>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[9px]">
              <span className={`rounded-full border px-2 py-1 ${tone(String(engineeringAwareness?.status ?? 'UNKNOWN').toUpperCase())}`}>GitHub · {String(engineeringAwareness?.status ?? 'UNKNOWN').toUpperCase()}</span>
              <span className={`rounded-full border px-2 py-1 ${tone(String(engineeringAwareness?.render?.status ?? 'UNKNOWN').toUpperCase())}`}>Render · {String(engineeringAwareness?.render?.status ?? 'UNKNOWN').toUpperCase()}</span>
              <span className="rounded-full border border-cyan-500/20 px-2 py-1 text-cyan-200">READ ONLY</span>
              <span className="text-slate-500">Observed {engineeringAwareness?.observed_at ? new Date(engineeringAwareness.observed_at).toLocaleString() : 'time unavailable'}</span>
            </div>
            {engineeringAwareness && <div className="mt-4"><SupervisorEvidencePanel evidence={engineeringAwareness.supervisor_observation_evidence} reconciliation={engineeringAwareness.supervisor_evidence_reconciliation}/></div>}
            {engineeringAwareness?.message && <div className="mt-3 rounded-xl border border-amber-500/15 bg-amber-500/5 p-3 text-[11px] text-amber-100">{engineeringAwareness.message}</div>}
            {engineeringAwareness?.render?.message && <div className="mt-2 rounded-xl border border-amber-500/15 bg-amber-500/[.035] p-3 text-[10px] text-amber-100/80">{engineeringAwareness.render.message}</div>}
            <div className="mt-3 space-y-3">
              {(Array.isArray(engineeringAwareness?.repositories) ? engineeringAwareness.repositories : []).map((repo: any) => <div key={String(repo.repository)} className="rounded-xl border border-white/10 bg-slate-900/55 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2"><div className="text-xs font-semibold text-slate-100">{String(repo.repository)}</div><span className={`rounded-full border px-2 py-0.5 text-[9px] ${tone(repo.status === 'available' ? 'HEALTHY' : 'DEGRADED')}`}>{String(repo.status ?? 'unknown').toUpperCase()}</span></div>
                {repo.error && <div className="mt-2 text-[10px] text-amber-200">{String(repo.error)}</div>}
                {repo.latest_workflow && <div className="mt-2 rounded-lg border border-white/5 bg-black/15 p-2 text-[10px] text-slate-400">Latest workflow: <span className="text-slate-200">{String(repo.latest_workflow.name)}</span> · {String(repo.latest_workflow.status)} / {String(repo.latest_workflow.conclusion ?? 'no conclusion')} · not attributed to a specific merge</div>}
                {!repo.merged_pull_requests?.length && !repo.error && <div className="mt-2 text-[10px] text-slate-500">No merged pull requests observed in this lookback window.</div>}
                <div className="mt-2 space-y-2">
                  {(Array.isArray(repo.merged_pull_requests) ? repo.merged_pull_requests : []).map((change: any) => <div key={String(change.number)} className="rounded-lg border border-white/5 bg-black/15 p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2"><a href={change.url} target="_blank" rel="noreferrer" className="text-xs font-medium text-cyan-100 hover:underline">#{String(change.number)} · {String(change.title)}</a><span className="rounded-full border border-emerald-500/20 px-2 py-0.5 text-[9px] text-emerald-200">MERGED</span></div>
                    {change.body && <p className="mt-1 whitespace-pre-wrap text-[10px] leading-relaxed text-slate-400">{String(change.body)}</p>}
                    <div className="mt-2 flex flex-wrap gap-2 text-[9px] text-slate-500"><span>Merged {change.merged_at ? new Date(change.merged_at).toLocaleString() : 'time unavailable'}</span><span>{change.changed_files ?? '—'} files</span><span>+{change.additions ?? '—'} / −{change.deletions ?? '—'}</span></div>
                    <div className="mt-2 grid grid-cols-1 gap-1 text-[9px] sm:grid-cols-2"><span className={change.deployment_state === 'deployed' ? 'text-emerald-200' : 'text-amber-200'}>Deployment: {String(change.deployment_state ?? 'unverified').replace(/_/g, ' ').toUpperCase()}</span><span className="text-amber-200">Operational verification: {String(change.operational_verification_state ?? 'unverified').toUpperCase()}</span></div>
                    {Array.isArray(change.deployment_evidence) && change.deployment_evidence.length > 0 && <div className="mt-2 space-y-1 rounded-md border border-white/5 bg-slate-950/50 p-2">{change.deployment_evidence.map((deploy: any, index: number) => <div key={String(deploy.deploy_id ?? index)} className="text-[9px] text-slate-400">Render · {String(deploy.service_name ?? 'Service')} · {String(deploy.status ?? 'unknown').toUpperCase()} · commit {String(deploy.commit_sha ?? 'UNKNOWN').slice(0, 12)}{deploy.created_at ? ` · ${new Date(deploy.created_at).toLocaleString()}` : ''}</div>)}</div>}
                    {change.operational_verification_reason && <div className="mt-2 text-[9px] text-slate-500">{String(change.operational_verification_reason)}</div>}
                  </div>)}
                </div>
              </div>)}
            </div>
            <div className="mt-3 rounded-xl border border-white/10 bg-black/15 p-3 text-[10px] leading-relaxed text-slate-400">Evidence boundary: GitHub merge metadata establishes source-control integration. Render is correlated only on an exact commit match and a live deployment status. The append-only ledger preserves observed merges, migration-file references, workflow runs and deployments across refreshes. A migration merge does not prove application; operational verification remains unknown until a capability-specific runtime acceptance signal is connected. No plans, tasks, missions, repository mutations or deployments are created here.</div>
          </>}
          {!engineeringAwarenessLoading && !engineeringAwareness && !engineeringAwarenessError && <Empty title="Engineering evidence not loaded" detail="Refresh this view to request the latest GitHub and Render evidence."/>}
        </Panel>
        {engineeringAwareness?.ledger && <Panel title="Durable engineering change ledger" eyebrow="Append-only platform engineering history">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-[10px] leading-relaxed text-slate-400">Director retains observed source events across refreshes. Duplicate source events are ignored; migration merges, deployments and runtime verification remain distinct evidence states.</div>
            <span className={`rounded-full border px-2 py-1 text-[9px] ${tone(String(engineeringAwareness.ledger.status ?? 'UNKNOWN').toUpperCase())}`}>{String(engineeringAwareness.ledger.status ?? 'UNKNOWN').toUpperCase()}</span>
          </div>
          <div className="mb-3 grid grid-cols-1 min-[420px]:grid-cols-2 gap-2 md:grid-cols-3">
            <Metric title="Events observed" value={String(engineeringAwareness.ledger.event_count_observed ?? 0)} detail="Current source snapshot"/>
            <Metric title="New events persisted" value={String(engineeringAwareness.ledger.new_events_persisted ?? 0)} detail="Idempotent append-only writes"/>
            <Metric title="History returned" value={String(engineeringAwareness.ledger.returned_events ?? 0)} detail="Most recent durable records"/>
          </div>
          {engineeringAwareness.ledger.error && <FeedError name="Engineering ledger" error={String(engineeringAwareness.ledger.error)}/>}
          {Array.isArray(engineeringAwareness.ledger.events) && engineeringAwareness.ledger.events.length > 0 ? <div className="space-y-2">
            {engineeringAwareness.ledger.events.map((event: any) => {
              const payload = event.payload ?? {};
              const title = payload.title ?? payload.migration_path ?? payload.name ?? payload.service_name ?? event.source_id ?? 'Engineering event';
              const state = event.event_type === 'database_migration_merged' ? 'Merged · not applied' : event.event_type === 'deployment' ? describeFieldValue('status', payload.status ?? 'unknown') : event.event_type === 'workflow_run' ? `${describeFieldValue('status', payload.status ?? 'unknown')} · ${describeFieldValue('conclusion', payload.conclusion ?? 'no conclusion')}` : 'Merged';
              return <div key={String(event.event_key ?? event.id)} className="rounded-lg border border-white/10 bg-slate-900/55 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><div className="text-[9px] uppercase tracking-[.14em] text-cyan-300/70">{describeActivityType(event.event_type ?? 'event')}</div><div className="mt-1 break-words text-xs font-medium text-slate-100">{String(title)}</div></div><span className="rounded-full border border-white/10 px-2 py-1 text-[9px] text-slate-300">{state}</span></div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[9px] text-slate-500"><span>{String(event.repository ?? 'Platform')}</span><span>{event.event_at ? new Date(event.event_at).toLocaleString() : 'Event time unavailable'}</span>{event.commit_sha && <span>SHA {String(event.commit_sha).slice(0, 12)}</span>}</div>
                {payload.url && <a href={String(payload.url)} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[9px] text-cyan-200 hover:underline">Open source evidence ↗</a>}
              </div>;
            })}
          </div> : <Empty title="No durable engineering events yet" detail={engineeringAwareness.ledger.status !== 'available' ? 'Ledger persistence is unavailable. The current GitHub and Render source snapshot is separate and has not been confirmed as durable history.' : Number(engineeringAwareness.ledger.event_count_observed ?? 0) > 0 ? 'The source refresh observed events, but no durable rows were returned. Treat persistence as unresolved and inspect the ledger status before relying on this history.' : engineeringAwareness.status !== 'available' ? 'Source coverage is unavailable or partial. Zero events does not mean no engineering changes occurred; check the GitHub and Render source states above.' : 'This successful source refresh returned no eligible events. The ledger is empty as of this observation; it is not a claim that no historical engineering work exists outside the configured lookback window.'}/>}
          <div className="mt-3 text-[9px] leading-relaxed text-slate-500">A migration file appearing in a merged pull request is recorded as merged, not applied. A deployment is not operational acceptance. Runtime verification still requires a separate capability-specific signal.</div>
        </Panel>}
        {engineeringAwareness && <Panel title="Render service inventory" eyebrow="Deployment source coverage">
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2 md:grid-cols-3">
            <Metric title="Matched services" value={String(engineeringAwareness?.summary?.render_services_matched ?? 'UNKNOWN')} detail="Repository-linked services"/>
            <Metric title="Deployments observed" value={String(engineeringAwareness?.summary?.render_deployments_observed ?? 'UNKNOWN')} detail="Recent provider records"/>
            <Metric title="Deployed changes" value={String(engineeringAwareness?.summary?.deployed_changes ?? 'UNKNOWN')} detail="Exact SHA matches only"/>
          </div>
          {Array.isArray(engineeringAwareness?.render?.services) && engineeringAwareness.render.services.length > 0 ? <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">{engineeringAwareness.render.services.map((service: any) => <div key={String(service.service_id)} className="rounded-lg border border-white/5 bg-black/15 p-3"><div className="text-xs font-medium text-slate-200">{String(service.name)}</div><div className="mt-1 text-[9px] text-slate-500">{service.repository ?? 'Repository mapping unavailable'} · {service.service_id ?? 'Service ID unavailable'}</div></div>)}</div> : <div className="mt-3 text-[10px] text-slate-500">No Render services could be correlated. Deployment state remains unverified.</div>}
          <div className="mt-3 text-[10px] leading-relaxed text-slate-500">A live deployment is not operational proof. The Director will not upgrade a change to operationally verified without fresh runtime acceptance evidence.</div>
        </Panel>}
      </div>}
      {tab === 'collaboration' && <div className="space-y-4">
        <Panel title="Director engine collaboration" eyebrow="Persistent workspace audit trail" action={<button onClick={() => void refreshCollaborationRuns()} disabled={collaborationRunsLoading} className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-3 py-2 text-[10px] font-semibold text-cyan-100 disabled:opacity-50"><RefreshCw className={`h-3 w-3 ${collaborationRunsLoading ? 'animate-spin' : ''}`}/>Refresh runs</button>}>
          <div className="mb-3 text-[10px] leading-relaxed text-slate-500">Each record captures the operator objective, selected consulting engines, evidence-source availability, consultation outcomes and Director synthesis. Records are read-only here; this workspace cannot approve or execute actions.</div>
          {collaborationRunsError && <FeedError name="Collaboration history" error={collaborationRunsError}/>}
          {collaborationRunsLoading && <div className="flex items-center gap-2 py-3 text-xs text-slate-400"><Loader2 className="h-3.5 w-3.5 animate-spin"/>Loading workspace collaboration records…</div>}
          {!collaborationRunsLoading && collaborationRuns !== null && collaborationRuns.length === 0 && <Empty title="No collaboration runs yet" detail="Start a Director conversation in AI Chat, enable engine collaboration, and submit an objective to create the first auditable run."/>}
          {collaborationRuns && collaborationRuns.length > 0 && <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">{collaborationRuns.map((run: any) => {
            const status = String(run?.status ?? 'unknown').toUpperCase();
            const statusTone = status === 'COMPLETED' ? 'HEALTHY' : status === 'PARTIAL' ? 'DEGRADED' : status === 'FAILED' ? 'CRITICAL' : 'UNKNOWN';
            return <button key={String(run.id)} onClick={() => void openCollaborationRun(String(run.id))} className={`rounded-xl border p-3 text-left transition ${selectedCollaborationRun?.id === run.id ? 'border-cyan-400/35 bg-cyan-500/[.07]' : 'border-white/10 bg-slate-900/55 hover:border-white/20'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-mono text-[9px] text-slate-500">{run.id}</span><span className={`rounded-full border px-2 py-0.5 text-[9px] ${tone(statusTone)}`}>{status}</span></div>
              <div className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-100">{label(run.objective, 'Objective not supplied')}</div>
              <div className="mt-2 flex flex-wrap gap-1">{(Array.isArray(run.requested_engines) ? run.requested_engines : []).map((engine: string) => <span key={engine} className="rounded-md border border-cyan-500/15 bg-cyan-500/[.05] px-2 py-1 text-[9px] text-cyan-100/75">{engine.replace('_', ' ')}</span>)}</div>
              <div className="mt-2 text-[9px] text-slate-500">{run.created_at ? new Date(run.created_at).toLocaleString() : 'Timestamp not supplied'} · {Array.isArray(run.consultations) ? run.consultations.filter((item: any) => item.status === 'completed').length : 0}/{Array.isArray(run.consultations) ? run.consultations.length : 0} consultations completed</div>
            </button>;
          })}</div>}
        </Panel>
        {selectedCollaborationLoading && <div className="flex items-center gap-2 text-xs text-slate-400"><Loader2 className="h-3.5 w-3.5 animate-spin"/>Loading selected collaboration evidence…</div>}
        {selectedCollaborationRun && <div className="space-y-4">
          <section className="dx-collaboration-deck" aria-label="Selected collaboration run summary">
            <div className="dx-collaboration-deck__heading">
              <div><div className="dx-command-deck__eyebrow">COLLABORATION INTELLIGENCE <span>·</span> SELECTED RUN</div><h3>Consultation command view</h3><p>Follow every engine, cross-engine exchange and evidence outcome without granting execution authority.</p></div>
              <span className="dx-collaboration-deck__run">{String(selectedCollaborationRun.status ?? 'UNKNOWN').toUpperCase()}</span>
            </div>
            <div className="dx-collaboration-deck__stats">
              <div><span>ENGINES REQUESTED</span><strong>{Array.isArray(selectedCollaborationRun.requested_engines) ? selectedCollaborationRun.requested_engines.length : '—'}</strong><small>Selected for consultation</small></div>
              <div><span>CONSULTATIONS COMPLETE</span><strong>{Array.isArray(selectedCollaborationRun.consultations) ? selectedCollaborationRun.consultations.filter((item: any) => item.status === 'completed').length : '—'}<i> / {Array.isArray(selectedCollaborationRun.consultations) ? selectedCollaborationRun.consultations.length : '—'}</i></strong><small>Engine responses observed</small></div>
              <div><span>FOLLOW-UP QUESTIONS</span><strong>{Array.isArray(selectedCollaborationRun.consultations) ? selectedCollaborationRun.consultations.reduce((count: number, item: any) => count + (Array.isArray(item.follow_up_questions) ? item.follow_up_questions.length : 0), 0) : '—'}</strong><small>Engine-to-engine exchanges</small></div>
              <div><span>EVIDENCE COMPARISON</span><strong className="dx-collaboration-deck__word">{String(selectedCollaborationRun.evidence_summary?.comparison?.status ?? 'PENDING').toUpperCase()}</strong><small>Disagreement remains explicit</small></div>
            </div>
            <div className="dx-collaboration-deck__engine-track">
              {(Array.isArray(selectedCollaborationRun.requested_engines) ? selectedCollaborationRun.requested_engines : []).map((engine: string) => {
                const consultation = (Array.isArray(selectedCollaborationRun.consultations) ? selectedCollaborationRun.consultations : []).find((item: any) => item.engine === engine);
                const state = String(consultation?.status ?? 'queued').toLowerCase();
                const stateClass = state === 'completed' ? 'is-complete' : state === 'unavailable' || state === 'failed' ? 'is-attention' : state === 'running' ? 'is-running' : 'is-pending';
                return <div key={engine} className="dx-collaboration-engine"><i className={stateClass}/><div><strong>{engine.replace(/_/g, ' ')}</strong><span>{state.toUpperCase()}</span></div></div>;
              })}
            </div>
            <div className="dx-collaboration-deck__boundary"><span>GOVERNANCE BOUNDARY</span> Director synthesis is advisory. Strategic-plan creation, mission admission, task approval and execution remain separate governed transitions.</div>
          </section>
          <CollaborationExchangeTopology consultations={Array.isArray(selectedCollaborationRun.consultations) ? selectedCollaborationRun.consultations : []}/>
          <Panel title="Collaboration run detail" eyebrow="Persisted execution timeline · workspace audit">
            <div className="flex flex-wrap items-center gap-2"><span className={`rounded-full border px-2 py-1 text-[9px] ${tone(String(selectedCollaborationRun.status).toUpperCase() === 'COMPLETED' ? 'HEALTHY' : String(selectedCollaborationRun.status).toUpperCase() === 'PARTIAL' ? 'DEGRADED' : String(selectedCollaborationRun.status).toUpperCase() === 'RUNNING' ? 'UNKNOWN' : 'CRITICAL')}`}>{String(selectedCollaborationRun.status ?? 'UNKNOWN').toUpperCase()}</span><span className="font-mono text-[9px] text-slate-500">{selectedCollaborationRun.id}</span><span className="text-[9px] text-slate-500">{selectedCollaborationRun.synthesis_provider ?? 'Synthesis pending'} · {selectedCollaborationRun.synthesis_model ?? 'Model pending'}</span></div>
            {canReconcileCollaboration && (
              <div className="mt-3 rounded-xl border border-amber-400/15 bg-amber-400/[.035] p-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[9px] font-bold uppercase tracking-wider text-amber-200/80">Restart recovery assessment</div>
                    {collaborationRecoveryAssessment.runId === String(selectedCollaborationRun.id) && collaborationRecoveryAssessment.loading && <p className="mt-1 text-[10px] text-slate-400">Checking persisted attempt receipts…</p>}
                    {collaborationRecoveryAssessment.runId === String(selectedCollaborationRun.id) && collaborationRecoveryAssessment.error && <p className="mt-1 text-[10px] text-rose-300">{collaborationRecoveryAssessment.error}</p>}
                    {collaborationRecoveryAssessment.runId === String(selectedCollaborationRun.id) && collaborationRecoveryAssessment.value && (
                      <>
                        <p className="mt-1 text-[10px] font-semibold text-slate-100">{String(collaborationRecoveryAssessment.value.classification ?? 'unknown').replace(/_/g, ' ').toUpperCase()}</p>
                        <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                          {collaborationRecoveryAssessment.value.recovery_action === 'finalize_persisted_result'
                            ? 'All required results are already persisted. This run can be finalized without another provider call.'
                            : collaborationRecoveryAssessment.value.classification === 'outcome_unknown'
                              ? 'An attempt is incomplete or ambiguous. The run remains held; provider replay is prohibited.'
                              : collaborationRecoveryAssessment.value.reason_code ?? 'No recovery action is currently available.'}
                        </p>
                      </>
                    )}
                    {collaborationReconciliationState.runId === String(selectedCollaborationRun.id) && collaborationReconciliationState.message && <p className="mt-2 text-[10px] text-emerald-200">{collaborationReconciliationState.message}</p>}
                    {collaborationReconciliationState.runId === String(selectedCollaborationRun.id) && collaborationReconciliationState.error && <p className="mt-2 text-[10px] text-rose-300">{collaborationReconciliationState.error}</p>}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button type="button" onClick={() => void assessCollaborationRecovery(String(selectedCollaborationRun.id))} disabled={collaborationRecoveryAssessment.loading || collaborationReconciliationState.busy} className="rounded-lg border border-white/10 px-3 py-2 text-[10px] font-semibold text-slate-300 hover:bg-white/[.05] disabled:cursor-not-allowed disabled:opacity-50">
                      Recheck
                    </button>
                    {collaborationRecoveryAssessment.runId === String(selectedCollaborationRun.id) && collaborationRecoveryAssessment.value?.recovery_action === 'finalize_persisted_result' && (
                      <button type="button" onClick={() => void reconcileSelectedCollaboration()} disabled={collaborationReconciliationState.busy} className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 text-[10px] font-semibold text-cyan-100 hover:bg-cyan-400/15 disabled:cursor-not-allowed disabled:opacity-50">
                        {collaborationReconciliationState.busy ? 'Finalizing…' : 'Finalize persisted result'}
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-2 text-[9px] text-slate-500">Operator-gated, workspace-scoped and idempotent. This transition never replays provider work and grants no mission or execution authority.</p>
              </div>
            )}
            <div className="mt-4 rounded-xl border border-white/10 bg-slate-950/50 p-3">
              <div className="mb-3 flex items-center justify-between gap-2"><span className="text-[9px] font-semibold uppercase tracking-wider text-cyan-200/75">Execution sequence</span><span className="text-[9px] text-slate-500">Auto-refresh while running</span></div>
              <ol className="relative ml-2 space-y-3 border-l border-cyan-500/20 pl-4">
                <li className="relative"><span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-cyan-300"/><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-100">Director coordinator started</span><span className="text-[9px] text-slate-500">{selectedCollaborationRun.started_at ? new Date(selectedCollaborationRun.started_at).toLocaleTimeString() : 'Timestamp unavailable'}</span></div></li>
                {(Array.isArray(selectedCollaborationRun.requested_engines) ? selectedCollaborationRun.requested_engines : []).map((engine: string) => {
                  const item = (Array.isArray(selectedCollaborationRun.consultations) ? selectedCollaborationRun.consultations : []).find((entry: any) => entry.engine === engine);
                  const status = String(item?.status ?? 'queued').toLowerCase();
                  const complete = status === 'completed';
                  const failed = status === 'unavailable';
                  return <li key={engine} className="relative"><span className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ${complete ? 'bg-emerald-400' : failed ? 'bg-amber-400' : status === 'running' ? 'animate-pulse bg-cyan-300' : 'bg-slate-600'}`}/><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-medium capitalize text-slate-200">{engine.replace('_', ' ')} consultation</span><span className={`text-[9px] ${complete ? 'text-emerald-300' : failed ? 'text-amber-300' : 'text-cyan-200'}`}>{status.toUpperCase()}</span></div><div className="mt-1 text-[9px] text-slate-500">{item?.started_at ? `Started ${new Date(item.started_at).toLocaleTimeString()}` : 'Awaiting consultation'}{item?.completed_at ? ` · Finished ${new Date(item.completed_at).toLocaleTimeString()}` : ''}{item?.phase ? ` · ${String(item.phase).replace('_', ' ')}` : ''}</div></li>;
                })}
                <li className="relative"><span className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ${(Array.isArray(selectedCollaborationRun.consultations) ? selectedCollaborationRun.consultations : []).some((entry: any) => (entry.follow_up_questions ?? []).length || (entry.follow_up_responses ?? []).length) ? 'bg-emerald-400' : selectedCollaborationRun.status === 'running' ? 'animate-pulse bg-cyan-300' : 'bg-slate-600'}`}/><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-medium text-slate-200">Engine-to-engine follow-up</span><span className="text-[9px] text-slate-500">{(Array.isArray(selectedCollaborationRun.consultations) ? selectedCollaborationRun.consultations : []).reduce((count: number, entry: any) => count + (entry.follow_up_questions ?? []).length, 0)} questions</span></div></li>
                <li className="relative"><span className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ${selectedCollaborationRun.evidence_summary?.comparison ? 'bg-emerald-400' : selectedCollaborationRun.status === 'running' ? 'animate-pulse bg-cyan-300' : 'bg-slate-600'}`}/><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-medium text-slate-200">Evidence comparison</span><span className="text-[9px] text-slate-500">{selectedCollaborationRun.evidence_summary?.comparison?.status ?? 'PENDING'}</span></div></li>
                <li className="relative"><span className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ${selectedCollaborationRun.evidence_summary?.recommendation?.status === 'available' ? 'bg-emerald-400' : selectedCollaborationRun.status === 'running' ? 'animate-pulse bg-cyan-300' : 'bg-slate-600'}`}/><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-medium text-slate-200">Consolidated recommendation</span><span className="text-[9px] text-slate-500">{selectedCollaborationRun.evidence_summary?.recommendation?.status ?? 'PENDING'}</span></div></li>
                <li className="relative"><span className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ${selectedCollaborationRun.synthesis ? 'bg-emerald-400' : selectedCollaborationRun.status === 'running' ? 'animate-pulse bg-cyan-300' : 'bg-slate-600'}`}/><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-100">Director synthesis</span><span className="text-[9px] text-slate-500">{selectedCollaborationRun.synthesis ? 'COMPLETED' : selectedCollaborationRun.status === 'running' ? 'PENDING' : 'NOT AVAILABLE'}</span></div></li>
              </ol>
            </div>
            <div className="mt-3 rounded-xl border border-white/5 bg-black/15 p-3"><div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Operator objective</div><div className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-200">{selectedCollaborationRun.objective}</div></div>
            <div className="mt-3"><div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-200/70">Director synthesis</div><div className="mt-2 whitespace-pre-wrap break-words rounded-xl border border-cyan-500/10 bg-cyan-500/[.035] p-3 text-xs leading-relaxed text-slate-200">{selectedCollaborationRun.synthesis ?? 'No synthesis was stored.'}</div></div>
            <div className="mt-3 text-[9px] text-slate-500">Started {selectedCollaborationRun.started_at ? new Date(selectedCollaborationRun.started_at).toLocaleString() : 'UNKNOWN'} · Completed {selectedCollaborationRun.completed_at ? new Date(selectedCollaborationRun.completed_at).toLocaleString() : 'UNKNOWN'} · Execution authority: NONE</div>
          </Panel>
          <Panel title="Evidence comparison & disagreement detection" eyebrow="Director structured cross-engine analysis">
            <div className="mb-2 text-[10px] leading-relaxed text-slate-500">Agreements and conflicts are compared across completed engine consultations. A source reference means the named workspace query returned evidence; it does not independently prove every claim.</div>
            {selectedCollaborationRun.evidence_summary?.comparison ? <><div className="mb-2 flex flex-wrap items-center gap-2"><span className={`rounded-full border px-2 py-1 text-[9px] ${tone(selectedCollaborationRun.evidence_summary.comparison.status === 'available' ? 'HEALTHY' : 'DEGRADED')}`}>{String(selectedCollaborationRun.evidence_summary.comparison.status ?? 'UNKNOWN').replace('_', ' ').toUpperCase()}</span><span className="text-[9px] text-slate-500">{selectedCollaborationRun.evidence_summary.comparison.provider ?? 'Provider unknown'} · {selectedCollaborationRun.evidence_summary.comparison.model ?? 'Model unknown'}</span></div><ComparisonEvidenceBreakdown comparison={selectedCollaborationRun.evidence_summary.comparison}/><div className="mt-3 border-t border-white/5 pt-3"><div className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-slate-500">Complete comparison payload · source record</div><DirectorStructuredData value={selectedCollaborationRun.evidence_summary.comparison}/></div></> : <Empty title="Comparison not available" detail="This run has no persisted structured evidence comparison."/>}
          </Panel>
          <Panel title="Director consolidated recommendation" eyebrow="Structured advisory outcome">
            {selectedCollaborationRun.evidence_summary?.recommendation ? <><div className="mb-2 flex flex-wrap items-center gap-2"><span className={`rounded-full border px-2 py-1 text-[9px] ${tone(selectedCollaborationRun.evidence_summary.recommendation.status === 'available' ? 'HEALTHY' : 'DEGRADED')}`}>{String(selectedCollaborationRun.evidence_summary.recommendation.status ?? 'UNKNOWN').replace('_', ' ').toUpperCase()}</span><span className="text-[9px] text-slate-500">{selectedCollaborationRun.evidence_summary.recommendation.provider ?? 'Provider unknown'} · {selectedCollaborationRun.evidence_summary.recommendation.model ?? 'Model unknown'}</span></div><div className="mb-3 text-sm font-semibold text-slate-100">{selectedCollaborationRun.evidence_summary.recommendation.headline ?? 'Recommendation'}</div><DirectorStructuredData value={selectedCollaborationRun.evidence_summary.recommendation}/>{selectedCollaborationRun.evidence_summary.recommendation.status === 'available' && <div className="mt-3 flex flex-wrap items-center gap-3"><button disabled={!['operator', 'admin', 'owner'].includes(String(operatorRole ?? '').toLowerCase())} onClick={() => draftPlanFromCollaboration(selectedCollaborationRun)} className="rounded-lg border border-violet-400/30 bg-violet-500/15 px-3 py-2 text-[10px] font-semibold text-violet-100 hover:bg-violet-500/20 disabled:opacity-40">Use recommendation to draft strategic plan</button><span className="text-[9px] text-slate-500">Operator review required · no plan or mission is created by this handoff</span></div>}</> : <Empty title="Recommendation not available" detail="This run has no structured Director recommendation."/>}
            <div className="mt-3 border-t border-white/5 pt-3 text-[10px] leading-relaxed text-slate-500">The handoff only pre-fills the custom plan editor. Submitting it is a separate governed command. Mission admission still requires fresh plan verification and a separate explicit operator action.</div>
          </Panel>
          <Panel title="Engine consultations" eyebrow="Individual outputs and evidence provenance">
            {Array.isArray(selectedCollaborationRun.consultations) && selectedCollaborationRun.consultations.length ? <div className="space-y-3">{selectedCollaborationRun.consultations.map((item: any) => <details key={String(item.engine)} className="rounded-xl border border-white/10 bg-slate-900/55 p-3" open><summary className="cursor-pointer list-none"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-semibold capitalize text-slate-100">{String(item.engine ?? 'Engine').replace('_', ' ')}</span><span className={`rounded-full border px-2 py-0.5 text-[9px] ${tone(item.status === 'completed' ? 'HEALTHY' : 'DEGRADED')}`}>{String(item.status ?? 'UNKNOWN').toUpperCase()}</span></div><div className="mt-1 text-[9px] text-slate-500">Observed {item.observed_at ? new Date(item.observed_at).toLocaleString() : 'UNKNOWN'} · {item.provider ?? 'Provider unknown'} · {item.model ?? 'Model unknown'}</div></summary>
              {item.consultation && <div className="mt-3 whitespace-pre-wrap break-words border-t border-white/5 pt-3 text-xs leading-relaxed text-slate-300">{item.consultation}</div>}
              {Array.isArray(item.follow_up_questions) && item.follow_up_questions.length > 0 && <div className="mt-3 rounded-lg border border-cyan-500/15 bg-cyan-500/[.035] p-3"><div className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-cyan-200/75">Questions sent to peer engines</div><div className="space-y-2">{item.follow_up_questions.map((exchange: any, index: number) => <div key={index} className="text-xs"><div className="text-[9px] text-slate-500">To {String(exchange.to_engine ?? 'peer').replace('_', ' ')} · {String(exchange.status ?? 'unknown').replace('_', ' ')}</div><div className="mt-1 text-slate-200">{exchange.question ?? 'Question unavailable'}</div>{exchange.answer && <div className="mt-1 border-l border-cyan-500/25 pl-2 text-slate-400">Peer response: {exchange.answer}</div>}</div>)}</div></div>}
              {Array.isArray(item.follow_up_responses) && item.follow_up_responses.length > 0 && <div className="mt-3 rounded-lg border border-white/10 bg-black/15 p-3"><div className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-slate-400">Questions received from peer engines</div><div className="space-y-2">{item.follow_up_responses.map((exchange: any, index: number) => <div key={index} className="text-xs"><div className="text-[9px] text-slate-500">From {String(exchange.from_engine ?? 'peer').replace('_', ' ')} · {String(exchange.status ?? 'unknown').replace('_', ' ')}</div><div className="mt-1 text-slate-300">{exchange.question ?? 'Question unavailable'}</div>{exchange.answer && <div className="mt-1 text-slate-200">{exchange.answer}</div>}</div>)}</div></div>}
              {item.reason && <div className="mt-3 text-xs text-amber-200">{item.reason}</div>}
              <div className="mt-3 rounded-lg bg-black/20 p-2"><div className="mb-1 text-[9px] uppercase tracking-wider text-slate-500">Evidence provenance and availability</div><DirectorStructuredData value={item.sources}/></div>
              {item.sources && typeof item.sources === 'object' && (() => {
                const manifestProvided = Array.isArray(item.sources.evidence_manifest);
                const manifest = manifestProvided ? item.sources.evidence_manifest : [];
                const sourceCounts = manifest.reduce((counts: Record<string, number>, entry: any) => {
                  const source = String(entry?.source_table ?? 'Unknown source');
                  counts[source] = (counts[source] ?? 0) + 1;
                  return counts;
                }, {} as Record<string, number>);
                return <div className="mt-2 rounded-lg border border-cyan-500/10 bg-cyan-500/[.025] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2"><div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-200/75">Evidence fingerprint register</div><span className="text-[9px] text-slate-500">{manifestProvided ? `${manifest.length} workspace rows` : 'Manifest not supplied'}</span></div>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div><div className="text-[9px] text-slate-500">Stable record IDs</div><div className="text-sm font-semibold text-slate-100">{manifestProvided ? manifest.filter((entry: any) => entry?.identity_quality === 'stable_record_id').length : 'UNKNOWN'}</div></div>
                    <div><div className="text-[9px] text-slate-500">Content-fingerprint only</div><div className="text-sm font-semibold text-slate-100">{manifestProvided ? manifest.filter((entry: any) => entry?.identity_quality === 'content_fingerprint_only').length : 'UNKNOWN'}</div></div>
                  </div>
                  <div className="mt-2 break-all font-mono text-[9px] text-slate-400">Manifest SHA-256: {typeof item.sources.evidence_manifest_sha256 === 'string' ? item.sources.evidence_manifest_sha256 : 'Not supplied'}</div>
                  <div className="mt-2 text-[9px] leading-relaxed text-slate-500">Coverage: {String(item.sources.evidence_manifest_scope ?? 'Scope not supplied').replace(/_/g, ' ')}. Per-row hashes cover sanitized snapshots supplied to the model; platform-runtime aggregates are not record-fingerprinted. Hashes provide traceability, not signatures or independent source verification.</div>
                  {!manifestProvided && <div className="mt-3 text-[10px] text-amber-200">Record-level manifest was not supplied; row counts and fingerprints are unknown.</div>}
                  {manifestProvided && manifest.length === 0 && <div className="mt-3 text-[10px] text-slate-400">Manifest supplied with zero workspace database rows.</div>}
                  {manifestProvided && manifest.length > 0 && <div className="mt-3">
                    <div className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-slate-400">Rows by source table</div>
                    <div className="flex flex-wrap gap-2">{Object.entries(sourceCounts).map(([source, count]) => <span key={source} className="rounded-md border border-white/10 bg-black/20 px-2 py-1 text-[9px] text-slate-300">{source}: {String(count)}</span>)}</div>
                    <details className="mt-3 rounded-lg border border-white/10 bg-black/15 p-2">
                      <summary className="cursor-pointer text-[10px] font-semibold text-cyan-100">Inspect per-record fingerprints ({manifest.length})</summary>
                      <div className="mt-2 max-h-80 space-y-2 overflow-y-auto">{manifest.map((entry: any, index: number) => <div key={`${entry?.source_table ?? 'source'}-${entry?.record_id ?? index}-${index}`} className="rounded-md border border-white/5 bg-slate-950/50 p-2">
                        <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[10px] font-semibold text-slate-200">{String(entry?.source_table ?? 'Unknown source')}</span><span className="text-[9px] text-slate-500">{String(entry?.identity_quality ?? 'Identity quality unknown').replace(/_/g, ' ')}</span></div>
                        <div className="mt-1 break-all text-[9px] text-slate-400">Record ID: {entry?.record_id == null ? 'Not supplied' : String(entry.record_id)}</div>
                        <div className="mt-1 text-[9px] text-slate-400">Observed: {entry?.observed_at == null ? 'Not supplied' : String(entry.observed_at)}</div>
                        <div className="mt-1 break-all font-mono text-[9px] text-slate-500">Sanitized snapshot SHA-256: {typeof entry?.sanitized_snapshot_sha256 === 'string' ? entry.sanitized_snapshot_sha256 : 'Not supplied'}</div>
                      </div>)}</div>
                    </details>
                  </div>}
                </div>;
              })()}

            </details>)}</div> : <Empty title="No consultation details stored" detail="This run did not return consultation records."/>}
          </Panel>
        </div>}
      </div>}
      {tab === 'publishing' && <PublishingOperationsPanel/>}
      {tab === 'supervision' && <PersistentSupervisionPanel/>}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3 text-[10px] text-slate-600"><span>Director workspace · KCPG-governed command boundary</span><span>Last source observation: {sourceObservedAt ? new Date(sourceObservedAt).toLocaleString() : 'UNKNOWN'} · Last query: {lastRefresh ? new Date(lastRefresh).toLocaleString() : 'not observed'}</span></footer>
    </div>
  </PageContainer>;
}

export default DirectorWorkspace;