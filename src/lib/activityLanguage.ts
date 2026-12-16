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
    .replace(/\\s+/g, ' ')
    .trim()
    .replace(/\\b\\w/g, (letter) => letter.toUpperCase());
}

/** Human-readable wording is a presentation layer; the original event code remains evidence. */
export function describeActivityType(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return 'Activity recorded';
  const code = value.trim();
  return ACTIVITY_LABELS[code] ?? words(code);
}

export function describeActor(value: unknown, fallback: unknown = 'KDO system'): string {
  const actor = typeof value === 'string' && value.trim() ? value.trim() : String(fallback || 'KDO system');
  if (/^[0-9a-f]{8}-[0-9a-f-]{20,}$/i.test(actor) || actor.length > 36) return String(fallback || 'KDO system');
  return words(actor);
}
