import { useMemo } from 'react';
import { AlertTriangle, ChevronRight, Clock3, FileSearch, GitBranch, Radio, ShieldCheck, Workflow } from 'lucide-react';
import { AwaitingTelemetry } from '../ui/AwaitingTelemetry';
import { Button } from '../ui/Button';
import type { CommandCenterSituation, CommandCenterSource } from '../../lib/commandCenter';
import { formatAge } from '../../lib/observability';
import { cn } from '../../lib/utils';

export interface MissionTimelineEvent {
  id: string;
  at: string | null;
  atMs: number | null;
  kind: string;
  title: string;
  detail: string | null;
  status: string | null;
  origin: 'SITUATION' | 'EXECUTION' | 'DIRECTOR';
  sourcePath: string | null;
  evidence: Record<string, unknown>;
  commandId?: string;
  transactionId?: string;
  correlationId?: string;
}

export type MissionSourceState = 'OBSERVED' | 'EMPTY' | 'UNAVAILABLE' | 'UNKNOWN';

export interface MissionSourceEvidence {
  id: string;
  label: string;
  state: MissionSourceState;
  detail: string;
  path: string | null;
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

function rows(value: unknown, keys: string[]): unknown[] {
  if (Array.isArray(value)) return value;
  const data = record(value);
  if (!data) return [];
  for (const key of keys) if (Array.isArray(data[key])) return data[key] as unknown[];
  return [];
}

function firstText(data: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = text(data[key]);
    if (value) return value;
  }
  return null;
}

function primitiveEntries(data: Record<string, unknown>, limit = 10): Array<[string, string]> {
  return Object.entries(data)
    .filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value))
    .slice(0, limit)
    .map(([key, value]) => [key, String(value)]);
}

/** A timestamp is usable only when it is non-empty and parses to a finite instant. */
export function parseMissionTimestamp(value: string | null): number | null {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function sourceEvidence(
  source: CommandCenterSource | undefined,
  missingDetail: string,
  keys: string[],
): { state: MissionSourceState; detail: string; path: string | null; rows: unknown[] } {
  if (!source) return { state: 'UNKNOWN', detail: missingDetail, path: null, rows: [] };
  const path = source.path ?? null;
  if (source.ok !== true || source.dataClass === 'UNAVAILABLE' || Boolean(source.error)) {
    const detail = source.error
      ? `Source reported an error: ${source.error}`
      : `Source is unavailable (ok=${String(source.ok)}, dataClass=${String(source.dataClass || 'UNKNOWN')}).`;
    return { state: 'UNAVAILABLE', detail, path, rows: [] };
  }
  const list = rows(source.data, keys);
  if (!list.length) {
    return { state: 'EMPTY', detail: 'Source responded successfully with zero records.', path, rows: [] };
  }
  return { state: 'OBSERVED', detail: `${list.length} record(s) observed from this source.`, path, rows: list };
}

function fromSituation(situation: CommandCenterSituation | undefined): {
  events: MissionTimelineEvent[];
  sources: MissionSourceEvidence[];
} {
  if (!situation) {
    return {
      events: [],
      sources: [
        { id: 'events', label: 'Situation events', state: 'UNKNOWN', detail: 'The command-center situation has not been observed.', path: null },
        { id: 'execution', label: 'Execution ledger', state: 'UNKNOWN', detail: 'The command-center situation has not been observed.', path: null },
      ],
    };
  }

  const eventSource = sourceEvidence(
    situation.sources?.events,
    'The situation aggregate did not report an events source.',
    ['events', 'items', 'records', 'recent'],
  );
  const executionSource = sourceEvidence(
    situation.sources?.execution,
    'The situation aggregate did not report an execution source.',
    ['transactions', 'commands', 'items', 'recent'],
  );

  const mappedEvents = eventSource.rows.map((value, index) => {
    const data = record(value) ?? { value };
    const kind = firstText(data, ['type', 'event_type', 'event_name', 'name', 'kind']) ?? 'EVENT';
    const at = firstText(data, ['timestamp', 'created_at', 'createdAt', 'observedAt', 'occurredAt']);
    return {
      id: String(data.id ?? data.event_id ?? `${kind}-${index}`),
      at,
      atMs: parseMissionTimestamp(at),
      kind,
      title: firstText(data, ['summary', 'message', 'description', 'title']) ?? kind,
      detail: firstText(data, ['detail', 'description', 'summary', 'message']),
      status: firstText(data, ['status', 'state', 'outcome']),
      origin: 'SITUATION' as const,
      sourcePath: eventSource.path,
      evidence: data,
      commandId: firstText(data, ['commandId', 'command_id']) ?? undefined,
      transactionId: firstText(data, ['transactionId', 'transaction_id']) ?? undefined,
      correlationId: firstText(data, ['correlationId', 'correlation_id']) ?? undefined,
    };
  });

  const mappedTransactions = executionSource.rows.map((value, index) => {
    const data = record(value) ?? { value };
    const commandId = firstText(data, ['commandId', 'command_id', 'command']);
    const kind = commandId ? `COMMAND ${commandId}` : 'EXECUTION';
    const at = firstText(data, ['updatedAt', 'updated_at', 'createdAt', 'created_at', 'timestamp', 'observedAt']);
    return {
      id: String(data.transactionId ?? data.transaction_id ?? data.id ?? `execution-${index}`),
      at,
      atMs: parseMissionTimestamp(at),
      kind,
      title: firstText(data, ['summary', 'description', 'message']) ?? kind,
      detail: firstText(data, ['detail', 'description', 'summary', 'message']),
      status: firstText(data, ['phase', 'status', 'state', 'verification']),
      origin: 'EXECUTION' as const,
      sourcePath: executionSource.path,
      evidence: data,
      commandId: commandId ?? undefined,
      transactionId: firstText(data, ['transactionId', 'transaction_id']) ?? undefined,
      correlationId: firstText(data, ['correlationId', 'correlation_id']) ?? undefined,
    };
  });

  return {
    events: [...mappedEvents, ...mappedTransactions],
    sources: [
      { id: 'events', label: 'Situation events', state: eventSource.state, detail: eventSource.detail, path: eventSource.path },
      { id: 'execution', label: 'Execution ledger', state: executionSource.state, detail: executionSource.detail, path: executionSource.path },
    ],
  };
}

function fromDirectorTasks(value: unknown, error?: string | null): { events: MissionTimelineEvent[]; source: MissionSourceEvidence } {
  if (error) {
    return {
      events: [],
      source: { id: 'director', label: 'Director tasks', state: 'UNAVAILABLE', detail: `Director task feed unavailable: ${error}`, path: 'director/tasks' },
    };
  }
  if (value == null) {
    return {
      events: [],
      source: { id: 'director', label: 'Director tasks', state: 'UNKNOWN', detail: 'The Director task feed has not been observed.', path: 'director/tasks' },
    };
  }
  const tasks = rows(value, ['tasks', 'items', 'results']);
  const events = tasks.map((task, index) => {
    const data = record(task) ?? { value: task };
    const title = firstText(data, ['title', 'objective', 'name', 'description']) ?? 'Director task';
    const at = firstText(data, ['updatedAt', 'updated_at', 'createdAt', 'created_at', 'timestamp']);
    return {
      id: String(data.id ?? data.task_id ?? data.taskId ?? `director-task-${index}`),
      at,
      atMs: parseMissionTimestamp(at),
      kind: 'DIRECTOR TASK',
      title,
      detail: firstText(data, ['objective', 'description', 'summary', 'detail']),
      status: firstText(data, ['status', 'state', 'phase']),
      origin: 'DIRECTOR' as const,
      sourcePath: 'director/tasks',
      evidence: data,
    };
  });
  return {
    events,
    source: {
      id: 'director',
      label: 'Director tasks',
      state: events.length ? 'OBSERVED' : 'EMPTY',
      detail: events.length ? `${events.length} record(s) observed from this source.` : 'Source responded successfully with zero records.',
      path: 'director/tasks',
    },
  };
}

const POSITIVE_STATUS = new Set([
  'completed', 'complete', 'verified', 'success', 'succeeded', 'approved', 'healthy',
  'active', 'ready', 'ok', 'operational', 'nominal', 'online', 'up', 'done', 'resolved',
]);
const NEGATIVE_STATUS = new Set([
  'failed', 'failure', 'error', 'denied', 'blocked', 'critical', 'unhealthy', 'inactive',
  'not_completed', 'not_complete', 'incomplete', 'cancelled', 'canceled', 'aborted',
  'rejected', 'revoked', 'timeout', 'unavailable', 'down', 'offline', 'expired',
]);
const WARNING_STATUS = new Set([
  'pending', 'queued', 'executing', 'verifying', 'uncertain', 'awaiting', 'awaiting_approval',
  'approval', 'in_progress', 'running', 'started', 'processing', 'degraded', 'warning',
  'warn', 'partial', 'stale', 'retry_pending',
]);

function normalizeStatus(status: string | null): string {
  return String(status ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
}

/**
 * Exact token mapping. Substring checks are unsafe here: "unhealthy" contains
 * "healthy", "inactive" contains "active", and "not completed" contains
 * "completed". Unknown or negative values must never become green by accident.
 */
export function statusTone(status: string | null): string {
  const key = normalizeStatus(status);
  if (!key) return 'border-slate-600/40 bg-slate-500/[0.05] text-slate-300';
  if (NEGATIVE_STATUS.has(key)) return 'border-rose-400/25 bg-rose-400/[0.05] text-rose-200';
  if (POSITIVE_STATUS.has(key)) return 'border-emerald-400/25 bg-emerald-400/[0.05] text-emerald-200';
  if (WARNING_STATUS.has(key)) return 'border-amber-400/25 bg-amber-400/[0.05] text-amber-200';
  return 'border-slate-600/40 bg-slate-500/[0.05] text-slate-300';
}

export function missionSourceTone(state: MissionSourceState): string {
  if (state === 'OBSERVED') return 'border-emerald-400/20 bg-emerald-400/[0.04] text-emerald-200';
  if (state === 'EMPTY') return 'border-slate-600/40 bg-slate-500/[0.05] text-slate-300';
  if (state === 'UNAVAILABLE') return 'border-rose-400/25 bg-rose-400/[0.05] text-rose-200';
  return 'border-amber-400/25 bg-amber-400/[0.05] text-amber-200';
}

export function MissionTimeline({ situation, directorTasks, directorTasksError, onInspect }: {
  situation: CommandCenterSituation | undefined;
  directorTasks: unknown;
  directorTasksError?: string | null;
  onInspect: (event: MissionTimelineEvent) => void;
}) {
  const projection = useMemo(() => {
    const situationProjection = fromSituation(situation);
    const directorProjection = fromDirectorTasks(directorTasks, directorTasksError);
    const merged = [...situationProjection.events, ...directorProjection.events];
    const events = merged.sort((a, b) => {
      if (a.atMs !== null && b.atMs !== null) return b.atMs - a.atMs || a.id.localeCompare(b.id);
      if (a.atMs !== null) return -1;
      if (b.atMs !== null) return 1;
      return a.id.localeCompare(b.id);
    });
    return { events, sources: [...situationProjection.sources, directorProjection.source] };
  }, [situation, directorTasks, directorTasksError]);

  const counts = useMemo(() => ({
    situation: projection.events.filter((event) => event.origin === 'SITUATION').length,
    execution: projection.events.filter((event) => event.origin === 'EXECUTION').length,
    director: projection.events.filter((event) => event.origin === 'DIRECTOR').length,
  }), [projection.events]);

  const unavailableSources = projection.sources.filter((source) => source.state === 'UNAVAILABLE');
  const unknownSources = projection.sources.filter((source) => source.state === 'UNKNOWN');
  const allSourcesEmpty = projection.sources.every((source) => source.state === 'EMPTY');
  const partial = projection.events.length > 0 && (unavailableSources.length > 0 || unknownSources.length > 0);

  return (
    <section className="mc-panel" aria-label="Authoritative mission timeline">
      <div className="mc-panel-head">
        <div>
          <span className="mc-label">PRIMARY · MISSION TIMELINE</span>
          <h2>What actually happened</h2>
          <span className="mc-evidence-key">AUTHORITATIVE SOURCES · EXPAND FOR EVIDENCE</span>
        </div>
        <Radio className="h-5 w-5 text-cyan-300" />
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[8px] uppercase tracking-[0.1em]">
        <span className="rounded-full border border-cyan-400/20 bg-cyan-400/[0.04] px-2 py-0.5 text-cyan-200">situation {counts.situation}</span>
        <span className="rounded-full border border-emerald-400/20 bg-emerald-400/[0.04] px-2 py-0.5 text-emerald-200">execution {counts.execution}</span>
        <span className="rounded-full border border-amber-400/20 bg-amber-400/[0.04] px-2 py-0.5 text-amber-200">director tasks {counts.director}</span>
      </div>

      <div className="mt-2 grid gap-1.5 sm:grid-cols-3" aria-label="Per-source evidence status">
        {projection.sources.map((source) => (
          <div key={source.id} className={cn('rounded-lg border px-2.5 py-1.5', missionSourceTone(source.state))}>
            <div className="flex items-center justify-between gap-2 font-mono text-[8px] font-bold uppercase tracking-[0.1em]">
              <span>{source.label}</span>
              <span>{source.state}</span>
            </div>
            <div className="mt-0.5 text-[10px] leading-4 opacity-85">{source.detail}</div>
            {source.path && <div className="mt-0.5 font-mono text-[8px] opacity-60">{source.path}</div>}
          </div>
        ))}
      </div>

      {partial && (
        <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-400/[0.05] px-2.5 py-2 text-[10px] leading-4 text-amber-100/85">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Partial timeline. {unavailableSources.length} source(s) unavailable and {unknownSources.length} unreported.
            Records from failed or unreported sources are not shown, and a failed feed is not an empty feed.
          </span>
        </div>
      )}

      {projection.events.length === 0 ? (
        <div className="mt-3">
          <AwaitingTelemetry
            label={allSourcesEmpty ? 'No mission events observed' : 'Mission evidence incomplete'}
            detail={allSourcesEmpty
              ? 'Every authoritative source responded successfully with zero records. Absence is not success.'
              : 'One or more authoritative sources are unavailable or unreported. A failed feed is not an empty feed. Absence is not success.'}
          />
        </div>
      ) : (
        <div className="mt-3 divide-y divide-white/5">
          {projection.events.slice(0, 14).map((event) => (
            <details key={`${event.origin}-${event.id}`} className="group py-2">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 rounded-lg px-1 py-1.5 hover:bg-white/[0.025] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/30">
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition group-open:rotate-90" aria-hidden="true" />
                <span
                  className="inline-flex min-w-[86px] items-center gap-1 font-mono text-[9px] text-slate-500"
                  title={event.at && event.atMs === null ? `Invalid timestamp: ${event.at}` : undefined}
                >
                  <Clock3 className="h-3 w-3" aria-hidden="true" /> {event.atMs !== null ? formatAge(event.at) : 'TIME UNKNOWN'}
                </span>
                <span className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-slate-400">{event.origin}</span>
                <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-slate-200">{event.title}</span>
                {event.status && <span className={cn('rounded-full border px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.1em]', statusTone(event.status))}>{event.status}</span>}
              </summary>
              <div className="ml-5 mt-2 rounded-xl border border-white/8 bg-black/20 p-3">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[9px] text-slate-500">
                  <span className="text-cyan-300">{event.kind}</span>
                  {event.sourcePath && <span>source {event.sourcePath}</span>}
                  {event.commandId && <span>command {event.commandId}</span>}
                  {event.transactionId && <span>transaction {event.transactionId}</span>}
                  {event.correlationId && <span>correlation {event.correlationId}</span>}
                  {event.at && event.atMs === null && <span className="text-amber-300">invalid timestamp {event.at}</span>}
                </div>
                {event.detail && event.detail !== event.title && <p className="mt-2 text-[11px] leading-5 text-slate-400">{event.detail}</p>}
                {primitiveEntries(event.evidence).length > 0 && (
                  <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                    {primitiveEntries(event.evidence).map(([key, value]) => (
                      <div key={key} className="flex min-w-0 gap-2 text-[10px]">
                        <dt className="shrink-0 font-mono text-slate-600">{key}</dt>
                        <dd className="truncate text-slate-400" title={value}>{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="secondary" onClick={() => onInspect(event)} leftIcon={<FileSearch className="h-3.5 w-3.5" />}>Inspect evidence</Button>
                  <span className="inline-flex items-center gap-1 font-mono text-[9px] text-slate-600"><ShieldCheck className="h-3 w-3" /> evidence is projected, not re-authored</span>
                </div>
              </div>
            </details>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-3 border-t border-white/5 pt-2 font-mono text-[9px] text-slate-600">
        <span className="inline-flex items-center gap-1"><GitBranch className="h-3 w-3" /> {projection.events.length} observed event(s)</span>
        <span className="inline-flex items-center gap-1"><Workflow className="h-3 w-3" /> newest first · invalid or unknown time last</span>
      </div>
    </section>
  );
}
