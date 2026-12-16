const ACTIVITY_LABELS: Record<string, string> = {
  'director.scheduled_content_mission.requested': 'Director received a scheduled publishing mission',
  'mission.admitted': 'Mission admitted by the Director',
  'mission.started': 'Mission execution started',
  'mission.verified': 'Mission verification completed',
  'engine.disagreement.detected': 'Agents reported conflicting findings',
  'job.created': 'A new automation job was created',
  'queue_recovered': 'A queued job was recovered',
  'service_heartbeat': 'Service reported a heartbeat',
  'platform.state.updated': 'Platform status was updated',
};

function words(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[._:/-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/** Human-readable wording is a presentation layer; the original event code remains evidence. */
export function describeActivityType(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return 'Activity recorded';
  const code = value.trim();
  return ACTIVITY_LABELS[code] ?? words(code);
}

const FIELD_LABELS: Record<string, string> = {
  id: 'Technical reference', task_id: 'Task reference', event_id: 'Event reference',
  workspace_id: 'Workspace reference', tenant_id: 'Tenant reference',
  correlation_id: 'Related activity reference', trace_id: 'Trace reference',
  execution_id: 'Execution reference', actor_id: 'Actor reference', agent_id: 'Agent reference',
  engine_id: 'Engine', principal_type: 'Principal type', platform_role: 'Platform role',
  source_collaboration_run_id: 'Collaboration run reference', run_id: 'Run reference',
  event_type: 'What happened', status: 'Current status', state: 'Current state',
  created_at: 'Recorded at', updated_at: 'Last updated', error: 'What went wrong',
  error_message: 'What went wrong', objective: 'What needs to be accomplished',
  description: 'Description', summary: 'Summary', result: 'Outcome', payload: 'Additional context',
};
const STATUS_LABELS: Record<string, string> = {
  in_progress: 'In progress', pending_approval: 'Waiting for approval',
  awaiting_approval: 'Waiting for approval', needs_review: 'Needs review',
  requires_approval: 'Approval required', succeeded: 'Completed successfully',
  success: 'Completed successfully', failed: 'Failed', cancelled: 'Cancelled',
  blocked: 'Blocked', degraded: 'Needs attention', unknown: 'Not yet confirmed',
  queued: 'Waiting in queue', running: 'Running', completed: 'Completed',
  verified: 'Verified', rejected: 'Rejected', accepted: 'Accepted', partial: 'Partially completed',
  observed: 'Observed', not_tested: 'Not tested', passed: 'Passed', insufficient_evidence: 'Not enough evidence',
  retry_due: 'Retry due', dead_letter: 'Could not be processed', ineffective: 'Ineffective',
  normal: 'Normal', low: 'Low', medium: 'Medium', high: 'High', risk: 'Risk',
  fresh: 'Fresh', stale: 'Out of date', unavailable: 'Unavailable', idle: 'Idle', stopped: 'Stopped',
  uncertain: 'Uncertain', verifying: 'Being verified', approval_required: 'Approval required',
  approved: 'Approved', executing: 'Executing', not_required: 'Not required', not_reported: 'Not reported',
  no_conclusion: 'No conclusion recorded', not_applicable: 'Not applicable', not_configured: 'Not configured',
  not_bound: 'Not connected', nominal: 'Normal operation', warning: 'Warning', critical: 'Critical',
  offline: 'Offline', disconnected: 'Disconnected', recorded: 'Recorded',
};
function humanizeField(key: string): string {
  return key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
export function describeFieldLabel(key: string): string {
  return FIELD_LABELS[key.toLowerCase()] ?? humanizeField(key);
}
export function describeFieldValue(key: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return 'Not supplied';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return Number.isFinite(value) ? value.toLocaleString() : 'Not supplied';
  if (typeof value !== 'string') return Array.isArray(value) ? (value.length ? String(value.length) + ' items' : 'None recorded') : 'Structured information';
  const text = value.trim();
  if (!text) return 'Not supplied';
  const normalized = text.toLowerCase();
  if (['status', 'state', 'outcome', 'conclusion', 'health', 'result', 'priority', 'severity', 'classification', 'lifecycle', 'risk'].includes(key.toLowerCase())) return STATUS_LABELS[normalized] ?? humanizeField(text);
  if (['event_type', 'event_name', 'kind', 'type'].includes(key.toLowerCase())) return describeActivityType(text);
  if (/(^|_)(id|uuid)$/.test(key.toLowerCase()) && text.length > 28) return 'Recorded (technical reference available in technical details)';
  return /[_-]/.test(text) ? humanizeField(text) : text;
}

export function describeActor(value: unknown, fallback: unknown = 'KDO system'): string {
  const actor = typeof value === 'string' && value.trim() ? value.trim() : String(fallback || 'KDO system');
  if (/^[0-9a-f]{8}-[0-9a-f-]{20,}$/i.test(actor) || actor.length > 36) return String(fallback || 'KDO system');
  return words(actor);
}
