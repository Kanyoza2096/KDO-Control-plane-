import type { RepositoryBindingReport } from './repositoryBinding';

export type WorkspaceTone = 'success' | 'warning' | 'danger' | 'neutral';

export interface ActivityEntry {
  key: string;
  label: string;
  message: string;
  timestamp: string | null;
  tone: WorkspaceTone;
}

export interface OutcomeFact {
  label: string;
  value: string;
  tone: WorkspaceTone;
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function stringValue(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return null;
}

function firstString(...values: unknown[]): string | null {
  for (const value of values) {
    const text = stringValue(value);
    if (text) return text;
  }
  return null;
}

export function shortSha(value: unknown): string | null {
  const sha = typeof value === 'string' ? value.trim() : '';
  if (!/^[0-9a-f]{7,64}$/i.test(sha)) return null;
  return sha.length > 12 ? `${sha.slice(0, 12)}…` : sha;
}

export function toneFor(value: unknown): WorkspaceTone {
  const state = String(value ?? '').toLowerCase();
  if (/complete|verified|approved|success|passed|ready|healthy|succeeded/.test(state)) return 'success';
  if (/fail|reject|blocked|error|quarantin|denied|cancel/.test(state)) return 'danger';
  if (/pending|await|review|unknown|degrad|unavailable|queued|running|progress|required/.test(state)) return 'warning';
  return 'neutral';
}

export function normalizeActivityEvents(events: unknown, limit = 5): ActivityEntry[] {
  if (!Array.isArray(events)) return [];
  return events.slice(0, Math.max(1, limit)).map((event, index) => {
    const item = record(event);
    const payload = record(item.payload);
    const label = firstString(item.event_type, item.type, item.kind) ?? 'Activity';
    const message = firstString(item.summary, item.message, payload.message, item.description) ?? 'No detail supplied by the backend.';
    return {
      key: `${firstString(item.sequence, item.sequence_no, item.id) ?? 'event'}-${index}`,
      label,
      message,
      timestamp: firstString(item.created_at, item.timestamp, item.occurred_at),
      tone: toneFor(`${label} ${message}`),
    };
  });
}

export function outcomeFacts(detail: unknown): OutcomeFact[] {
  const item = record(detail);
  const verification = record(item.verification);
  const qualityGate = record(item.quality_gate);
  const facts: OutcomeFact[] = [];
  const add = (label: string, value: unknown) => {
    const text = firstString(value);
    if (text) facts.push({ label, value: text, tone: toneFor(text) });
  };

  add('Verification', firstString(verification.status, item.verification_status));
  add('Tests', firstString(item.test_status, qualityGate.test_status, qualityGate.tests));
  add('Build', firstString(item.build_status, qualityGate.build_status, qualityGate.build));

  const evidence = item.evidence_records ?? item.evidence ?? item.artifacts;
  const evidenceCount = Array.isArray(evidence)
    ? evidence.length
    : Number(record(evidence).count);
  if (Number.isFinite(evidenceCount) && evidenceCount > 0) {
    facts.push({ label: 'Evidence', value: `${evidenceCount} ${evidenceCount === 1 ? 'record' : 'records'}`, tone: 'neutral' });
  }
  return facts;
}

export function repositoryPinLabel(binding: RepositoryBindingReport): string {
  if (!binding.repository_full_name) return 'Repository not bound';
  const sha = shortSha(binding.base_sha);
  return sha ? `${binding.repository_full_name} @ ${sha}` : `${binding.repository_full_name} · SHA not reported`;
}
