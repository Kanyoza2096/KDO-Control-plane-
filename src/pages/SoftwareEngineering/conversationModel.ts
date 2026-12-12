import { extractRepositoryBinding, validateRepositoryFullName } from './repositoryBinding';
import { shortSha, toneFor, type WorkspaceTone } from './workspaceModel';

type AnyRecord = Record<string, any>;

export type UserMessageIntent = 'new-task' | 'retry-plan' | 'follow-up';

export interface RepositoryRequestResolution {
  repository: string | null;
  error: string | null;
}

export interface PendingDecision {
  pending: boolean;
  revision: number | null;
  state: string | null;
  /** Backend review state is pending, even if the UI cannot render controls yet. */
  reviewPending: boolean;
}

export interface ConversationMessage {
  id: string;
  role: 'kdo';
  kind: 'lifecycle' | 'activity';
  label: string;
  text: string;
  timestamp: string | null;
  tone: WorkspaceTone;
}

export interface ConversationThread {
  taskId: string;
  objective: string;
  messages: ConversationMessage[];
  planSteps: string[];
  pending: PendingDecision;
  repositoryLabel: string | null;
  taskState: string;
}

const NEW_TASK_PATTERN = /^\s*(?:new\s+(?:task|request|conversation)|start\s+(?:a\s+)?new(?:\s+(?:task|request|conversation))?|another\s+(?:task|request)|different\s+(?:task|request)|create\s+(?:a\s+)?new\s+(?:task|request))\b/i;

// "continue" and "proceed" are treated as a request to carry on with the
// selected task. The handler never auto-approves; it only asks the existing
// planner for a fresh proposal and submits that proposal for review.
const RETRY_PLAN_PATTERN = /\b(?:retry|re-?try|regenerate|re-?generate|try\s+again|continue|resume|carry\s+on|go\s+ahead|proceed|generate\s+(?:the\s+)?plan|plan\s+again|retry\s+(?:the\s+)?plan)\b/i;

const REPOSITORY_TOKEN_PATTERN = /\b[A-Za-z0-9][A-Za-z0-9-]{0,37}\/[A-Za-z0-9._-]{1,100}\b/g;
const REPOSITORY_URL_PATTERN = /(?:[a-z][a-z0-9+.-]*:\/\/|git@[^\s:/]+:|(?:^|\s)(?:www\.)?(?:github|gitlab)\.com\/)/i;
const REPOSITORY_URL_ERROR = 'Use owner/name, not a repository URL.';
const RESERVED_REPOSITORY_OWNERS = new Set(['and', 'or', 'the', 'a', 'an', 'to', 'in', 'on', 'of', 'for', 'with', 'use', 'my', 'your', 'this', 'that']);

export const PENDING_REVIEW_STATES = [
  'submitted',
  'pending_review',
  'awaiting_review',
  'awaiting_approval',
  'pending_approval',
  'approval_pending',
  'review_pending',
  'needs_review',
  'pending_decision',
  'awaiting_decision',
  'decision_pending',
  'in_review',
] as const;

export const TERMINAL_REVIEW_STATES = [
  'approved',
  'rejected',
  'closed',
  'cancelled',
  'canceled',
  'completed',
  'complete',
  'failed',
  'denied',
  'expired',
  'superseded',
  'withdrawn',
] as const;

// Explicit task states that represent a review/decision in progress. Policy
// states such as "approval required" or "review required" are intentionally
// excluded: they do not prove a plan was submitted.
export const PENDING_DECISION_STATE_PATTERN = /awaiting approval|pending approval|approval pending|awaiting review|pending review|review pending|needs review|in review|awaiting decision|pending decision|decision pending|awaiting sign.?off/;

function record(value: unknown): AnyRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as AnyRecord : {};
}

function text(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function firstText(...values: unknown[]): string {
  for (const value of values) {
    const candidate = text(value);
    if (candidate) return candidate;
  }
  return '';
}

export function taskIdOf(task: unknown): string {
  const item = record(task);
  return firstText(item.task_id, item.id);
}

export function taskStateOf(task: unknown, detail?: unknown): string {
  const item = record(task);
  const body = record(detail);
  return firstText(body.status, body.state, item.status, item.state, 'unknown')
    .toLowerCase()
    .replaceAll('_', ' ')
    .replaceAll('-', ' ');
}

export function revisionOf(task: unknown, detail?: unknown): number | null {
  const item = record(task);
  const body = record(detail);
  const summary = record(body.summary);
  const raw = body.revision ?? record(body.task).revision ?? summary.revision ?? item.revision;
  const revision = Number(raw);
  return Number.isInteger(revision) && revision >= 1 ? revision : null;
}

/**
 * Decide whether a natural-language message continues the selected task or
 * clearly starts a new one. A retry/continue message must never create a new
 * task: the caller routes it to the existing task ID.
 */
export function classifyUserMessage(raw: string, context: { hasActiveTask: boolean }): UserMessageIntent {
  const message = raw.trim();
  if (!context.hasActiveTask) return 'new-task';
  if (NEW_TASK_PATTERN.test(message)) return 'new-task';
  if (RETRY_PLAN_PATTERN.test(message)) return 'retry-plan';
  return 'follow-up';
}

/**
 * Resolve the repository an objective or follow-up asks for. A plain
 * owner/name token is accepted anywhere in the sentence (no "repo" keyword
 * required), but URLs and messages naming more than one repository are
 * rejected instead of guessing. Repository names are never rewritten.
 */
export function resolveRepositoryRequest(raw: string): RepositoryRequestResolution {
  const message = raw.trim();
  if (!message) return { repository: null, error: null };
  if (REPOSITORY_URL_PATTERN.test(message)) return { repository: null, error: REPOSITORY_URL_ERROR };

  const seen = new Set<string>();
  const candidates: string[] = [];
  for (const match of message.matchAll(REPOSITORY_TOKEN_PATTERN)) {
    const candidate = match[0];
    const start = match.index ?? 0;
    const end = start + candidate.length;
    // A token inside a longer path (src/pages/index.tsx) is not a repository.
    if (message[start - 1] === '/' || message[end] === '/') continue;
    const owner = candidate.split('/')[0];
    if (RESERVED_REPOSITORY_OWNERS.has(owner.toLowerCase())) continue;
    // GitHub owners always contain a letter; this rejects date-like tokens.
    if (!/[A-Za-z]/.test(owner)) continue;
    const key = candidate.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    candidates.push(candidate);
  }

  if (candidates.length > 1) {
    return {
      repository: null,
      error: `I found more than one owner/name in this message (${candidates.join(', ')}). Reply with exactly one repository so I do not bind the wrong one.`,
    };
  }
  if (!candidates.length) return { repository: null, error: null };

  const candidate = candidates[0];
  const validationError = validateRepositoryFullName(candidate);
  if (validationError) return { repository: null, error: validationError };
  return { repository: candidate, error: null };
}

export function resolveRepositoryFromMessage(raw: string): string | null {
  return resolveRepositoryRequest(raw).repository;
}

export function planStepsFromPlanPayload(payload: unknown): string[] {
  const body = record(payload);
  const candidates = [body.steps, body.plan_steps, record(body.plan).steps, record(body.data).steps, record(record(body.data).plan).steps];
  for (const candidate of candidates) {
    if (!Array.isArray(candidate)) continue;
    const steps = candidate.filter((step): step is string => typeof step === 'string' && step.trim().length > 0).map(step => step.trim());
    if (steps.length) return steps;
  }
  return [];
}

export function readPlanSteps(detail: unknown): string[] {
  const body = record(detail);
  const task = record(body.task);
  const candidates = [
    record(body.evidence).plan_review,
    record(body.plan_review),
    record(body.plan),
    record(task.evidence).plan_review,
    record(task.plan_review),
  ];
  const evidence = record(body.evidence);
  const taskEvidence = record(task.evidence);
  const direct = [evidence.plan_steps, body.plan_steps, taskEvidence.plan_steps, task.plan_steps];
  for (const steps of direct) {
    const parsed = planStepsFromPlanPayload({ steps });
    if (parsed.length) return parsed;
  }
  for (const review of candidates) {
    const steps = planStepsFromPlanPayload(review);
    if (steps.length) return steps;
  }
  return planStepsFromPlanPayload(body);
}

export function readPlanReviewState(detail: unknown): string | null {
  const body = record(detail);
  const task = record(body.task);
  const review = record(record(body.evidence).plan_review);
  const fallback = record(body.plan_review);
  const nested = record(record(task.evidence).plan_review);
  const taskReview = record(task.plan_review);
  const value = firstText(
    review.state,
    review.status,
    fallback.state,
    fallback.status,
    nested.state,
    nested.status,
    taskReview.state,
    taskReview.status,
    body.plan_review_state,
    record(body.evidence).plan_review_status,
    task.plan_review_state,
  );
  return value ? value.toLowerCase().replace(/[-\s]+/g, '_') : null;
}

/**
 * Approve/Reject may only render when the backend actually reports a pending
 * review/decision, the task has a valid revision, and a reviewable plan is
 * present. `approval_required` is a policy flag, not proof that a plan was
 * submitted, so it never enables the controls by itself. An explicit review
 * state always takes precedence over task status and policy flags.
 */
export function derivePendingDecision(task: unknown, detail?: unknown, planSteps?: string[]): PendingDecision {
  const item = record(task);
  const body = record(detail);
  const revision = revisionOf(item, body);
  const reviewState = readPlanReviewState(body) ?? readPlanReviewState(item);
  const state = taskStateOf(item, body);
  const reviewTerminal = Boolean(reviewState && (TERMINAL_REVIEW_STATES as readonly string[]).includes(reviewState));
  const reviewPending = Boolean(
    reviewState
    && !reviewTerminal
    && (PENDING_REVIEW_STATES as readonly string[]).includes(reviewState),
  );
  // Only fall back to an explicit task status when the backend reports no
  // review state at all. This keeps a stale task status from overriding an
  // approved/rejected/closed review.
  const taskPending = !reviewState && PENDING_DECISION_STATE_PATTERN.test(state);
  const suppliedSteps = (planSteps ?? []).filter(step => typeof step === 'string' && step.trim().length > 0);
  const hasReviewablePlan = suppliedSteps.length > 0 || readPlanSteps(body).length > 0;
  const pending = !reviewTerminal && revision !== null && hasReviewablePlan && (reviewPending || taskPending);
  return {
    pending,
    revision,
    state: reviewState ?? (state === 'unknown' ? null : state),
    reviewPending,
  };
}

export function humanizeEventType(type: unknown): string {
  const raw = text(type);
  if (!raw) return 'Engineering update';
  const key = raw.toLowerCase().replace(/[\s.-]+/g, '_');
  const exact: Record<string, string> = {
    'task_created': 'Request received',
    'task_submitted': 'Request received',
    'request_created': 'Request received',
    'repository_bound': 'Repository binding reported',
    'repository_pinned': 'Repository binding reported',
    'repository_binding': 'Repository binding reported',
    'task_repository_bound': 'Repository binding reported',
    'plan_generated': 'Plan prepared',
    'plan_proposed': 'Plan prepared',
    'plan_prepared': 'Plan prepared',
    'plan_submitted': 'Waiting for approval',
    'plan_review_requested': 'Waiting for approval',
    'approval_requested': 'Waiting for approval',
    'plan_approved': 'Plan approved',
    'plan_rejected': 'Plan rejected',
    'build_started': 'Build started',
    'execution_started': 'Build started',
    'build_completed': 'Build completed',
    'execution_completed': 'Build completed',
    'test_started': 'Tests started',
    'tests_started': 'Tests started',
    'test_completed': 'Tests completed',
    'tests_completed': 'Tests completed',
    'tests_passed': 'Tests completed',
    'task_completed': 'Task completed',
    'task_verified': 'Task verified',
    'task_failed': 'Task failed',
  };
  if (exact[key]) return exact[key];
  if (/repository|repo/.test(key)) return 'Repository update';
  if (/plan/.test(key)) return 'Plan update';
  if (/approv|review|decision/.test(key)) return 'Approval update';
  if (/build/.test(key)) return 'Build update';
  if (/test/.test(key)) return 'Test update';
  if (/verif/.test(key)) return 'Verification update';
  if (/execut|worker|run/.test(key)) return 'Execution update';
  if (/fail|error|reject|blocked|denied/.test(key)) return 'Failure';
  if (/complet|finish|done|success/.test(key)) return 'Result';
  return raw.replace(/[._-]+/g, ' ').replace(/\b\w/g, character => character.toUpperCase());
}

function eventCategory(type: unknown): string {
  const key = text(type).toLowerCase();
  if (/request|task_created|task_submitted/.test(key)) return 'request';
  if (/repository|repo/.test(key)) return 'repository';
  if (/plan/.test(key)) return 'plan';
  if (/approv|review|decision/.test(key)) return 'approval';
  return 'activity';
}

function eventMessage(event: unknown): string {
  const item = record(event);
  const payload = record(item.payload);
  const summary = firstText(
    item.summary,
    item.message,
    payload.message,
    payload.summary,
    item.description,
    payload.detail,
    payload.reason,
  );
  return summary || `${humanizeEventType(item.event_type ?? item.type ?? item.kind)}.`;
}

function eventTimestamp(event: unknown): string | null {
  const item = record(event);
  return firstText(item.created_at, item.timestamp, item.occurred_at) || null;
}

function eventKey(event: unknown, index: number): string {
  const item = record(event);
  return `${firstText(item.sequence, item.sequence_no, item.id) || 'event'}-${index}`;
}

function sortEvents(events: unknown[]): AnyRecord[] {
  return events
    .map(event => record(event))
    .sort((left, right) => Number(left.sequence ?? left.sequence_no ?? 0) - Number(right.sequence ?? right.sequence_no ?? 0));
}

function repositoryMessage(binding: ReturnType<typeof extractRepositoryBinding>): ConversationMessage | null {
  if (!binding.repository_full_name) return null;
  const sha = shortSha(binding.base_sha);
  if (!sha) {
    return {
      id: 'state-repository',
      role: 'kdo',
      kind: 'lifecycle',
      label: 'Repository binding unverified',
      text: `Task evidence names repository ${binding.repository_full_name}, but no immutable commit SHA is reported. The binding is not verified, so planning must not proceed.`,
      timestamp: null,
      tone: 'warning',
    };
  }
  return {
    id: 'state-repository',
    role: 'kdo',
    kind: 'lifecycle',
    label: 'Repository verified',
    text: `Repository ${binding.repository_full_name} is pinned to ${sha}.`,
    timestamp: null,
    tone: 'success',
  };
}

export function buildConversationThread(input: {
  task: unknown;
  detail: unknown;
  events: unknown[];
  planSteps?: string[];
  maxEvents?: number;
}): ConversationThread {
  const task = record(input.task);
  const detail = record(input.detail);
  const binding = extractRepositoryBinding(detail);
  const taskId = taskIdOf(task) || taskIdOf(detail) || taskIdOf(detail.task);
  const objective = firstText(task.objective, task.title, detail.objective, record(detail.task).objective);
  const backendSteps = readPlanSteps(detail);
  const planSteps = (backendSteps.length ? backendSteps : (input.planSteps ?? [])).filter(step => step.trim().length > 0);
  const pending = derivePendingDecision(task, detail, planSteps);
  const state = taskStateOf(task, detail);
  const events = sortEvents(Array.isArray(input.events) ? input.events : []);
  const visibleEvents = input.maxEvents && input.maxEvents > 0 ? events.slice(-input.maxEvents) : events;
  const categories = new Set(visibleEvents.map(event => eventCategory(event.event_type ?? event.type ?? event.kind)));
  const messages: ConversationMessage[] = [];

  if (taskId && !categories.has('request')) {
    messages.push({
      id: 'state-request',
      role: 'kdo',
      kind: 'lifecycle',
      label: 'Request received',
      text: `Request received. I'm tracking this as task ${taskId}.`,
      timestamp: firstText(task.created_at, detail.created_at) || null,
      tone: 'neutral',
    });
  }

  visibleEvents.forEach((event, index) => {
    const type = event.event_type ?? event.type ?? event.kind;
    messages.push({
      id: eventKey(event, index),
      role: 'kdo',
      kind: 'activity',
      label: humanizeEventType(type),
      text: eventMessage(event),
      timestamp: eventTimestamp(event),
      tone: toneFor(`${type ?? ''} ${eventMessage(event)}`),
    });
  });

  const repository = repositoryMessage(binding);
  // An unverified binding is always stated, even when a repository event exists,
  // because a generic event label must not stand in for verification.
  if (repository && (!binding.base_sha || !categories.has('repository'))) messages.push(repository);

  if (planSteps.length && !categories.has('plan')) {
    const planState = pending.state ?? '';
    const decidedPlan = /approved|rejected|closed|cancelled|canceled|expired|superseded|withdrawn/.test(planState);
    messages.push({
      id: 'state-plan',
      role: 'kdo',
      kind: 'lifecycle',
      label: 'Plan prepared',
      text: pending.pending
        ? `I prepared a ${planSteps.length}-step plan and submitted it for independent review. Approval and execution are separate governed backend actions.`
        : decidedPlan
          ? `The backend reports this ${planSteps.length}-step plan with status ${planState.replaceAll('_', ' ')}. Approval and execution are separate governed backend actions.`
          : `I prepared a ${planSteps.length}-step plan for this task. Review it below. Approval and execution are separate governed backend actions.`,
      timestamp: null,
      tone: pending.pending ? 'warning' : 'neutral',
    });
  }

  if (pending.pending && !categories.has('approval')) {
    messages.push({
      id: 'state-approval',
      role: 'kdo',
      kind: 'lifecycle',
      label: 'Waiting for approval',
      text: 'The backend reports a decision is pending. Review the plan and approve or reject it when you are ready. Approval is recorded by the authorized backend.',
      timestamp: null,
      tone: 'warning',
    });
  }

  if (pending.reviewPending && !pending.pending && planSteps.length === 0 && !categories.has('approval')) {
    messages.push({
      id: 'state-approval-incomplete',
      role: 'kdo',
      kind: 'lifecycle',
      label: 'Review evidence incomplete',
      text: 'The backend reports a plan review, but the task revision or reviewable plan is not available yet. I will not send a decision until both are confirmed.',
      timestamp: null,
      tone: 'warning',
    });
  }

  return {
    taskId,
    objective,
    messages,
    planSteps,
    pending,
    repositoryLabel: binding.repository_full_name,
    taskState: state,
  };
}
