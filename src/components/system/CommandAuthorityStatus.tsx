import { CheckCircle2, Clock3, HelpCircle, ShieldAlert, XCircle } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';

export function CommandAuthorityStatus() {
  const command = useStore(s => s.lastCommand);
  if (!command) return null;
  const lifecycle = command.lifecycle;
  const Icon = lifecycle === 'completed' ? CheckCircle2 : lifecycle === 'failed' || lifecycle === 'cancelled' ? XCircle : lifecycle === 'uncertain' ? ShieldAlert : lifecycle === 'verifying' ? Clock3 : HelpCircle;
  const tone = lifecycle === 'completed' ? 'good' : lifecycle === 'failed' || lifecycle === 'cancelled' ? 'bad' : lifecycle === 'uncertain' ? 'warn' : 'neutral';
  return <div className="command-authority-status" role="status" aria-live="polite">
    <div className={cn('command-authority-icon', tone)}><Icon/></div>
    <div className="min-w-0 flex-1"><span>LAST COMMAND · {command.id}</span><b>{lifecycle.toUpperCase()}</b><small>{command.message}</small></div>
    <div className="command-authority-meta">{command.transactionId ? `TX ${command.transactionId.slice(0, 10)}` : 'NO TX ID'}<br/>{command.correlationId ? `CID ${command.correlationId.slice(0, 10)}` : 'NO CID'}</div>
  </div>;
}
