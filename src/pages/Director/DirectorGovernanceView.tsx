import { useState } from 'react';
import { AlertTriangle, Check, LockKeyhole, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { runGovernedCommand, type CommandRunResult } from '../../lib/controlPlaneCommands';
import type { DirectorCore } from './useDirectorCore';
import { useDirectorApprovals } from './useDirectorModeSources';
import { DirectorStructuredData } from './DirectorStructuredData';
import { Badge, EmptyState, formatDateTime, formatTime, GovernanceBoundary, LoadingState, Metric, Panel, SourceBadge, isSourcePending, toneForStatus } from './DirectorDeckPrimitives';
import type { DirectorSourceState } from './useDirectorSource';

const APPROVAL_STATES = new Set(['approval', 'approval_required', 'awaiting_approval', 'pending_approval']);

export function DirectorGovernanceView({ core, onOpenOperations }: {
  core: DirectorCore;
  onOpenOperations: () => void;
}) {
  const approvals = useDirectorApprovals();
  const [confirm, setConfirm] = useState<{ commandId: string; taskId: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CommandRunResult | null>(null);
  const guardian = core.guardian;
  const locked = typeof guardian?.locked === 'boolean' ? guardian.locked : null;
  const approvalTasks = (core.tasks ?? []).filter((task) => APPROVAL_STATES.has(String(task.status ?? '').toLowerCase()));
  const canApprove = ['operator', 'admin', 'owner'].includes(String(core.role ?? '').toLowerCase());
  const diagnostics = core.diagnostics;
  const sourceCount = (source: { state: DirectorSourceState; count: number | null }) => isSourcePending(source.state) ? '…' : source.state === 'UNAVAILABLE' || source.state === 'ERROR' ? 'UNAVAILABLE' : source.count ?? 'UNKNOWN';
  const tasksObserved = !isSourcePending(core.sources.tasks.state) && core.sources.tasks.state !== 'UNAVAILABLE' && core.sources.tasks.state !== 'ERROR';
  const approvalValue = tasksObserved ? approvalTasks.length : isSourcePending(core.sources.tasks.state) ? '…' : 'UNAVAILABLE';
  const guardianFresh = core.sources.guardian.state === 'OBSERVED';
  const approvalsEnabled = guardianFresh && locked === false;

  const run = async (commandId: string, taskId: string) => {
    if (!approvalsEnabled) {
      setResult({
        ok: false,
        message: 'Guardian state is not a fresh, explicitly unlocked observation. Approval dispatch is disabled in this surface.',
        lifecycle: 'failed',
        commandId,
      } as CommandRunResult);
      setConfirm(null);
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const response = await runGovernedCommand(commandId, { task_id: taskId });
      setResult(response);
      if (response.ok) {
        core.refreshAll();
        approvals.refresh();
      }
    } catch (error) {
      setResult({
        ok: false,
        message: error instanceof Error ? error.message : 'Governed command failed.',
        lifecycle: 'failed',
        commandId,
      } as CommandRunResult);
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  return (
    <div className="kdo-dd-governance-view">
      <section className="kdo-dd-engine-hero">
        <div>
          <span className="kdo-dd-eyebrow">AUTHORITY · APPROVALS · AUDIT</span>
          <h2 className="kdo-dd-page-title">Governance</h2>
          <p>
            Approval and execution are separate governed transitions. The page can preview the
            authority boundary and request a governed task approval; it cannot bypass KCPG.
          </p>
        </div>
        <button type="button" className="kdo-dd-iconbutton" onClick={() => { core.refreshAll(); approvals.refresh(); }} aria-label="Refresh governance sources">
          <RefreshCw size={15} className={core.refreshing || approvals.refreshing ? 'is-spinning' : ''} />
        </button>
      </section>

      <div className="kdo-dd-engine-strip">
        <Metric label="Guardian lock" value={locked === null ? 'UNKNOWN' : locked ? 'LOCKED' : 'UNLOCKED'} detail="KCPG authoritative state" tone={locked === null ? 'neutral' : locked ? 'danger' : 'active'} />
        <Metric label="Approval tasks" value={approvalValue} detail="Explicit approval states only" tone={tasksObserved && approvalTasks.length ? 'caution' : 'neutral'} />
        <Metric label="Approval records" value={sourceCount(approvals)} detail={approvals.state} tone="neutral" />
        <Metric label="Command transactions" value={sourceCount(core.sources.transactions)} detail={core.sources.transactions.state} tone="neutral" />
      </div>

      <div className="kdo-dd-governance-grid">
        <Panel
          title="Authority guardian"
          eyebrow="KCPG GLOBAL CONTROL"
          actions={<SourceBadge state={core.sources.guardian.state} />}
        >
          {isSourcePending(core.sources.guardian.state) ? <LoadingState label="Reading authority guardian" /> : core.sources.guardian.state === 'UNAVAILABLE' || core.sources.guardian.state === 'ERROR' ? (
            <EmptyState title="Guardian state unavailable" detail={core.sources.guardian.error ?? 'The authority guardian did not respond.'} tone="caution" icon="warning" />
          ) : (
            <div className="kdo-dd-guardian">
              <div className="kdo-dd-guardian__state">
                {locked === null ? <AlertTriangle size={20} /> : locked ? <LockKeyhole size={20} /> : <ShieldCheck size={20} />}
                <div>
                  <strong>{locked === null ? 'GUARDIAN LOCK STATE UNKNOWN' : locked ? 'GLOBAL LOCK ENGAGED' : 'GLOBAL LOCK RELEASED'}</strong>
                  <p>{locked === null ? 'The guardian state is unknown. Dangerous approvals fail closed until an explicit unlocked state is observed.' : locked ? 'Non-low-risk actuation is denied and outstanding autonomy leases are fenced.' : 'Actuation remains subject to normal authorization and lease checks.'}</p>
                </div>
              </div>
              <div className="kdo-dd-guardian__meta">
                <span>generation {typeof guardian?.generation === 'number' ? guardian.generation : 'UNKNOWN'}</span>
                <span>changed {guardian?.changedAt ? formatDateTime(guardian.changedAt) : 'UNKNOWN'}</span>
                <span>actor {guardian?.changedBy ?? 'NOT SUPPLIED'}</span>
              </div>
              {guardian?.reason && <p className="kdo-dd-guardian__reason">Reason: {String(guardian.reason)}</p>}
              <div className="kdo-dd-inline-boundary">
                <AlertTriangle size={14} />
                This is not a full system shutdown. Low-risk mutations may still pass, and work already dispatched is not automatically rolled back.
              </div>
            </div>
          )}
        </Panel>

        <Panel
          title="Approval queue"
          eyebrow="GOVERNED TASK TRANSITIONS"
          actions={<><SourceBadge state={core.sources.tasks.state} /><Badge tone={tasksObserved && approvalTasks.length ? 'caution' : 'neutral'}>{approvalValue} TASKS</Badge></>}
        >
          {isSourcePending(core.sources.tasks.state) ? <LoadingState label="Reading task approvals" /> : core.sources.tasks.state === 'UNAVAILABLE' || core.sources.tasks.state === 'ERROR' ? (
            <EmptyState title="Task approvals unavailable" detail={core.sources.tasks.error ?? 'The task source did not respond.'} tone="caution" icon="warning" />
          ) : approvalTasks.length === 0 ? (
            <EmptyState title="No explicit approval tasks returned" detail="This is not proof that no approvals are required elsewhere." />
          ) : (
            <div className="kdo-dd-approval-list">
              {approvalTasks.slice(0, 8).map((task) => (
                <article key={task.id} className="kdo-dd-approval">
                  <div>
                    <strong>{task.id}</strong>
                    <p>{task.description ?? 'No task description supplied.'}</p>
                    <span>{task.missionId ? `mission ${task.missionId}` : 'mission not supplied'} · {formatTime(task.at)}</span>
                  </div>
                  <div className="kdo-dd-approval__actions">
                    <button
                      type="button"
                      className="kdo-dd-action is-approve"
                      disabled={!canApprove || busy || !approvalsEnabled}
                      onClick={() => { setResult(null); setConfirm({ commandId: 'director.task.approve', taskId: task.id }); }}
                    >
                      <Check size={13} /> Approve
                    </button>
                    <button
                      type="button"
                      className="kdo-dd-action is-reject"
                      disabled={!canApprove || busy || !approvalsEnabled}
                      onClick={() => { setResult(null); setConfirm({ commandId: 'director.task.reject', taskId: task.id }); }}
                    >
                      <X size={13} /> Reject
                    </button>
                  </div>
                </article>
              ))}
              {!canApprove && <div className="kdo-dd-note is-caution">The current session role cannot approve or reject Director tasks. KCPG remains authoritative.</div>}
              {locked === true && <div className="kdo-dd-note is-danger">The global Guardian lock is engaged. Approval actions are disabled in this surface.</div>}
              {(!guardianFresh || locked === null) && <div className="kdo-dd-note is-caution">Guardian state is not a fresh, explicitly unlocked observation. Approval actions fail closed in this surface.</div>}
            </div>
          )}
        </Panel>
      </div>

      {confirm && (
        <div className="kdo-dd-confirm" role="alertdialog" aria-modal="true" aria-labelledby="kdo-dd-confirm-title">
          <div>
            <span className="kdo-dd-eyebrow">DANGEROUS GOVERNED COMMAND</span>
            <h3 id="kdo-dd-confirm-title">{confirm.commandId === 'director.task.approve' ? 'Approve' : 'Reject'} task {confirm.taskId}</h3>
            <p>
              This dispatches <code>{confirm.commandId}</code> through the existing KCPG governed
              command pipeline. The page does not mutate task state directly.
            </p>
            <div className="kdo-dd-confirm__meta">
              <span>role {core.role}</span>
              <span>workspace {core.workspaceId || 'UNBOUND'}</span>
              <span>risk dangerous</span>
            </div>
          </div>
          <div className="kdo-dd-confirm__actions">
            <button type="button" className="kdo-dd-action is-approve" disabled={busy} onClick={() => void run(confirm.commandId, confirm.taskId)}>
              {busy ? 'Dispatching…' : 'Confirm governed command'}
            </button>
            <button type="button" className="kdo-dd-action" disabled={busy} onClick={() => setConfirm(null)}>Cancel</button>
          </div>
        </div>
      )}

      {result && (
        <Panel title="Command receipt" eyebrow="AUTHORITATIVE RESPONSE" actions={<Badge tone={result.ok ? 'active' : 'danger'}>{result.lifecycle ?? (result.ok ? 'ACCEPTED' : 'FAILED')}</Badge>}>
          <div className="kdo-dd-receipt">
            <strong>{result.message}</strong>
            <div>
              {result.commandId && <span>command {result.commandId}</span>}
              {result.transactionId && <span>transaction {result.transactionId}</span>}
              {result.verification && <span>verification {String(result.verification)}</span>}
            </div>
          </div>
        </Panel>
      )}

      <Panel
        title="Director approvals"
        eyebrow="SEPARATE APPROVAL LEDGER"
        actions={<SourceBadge state={approvals.state} />}
      >
        {isSourcePending(approvals.state) ? <LoadingState label="Reading Director approvals" /> : approvals.state === 'UNAVAILABLE' || approvals.state === 'ERROR' ? (
          <EmptyState title="Director approvals unavailable" detail={approvals.error ?? 'The approval endpoint did not respond.'} tone="caution" icon="warning" />
        ) : !approvals.data || approvals.data.length === 0 ? (
          <EmptyState title="No approval records returned" detail="The endpoint responded without approval records." />
        ) : (
          <div className="kdo-dd-record-list">
            {approvals.data.slice(0, 12).map((approval) => (
              <div key={approval.id} className="kdo-dd-record">
                <div>
                  <strong>{approval.title}</strong>
                  <span>{formatTime(approval.at)} · {approval.id}</span>
                </div>
                <Badge tone={toneForStatus(approval.status)}>{approval.status ?? 'UNKNOWN'}</Badge>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel
        title="Recent governed transactions"
        eyebrow="AUDIT TRAIL"
        actions={<SourceBadge state={core.sources.transactions.state} />}
      >
        {isSourcePending(core.sources.transactions.state) ? <LoadingState label="Reading command transactions" /> : core.sources.transactions.state === 'UNAVAILABLE' || core.sources.transactions.state === 'ERROR' ? (
          <EmptyState title="Command transactions unavailable" detail={core.sources.transactions.error ?? 'The transaction source did not respond.'} tone="caution" icon="warning" />
        ) : !core.transactions || core.transactions.length === 0 ? (
          <EmptyState title="No command transactions returned" detail="The endpoint responded without transactions. This is not proof that no commands ran." />
        ) : (
          <div className="kdo-dd-record-list">
            {core.transactions.slice(0, 12).map((transaction) => (
              <div key={transaction.id} className="kdo-dd-record">
                <div>
                  <strong>{transaction.commandId}</strong>
                  <span>{transaction.phase ?? 'phase not supplied'} · {transaction.verification ?? 'verification not supplied'} · {formatTime(transaction.at)}</span>
                </div>
                <Badge tone={toneForStatus(transaction.phase)}>{transaction.phase ?? 'UNKNOWN'}</Badge>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="Diagnostics" eyebrow="ROOT CAUSE · CASCADING · RECOVERY">
        {isSourcePending(core.sources.diagnostics.state) ? <LoadingState label="Reading diagnostics" /> : core.sources.diagnostics.state === 'UNAVAILABLE' || core.sources.diagnostics.state === 'ERROR' ? (
          <EmptyState title="Diagnostics unavailable" detail={core.sources.diagnostics.error ?? 'The diagnostics source did not respond.'} tone="caution" icon="warning" />
        ) : !diagnostics ? (
          <EmptyState title="No diagnostics payload" detail="The endpoint returned no recognised diagnostics record." />
        ) : (
          <details className="kdo-dd-disclosure">
            <summary>Full diagnostics payload</summary>
            <div className="kdo-dd-disclosure__body"><DirectorStructuredData value={diagnostics} /></div>
          </details>
        )}
      </Panel>

      <div className="kdo-dd-governance__foot">
        <button type="button" className="kdo-dd-textbutton" onClick={onOpenOperations}>Open detailed operations workspace</button>
        <GovernanceBoundary compact />
      </div>
    </div>
  );
}
