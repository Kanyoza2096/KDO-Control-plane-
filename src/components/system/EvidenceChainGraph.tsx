import { ArrowRight, CheckCircle2, Command, FileSearch, GitBranch, ListChecks, Radio, ShieldCheck } from 'lucide-react';
import { Badge } from '../ui/Badge';
import type { InvestigationTarget } from '../../store/useInvestigationWorkspaceStore';

type Props = { target: InvestigationTarget; decision?: any; transaction?: any; linkedEvents: any[]; decisionState: 'idle' | 'loading' | 'loaded' | 'error'; eventsState: 'idle' | 'loading' | 'loaded' | 'error'; causalInvestigation?: any; causalState: 'idle' | 'loading' | 'loaded' | 'error' };
function idOf(value: any, ...keys: string[]) { for (const key of keys) { const v = value?.[key]; if (v != null && String(v).trim()) return String(v); } return null; }
export function EvidenceChainGraph({ target, decision, transaction, linkedEvents, decisionState, eventsState, causalInvestigation, causalState }: Props) {
  const decisionId = idOf(decision, 'id', 'decisionId', 'decision_id') ?? target.decisionId ?? null;
  const commandId = idOf(transaction, 'commandId', 'command_id') ?? target.commandId ?? null;
  const transactionId = idOf(transaction, 'transactionId', 'transaction_id') ?? target.transactionId ?? null;
  const correlationId = idOf(transaction, 'correlationId', 'correlation_id') ?? target.correlationId ?? null;
  const verificationOutcome = idOf(transaction?.verification, 'outcome', 'status') ?? null;
  const causal = causalInvestigation?.causality ?? null;
  const events = Array.isArray(causalInvestigation?.events) ? causalInvestigation.events : linkedEvents;
  const actionEvidence = causalInvestigation?.evidence;
  // Empty objects/arrays are common API placeholders, not proof that evidence was bound.
  const hasActionEvidence = Array.isArray(actionEvidence)
    ? actionEvidence.length > 0
    : actionEvidence != null && typeof actionEvidence === 'object'
      ? Object.keys(actionEvidence).length > 0
      : typeof actionEvidence === 'string' && actionEvidence.trim().length > 0;
  const evidenceState = String(causalInvestigation?.evidenceState ?? 'not_bound').toLowerCase();
  const actionEvidenceState = evidenceState === 'authoritative' && hasActionEvidence
    ? 'AUTHORITATIVE'
    : evidenceState === 'unavailable'
      ? 'UNAVAILABLE'
      : hasActionEvidence
        ? 'BOUND · AUTHORITY UNCONFIRMED'
        : causalState === 'loading' ? 'LOADING' : causalState === 'error' ? 'UNAVAILABLE' : 'NOT BOUND';
  const nodes = [
    { label: 'SIGNAL', value: target.label, state: 'OBSERVED', icon: Radio },
    { label: 'DECISION', value: decisionId ?? causal?.decisionId ?? 'NOT LINKED', state: decision ? 'OBSERVED' : decisionState === 'loading' ? 'LOADING' : 'UNKNOWN', icon: ListChecks },
    { label: 'COMMAND', value: commandId ?? causal?.commandId ?? 'NOT LINKED', state: commandId || causal?.commandId ? 'IDENTITY-LINKED' : 'UNKNOWN', icon: Command },
    { label: 'TRANSACTION', value: transactionId ?? causal?.transactionId ?? 'NOT LINKED', state: transactionId || causal?.transactionId ? 'DURABLE' : 'UNKNOWN', icon: GitBranch },
    { label: 'EVENTS', value: events.length ? `${events.length} CORRELATED` : causalState === 'loading' ? 'LOADING' : 'NONE LINKED', state: events.length ? 'OBSERVED' : eventsState === 'loading' ? 'LOADING' : 'UNKNOWN', icon: FileSearch },
    { label: 'ACTION EVIDENCE', value: hasActionEvidence ? 'BOUND' : 'NOT BOUND', state: actionEvidenceState, icon: ShieldCheck },
    { label: 'VERIFICATION', value: verificationOutcome ? verificationOutcome.toUpperCase() : 'NOT ESTABLISHED', state: verificationOutcome ? 'OBSERVED' : 'UNKNOWN', icon: CheckCircle2 },
  ];
  return <div className="ci-causal-plane">
    <div className="ci-causal-head">
      <div><p className="ci-causal-kicker">Causal investigation plane</p><h3>Evidence relationship graph</h3><p>Relationships come from durable identifiers and authoritative backend records. Association is not presented as root-cause proof.</p></div>
      <div className={`ci-causal-status ${causalState === 'loaded' ? 'bound' : causalState === 'loading' ? 'loading' : ''}`}><i />{causalState === 'loaded' ? 'BACKEND BOUND' : causalState === 'loading' ? 'LOADING' : 'UNKNOWN'}</div>
    </div>
    <div className="ci-causal-grid">
      <div className="ci-causal-fact"><span>CORRELATION</span><b title={correlationId ?? 'UNKNOWN'}>{correlationId ?? 'UNKNOWN'}</b><small>workspace-scoped identity</small></div>
      <div className="ci-causal-fact"><span>EVENTS</span><b>{String(causal?.eventCount ?? events.length)}</b><small>{events.length ? 'authoritatively observed' : 'not established'}</small></div>
      <div className="ci-causal-fact"><span>ACTION EVIDENCE</span><b>{hasActionEvidence ? 'BOUND' : 'NOT BOUND'}</b><small>{actionEvidenceState}</small></div>
      <div className="ci-causal-fact"><span>VERIFICATION</span><b>{verificationOutcome ? verificationOutcome.toUpperCase() : 'UNKNOWN'}</b><small>{verificationOutcome ? 'recorded outcome' : 'reconciliation required'}</small></div>
    </div>
    <div className="ci-causal-flow" aria-label="Explicit causal evidence relationships">
      {nodes.map((node, index) => { const Icon=node.icon; return <div key={node.label} className="ci-causal-node"><div className="flex items-center gap-2"><Icon className="h-3 w-3 text-cyan-300" aria-hidden="true" /><b>{node.label}</b></div><strong title={node.value}>{node.value}</strong><small>{node.state}</small>{index<nodes.length-1 && <em aria-hidden="true"><ArrowRight className="h-3 w-3" /></em>}</div>; })}
    </div>
    <div className="ci-causal-foot"><span className="ci-causal-chip">IDENTIFIERS EXPLICIT</span>{correlationId && <span className="ci-causal-chip">CORRELATION OBSERVED</span>}{causalState === 'error' && <span className="ci-causal-chip warn">CAUSAL RECORD UNAVAILABLE</span>}{!verificationOutcome && <span className="ci-causal-chip warn">VERIFICATION UNKNOWN</span>}</div>
  </div>;
}
