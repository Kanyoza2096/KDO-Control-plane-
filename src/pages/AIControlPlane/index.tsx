/**
 * AI Control Plane — read-only projection over the V71 workforce tables.
 *
 * The page never issues commands. It renders AI resource state that the
 * backend already computed. Missing data renders as UNKNOWN, never as
 * fabricated content.
 *
 * Reads /api/v1/ai-control-plane/snapshot every 30 seconds. The route is
 * read-only and cheap (seven scoped SELECTs against the V71 tables).
 */
import { useMemo, useState } from 'react';
import {
  Bot,
  DollarSign,
  Gavel,
  KeyRound,
  Network,
  ShieldCheck,
  Wrench,
  RefreshCw,
  Search,
} from 'lucide-react';

import { PageContainer } from '../../components/layout/PageContainer';
import {
  ResourceShell,
  type ResourceCertification,
  type ResourceContractStatus,
  type ResourceHealth,
  type ResourceTab,
} from '../../components/control-plane/ResourceShell';
import { ResourceSection } from '../../components/control-plane/ResourceSection';

import {
  AI_CONTROL_PLANE_CONTRACT,
  AI_CONTROL_PLANE_INVARIANTS,
  emptyAIControlPlaneSnapshot,
  type AIControlPlaneSnapshot,
  type AIResourceKind,
  type AIResourceRecord,
  type AITruthState,
} from '../../contracts/aiControlPlane';

import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';

/**
 * The seven kinds the backend projection exposes. `model` was removed
 * because no V71 table backs it — see aiControlPlane.ts for the mapping.
 */
const kinds: Array<{
  kind: AIResourceKind;
  label: string;
  icon: typeof Bot;
  description: string;
}> = [
  {
    kind: 'agent',
    label: 'Agents',
    icon: Bot,
    description: 'Governed AI identities and bounded responsibilities.',
  },
  {
    kind: 'team',
    label: 'Teams',
    icon: Network,
    description: 'Agent coordination and explicit delegation.',
  },
  {
    kind: 'tool',
    label: 'Tools',
    icon: Wrench,
    description: 'Tool and MCP-style capability boundaries.',
  },
  {
    kind: 'policy',
    label: 'Policies',
    icon: ShieldCheck,
    description: 'Deterministic AI safety and autonomy constraints.',
  },
  {
    kind: 'budget',
    label: 'Budgets',
    icon: DollarSign,
    description: 'Consumption boundaries and budget posture.',
  },
  {
    kind: 'run',
    label: 'Runs',
    icon: Network,
    description: 'AI activity linked to the canonical Run Model.',
  },
  {
    kind: 'decision',
    label: 'Decisions',
    icon: Gavel,
    description: 'Proposals, provenance, disposition and evidence.',
  },
];

// ─────────────────────────────────────────────────────────────────────────
// Vocabulary bridge: AITruthState → ResourceShell enums
// ─────────────────────────────────────────────────────────────────────────

/**
 * Map the backend's AITruthState into the ResourceShell's ResourceHealth.
 *
 *   OBSERVED   → healthy   (the projection succeeded and returned data)
 *   DEGRADED   → degraded
 *   STALE      → stale
 *   UNKNOWN    → unknown   (table not reachable, or first fetch in flight)
 *   CONFLICTED → degraded  (something is wrong, but the projection itself
 *                           did not fail — surface as degraded, not blocked)
 */
function toResourceHealth(truth: AITruthState | undefined): ResourceHealth {
  switch (truth) {
    case 'OBSERVED':
      return 'healthy';
    case 'DEGRADED':
      return 'degraded';
    case 'STALE':
      return 'stale';
    case 'CONFLICTED':
      return 'degraded';
    case 'UNKNOWN':
    default:
      return 'unknown';
  }
}

/**
 * AI Control Plane certification is always UNKNOWN until a certification
 * layer exists. Never invent a certification.
 */
const AI_CONTROL_PLANE_CERTIFICATION: ResourceCertification = 'unknown';

/**
 * The projection is always backend-bound. It is never authoritative and
 * never a legacy mutation surface.
 */
const AI_CONTROL_PLANE_CONTRACT_STATUS: ResourceContractStatus = 'backend-bound';

// ─────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────

export default function AIControlPlanePage() {
  const [active, setActive] = useState('overview');
  const [queryText, setQueryText] = useState('');

  // Poll the read-only projection. Fall back to an honest UNKNOWN snapshot
  // while the first query is in flight or if it errors.
  const query = useBackendQuery<AIControlPlaneSnapshot>(
    ['ai-control-plane', 'snapshot'],
    () => api.getAIControlPlaneSnapshot() as Promise<AIControlPlaneSnapshot>,
    { refetchInterval: 30_000 },
  );
  const snapshot = query.data ?? emptyAIControlPlaneSnapshot();

  const tabs: ResourceTab[] = [
    { id: 'overview', label: 'Overview' },
    ...kinds.map((k) => ({ id: k.kind, label: k.label })),
  ];

  const selected = kinds.find((k) => k.kind === active);

  return (
    <PageContainer>
      <ResourceShell
        className="ai-cp-shell"
        resource={{
          kind: 'AI Control Plane',
          id: AI_CONTROL_PLANE_CONTRACT,
          name: 'AI Control Plane',
          description:
            'A governed resource plane for agents, teams, tools, policies, budgets, runs and decisions. It observes AI; it does not authorize or execute it.',
          health: query.isLoading
            ? 'unknown'
            : toResourceHealth(snapshot.truth),
          certification: AI_CONTROL_PLANE_CERTIFICATION,
          contractStatus: AI_CONTROL_PLANE_CONTRACT_STATUS,
        }}
        tabs={tabs}
        activeTab={active}
        onTabChange={setActive}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void query.refetch()} disabled={query.isFetching} aria-label="Refresh AI control plane from backend" className="kdo-vx-status text-cyan-300 disabled:opacity-50">
              <RefreshCw className={`h-3.5 w-3.5 ${query.isFetching ? 'animate-spin' : ''}`} /> {query.isFetching ? 'Refreshing' : 'Refresh'}
            </button>
            <span className="kdo-vx-status text-amber-300">
              <KeyRound className="h-3.5 w-3.5" /> Projection only
            </span>
          </div>
        }
      >
        {query.error && (
          <div role="alert" className="ai-cp-backend-alert mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.04] p-3 text-sm text-rose-200">
            AI Control Plane data could not be refreshed from the backend: {query.error.message}. Displayed records may be stale; no replacement data has been generated.
          </div>
        )}
        <div className="mb-4 flex flex-col gap-2 sm:flex-row">
          <label className="relative block min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input value={queryText} onChange={(event) => setQueryText(event.target.value)} aria-label="Search AI control plane resources" placeholder="Search resource name, ID, kind, or state…" className="ai-cp-search w-full rounded-xl border border-white/10 bg-slate-950/40 py-2.5 pl-9 pr-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-400/40" />
          </label>
          {queryText && <button type="button" onClick={() => setQueryText('')} className="rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5">Clear search</button>}
        </div>
        {selected ? (
          <ResourceDetail selected={selected} snapshot={snapshot} queryText={queryText} />
        ) : (
          <Overview onSelect={setActive} snapshot={snapshot} queryText={queryText} />
        )}
      </ResourceShell>
    </PageContainer>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Overview
// ─────────────────────────────────────────────────────────────────────────

interface OverviewProps {
  onSelect: (kind: string) => void;
  snapshot: AIControlPlaneSnapshot;
  queryText: string;
}

function Overview({ onSelect, snapshot, queryText }: OverviewProps) {
  const normalizedQuery = queryText.trim().toLowerCase();
  const visibleKinds = kinds.filter(({ kind, label, description }) => {
    if (!normalizedQuery) return true;
    const matchingRecords = snapshot.resources.some((r) => r.kind === kind && [r.name, r.id, r.rawState, r.state].some((v) => String(v ?? '').toLowerCase().includes(normalizedQuery)));
    return matchingRecords || [kind, label, description, snapshot.kindStatus?.[kind]].some((v) => String(v ?? '').toLowerCase().includes(normalizedQuery));
  });
  return (
    <div className="ai-cp-overview space-y-5">
      <div className="ai-cp-resource-grid grid grid-cols-2 gap-3 sm:grid-cols-4">
        {visibleKinds.map(({ kind, label, icon: Icon }) => {
          const state = snapshot.kindStatus?.[kind] ?? 'UNKNOWN';
          const count = snapshot.resources.filter(
            (r) => r.kind === kind,
          ).length;
          const isUnknown = state === 'UNKNOWN';

          return (
            <button
              key={kind}
              type="button"
              onClick={() => onSelect(kind)}
              className="ai-cp-resource-card min-h-28 rounded-2xl border border-white/8 bg-white/[0.025] p-4 text-left hover:border-cyan-400/20"
            >
              <Icon className="h-4 w-4 text-cyan-300" />
              <div className="mt-4 text-sm font-semibold text-slate-200">
                {label}
              </div>
              <div
                className={
                  isUnknown
                    ? 'mt-1 text-[11px] text-amber-300'
                    : 'mt-1 text-[11px] text-cyan-300'
                }
              >
                {isUnknown
                  ? 'UNKNOWN — table not observable'
                  : `${count} ${count === 1 ? 'record' : 'records'}`}
              </div>
            </button>
          );
        })}
      </div>

      {visibleKinds.length === 0 && <div className="rounded-xl border border-white/8 p-4 text-sm text-slate-400">No AI resource kinds match this search. Nothing has been simulated.</div>}

      <section className="ai-cp-authority rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
          <ShieldCheck className="h-4 w-4 text-cyan-300" /> Authority boundary
        </div>
        <div className="ai-cp-authority-flow mt-4 grid gap-3 sm:grid-cols-4">
          {[
            'AI proposal',
            'Policy evaluation',
            'Authorization',
            'Action Kernel',
          ].map((step, i) => (
            <div
              key={step}
              className="rounded-xl border border-white/8 bg-slate-950/30 p-3"
            >
              <span className="font-mono text-[10px] text-slate-600">
                0{i + 1}
              </span>
              <div className="mt-2 text-xs font-semibold text-slate-300">
                {step}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="ai-cp-invariants rounded-2xl border border-amber-400/15 bg-amber-400/[0.03] p-4 text-xs leading-6 text-slate-400">
        <strong className="text-amber-300">
          No AI authority is inferred.
        </strong>{' '}
        {snapshot.invariants.join(' ')}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// ResourceDetail — one kind
// ─────────────────────────────────────────────────────────────────────────

interface ResourceDetailProps {
  selected: (typeof kinds)[number];
  snapshot: AIControlPlaneSnapshot;
  queryText: string;
}

function ResourceDetail({ selected, snapshot, queryText }: ResourceDetailProps) {
  const Icon = selected.icon;
  const normalizedQuery = queryText.trim().toLowerCase();
  const records: AIResourceRecord[] = useMemo(() => snapshot.resources.filter((r) => {
    if (r.kind !== selected.kind) return false;
    if (!normalizedQuery) return true;
    return [r.name, r.id, r.rawState, r.state, r.certification, r.provenance].some((v) => String(v ?? '').toLowerCase().includes(normalizedQuery));
  }), [snapshot.resources, selected.kind, normalizedQuery]);
  const state = snapshot.kindStatus?.[selected.kind] ?? 'UNKNOWN';

  // Invariant chosen by kind. Falls back to the first invariant if the
  // specific one is not present.
  const invariant =
    AI_CONTROL_PLANE_INVARIANTS.find((x) => {
      const needle =
        selected.kind === 'tool'
          ? 'tool'
          : selected.kind === 'run'
            ? 'run'
            : selected.kind === 'decision'
              ? 'governance'
              : selected.kind === 'policy' || selected.kind === 'budget'
                ? 'authorization'
                : selected.kind === 'team'
                  ? 'identity'
                  : 'agent';
      return x.toLowerCase().includes(needle);
    }) ?? AI_CONTROL_PLANE_INVARIANTS[0];

  return (
    <div className="space-y-6">
      <ResourceSection
        eyebrow={selected.kind.toUpperCase()}
        title={selected.label}
        description={selected.description}
        actions={
          <span
            className={
              state === 'UNKNOWN'
                ? 'kdo-vx-status border-amber-400/20 bg-amber-400/5 text-amber-300'
                : 'kdo-vx-status border-cyan-400/20 bg-cyan-400/5 text-cyan-300'
            }
          >
            {state}
          </span>
        }
      >
        {records.length === 0 ? (
          <div className="ai-cp-empty-state rounded-xl border border-white/8 bg-slate-950/35 p-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-600">
              AUTHORITATIVE READ MODEL
            </div>
            <div className="mt-2 text-sm text-slate-400">
              {state === 'UNKNOWN' ? (
                <>
                  No authoritative {selected.label.toLowerCase()} records are
                  exposed by the current Command Center contract. State remains{' '}
                  <b className="text-slate-300">UNKNOWN</b>; KDO does not
                  fabricate inventory.
                </>
              ) : normalizedQuery ? (
                <>No authoritative {selected.label.toLowerCase()} records match this search. Nothing has been simulated.</>
              ) : (
                <>
                  No {selected.label.toLowerCase()} records exist for this
                  workspace yet. The authoritative table was reachable and
                  returned zero rows.
                </>
              )}
            </div>
          </div>
        ) : (
          <ul className="space-y-2">
            {records.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-slate-950/30 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm text-slate-200">{r.name}</div>
                  <div className="mt-0.5 truncate font-mono text-[10px] text-slate-600">{r.id}</div>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-slate-500">{r.rawState ?? r.state}</span>
              </li>
            ))}
          </ul>
        )}
      </ResourceSection>

      <ResourceSection
        eyebrow="GOVERNANCE"
        title="Invariant"
        description="The boundary AI cannot cross."
      >
        <div className="rounded-xl border border-white/8 bg-white/[0.02] p-4 text-sm leading-6 text-slate-400">
          {invariant}
        </div>
      </ResourceSection>
    </div>
  );
}
