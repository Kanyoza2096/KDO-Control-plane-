import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  ChevronDown,
  Clock3,
  Gavel,
  HeartPulse,
  Lightbulb,
  ListFilter,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { StructuredRecord } from '../../components/ui/StructuredRecord';
import { AwaitingTelemetry } from '../../components/ui/AwaitingTelemetry';
import { AIBrainPanel, EvidenceEmpty, ProvenancePill, SourceRoute } from './AIBrainPrimitives';
import {
  filterMindEvents,
  formatTimestamp,
  MIND_SORT_OPTIONS,
  rawJsonForDisclosure,
  redactForDisclosure,
  sortMindEvents,
  type MindCategory,
  type MindEvent,
  type MindProjection,
  type MindSort,
  type Provenance,
} from './brainProjection';

const CATEGORY_ICONS: Record<MindCategory, typeof Activity> = {
  decision: Gavel,
  proposal: Lightbulb,
  condition: HeartPulse,
  event: Activity,
};

const CATEGORY_BADGE: Record<MindCategory, 'purple' | 'warning' | 'success' | 'cyan'> = {
  decision: 'purple',
  proposal: 'warning',
  condition: 'success',
  event: 'cyan',
};

function MindEventRow({
  event,
  expanded,
  onToggle,
}: {
  event: MindEvent;
  expanded: boolean;
  onToggle: () => void;
}) {
  const Icon = CATEGORY_ICONS[event.category];
  const panelId = `aib-event-${event.channelKey}-${event.id}`.replace(/[^a-zA-Z0-9_-]/g, '-');
  return (
    <article className="aib-evidence-row min-w-0 rounded-xl border border-white/[.08] bg-black/15" data-open={expanded}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="flex w-full min-w-0 items-start gap-3 rounded-xl p-3 text-left transition-colors hover:bg-white/[.02]"
      >
        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[.03] text-cyan-300">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={CATEGORY_BADGE[event.category]}>{event.categoryLabel}</Badge>
            <span className="break-words text-xs font-semibold text-slate-200">{event.title}</span>
          </span>
          <span className="mt-1 block break-words text-[11px] leading-5 text-slate-400">{event.detail}</span>
          <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[9px] text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Clock3 className="h-3 w-3" aria-hidden="true" />
              {event.timestamp ? formatTimestamp(event.timestamp) : 'time not supplied'}
            </span>
            <span>{event.channelKey}</span>
            <span className="break-all">{event.id}</span>
          </span>
        </span>
        <ChevronDown
          className={`mt-1 h-4 w-4 shrink-0 text-slate-500 transition-transform ${expanded ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {expanded && (
        <div id={panelId} role="region" aria-label={`Evidence for ${event.title}`} className="border-t border-white/[.06] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[9px] uppercase tracking-[.12em] text-slate-500">Structured evidence</span>
            <SourceRoute>GET /organism/mind · {event.channelKey}</SourceRoute>
          </div>
          <StructuredRecord value={redactForDisclosure(event.raw)} />
          <details className="mt-3 rounded-xl border border-white/[.08] bg-black/25 p-3">
            <summary className="cursor-pointer font-mono text-[9px] uppercase tracking-[.12em] text-slate-500">
              Raw backend record (redacted)
            </summary>
            <pre className="aib-raw mt-2 max-h-72 overflow-auto rounded-lg bg-slate-950/80 p-3 text-[10px] leading-4 text-slate-300">
              {rawJsonForDisclosure(event.raw)}
            </pre>
          </details>
        </div>
      )}
    </article>
  );
}

export function MindActivityExplorer({
  mind,
  mindState,
  isFetching,
  error,
  onRefresh,
  onOpenPage,
  category,
  onCategoryChange,
}: {
  mind: MindProjection;
  mindState: Provenance;
  isFetching: boolean;
  error: string | null;
  onRefresh: () => void;
  onOpenPage: (page: string) => void;
  category: MindCategory | 'all';
  onCategoryChange: (category: MindCategory | 'all') => void;
}) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<MindSort>('newest');
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    setExpanded(null);
  }, [query, category, sort]);

  const visible = useMemo(
    () => sortMindEvents(filterMindEvents(mind.events, query, category), sort),
    [mind.events, query, category, sort],
  );

  const categoryOptions = useMemo(() => {
    const options: Array<{ value: MindCategory | 'all'; label: string; count: number | null }> = [
      { value: 'all', label: 'All records', count: mind.events.length },
    ];
    for (const channel of mind.channels) {
      if (options.some((option) => option.value === channel.category)) continue;
      options.push({ value: channel.category, label: channel.shortLabel, count: channel.count });
    }
    return options;
  }, [mind.channels, mind.events.length]);

  const isLoading = mindState === 'LOADING' && mind.events.length === 0;
  const isUnavailable = mindState === 'UNAVAILABLE' && mind.events.length === 0;
  const notObserved = mindState === 'UNKNOWN' && mind.events.length === 0;
  const countOnly = mind.channels.some((channel) => channel.count != null && !channel.rowsPresent);
  const hasFilters = Boolean(query.trim()) || category !== 'all';

  return (
    <AIBrainPanel
      id="aib-mind-explorer"
      title="Mind Activity & Evidence Explorer"
      subtitle="Search, filter, sort and expand only the decision, proposal and condition records returned by the workspace mind endpoint. Raw records stay behind deliberate disclosure."
      icon={<ListFilter className="h-4 w-4" aria-hidden="true" />}
      badge={<ProvenancePill state={mindState} />}
      actions={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRefresh}
          loading={isFetching}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Refresh
        </Button>
      }
    >
      <div role="search" aria-label="Mind activity filters" className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search mind activity</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search titles, details, IDs or timestamps…"
              aria-label="Search mind activity and evidence"
              className="min-h-10 w-full rounded-xl border border-white/10 bg-slate-950/50 py-2 pl-9 pr-3 text-xs text-slate-200 placeholder-slate-600 focus:border-cyan-400/40 focus:outline-none"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/50 px-2.5 py-2">
              <span className="font-mono text-[9px] uppercase tracking-[.1em] text-slate-500">Sort</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as MindSort)}
                aria-label="Sort mind activity"
                className="cursor-pointer bg-transparent text-xs text-slate-200 focus:outline-none"
              >
                {MIND_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value} className="bg-slate-950 text-slate-200">
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  onCategoryChange('all');
                }}
                className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-white/10 px-3 font-mono text-[9px] uppercase tracking-[.08em] text-slate-400 transition-colors hover:border-white/20 hover:text-slate-200"
              >
                <X className="h-3 w-3" aria-hidden="true" /> Clear
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" aria-label="Filter by mind category">
          {categoryOptions.map((option) => {
            const active = category === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onCategoryChange(option.value)}
                aria-pressed={active}
                className={`inline-flex min-h-8 items-center gap-2 rounded-full border px-3 font-mono text-[9px] font-bold uppercase tracking-[.08em] transition-colors ${
                  active
                    ? 'border-cyan-300/35 bg-cyan-300/[.10] text-cyan-100'
                    : 'border-white/10 bg-white/[.02] text-slate-400 hover:border-white/20 hover:text-slate-200'
                }`}
              >
                {option.label}
                <span className={active ? 'text-cyan-200/80' : 'text-slate-600'}>
                  {option.count == null ? '—' : option.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[.08em] text-slate-600">
          <span aria-live="polite">
            {visible.length} of {mind.events.length} records
          </span>
          <span>{mind.summary}</span>
        </div>
      </div>

      {mindState === 'STALE' && (
        <div role="status" className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-[11px] text-amber-200">
          Refresh failed. Retained mind rows may be stale; no replacement data has been generated.
        </div>
      )}
      {mindState === 'PARTIAL' && (
        <div role="status" className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-[11px] text-amber-200">
          Only {mind.presentChannels} of {mind.channelCount} mind channels were returned. Missing channels remain UNKNOWN.
        </div>
      )}

      <div className="mt-3 space-y-2" aria-live="polite">
        {isLoading ? (
          <AwaitingTelemetry label="Loading workspace mind activity" />
        ) : isUnavailable ? (
          <AwaitingTelemetry error={error ?? 'Mind activity endpoint unavailable'} />
        ) : notObserved ? (
          <EvidenceEmpty
            title="Mind source not observed"
            detail="No workspace mind source is bound. This is not interpreted as zero cognition."
            icon={<Activity className="h-4 w-4" />}
          />
        ) : mind.events.length === 0 ? (
          <EvidenceEmpty
            title={countOnly ? 'Mind counts reported without rows' : 'No mind activity records returned'}
            detail={countOnly
              ? 'The backend reported channel counts but did not return event rows. Raw evidence is unavailable and is not synthesized.'
              : 'The backend returned no recent decision, proposal or condition rows. This is not interpreted as zero cognition.'}
            icon={<Activity className="h-4 w-4" />}
          />
        ) : visible.length === 0 ? (
          <EvidenceEmpty
            title="No records match this filter"
            detail="Adjust the search or category filter. The underlying mind rows are still present."
            icon={<Search className="h-4 w-4" />}
          />
        ) : (
          visible.map((event) => (
            <MindEventRow
              key={`${event.channelKey}-${event.id}`}
              event={event}
              expanded={expanded === `${event.channelKey}-${event.id}`}
              onToggle={() => setExpanded((current) => (current === `${event.channelKey}-${event.id}` ? null : `${event.channelKey}-${event.id}`))}
            />
          ))
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[.06] pt-3">
        <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[.08em] text-slate-600">
          <ShieldCheck className="h-3 w-3 text-emerald-300" aria-hidden="true" /> Source surfaces
        </span>
        <Button type="button" variant="ghost" size="sm" onClick={() => onOpenPage('council')} rightIcon={<ArrowUpRight className="h-3 w-3" />}>
          Council
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => onOpenPage('director')} rightIcon={<ArrowUpRight className="h-3 w-3" />}>
          Director
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => onOpenPage('condition')} rightIcon={<ArrowUpRight className="h-3 w-3" />}>
          Condition Engine
        </Button>
      </div>
    </AIBrainPanel>
  );
}
