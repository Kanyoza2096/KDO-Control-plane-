import { Activity, ArrowUpRight, BrainCircuit, GitBranch, LockKeyhole, ShieldCheck, Workflow } from 'lucide-react';
import { Button } from '../ui/Button';
import { StatusPill } from '../ui/StatusPill';
import { cn } from '../../lib/utils';
import {
  missionSourceLabel,
  missionSourceTone,
  type MissionContext,
  type MissionSourceEvidence,
} from '../../lib/missionContext';

function sharedTimelineTime(value: string | null): string {
  if (!value) return 'TIME UNKNOWN';
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return 'TIME UNKNOWN';
  const date = new Date(ms);
  const pad = (part: number) => String(part).padStart(2, '0');
  const month = date.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' });
  return `${pad(date.getUTCDate())} ${month} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())} UTC`;
}

function SourceRow({ source }: { source: MissionSourceEvidence }) {
  return (
    <div className={cn('rounded-lg border px-2.5 py-2', missionSourceTone(source.state))}>
      <div className="flex items-center justify-between gap-2 font-mono text-[8px] font-bold uppercase tracking-[0.1em]">
        <span className="truncate">{source.label}</span>
        <span className="shrink-0">{missionSourceLabel(source.state)}{source.recordCount !== null ? ` · ${source.recordCount}` : ''}</span>
      </div>
      <div className="mt-0.5 text-[10px] leading-4 opacity-85">{source.detail}</div>
      <div className="mt-0.5 break-all font-mono text-[8px] opacity-60">{source.path}{source.observedAt ? ` · observed ${source.observedAt}` : ''}</div>
    </div>
  );
}

/**
 * Director-side projection of the same authoritative mission context used by
 * the Mission Timeline. It renders mission identity and the mission graph from
 * GET /director/missions and GET /director/missions/graph. The conversation
 * transcript has no registered read-only contract, so it is marked UNAVAILABLE
 * rather than simulated.
 */
export function DirectorMissionContextView({ context, onOpenDirector }: {
  context: MissionContext;
  onOpenDirector?: () => void;
}) {
  const missionSources = context.sources.filter((source) => source.id === 'missions' || source.id === 'graph');
  const topNodes = context.graph.nodes.slice(0, 5);
  const graphTone = missionSourceTone(context.graph.state);

  return (
    <section className="mc-panel" aria-label="Director mission context">
      <div className="mc-panel-head">
        <div className="min-w-0">
          <span className="mc-label">TERTIARY · DIRECTOR</span>
          <h2>Mission context</h2>
          <span className="mc-evidence-key">SHARED AUTHORITATIVE PROJECTION · READ-ONLY</span>
        </div>
        <BrainCircuit className="h-5 w-5 shrink-0 text-cyan-300" aria-hidden="true" />
      </div>

      <div className="rounded-xl border border-white/8 bg-black/20 px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[9px]">
          <span className="text-slate-500">MISSION</span>
          {context.identity.missionId ? (
            <>
              <span className="break-all text-cyan-200">{context.identity.missionId}</span>
              <StatusPill status={context.identity.status} />
            </>
          ) : (
            <span className="text-slate-400">{missionSourceLabel(context.identity.state)}</span>
          )}
        </div>
        <div className="mt-1.5 grid grid-cols-1 gap-x-3 gap-y-1 font-mono text-[9px] text-slate-500 sm:grid-cols-2">
          <span>phase {context.identity.phase ?? 'UNKNOWN'}</span>
          <span>plan {context.identity.planId ?? 'NOT RECORDED'}</span>
          <span>version {context.identity.version ?? 'UNKNOWN'}</span>
          <span>workspace {context.workspaceId ?? 'UNBOUND'}</span>
        </div>
        <div className="mt-1.5 space-y-0.5 font-mono text-[8px] text-slate-600">
          <div className="break-all">{context.identity.provenance}</div>
          <div className="break-words">{context.identity.detail}</div>
        </div>
      </div>

      <div className="mt-2 grid gap-1.5" aria-label="Mission context source status">
        {missionSources.map((source) => <SourceRow key={source.id} source={source} />)}
      </div>

      <div className="mt-2 rounded-xl border border-white/8 bg-black/20 px-2.5 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-slate-400">
            <Activity className="h-3 w-3" aria-hidden="true" /> Mission timeline · shared projection
          </div>
          <span className="font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-slate-500">{context.events.length} events</span>
        </div>
        <div className="mt-1 flex flex-wrap gap-1" aria-label="Mission timeline source status">
          {context.timelineSources.map((source) => (
            <span key={source.id} className={cn('rounded-full border px-1.5 py-0.5 font-mono text-[7px] font-bold uppercase tracking-[0.08em]', missionSourceTone(source.state))}>
              {source.label} {missionSourceLabel(source.state)}
            </span>
          ))}
        </div>
        {context.events.length > 0 ? (
          <ul className="mt-1.5 space-y-1" aria-label="Latest shared mission timeline events">
            {context.events.slice(0, 3).map((event) => (
              <li key={event.id} className="flex min-w-0 items-start gap-2 text-[10px] leading-4">
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[8px] text-slate-500" title={event.at ?? 'No timestamp supplied'}>
                    {sharedTimelineTime(event.at)}
                  </div>
                  <div className="truncate text-slate-300">{event.title}</div>
                </div>
                <StatusPill status={event.status} size="xs" />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-1.5 text-[10px] leading-4 text-slate-500">No timeline events in this projection. Source states remain authoritative.</div>
        )}
        <div className="mt-1 font-mono text-[8px] uppercase tracking-[0.08em] text-slate-600">
          Same buildMissionContext projection as Mission Timeline · full evidence on Mission Control
        </div>
      </div>

      <div className={cn('mt-2 rounded-xl border px-2.5 py-2', graphTone)}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-mono text-[8px] font-bold uppercase tracking-[0.1em]">
            <GitBranch className="h-3 w-3" aria-hidden="true" /> Organism / mission graph
          </div>
          <span className="font-mono text-[8px] font-bold uppercase tracking-[0.1em]">{missionSourceLabel(context.graph.state)}</span>
        </div>
        <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[9px] opacity-85 sm:grid-cols-4">
          <span>{context.graph.nodes.length} nodes</span>
          <span>{context.graph.edges.length} edges</span>
          <span>{context.graph.unresolvedEdges} unresolved</span>
          <span>v{context.graph.version ?? 'UNKNOWN'}</span>
        </div>
        <div className="mt-1 break-all font-mono text-[8px] opacity-60">
          {context.graph.path} · storage {context.graph.storageScope ?? 'UNKNOWN'}
          {context.graph.observedAt ? ` · observed ${context.graph.observedAt}` : ' · observation time not supplied'}
        </div>
        {topNodes.length > 0 && (
          <ul className="mt-2 space-y-1">
            {topNodes.map((node, index) => (
              <li key={`${node.id ?? 'node'}-${index}`} className="flex min-w-0 items-start gap-1.5 text-[10px] leading-4 opacity-85">
                <Workflow className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{node.label}</span>
                <StatusPill status={node.status} size="xs" />
              </li>
            ))}
          </ul>
        )}
        {context.graph.state === 'EMPTY' && <div className="mt-2 text-[10px] opacity-80">The authoritative graph responded with zero nodes and zero edges. No topology is inferred.</div>}
        {(context.graph.state === 'UNAVAILABLE' || context.graph.state === 'ERROR' || context.graph.state === 'LOADING') && (
          <div className="mt-2 text-[10px] opacity-85">{context.graph.detail}</div>
        )}
      </div>

      <div className="mt-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.04] px-2.5 py-2 text-amber-100/85">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-mono text-[8px] font-bold uppercase tracking-[0.1em]">
            <LockKeyhole className="h-3 w-3" aria-hidden="true" /> Conversation transcript
          </div>
          <span className="rounded-full border border-amber-400/25 px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.1em]">{context.conversation.state}</span>
        </div>
        <p className="mt-1 text-[10px] leading-4 opacity-85">{context.conversation.detail}</p>
        <div className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.08em] opacity-60">Required backend contract</div>
        <ul className="mt-1 space-y-0.5 font-mono text-[9px] opacity-80">
          {context.conversation.requiredContract.map((item) => <li key={item} className="break-words">{item}</li>)}
        </ul>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {onOpenDirector && (
          <Button size="sm" variant="cyber" onClick={onOpenDirector} rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>Open Director</Button>
        )}
        <span className="inline-flex items-center gap-1 font-mono text-[9px] text-slate-600"><ShieldCheck className="h-3 w-3" /> shared projection · no fabricated transcript</span>
      </div>
    </section>
  );
}
