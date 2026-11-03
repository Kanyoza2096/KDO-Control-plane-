import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileCheck2,
  GitBranch,
  LockKeyhole,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Target,
  Workflow,
  XCircle,
} from 'lucide-react';
import { api } from '../../lib/apiClient';
import {
  normalizeGovernedActionTransaction,
  type GovernedActionTransaction,
} from '../../lib/kcpgDomainContracts';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

type GateState = 'READY' | 'REQUIRED' | 'BLOCKED' | 'UNKNOWN';

interface PostureView {
  label: string;
  detail: string;
  tone: 'ok' | 'warn' | 'bad';
}

// ─── Gate primitive ─────────────────────────────────────────────────────────

const GATE_TONE: Record<GateState, string> = {
  READY: 'ready',
  BLOCKED: 'blocked',
  REQUIRED: 'required',
  UNKNOWN: 'unknown',
};

const GATE_ARIA: Record<GateState, string> = {
  READY: 'ready',
  BLOCKED: 'blocked',
  REQUIRED: 'action required',
  UNKNOWN: 'unknown',
};

interface GateProps {
  icon: typeof ShieldCheck;
  label: string;
  state: GateState;
  detail: string;
}

function Gate({ icon: Icon, label, state, detail }: GateProps) {
  return (
    <div
      className={cn('gc-gate', GATE_TONE[state])}
      role="status"
      aria-label={`${label} gate: ${GATE_ARIA[state]}. ${detail}`}
    >
      <div className="gc-gate-icon" aria-hidden="true">
        <Icon />
      </div>
      <div className="min-w-0">
        <span>{label}</span>
        <b>{state}</b>
        <small title={detail}>{detail}</small>
      </div>
    </div>
  );
}

// ─── Cockpit ────────────────────────────────────────────────────────────────

export function GovernanceCockpit() {
  const authority = useStore((s) => s.authorityState);
  const workspaceId = useStore((s) => s.workspaceId);
  const live = useStore((s) => s.isUsingLiveBackendData);

  const [latest, setLatest] = useState<GovernedActionTransaction | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Data fetch ────────────────────────────────────────────────────────────
  // Extracted to a pure function so refresh() only wraps loading/error state
  // around it — no duplicated normalization logic.
  const refresh = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    setError(null);
    try {
      const raw = await api.getRecentCommandTransactions(1);
      const values = Array.isArray(raw)
        ? raw
        : raw && typeof raw === 'object' && Array.isArray((raw as { transactions?: unknown[] }).transactions)
          ? (raw as { transactions: unknown[] }).transactions
          : [];
      const normalized = normalizeGovernedActionTransaction(values[0]);
      setLatest(normalized);
    } catch (e) {
      setLatest(null);
      setError(e instanceof Error ? e.message : 'Governance telemetry unavailable');
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  // Initial load + 10s refresh while the tab is visible. Pausing on hidden
  // tabs avoids hammering the backend while the operator is looking elsewhere.
  useEffect(() => {
    let mounted = true;

    const tick = async () => {
      if (!mounted) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      await refresh();
    };

    void tick();
    const interval = window.setInterval(tick, 10_000);

    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        void tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      mounted = false;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [refresh]);

  // ── Derived state ─────────────────────────────────────────────────────────
  const risk = String(latest?.risk ?? '').toLowerCase();
  const actionStatus = String(latest?.verification?.actionStatus ?? '').toLowerCase();
  const evidenceCount = latest?.verification?.evidence?.length ?? 0;
  const approvalRequired =
    actionStatus === 'approval_required' ||
    (latest?.phase === 'verifying' && actionStatus === 'approval_required');
  const blocked = !authority.authorized || authority.rest !== 'healthy';
  const executionReady =
    Boolean(latest?.verification?.actionIntentId) &&
    !['failed', 'cancelled', 'uncertain', 'reconciliation_required'].includes(actionStatus);

  const policyState: GateState = blocked
    ? 'BLOCKED'
    : !live
      ? 'UNKNOWN'
      : risk === 'dangerous'
        ? 'REQUIRED'
        : 'READY';
  const approvalState: GateState = blocked
    ? 'BLOCKED'
    : approvalRequired
      ? 'REQUIRED'
      : 'READY';
  const executionState: GateState = blocked
    ? 'BLOCKED'
    : latest
      ? executionReady
        ? 'READY'
        : 'BLOCKED'
      : 'UNKNOWN';
  const evidenceState: GateState = !latest
    ? 'UNKNOWN'
    : evidenceCount > 0
      ? 'READY'
      : 'REQUIRED';

  // ── Posture narrative ─────────────────────────────────────────────────────
  const posture = useMemo<PostureView>(() => {
    if (blocked) {
      return {
        label: 'ACTUATION BLOCKED',
        detail: 'Authority or KCPG transport is not currently valid.',
        tone: 'bad',
      };
    }
    if (approvalRequired) {
      return {
        label: 'HUMAN GATE ACTIVE',
        detail: 'The latest governed transaction requires an authorized approval.',
        tone: 'warn',
      };
    }
    if (latest?.phase === 'completed' && evidenceCount > 0) {
      return {
        label: 'VERIFICATION EVIDENCE OBSERVED',
        detail:
          'The latest transaction reports completion and explicit verification evidence.',
        tone: 'ok',
      };
    }
    if (latest?.phase === 'completed' || actionStatus === 'succeeded') {
      return {
        label: 'OUTCOME UNRESOLVED',
        detail:
          'The lifecycle reports completion, but explicit verification evidence is missing.',
        tone: 'warn',
      };
    }
    if (latest) {
      return {
        label: 'GOVERNED EXECUTION',
        detail:
          'A governed transaction is present; inspect evidence before treating outcome as final.',
        tone: 'warn',
      };
    }
    return {
      label: 'READY / NO ACTIVE TRANSACTION',
      detail: 'No recent governed transaction was reported for this workspace.',
      tone: 'ok',
    };
  }, [blocked, approvalRequired, latest, actionStatus, evidenceCount]);

  // ── Chain steps (derived once, kept referentially stable) ─────────────────
  const chainSteps = useMemo(
    () =>
      [
        {
          label: 'OBJECTIVE',
          value: latest?.commandId ? 'intent' : 'no transaction',
          icon: Target,
        },
        {
          label: 'POLICY',
          value: policyState.toLowerCase(),
          icon: LockKeyhole,
        },
        {
          label: 'APPROVAL',
          value: approvalRequired ? 'human gate' : 'not required',
          icon: ShieldCheck,
        },
        {
          label: 'ACTION KERNEL',
          value: latest?.verification?.actionIntentId ? 'bound' : 'not bound',
          icon: GitBranch,
        },
        {
          label: 'PROOF',
          value: evidenceCount ? `${evidenceCount} observed` : 'awaiting',
          icon: FileCheck2,
        },
      ] as const,
    [latest?.commandId, latest?.verification?.actionIntentId, policyState, approvalRequired, evidenceCount],
  );

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <section className="gc-cockpit" aria-label="Governance cockpit">
      {/* Header */}
      <div className="gc-head">
        <div>
          <span className="mc-label">05 / GOVERNANCE COCKPIT</span>
          <h2>Why can KDO act?</h2>
          <p>
            Authority, policy, approval, execution and evidence remain separate gates.
            Green is never inferred from UI state alone.
          </p>
        </div>

        <div
          className="gc-posture"
          role="status"
          aria-live="polite"
          aria-label={`Governance posture: ${posture.label}. ${posture.detail}`}
        >
          <span className={posture.tone} aria-hidden="true" />
          <div>
            <b>{posture.label}</b>
            <small>{posture.detail}</small>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading || !workspaceId}
            aria-label={loading ? 'Refreshing governance telemetry' : 'Refresh governance cockpit'}
            className="cc-focus"
          >
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Gates */}
      <div className="gc-gates" role="group" aria-label="Governance gates">
        <Gate
          icon={ShieldCheck}
          label="AUTHORITY"
          state={authority.authorized ? 'READY' : 'BLOCKED'}
          detail={`${authority.commandAuthority} · ${authority.workspaceId || workspaceId || 'workspace unknown'}`}
        />
        <Gate
          icon={LockKeyhole}
          label="POLICY"
          state={policyState}
          detail={
            risk
              ? `latest risk = ${risk.toUpperCase()}`
              : live
                ? 'no risk decision reported'
                : 'authoritative backend required'
          }
        />
        <Gate
          icon={ShieldAlert}
          label="APPROVAL"
          state={approvalState}
          detail={
            approvalRequired
              ? 'human approval is required'
              : 'no approval gate reported'
          }
        />
        <Gate
          icon={Workflow}
          label="EXECUTION"
          state={executionState}
          detail={
            latest
              ? `${latest.phase.toUpperCase()} · ${latest.commandId}`
              : 'no governed transaction observed'
          }
        />
        <Gate
          icon={FileCheck2}
          label="EVIDENCE"
          state={evidenceState}
          detail={
            latest
              ? `${evidenceCount} evidence item${evidenceCount === 1 ? '' : 's'} reported`
              : 'no transaction evidence'
          }
        />
      </div>

      {/* Chain */}
      <div className="gc-chain" aria-label="Governance chain">
        {chainSteps.map((step, index) => {
          const Icon = step.icon;
          return (
            <div className="gc-chain-step" key={step.label}>
              <div className="gc-chain-icon" aria-hidden="true">
                <Icon />
              </div>
              <span>{step.label}</span>
              <b>{String(step.value).toUpperCase()}</b>
              {index < chainSteps.length - 1 && <i aria-hidden="true">→</i>}
            </div>
          );
        })}
      </div>

      {/* Status messages */}
      {error && (
        <div className="gc-error" role="alert">
          <XCircle className="h-4 w-4" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {!latest && !error && (
        <div className="gc-empty">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>
            No governed transaction observed. The cockpit deliberately does not
            invent a decision, policy result, or execution outcome.
          </span>
        </div>
      )}
    </section>
  );
}
