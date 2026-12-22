import { AlertTriangle, ArrowUpRight, Database, GitMerge, ShieldAlert, type LucideIcon } from 'lucide-react';
import { useBackendQuery } from '../../hooks/useBackendQuery';
import { api } from '../../lib/apiClient';
import type { CommandCenterSituation } from '../../lib/commandCenter';
import { normalizeGovernedActionTransaction } from '../../lib/kcpgDomainContracts';
import { useStore } from '../../store/useStore';
import { OperatorStatus, type OperatorStateTone } from '../../components/ui/OperatorState';
import { AnimatedReadout, TactileSurface } from '../../components/ui/CommandPrimitives';
import { cn } from '../../lib/utils';

function rowsFrom(payload: unknown, keys: string[]): unknown[] | null {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as Record<string, unknown>;
  for (const key of keys) {
    if (Array.isArray(record[key])) return record[key] as unknown[];
    const nested = record.data;
    if (nested && typeof nested === 'object' && Array.isArray((nested as Record<string, unknown>)[key])) {
      return (nested as Record<string, unknown>)[key] as unknown[];
    }
  }
  return null;
}

function statusOf(row: unknown): string {
  if (!row || typeof row !== 'object') return '';
  const record = row as Record<string, unknown>;
  return String(record.status ?? record.state ?? record.lifecycle ?? record.phase ?? '').toLowerCase();
}

function numeric(...values: unknown[]): number | null {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  }
  return null;
}

function PriorityCard({
  label,
  value,
  detail,
  icon: Icon,
  tone,
  onClick,
}: {
  label: string;
  value: number | null;
  detail: string;
  icon: LucideIcon;
  tone: 'attention' | 'clear' | 'unknown';
  onClick: () => void;
}) {
  const showBeacon = tone === 'attention' && value !== null && value > 0;
  return (
    <TactileSurface className={cn('kdo-priority-card-wrap')}>
      <button type="button" className={cn('kdo-priority-card w-full', `is-${tone}`)} onClick={onClick}>
        <span className="kdo-priority-card__icon" aria-hidden="true">
          <Icon />
          {showBeacon && <span className="kdo-priority-beacon" />}
        </span>
        <span className="kdo-priority-card__body">
          <span className="kdo-priority-card__label">{label}</span>
          <strong className="kdo-priority-card__value">
            <AnimatedReadout value={value} />
          </strong>
          <span className="kdo-priority-card__detail">{detail}</span>
        </span>
        <ArrowUpRight className="kdo-priority-card__arrow" aria-hidden="true" />
      </button>
    </TactileSurface>
  );
}

export function OperatorPriorityBand({
  situation,
  onNavigate,
}: {
  situation?: CommandCenterSituation;
  onNavigate: (pageId: string) => void;
}) {
  const workspaceId = useStore((s) => s.workspaceId);

  const approvals = useBackendQuery(['operator-priority', 'approvals'], () => api.getRecentCommandTransactions(24), {
    refetchInterval: 15_000,
    retry: 0,
  });
  const incidents = useBackendQuery(['operator-priority', 'incidents'], () => api.getMetaIncidents(), {
    refetchInterval: 30_000,
    retry: 0,
  });
  const outbox = useBackendQuery(
    ['operator-priority', 'outbox', workspaceId],
    () => (workspaceId ? api.getOutbox(workspaceId, 100) : Promise.resolve(null)),
    { enabled: Boolean(workspaceId), refetchInterval: 30_000, retry: 0 },
  );

  const approvalRows = rowsFrom(approvals.data, ['transactions', 'items', 'results']);
  const normalizedApprovals = approvalRows
    ?.map(normalizeGovernedActionTransaction)
    .filter((row): row is NonNullable<typeof row> => Boolean(row)) ?? null;
  const approvalCount = normalizedApprovals
    ? normalizedApprovals.filter((row) => {
        const actionStatus = String(row.verification?.actionStatus ?? '').toLowerCase();
        return actionStatus === 'approval_required' || ['approval_required', 'pending_approval', 'awaiting_approval'].includes(row.phase.toLowerCase());
      }).length
    : null;

  const incidentRows = rowsFrom(incidents.data, ['incidents', 'items', 'active_incidents', 'results']);
  const incidentPayload = incidents.data && typeof incidents.data === 'object' ? incidents.data as Record<string, unknown> : null;
  const incidentCount = incidentRows
    ? incidentRows.filter((row) => !['resolved', 'closed', 'dismissed', 'completed'].includes(statusOf(row))).length
    : numeric(incidentPayload?.active, incidentPayload?.active_count, incidentPayload?.count);

  const outboxRows = rowsFrom(outbox.data, ['items', 'outbox', 'rows', 'results']);
  const uncertainCount = outboxRows
    ? outboxRows.filter((row) => ['uncertain', 'reconciliation_required', 'reconciliation'].includes(statusOf(row))).length
    : null;

  const sourceValues = situation ? Object.values(situation.sources ?? {}) : null;
  const staleCount = sourceValues
    ? sourceValues.filter((source) => !source.ok || ['STALE', 'UNAVAILABLE', 'ERROR'].includes(String(source.state ?? '').toUpperCase())).length
    : null;

  const signals = [approvalCount, incidentCount, uncertainCount, staleCount];
  const attention = signals.some((value) => value !== null && value > 0);
  const anyObserved = signals.some((value) => value !== null);
  const overallTone: OperatorStateTone = !anyObserved ? 'unknown' : attention ? 'degraded' : 'live';

  return (
    <section className="kdo-priority-band" aria-label="Operator priorities">
      <header className="kdo-priority-band__head">
        <div>
          <span className="kdo-priority-band__eyebrow">OPERATOR PRIORITIES</span>
          <h2>What needs attention now</h2>
        </div>
        <OperatorStatus
          state={overallTone}
          label={!anyObserved ? 'Priority signals unknown' : attention ? 'Attention required' : 'No priority signal'}
        />
      </header>
      <div className="kdo-priority-grid">
        <PriorityCard
          label="Pending approvals"
          value={approvalCount}
          detail={approvalCount === null ? 'Governed transaction feed unavailable' : approvalCount ? 'Authorized decisions waiting' : 'No approval queue observed'}
          icon={ShieldAlert}
          tone={approvalCount === null ? 'unknown' : approvalCount > 0 ? 'attention' : 'clear'}
          onClick={() => onNavigate('approval-workbench')}
        />
        <PriorityCard
          label="Active incidents"
          value={incidentCount}
          detail={incidentCount === null ? 'Incident feed unavailable' : incidentCount ? 'Unresolved operational incidents' : 'No active incidents observed'}
          icon={AlertTriangle}
          tone={incidentCount === null ? 'unknown' : incidentCount > 0 ? 'attention' : 'clear'}
          onClick={() => onNavigate('reliability-operations')}
        />
        <PriorityCard
          label="Uncertain reconciliation"
          value={uncertainCount}
          detail={!workspaceId ? 'Workspace required' : uncertainCount === null ? 'Outbox feed unavailable' : uncertainCount ? 'External truth still unresolved' : 'No uncertain outbox rows'}
          icon={GitMerge}
          tone={uncertainCount === null ? 'unknown' : uncertainCount > 0 ? 'attention' : 'clear'}
          onClick={() => onNavigate('reconciliation-desk')}
        />
        <PriorityCard
          label="Evidence gaps"
          value={staleCount}
          detail={staleCount === null ? 'Situation snapshot unavailable' : staleCount ? 'Sources stale or unavailable' : 'All observed sources responded'}
          icon={Database}
          tone={staleCount === null ? 'unknown' : staleCount > 0 ? 'attention' : 'clear'}
          onClick={() => onNavigate('system-situation')}
        />
      </div>
    </section>
  );
}
