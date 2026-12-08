import { useMemo } from 'react';
import { ChevronRight, Clock3, FileSearch, GitBranch, Radio, ShieldCheck, Workflow } from 'lucide-react';
import { AwaitingTelemetry } from '../ui/AwaitingTelemetry';
import { Button } from '../ui/Button';
import type { CommandCenterSituation } from '../../lib/commandCenter';
import { formatAge } from '../../lib/observability';
import { cn } from '../../lib/utils';

export interface MissionTimelineEvent {
  id: string;
  at: string | null;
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

function fromSituation(situation: CommandCenterSituation | undefined): MissionTimelineEvent[] {
  if (!situation) return [];
  const events = rows(situation.sources?.events?.data, ['events', 'items', 'records', 'recent']);
  const transactions = rows(situation.sources?.execution?.data, ['transactions', 'commands', 'items', 'recent']);
  const eventPath = situation.sources?.events?.path ?? null;
  const executionPath = situation.sources?.execution?.path ?? null;

  const mappedEvents = events.map((value, index) => {
    const data = record(value) ?? { value };
    const kind = firstText(data, ['type', 'event_type', 'event_name', 'name', 'kind']) ?? 'EVENT';
    return {
      id: String(data.id ?? data.event_id ?? `${kind}-${index}`),
      at: firstText(data, ['timestamp', 'created_at', 'createdAt', 'observedAt', 'occurredAt']),
      kind,
      title: firstText(data, ['summary', 'message', 'description', 'title']) ?? kind,
      detail: firstText(data, ['detail', 'description', 'summary', 'message']),
      status: firstText(data, ['status', 'state', 'outcome']),
      origin: 'SITUATION' as const,
      sourcePath: eventPath,
      evidence: data,
      commandId: firstText(data, ['commandId', 'command_id']) ?? undefined,
      transactionId: firstText(data, ['transactionId', 'transaction_id']) ?? undefined,
      correlationId: firstText(data, ['correlationId', 'correlation_id']) ?? undefined,
    };
  });

  const mappedTransactions = transactions.map((value, index) => {
    const data = record(value) ?? { value };
    const commandId = firstText(data, ['commandId', 'command_id', 'command']);
    const kind = commandId ? `COMMAND ${commandId}` : 'EXECUTION';
    return {
      id: String(data.transactionId ?? data.transaction_id ?? data.id ?? `execution-${index}`),
      at: firstText(data, ['updatedAt', 'updated_at', 'createdAt', 'created_at', 'timestamp', 'observedAt']),
      kind,
      title: firstText(data, ['summary', 'description', 'message']) ?? kind,
      detail: firstText(data, ['detail', 'description', 'summary', 'message']),
      status: firstText(data, ['phase', 'status', 'state', 'verification']),
      origin: 'EXECUTION' as const,
      sourcePath: executionPath,
      evidence: data,
      commandId: commandId ?? undefined,
      transactionId: firstText(data, ['transactionId', 'transaction_id']) ?? undefined,
      correlationId: firstText(data, ['correlationId', 'correlation_id']) ?? undefined,
    };
  });

  return [...mappedEvents, ...mappedTransactions];
}

function fromDirectorTasks(value: unknown): MissionTimelineEvent[] {
  const tasks = rows(value, ['tasks', 'items', 'results']);
  return tasks.map((task, index) => {
    const data = record(task) ?? { value: task };
    const title = firstText(data, ['title', 'objective', 'name', 'description']) ?? 'Director task';
    return {
      id: String(data.id ?? data.task_id ?? data.taskId ?? `director-task-${index}`),
      at: firstText(data, ['updatedAt', 'updated_at', 'createdAt', 'created_at', 'timestamp']),
      kind: 'DIRECTOR TASK',
      title,
      detail: firstText(data, ['objective', 'description', 'summary', 'detail']),
      status: firstText(data, ['status', 'state', 'phase']),
      origin: 'DIRECTOR' as const,
      sourcePath: 'director/tasks',
      evidence: data,
    };
  });
}

function statusTone(status: string | null): string {
  const normalized = String(status || '').toLowerCase();
  if (['completed', 'verified', 'success', 'succeeded', 'approved', 'healthy', 'active'].some((value) => normalized.includes(value))) return 'border-emerald-400/25 bg-emerald-400/[0.05] text-emerald-200';
  if (['failed', 'error', 'denied', 'blocked', 'critical'].some((value) => normalized.includes(value))) return 'border-rose-400/25 bg-rose-400/[0.05] text-rose-200';
  if (['pending', 'queued', 'executing', 'verifying', 'uncertain', 'awaiting', 'approval'].some((value) => normalized.includes(value))) return 'border-amber-400/25 bg-amber-400/[0.05] text-amber-200';
  return 'border-slate-600/40 bg-slate-500/[0.05] text-slate-300';
}

export function MissionTimeline({ situation, directorTasks, directorTasksError, onInspect }: {
  situation: CommandCenterSituation | undefined;
  directorTasks: unknown;
  directorTasksError?: string | null;
  onInspect: (event: MissionTimelineEvent) => void;
}) {
  const events = useMemo(() => {
    const merged = [...fromSituation(situation), ...fromDirectorTasks(directorTasks)];
    return merged.sort((a, b) => {
      if (a.at && b.at) return Date.parse(b.at) - Date.parse(a.at);
      if (a.at) return -1;
      if (b.at) return 1;
      return a.id.localeCompare(b.id);
    });
  }, [situation, directorTasks]);

  const counts = useMemo(() => ({
    situation: events.filter((event) => event.origin === 'SITUATION').length,
    execution: events.filter((event) => event.origin === 'EXECUTION').length,
    director: events.filter((event) => event.origin === 'DIRECTOR').length,
  }), [events]);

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
        {directorTasksError && <span className="rounded-full border border-rose-400/20 bg-rose-400/[0.04] px-2 py-0.5 text-rose-200">director feed unavailable</span>}
      </div>

      {events.length === 0 ? (
        <div className="mt-3">
          <AwaitingTelemetry
            label="No mission events reported"
            detail={directorTasksError
              ? 'The authoritative situation and Director task feeds returned no event records. The Director feed also failed. Absence is not success.'
              : 'The authoritative situation and Director task feeds returned no event records. Absence is not success.'}
          />
        </div>
      ) : (
        <div className="mt-3 divide-y divide-white/5">
          {events.slice(0, 14).map((event) => (
            <details key={`${event.origin}-${event.id}`} className="group py-2">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 rounded-lg px-1 py-1.5 hover:bg-white/[0.025] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/30">
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition group-open:rotate-90" aria-hidden="true" />
                <span className="inline-flex min-w-[86px] items-center gap-1 font-mono text-[9px] text-slate-500">
                  <Clock3 className="h-3 w-3" aria-hidden="true" /> {event.at ? formatAge(event.at) : 'TIME UNKNOWN'}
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
        <span className="inline-flex items-center gap-1"><GitBranch className="h-3 w-3" /> {events.length} observed event(s)</span>
        <span className="inline-flex items-center gap-1"><Workflow className="h-3 w-3" /> newest first · unknown time last</span>
      </div>
    </section>
  );
}
