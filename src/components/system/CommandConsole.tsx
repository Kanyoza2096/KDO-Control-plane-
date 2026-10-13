import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  Clock3,
  Command,
  FileCheck2,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useOperatorWorkspaceStore } from '../../store/useOperatorWorkspaceStore';
import { useStore } from '../../store/useStore';
import {
  CONTROL_COMMANDS,
  runControlCommand,
  type ControlCommandDefinition,
  type CommandRunResult,
} from '../../lib/controlPlaneCommands';
import { cn } from '../../lib/utils';
import { api } from '../../lib/apiClient';

type Phase = 'review' | 'running' | 'result';

const phaseFor = (result: CommandRunResult): Phase => result.lifecycle === 'cancelled' ? 'result' : 'result';

function rank(role: string) {
  return ({ viewer: 1, operator: 2, admin: 3, owner: 3 } as Record<string, number>)[role] ?? 0;
}

function riskLabel(risk: ControlCommandDefinition['risk']) {
  if (risk === 'dangerous') return 'DANGEROUS';
  if (risk === 'caution') return 'CAUTION';
  return 'SAFE';
}

function riskClass(risk: ControlCommandDefinition['risk']) {
  if (risk === 'dangerous') return 'border-rose-500/30 bg-rose-500/[0.06] text-rose-200';
  if (risk === 'caution') return 'border-amber-500/30 bg-amber-500/[0.06] text-amber-200';
  return 'border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-200';
}

function Lifecycle({ lifecycle }: { lifecycle: CommandRunResult['lifecycle'] }) {
  const steps = [
    ['authorizing', 'AUTHORIZED'],
    ['dispatching', 'DISPATCHED'],
    ['acknowledged', 'ACKNOWLEDGED'],
    ['verifying', 'VERIFYING'],
    ['completed', 'COMPLETED'],
  ] as const;

  const terminal = lifecycle === 'failed' || lifecycle === 'uncertain' || lifecycle === 'cancelled';
  const currentIndex = steps.findIndex(([key]) => key === lifecycle);
  const completedIndex = lifecycle === 'completed' ? steps.length : currentIndex;

  return (
    <ol aria-label="Command lifecycle" className="space-y-2">
      {steps.map(([key, label], index) => {
        const done = completedIndex >= index;
        const active = key === lifecycle;
        return (
          <li key={key} className="flex items-center gap-3">
            <span className={cn(
              'flex h-6 w-6 items-center justify-center rounded-full border text-[9px] font-bold',
              done ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-200' : 'border-white/10 text-slate-600',
              active && 'ring-2 ring-cyan-400/10'
            )}>
              {done ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
            </span>
            <span className={cn(
              'font-mono text-[10px] tracking-[0.12em]',
              active ? 'text-cyan-200' : done ? 'text-slate-300' : 'text-slate-600'
            )}>
              {label}
            </span>
          </li>
        );
      })}
      {terminal && (
        <li className="flex items-center gap-3">
          <span className={cn(
            'flex h-6 w-6 items-center justify-center rounded-full border',
            lifecycle === 'uncertain' ? 'border-amber-400/40 bg-amber-400/10 text-amber-200' :
            lifecycle === 'cancelled' ? 'border-slate-500/30 bg-slate-500/10 text-slate-300' :
            'border-rose-400/40 bg-rose-400/10 text-rose-200'
          )}>
            {lifecycle === 'uncertain' ? <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> :
             lifecycle === 'cancelled' ? <XCircle className="h-3.5 w-3.5" aria-hidden="true" /> :
             <XCircle className="h-3.5 w-3.5" aria-hidden="true" />}
          </span>
          <span className="font-mono text-[10px] tracking-[0.12em] text-slate-300">
            {lifecycle.toUpperCase()}
          </span>
        </li>
      )}
    </ol>
  );
}

export function CommandConsole() {
  const {
    commandConsoleOpen,
    commandConsoleCommandId,
    closeCommandConsole,
  } = useOperatorWorkspaceStore();
  const {
    operatorRole,
    credentialScopes,
    workspaceId,
    isUsingLiveBackendData,
    wsConnected,
    setLastCommand,
    addActivity,
    showToast,
  } = useStore();

  const [phase, setPhase] = useState<Phase>('review');
  const [result, setResult] = useState<CommandRunResult | null>(null);
  const [reason, setReason] = useState('');
  const [recovering, setRecovering] = useState(false);

  const selectedCommand = useMemo(
    () => CONTROL_COMMANDS.find((item) => item.id === commandConsoleCommandId) ?? null,
    [commandConsoleCommandId],
  );
  const commandSupported = Boolean(selectedCommand);
  // A backend-advertised command is not automatically enabled in the frontend.
  // It needs a reviewed policy definition before this console can dispatch it.
  const command: ControlCommandDefinition = selectedCommand ?? {
    id: commandConsoleCommandId ?? 'unselected',
    label: 'Command not enabled in this console',
    description: 'This command has no reviewed frontend policy definition. Dispatch is disabled until its risk, scopes, workspace requirements and verification contract are implemented.',
    risk: 'caution', requiredRole: 'owner', scopes: ['unsupported.command'], workspaceRequired: true,
  };

  const hasRole = rank(operatorRole) >= rank(command.requiredRole);
  const hasScopes = credentialScopes.includes('*') || command.scopes.every((scope) => credentialScopes.includes(scope));
  const hasWorkspace = !command.workspaceRequired || Boolean(workspaceId);
  const hasRationale = command.risk === 'safe' || Boolean(reason.trim());
  const canReview = commandSupported && hasRole && hasScopes && hasWorkspace && hasRationale && isUsingLiveBackendData && wsConnected;

  useEffect(() => {
    if (!commandConsoleOpen) {
      setPhase('review');
      setResult(null);
      setReason('');
    }
  }, [commandConsoleOpen]);

  useEffect(() => {
    if (!commandConsoleOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeCommandConsole();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandConsoleOpen, closeCommandConsole]);

  const dispatch = async () => {
    if (!commandSupported || !canReview) return;
    setPhase('running');
    setResult({
      ok: false,
      message: 'Authorizing command…',
      lifecycle: 'authorizing',
      commandId: command.id,
    });

    const next = await runControlCommand(command, reason);
    setResult(next);
    setPhase(phaseFor(next));
    setLastCommand({
      id: next.commandId,
      lifecycle: next.lifecycle,
      message: next.message,
      at: new Date().toISOString(),
      transactionId: next.transactionId,
      correlationId: next.correlationId,
    });
    addActivity({
      source: 'owner',
      type: next.commandId,
      message: next.message,
      status: next.lifecycle === 'completed' ? 'success' : next.lifecycle === 'uncertain' || next.lifecycle === 'verifying' ? 'warning' : 'error',
      correlationId: next.correlationId,
    });
    showToast(next.message);
  };

  const recoverTransaction = async () => {
    if (!result?.transactionId || recovering) return;
    setRecovering(true);
    try {
      const response = await api.getCommandTransaction(result.commandId, result.transactionId);
      const transaction = response?.transaction ?? response?.data?.transaction;
      if (!transaction || typeof transaction.phase !== 'string') {
        throw new Error('Gateway returned no valid durable transaction');
      }
      const transactionPhase = String(transaction.phase).toLowerCase();
      const verified = transactionPhase === 'completed' || transaction?.verification?.outcome === 'confirmed';
      const lifecycle: CommandRunResult['lifecycle'] = verified ? 'completed'
        : transactionPhase === 'failed' ? 'failed'
        : transactionPhase === 'uncertain' ? 'uncertain'
        : transactionPhase === 'cancelled' ? 'cancelled'
        : 'verifying';
      const recovered: CommandRunResult = {
        ok: verified,
        commandId: result.commandId,
        transactionId: transaction.transactionId || result.transactionId,
        correlationId: transaction.correlationId || result.correlationId,
        lifecycle,
        verification: verified ? 'verified' : 'pending',
        message: verified
          ? `${result.commandId}: durable transaction confirms completion`
          : lifecycle === 'uncertain'
            ? `${result.commandId}: durable transaction remains uncertain; do not retry blindly`
            : lifecycle === 'failed'
              ? `${result.commandId}: durable transaction reports failure`
              : `${result.commandId}: durable transaction is ${transactionPhase}; verification is not complete`,
      };
      setResult(recovered);
      setPhase('result');
      setLastCommand({
        id: recovered.commandId,
        lifecycle: recovered.lifecycle,
        message: recovered.message,
        at: new Date().toISOString(),
        transactionId: recovered.transactionId,
        correlationId: recovered.correlationId,
      });
      addActivity({
        source: 'owner',
        type: `${recovered.commandId}.recovery`,
        message: recovered.message,
        status: recovered.lifecycle === 'completed' ? 'success' : recovered.lifecycle === 'verifying' || recovered.lifecycle === 'uncertain' ? 'warning' : 'error',
        correlationId: recovered.correlationId,
      });
      showToast(recovered.message);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Transaction recovery failed';
      setResult((current) => current ? { ...current, message: `${current.message} Recovery lookup failed: ${message}` } : current);
      showToast(`Transaction recovery failed: ${message}`);
    } finally {
      setRecovering(false);
    }
  };

  return (
    <AnimatePresence>
      {commandConsoleOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6" role="presentation">
          <motion.div
            className="absolute inset-0 bg-black/80 backdrop-blur-lg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCommandConsole}
          />
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="command-console-title"
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.985 }}
            transition={{ duration: 0.16 }}
            className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-cyan-400/15 bg-[#080c14] shadow-[0_30px_120px_rgba(0,0,0,.55)]"
          >
            <header className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
              <div>
                <div className="flex items-center gap-2 font-mono text-[9px] font-bold tracking-[0.2em] text-cyan-300">
                  <Command className="h-3.5 w-3.5" aria-hidden="true" />
                  GOVERNED COMMAND CONSOLE
                </div>
                <h2 id="command-console-title" className="mt-1 text-lg font-semibold text-white">{commandSupported ? command.label : `Unavailable command: ${command.id}`}</h2>
                <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">{command.description}</p>
                {!commandSupported && <p className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/[.06] p-3 text-xs leading-5 text-amber-200">This command may be advertised by KCPG, but it is not enabled for dispatch in this frontend. No substitute command will be run.</p>}
              </div>
              <button
                type="button"
                aria-label="Close command console"
                onClick={closeCommandConsole}
                className="rounded-xl p-2 text-slate-500 transition hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </header>

            <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[1.25fr_.75fr]">
              <div className="space-y-4 p-5 sm:p-6">
                <div className={cn('rounded-2xl border p-4', riskClass(command.risk))}>
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-[9px] font-bold tracking-[0.18em]">RISK CLASS</span>
                    <strong className="font-mono text-xs tracking-[0.12em]">{riskLabel(command.risk)}</strong>
                  </div>
                  <p className="mt-2 text-xs leading-5 opacity-80">
                    {command.risk === 'dangerous'
                      ? 'This action may materially affect the control plane. Review every precondition before dispatch.'
                      : command.risk === 'caution'
                        ? 'This action changes operational state. Dispatch requires explicit operator confirmation.'
                        : 'Read-only or diagnostic operation. No production mutation is expected.'}
                  </p>
                </div>

                <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                    <h3 className="text-xs font-semibold text-white">Preconditions</h3>
                  </div>
                  <div className="mt-4 space-y-2">
                    <Precondition label="Operator role" value={`${operatorRole.toUpperCase()} / requires ${command.requiredRole.toUpperCase()}`} ok={hasRole} />
                    <Precondition label="Required scopes" value={command.scopes.join(', ')} ok={hasScopes} />
                    <Precondition label="Workspace context" value={command.workspaceRequired ? (workspaceId || 'MISSING') : 'NOT REQUIRED'} ok={hasWorkspace} />
                    <Precondition label="Operator rationale" value={command.risk === 'safe' ? 'OPTIONAL FOR READ-ONLY' : hasRationale ? 'PROVIDED' : 'REQUIRED FOR MUTATION'} ok={hasRationale} />
                    <Precondition label="Authoritative feed" value={isUsingLiveBackendData ? 'LIVE' : 'UNAVAILABLE'} ok={isUsingLiveBackendData} />
                    <Precondition label="Realtime link" value={wsConnected ? 'CONNECTED' : 'DISCONNECTED'} ok={wsConnected} />
                  </div>
                </section>

                <section className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    <h3 className="text-xs font-semibold text-white">Operator intent</h3>
                  </div>
                  <label className="mt-3 block">
                    <span className="sr-only">Reason for command</span>
                    <textarea
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      maxLength={500}
                      rows={3}
                      placeholder={command.risk === 'safe' ? 'Optional operator rationale…' : 'Required: why is this command needed?…'}
                      className="w-full resize-none rounded-xl border border-white/10 bg-black/20 p-3 font-mono text-xs text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-400/40 focus:ring-2 focus:ring-cyan-400/10"
                    />
                  </label>
                  <div className="mt-1 text-right font-mono text-[9px] text-slate-600">{reason.length}/500</div>
                </section>

                {phase === 'result' && result && (
                  <section className={cn(
                    'rounded-2xl border p-4',
                    result.ok ? 'border-emerald-400/25 bg-emerald-400/[0.05]' :
                    result.lifecycle === 'uncertain' ? 'border-amber-400/25 bg-amber-400/[0.05]' :
                    'border-rose-400/25 bg-rose-400/[0.05]'
                  )} aria-live="polite">
                    <div className="flex items-start gap-3">
                      {result.ok ? <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-300" aria-hidden="true" /> :
                       result.lifecycle === 'uncertain' ? <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-300" aria-hidden="true" /> :
                       <XCircle className="mt-0.5 h-5 w-5 text-rose-300" aria-hidden="true" />}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">{result.lifecycle === 'completed' ? 'Command verified complete' : result.lifecycle === 'verifying' ? (result.verification === 'not_supported' ? 'Acknowledged — verification unavailable' : 'Acknowledged — verification pending') : result.lifecycle === 'uncertain' ? 'Result uncertain' : result.lifecycle === 'cancelled' ? 'Dispatch cancelled' : 'Command not completed'}</p>
                        <p className="mt-1 break-words font-mono text-[10px] leading-5 text-slate-400">{result.message}</p>
                        {result.correlationId && <p className="mt-2 font-mono text-[9px] text-slate-600">correlation: {result.correlationId}</p>}
                        {result.transactionId && <p className="font-mono text-[9px] text-slate-600">transaction: {result.transactionId}</p>}
                        {result.lifecycle === 'uncertain' && result.transactionId && <button type="button" onClick={() => void recoverTransaction()} disabled={recovering} className="mt-3 min-h-10 rounded-lg border border-amber-400/30 bg-amber-400/[.06] px-3 font-mono text-[9px] font-bold tracking-[.1em] text-amber-100 hover:bg-amber-400/10 disabled:opacity-50">{recovering ? 'RECOVERING TRANSACTION…' : 'RECOVER DURABLE TRANSACTION'}</button>}
                        {result.lifecycle === 'uncertain' && !result.transactionId && <p className="mt-3 text-xs leading-5 text-amber-200">No transaction ID was returned. Do not retry blindly; reconcile the command through the backend before dispatching again.</p>}
                      </div>
                    </div>
                  </section>
                )}
              </div>

              <aside className="border-t border-white/10 bg-black/10 p-5 lg:border-l lg:border-t-0 sm:p-6">
                <div className="flex items-center gap-2">
                  <CircleDot className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  <h3 className="text-xs font-semibold text-white">Execution lifecycle</h3>
                </div>

                <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  {result ? (
                    <Lifecycle lifecycle={result.lifecycle} />
                  ) : (
                    <Lifecycle lifecycle="authorizing" />
                  )}
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  <Fact label="Command ID" value={command.id} />
                  <Fact label="Policy" value={command.id} />
                  <Fact label="Expected event" value={command.expectedEvent ?? 'NOT SPECIFIED'} />
                  <Fact label="Target" value={workspaceId || 'UNKNOWN'} />
                </div>

                <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <div className="flex items-center gap-2">
                    <Clock3 className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-500">Verification rule</span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    An acknowledgement is not treated as proof of completion. The frontend remains explicit when authoritative verification is pending or unavailable.
                  </p>
                </div>
              </aside>
            </div>

            <footer className="flex flex-col-reverse gap-2 border-t border-white/10 bg-[#090d16] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="font-mono text-[9px] text-slate-600">
                {phase === 'review' ? 'REVIEW REQUIRED' : phase === 'running' ? 'COMMAND IN FLIGHT' : 'EXECUTION RECORDED'}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={closeCommandConsole}
                  className="min-h-11 rounded-xl border border-white/10 px-4 font-mono text-[10px] font-bold tracking-[0.1em] text-slate-300 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  {phase === 'result' ? 'CLOSE' : 'CANCEL'}
                </button>
                {phase === 'review' && (
                  <button
                    type="button"
                    disabled={!canReview}
                    onClick={() => void dispatch()}
                    className="min-h-11 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-5 font-mono text-[10px] font-bold tracking-[0.1em] text-cyan-100 hover:bg-cyan-400/15 disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-white/[0.02] disabled:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    REVIEW &amp; DISPATCH
                  </button>
                )}
              </div>
            </footer>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}

function Precondition({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-black/20 px-3 py-2.5">
      <div className="min-w-0">
        <span className="block font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">{label}</span>
        <strong className="mt-1 block truncate font-mono text-[10px] text-slate-300">{value}</strong>
      </div>
      {ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" aria-label="Satisfied" /> :
        <XCircle className="h-4 w-4 shrink-0 text-rose-300" aria-label="Not satisfied" />}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/5 bg-black/20 p-3">
      <span className="block font-mono text-[8px] uppercase tracking-[0.12em] text-slate-600">{label}</span>
      <strong className="mt-1 block truncate font-mono text-[10px] text-slate-300">{value}</strong>
    </div>
  );
}
