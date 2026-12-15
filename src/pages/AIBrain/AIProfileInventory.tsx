import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  Cpu,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { StructuredRecord } from '../../components/ui/StructuredRecord';
import { AIBrainPanel, EvidenceEmpty, ProvenancePill, SourceRoute } from './AIBrainPrimitives';
import {
  filterProfiles,
  rawJsonForDisclosure,
  redactForDisclosure,
  sortProfiles,
  type AIConfigProjection,
  type ProfileProjection,
  type ProfileRow,
  type ProfileSort,
  type Provenance,
} from './brainProjection';

function statusVariant(status: string | null): 'success' | 'cyan' | 'warning' | 'error' | 'secondary' {
  const normalized = (status ?? '').toLowerCase();
  if (['active', 'ready', 'healthy', 'operational'].includes(normalized)) return 'success';
  if (['enabled', 'idle', 'configured', 'paused'].includes(normalized)) return 'cyan';
  if (['degraded', 'pending', 'starting'].includes(normalized)) return 'warning';
  if (['failed', 'error', 'disabled', 'offline', 'revoked'].includes(normalized)) return 'error';
  return 'secondary';
}

function RouteTile({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/[.08] bg-black/20 p-3">
      <div className="font-mono text-[8px] uppercase tracking-[.12em] text-slate-600">{label}</div>
      <div className="mt-1 break-words font-mono text-xs text-slate-200">{value ?? '—'}</div>
    </div>
  );
}

function ProfileCard({
  profile,
  expanded,
  onToggle,
}: {
  profile: ProfileRow;
  expanded: boolean;
  onToggle: () => void;
}) {
  const panelId = `aib-profile-${profile.id}`.replace(/[^a-zA-Z0-9_-]/g, '-');
  return (
    <article className="aib-evidence-row min-w-0 rounded-xl border border-white/[.08] bg-black/15" data-open={expanded}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="flex w-full min-w-0 items-start gap-3 rounded-xl p-3 text-left transition-colors hover:bg-white/[.02]"
      >
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-cyan-300/20 bg-cyan-300/[.06] text-cyan-300">
          <UserRound className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="break-words text-xs font-semibold text-slate-200">{profile.name}</span>
            <Badge variant={statusVariant(profile.status)}>{profile.status ?? 'STATUS UNKNOWN'}</Badge>
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{profile.role ?? 'ROLE UNKNOWN'}</Badge>
            <span className="font-mono text-[9px] text-slate-600">BASE MODEL</span>
            <span className="break-words font-mono text-[10px] text-slate-400">{profile.baseModel ?? 'not supplied'}</span>
          </span>
          <span className="mt-1 block break-all font-mono text-[9px] text-slate-600">{profile.id}</span>
        </span>
        <ChevronDown
          className={`mt-1 h-4 w-4 shrink-0 text-slate-500 transition-transform ${expanded ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {expanded && (
        <div id={panelId} role="region" aria-label={`Profile evidence for ${profile.name}`} className="border-t border-white/[.06] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[9px] uppercase tracking-[.12em] text-slate-500">Profile evidence</span>
            <SourceRoute>GET /workspaces/&#123;workspace_id&#125;/ai-profiles</SourceRoute>
          </div>
          <StructuredRecord value={redactForDisclosure(profile.raw)} />
          <details className="mt-3 rounded-xl border border-white/[.08] bg-black/25 p-3">
            <summary className="cursor-pointer font-mono text-[9px] uppercase tracking-[.12em] text-slate-500">
              Raw profile record (redacted)
            </summary>
            <pre className="aib-raw mt-2 max-h-64 overflow-auto rounded-lg bg-slate-950/80 p-3 text-[10px] leading-4 text-slate-300">
              {rawJsonForDisclosure(profile.raw)}
            </pre>
          </details>
        </div>
      )}
    </article>
  );
}

export function AIProfileInventory({
  profiles,
  config,
  profilesState,
  configState,
  isFetching,
  error,
  onRefresh,
  onOpenPage,
}: {
  profiles: ProfileProjection;
  config: AIConfigProjection;
  profilesState: Provenance;
  configState: Provenance;
  isFetching: boolean;
  error: string | null;
  onRefresh: () => void;
  onOpenPage: (page: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState<ProfileSort>('name');
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    setExpanded(null);
  }, [query, status, sort]);

  const visible = useMemo(
    () => sortProfiles(filterProfiles(profiles.rows, query, status), sort),
    [profiles.rows, query, status, sort],
  );
  const hasFilters = Boolean(query.trim()) || status !== 'all';
  const extraFields = config.fields.filter((field) => !['Provider', 'Model', 'Configured', 'Status'].includes(field.label));

  return (
    <AIBrainPanel
      id="aib-profile-inventory"
      title="AI Profile & Model-Routing Inventory"
      subtitle="Workspace profiles and configured route fields from existing read contracts. Configuration is inventory, not model performance."
      icon={<Cpu className="h-4 w-4" aria-hidden="true" />}
      badge={<ProvenancePill state={profilesState} />}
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
      {profilesState === 'STALE' && (
        <div role="status" className="mb-3 rounded-xl border border-amber-400/20 bg-amber-400/[.04] p-3 text-[11px] text-amber-200">
          Profile refresh failed. Retained workspace profiles may be stale.
        </div>
      )}
      <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
        <section aria-label="Workspace AI profiles" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">Workspace profiles</h3>
            <span className="font-mono text-[9px] text-slate-600">{profiles.rows.length} rows</span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Search AI profiles</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, role, status, model or ID…"
                aria-label="Search AI profiles"
                className="min-h-10 w-full rounded-xl border border-white/10 bg-slate-950/50 py-2 pl-9 pr-3 text-xs text-slate-200 placeholder-slate-600 focus:border-cyan-400/40 focus:outline-none"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/50 px-2.5 py-2">
                <span className="font-mono text-[9px] uppercase tracking-[.1em] text-slate-500">Status</span>
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  aria-label="Filter AI profiles by status"
                  className="max-w-[8rem] cursor-pointer bg-transparent text-xs text-slate-200 focus:outline-none"
                >
                  <option value="all" className="bg-slate-950 text-slate-200">All</option>
                  {profiles.statuses.map((option) => (
                    <option key={option} value={option} className="bg-slate-950 text-slate-200">{option}</option>
                  ))}
                </select>
              </label>
              <label className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/50 px-2.5 py-2">
                <span className="font-mono text-[9px] uppercase tracking-[.1em] text-slate-500">Sort</span>
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value as ProfileSort)}
                  aria-label="Sort AI profiles"
                  className="cursor-pointer bg-transparent text-xs text-slate-200 focus:outline-none"
                >
                  <option value="name" className="bg-slate-950 text-slate-200">Name A–Z</option>
                  <option value="status" className="bg-slate-950 text-slate-200">Status</option>
                </select>
              </label>
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setStatus('all');
                  }}
                  className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-white/10 px-3 font-mono text-[9px] uppercase tracking-[.08em] text-slate-400 transition-colors hover:border-white/20 hover:text-slate-200"
                >
                  <X className="h-3 w-3" aria-hidden="true" /> Clear
                </button>
              )}
            </div>
          </div>

          <div className="mt-2 font-mono text-[9px] uppercase tracking-[.08em] text-slate-600" aria-live="polite">
            {visible.length} of {profiles.rows.length} profiles
          </div>

          <div className="mt-3 space-y-2">
            {profilesState === 'LOADING' && profiles.rows.length === 0 ? (
              <EvidenceEmpty title="Loading workspace profiles" detail="The AI profile contract is being read." icon={<Users className="h-4 w-4" />} />
            ) : profilesState === 'UNAVAILABLE' && profiles.rows.length === 0 ? (
              <EvidenceEmpty title="Profile inventory unavailable" detail={error ?? 'The workspace AI profile contract could not be read.'} icon={<Users className="h-4 w-4" />} />
            ) : profilesState === 'UNKNOWN' && profiles.rows.length === 0 ? (
              <EvidenceEmpty title="Profile source not observed" detail="No workspace profile source is bound. This is not interpreted as a fabricated empty fleet." icon={<Users className="h-4 w-4" />} />
            ) : profiles.rows.length === 0 ? (
              <EvidenceEmpty title="No AI profiles returned" detail="The workspace contract returned no profile rows. This is not interpreted as a fabricated empty fleet." icon={<Users className="h-4 w-4" />} />
            ) : visible.length === 0 ? (
              <EvidenceEmpty title="No profiles match this filter" detail="Adjust the search or status filter. The underlying profile rows are still present." icon={<Search className="h-4 w-4" />} />
            ) : (
              visible.map((profile) => (
                <ProfileCard
                  key={profile.id}
                  profile={profile}
                  expanded={expanded === profile.id}
                  onToggle={() => setExpanded((current) => (current === profile.id ? null : profile.id))}
                />
              ))
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenPage('aiprofiles')} rightIcon={<ArrowUpRight className="h-3 w-3" />}>
              Open AI Profiles
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenPage('ai-fabric')} rightIcon={<ArrowUpRight className="h-3 w-3" />}>
              Open AI Fabric
            </Button>
          </div>
        </section>

        <section aria-label="Configured model route" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">Configured route</h3>
            <ProvenancePill state={configState} />
          </div>
          <div className="rounded-2xl border border-white/[.08] bg-black/15 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-[9px] uppercase tracking-[.1em] text-slate-500">
                <Cpu className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" /> GET /ai/config
              </span>
              <ProvenancePill state="NOT_EXPOSED" detail="No model performance telemetry is supplied by this contract." />
            </div>
            {configState === 'UNAVAILABLE' ? (
              <div className="mt-3">
                <EvidenceEmpty title="Routing configuration unavailable" detail="The gateway AI configuration contract could not be read." icon={<Cpu className="h-4 w-4" />} />
              </div>
            ) : !config.observed ? (
              <div className="mt-3">
                <EvidenceEmpty title="No route fields returned" detail="The gateway returned no configured provider or model fields. Nothing is inferred." icon={<Cpu className="h-4 w-4" />} />
              </div>
            ) : (
              <>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <RouteTile label="Provider" value={config.provider} />
                  <RouteTile label="Model" value={config.model} />
                  <RouteTile label="Configured" value={config.configured == null ? null : config.configured ? 'yes' : 'no'} />
                  <RouteTile label="Status" value={config.status} />
                </div>
                {extraFields.length > 0 && (
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {extraFields.map((field) => (
                      <RouteTile key={field.label} label={field.label} value={field.value} />
                    ))}
                  </div>
                )}
                <p className="mt-3 text-[10px] leading-4 text-slate-500">
                  This is configuration inventory. Latency, throughput, quality, token cost, VRAM and training metrics
                  are not exposed by the current contracts and are not estimated here.
                </p>
                <details className="mt-3 rounded-xl border border-white/[.08] bg-black/25 p-3">
                  <summary className="cursor-pointer font-mono text-[9px] uppercase tracking-[.12em] text-slate-500">
                    Raw routing configuration (redacted)
                  </summary>
                  <pre className="aib-raw mt-2 max-h-64 overflow-auto rounded-lg bg-slate-950/80 p-3 text-[10px] leading-4 text-slate-300">
                    {rawJsonForDisclosure(config.raw)}
                  </pre>
                </details>
              </>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => onOpenPage('ai-control-plane')} rightIcon={<ArrowUpRight className="h-3 w-3" />}>
                Open AI Control Plane
              </Button>
            </div>
          </div>
          <div className="mt-3 rounded-xl border border-dashed border-white/[.08] bg-black/10 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              <span className="font-mono text-[9px] uppercase tracking-[.1em] text-slate-500">Read-only boundary</span>
            </div>
            <p className="mt-1 text-[10px] leading-4 text-slate-500">
              Model selection and profile configuration do not grant execution authority. Consequential actions remain
              governed by the canonical KCPG → Action Kernel path.
            </p>
          </div>
        </section>
      </div>
    </AIBrainPanel>
  );
}
