import { CheckCircle2, Clock3, HelpCircle, ShieldAlert, XCircle } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import { describeFieldValue } from '../../lib/activityLanguage';

export function CommandAuthorityStatus() {
  const command = useStore(s => s.lastCommand);
  if (!command) return null;
  const lifecycle = command.lifecycle;
  const Icon = lifecycle === 'completed' ? CheckCircle2 : lifecycle === 'failed' || lifecycle === 'cancelled' ? XCircle : lifecycle === 'uncertain' ? ShieldAlert : lifecycle === 'verifying' ? Clock3 : HelpCircle;
  const tone = lifecycle === 'completed' ? 'good' : lifecycle === 'failed' || lifecycle === 'cancelled' ? 'bad' : lifecycle === 'uncertain' ? 'warn' : 'neutral';
  return <div className="command-authority-status" role="status" aria-live="polite">
    <div className={cn('command-authority-icon', tone)}><Icon/></div>
    <div className="min-w-0 flex-1"><span>Last command · reference recorded</span><b>{describeFieldValue('status', lifecycle)}</b><small>{command.message}</small></div>
    <div className="command-authority-meta">{command.transactionId || command.correlationId ? <details><summary className="cursor-pointer">Technical references</summary><code className="block break-all">{command.transactionId ? `Transaction: ${command.transactionId}` : ''}{command.correlationId ? `\nCorrelation: ${command.correlationId}` : ''}</code></details> : 'No references supplied'}</div>
  </div>;
}
