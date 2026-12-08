import { useMemo } from 'react';
import { AlertTriangle, ChevronRight, Clock3, ExternalLink, FileSearch, GitBranch, Radio, ShieldCheck, Workflow } from 'lucide-react';
import { AwaitingTelemetry } from '../ui/AwaitingTelemetry';
import { Button } from '../ui/Button';
import { StatusPill } from '../ui/StatusPill';
import { formatAge } from '../../lib/observability';
import { cn } from '../../lib/utils';
import {
  missionSourceLabel,
  missionSourceTone,
  primitiveEntries,
  type MissionContext,
  type MissionSourceEvidence,
  type MissionTimelineEvent,
} from '../../lib/missionContext';

export type { MissionSourceState, MissionTimelineEvent } from '../../lib/missionContext';
export { parseMissionTimestamp, statusTone, missionSourceTone } from '../../lib/missionContext';

const TIMELINE_SOURCE_IDS = new Set(['events', 'execution', 'director']);
const MAX_RENDERED_EVENTS = 14;

function sourceStateSummary(source: MissionSourceEvidence): string {
  if (source.recordCount === null) return missionSourceLabel(source.state);
  return `${missionSourceLabel(source.state)} · ${source.recordCount}`;
}

function SourceCard({ source }: { source: MissionSourceEvidence }) {
  return (
    <div className={cn('rounded-lg border px-2.5 py-1.5', missionSourceTone(source.state))}>
      <div className="flex items-center justify-between gap-2 font-mono text-[8px] font-bold uppercase tracking-[0.1em]">
        <span className="truncate">{source.label}</span>
        <span className="shrink-0">{sourceStateSummary(source)}</span>
      </div>
      <div className="mt-0.5 text-[10px] leading-4 opacity-85">{source.detail}</div>
      <div className="mt-0.5 flex flex-wrap gap-2 font-mono text-[8px] opacity-60">
        {source.path && <span className="break-all">{source.path}</span>}
        {source.observedAt && <span>observed {source.observedAt}</span>}
      </div>
    </div>
  );
}

function TimelineEvent({ event, onInspect }: { event: MissionTimelineEvent; onInspect: (event: MissionTimelineEvent) => void }) {
  const facts = primitiveEntries(event.evidence);
  return (
    <details className="group py-2">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 rounded-lg px-1 py-1.5 hover:bg-white/[0.025] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/30">
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition group-open:rotate-90" aria-hidden="true" />
        <span
          className="inline-flex min-w-[86px] items-center gap-1 font-mono text-[9px] text-slate-500"
          title={event.at && event.atMs === null ? `Invalid timestamp: ${event.at}` : undefined}
        >
          <Clock3 className="h-3 w-3" aria-hidden="true" /> {event.atMs !== null ? formatAge(event.at) : 'TIME UNKNOWN'}
        </span>
        <span className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-slate-400">{event.origin}</span>
        <span className="order-last w-full break-words pl-5 text-[11px] font-medium leading-5 text-slate-200 sm:order-none sm:w-auto sm:min-w-0 sm:flex-1 sm:truncate sm:pl-0">{event.title}</span>
        <StatusPill status={event.status} />
      </summary>
      <div className="ml-5 mt-2 rounded-xl border border-white/8 bg-black/20 p-3">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[9px] text-slate-500">
          <span className="text-cyan-300">{event.kind}</span>
          {event.id
            ? <span>id {event.id}</span>
            : <span className="text-amber-300">ID NOT SUPPLIED</span>}
          {event.sourcePath && <span>source {event.sourcePath}</span>}
          {event.lifecycle && <span>lifecycle {event.lifecycle}</span>}
          {event.commandId && <span>command {event.commandId}</span>}
          {event.transactionId && <span>transaction {event.transactionId}</span>}
          {event.correlationId && <span>correlation {event.correlationId}</span>}
          {event.at && event.atMs === null && <span className="text-amber-300">invalid timestamp {event.at}</span>}
        </div>
        {event.detail && event.detail !== event.title && <p className="mt-2 break-words text-[11px] leading-5 text-slate-400">{event.detail}</p>}
        {facts.length > 0 && (
          <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
            {facts.map(([key, value]) => (
              <div key={key} className="flex min-w-0 gap-2 text-[10px]">
                <dt className="shrink-0 font-mono text-slate-600">{key}</dt>
                <dd className="truncate text-slate-400" title={value}>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {event.evidenceLinks.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {event.evidenceLinks.map((href) => (
              <a key={href} href={href} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 rounded border border-cyan-400/20 bg-cyan-400/[0.04] px-2 py-1 font-mono text-[9px] text-cyan-200 hover:bg-cyan-400/[0.08] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/30">
                <ExternalLink className="h-3 w-3" aria-hidden="true" /> Evidence link
              </a>
            ))}
          </div>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => onInspect(event)} leftIcon={<FileSearch className="h-3.5 w-3.5" />}>Inspect evidence</Button>
          <span className="inline-flex items-center gap-1 font-mono text-[9px] text-slate-600"><ShieldCheck className="h-3 w-3" /> evidence is projected, not re-authored</span>
        </div>
      </div>
    </details>
  );
}

export function MissionTimeline({ context, onInspect }: {
  context: MissionContext;
  onInspect: (event: MissionTimelineEvent) => void;
}) {
  const sources = useMemo(
    () => context.timelineSources.filter((source) => TIMELINE_SOURCE_IDS.has(source.id)),
    [context.timelineSources],
  );
  const counts = useMemo(() => ({
    situation: context.events.filter((event) => event.origin === 'SITUATION').length,
    execution: context.events.filter((event) => event.origin === 'EXECUTION').length,
    director: context.events.filter((event) => event.origin === 'DIRECTOR').length,
  }), [context.events]);

  const unavailableSources = sources.filter((source) => source.state === 'UNAVAILABLE');
  const errorSources = sources.filter((source) => source.state === 'ERROR');
  const unknownSources = sources.filter((source) => source.state === 'UNKNOWN');
  const staleSources = sources.filter((source) => source.state === 'STALE');
  const loadingSources = sources.filter((source) => source.state === 'LOADING');
  const allSourcesEmpty = sources.length > 0 && sources.every((source) => source.state === 'EMPTY');
  const allSourcesLoading = sources.length > 0 && sources.every((source) => source.state === 'LOADING');
  const isLoading = loadingSources.length > 0;
  const count = (value: number) => (isLoading && value === 0 ? '…' : value);
  const partial = context.events.length > 0 && (unavailableSources.length > 0 || errorSources.length > 0 || unknownSources.length > 0 || staleSources.length > 0 || loadingSources.length > 0);
  const rendered = context.events.slice(0, MAX_RENDERED_EVENTS);
  const hidden = context.events.length - rendered.length;

  const emptyLabel = allSourcesLoading
    ? 'Loading authoritative mission evidence'
    : allSourcesEmpty
      ? 'No mission events observed'
      : 'Mission evidence incomplete';
  const emptyDetail = allSourcesLoading
    ? 'One or more authoritative sources are still loading. No empty or healthy state is asserted while a read is in progress.'
    : allSourcesEmpty
      ? 'Every authoritative source responded successfully with zero records. Absence is not success.'
      : 'One or more authoritative sources are unavailable, errored, stale or unreported. A failed feed is not an empty feed. Absence is not success.';

  return (
    <section className="mc-panel" aria-label="Authoritative mission timeline">
      <div className="mc-panel-head">
        <div className="min-w-0">
          <span className="mc-label">PRIMARY · MISSION TIMELINE</span>
          <h2>What actually happened</h2>
          <span className="mc-evidence-key">AUTHORITATIVE SOURCES · EXPAND FOR EVIDENCE</span>
        </div>
        <Radio className={cn('h-5 w-5 shrink-0 text-cyan-300', loadingSources.length > 0 && 'animate-pulse')} aria-hidden="true" />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2 font-mono text-[9px]">
        {context.identity.missionId ? (
          <>
            <span className="break-all text-cyan-200">MISSION {context.identity.missionId}</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300">{context.identity.status ?? 'STATUS UNKNOWN'}</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-400">phase {context.identity.phase ?? 'UNKNOWN'}</span>
            {context.identity.version && <><span className="text-slate-500">·</span><span className="text-slate-500">v{context.identity.version}</span></>}
          </>
        ) : context.identity.selectionRequired ? (
          <span className="text-amber-300">MISSION SELECTION REQUIRED · {context.identity.missionCount ?? 'unknown'} missions returned</span>
        ) : (
          <span className="text-slate-400">MISSION IDENTITY {missionSourceLabel(context.identity.state)}</span>
        )}
        <span className="ml-auto break-all text-slate-600">{context.identity.provenance}</span>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[8px] uppercase tracking-[0.1em]">
        <span className="rounded-full border border-cyan-400/20 bg-cyan-400/[0.04] px-2 py-0.5 text-cyan-200">situation {count(counts.situation)}</span>
        <span className="rounded-full border border-teal-400/20 bg-teal-400/[0.04] px-2 py-0.5 text-teal-200">execution {count(counts.execution)}</span>
        <span className="rounded-full border border-amber-400/20 bg-amber-400/[0.04] px-2 py-0.5 text-amber-200">director tasks {count(counts.director)}</span>
      </div>

      <div className="mt-2 grid gap-1.5 sm:grid-cols-3" aria-label="Per-source evidence status">
        {sources.map((source) => <SourceCard key={source.id} source={source} />)}
      </div>

      {partial && (
        <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-400/[0.05] px-2.5 py-2 text-[10px] leading-4 text-amber-100/85" role="status">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Partial timeline. {unavailableSources.length} unavailable, {errorSources.length} errored, {staleSources.length} stale, {unknownSources.length} unreported and {loadingSources.length} loading.
            Records from failed, stale or unreported sources are not presented as current, and a failed feed is not an empty feed.
          </span>
        </div>
      )}

      {context.events.length === 0 ? (
        <div className="mt-3 space-y-2">
          <AwaitingTelemetry label={emptyLabel} detail={emptyDetail} />
          {errorSources.length > 0 && (
            <div className="rounded-lg border border-rose-400/25 bg-rose-400/[0.05] px-2.5 py-2 text-[10px] leading-4 text-rose-100/85">
              <div className="font-mono text-[8px] font-bold uppercase tracking-[0.1em]">Error source detail</div>
              {errorSources.map((source) => <div key={source.id} className="mt-0.5 break-words">{source.label}: {source.detail}</div>)}
              <div className="mt-1">A failed feed is not an empty feed. Absence is not success.</div>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-3 divide-y divide-white/5" aria-live="polite">
          {rendered.map((event) => <TimelineEvent key={`${event.origin}-${event.renderKey}`} event={event} onInspect={onInspect} />)}
        </div>
      )}

      {hidden > 0 && (
        <div className="mt-2 rounded-lg border border-white/8 bg-white/[0.02] px-2.5 py-2 font-mono text-[9px] text-slate-500">
          Showing {rendered.length} of {context.events.length} observed event(s). The remainder is available through the evidence inspection surface.
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-3 border-t border-white/5 pt-2 font-mono text-[9px] text-slate-600">
        <span className="inline-flex items-center gap-1"><GitBranch className="h-3 w-3" /> {isLoading ? 'event count pending' : `${context.events.length} observed event(s)`}</span>
        <span className="inline-flex items-center gap-1"><Workflow className="h-3 w-3" /> newest first · invalid or unknown time last</span>
        <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> green is reserved for verified outcomes; OBSERVED is not health</span>
      </div>
    </section>
  );
}
