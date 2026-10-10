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
import { useState } from 'react';
import {
  Bot,
  DollarSign,
  Gavel,
  KeyRound,
  Network,
  ShieldCheck,
  Wrench,
} from 'lucide-react';

import { PageContainer } from '../../components/layout/PageContainer';
import {
  ResourceShell,
  type ResourceCertification,
  type ResourceContractStatus,
  type ResourceHealth,
  type ResourceTab,
} from '../../components/control-plane/ResourceShell';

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
 *   CONFLICTED → degraded  (we know something is wrong; surface it as
 *                           degraded rather than blocked, because the
 *                           projection itself did not fail)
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
          <span className="kdo-vx-status text-amber-300">
            <KeyRound className="h-3.5 w-3.5" /> Projection only
          </span>
        }
      >
        {selected ? (
          <ResourceDetail selected={selected} snapshot={snapshot} />
        ) : (
          <Overview onSelect={setActive} snapshot={snapshot} />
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
}

function Overview({ onSelect, snapshot }: OverviewProps) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kinds.map(({ kind, label, icon: Icon }) => {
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
              className="min-h-28 rounded-2xl border border-white/8 bg-white/[0.025] p-4 text-left hover:border-cyan-400/20"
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

      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-4 sm:p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
          <ShieldCheck className="h-4 w-4 text-cyan-300" /> Authority boundary
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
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

      <div className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.03] p-4 text-xs leading-6 text-slate-400">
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
}

function ResourceDetail({ selected, snapshot }: ResourceDetailProps) {
  const Icon = selected.icon;
  const records: AIResourceRecord[] = snapshot.resources.filter(
    (r) => r.kind === selected.kind,
  );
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
              : selected.kind === 'policy'
                ? 'authorization'
                : selected.kind === 'budget'
                  ? 'authorization'
                  : selected.kind === 'team'
                    ? 'identity'
                    : 'agent';
      return x.toLowerCase().includes(needle);
    }) ?? AI_CONTROL_PLANE_INVARIANTS[0];

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-5">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-400/15 bg-cyan-400/5 text-cyan-300">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-semibold text-slate-100">
                {selected.label}
              </h2>
              <span
                className={
                  state === 'UNKNOWN'
                    ? 'rounded-md border border-amber-400/20 bg-amber-400/5 px-2 py-0.5 font-mono text-[10px] text-amber-300'
                    : 'rounded-md border border-cyan-400/20 bg-cyan-400/5 px-2 py-0.5 font-mono text-[10px] text-cyan-300'
                }
              >
                {state}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {selected.description}
            </p>
          </div>
        </div>

        {records.length === 0 ? (
          <div className="mt-6 rounded-xl border border-white/8 bg-slate-950/35 p-4">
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
          <ul className="mt-6 space-y-2">
            {records.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-slate-950/30 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm text-slate-200">
                    {r.name}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[10px] text-slate-600">
                    {r.id}
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-slate-500">
                  {r.rawState ?? r.state}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-white/8 bg-white/[0.02] p-5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
          Governance invariant
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-400">{invariant}</p>
      </section>
    </div>
  );
}
